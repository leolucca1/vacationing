// Gera uma página estática por país (paises/<slug>/index.html) e o índice
// paises/index.html, e atualiza sitemap.xml. Para que servem:
//   - prévia própria ao compartilhar o link (WhatsApp, Instagram, X): título,
//     descrição e foto do país;
//   - o Google indexar cada país (o globo é uma página só, em JavaScript).
// Cada página tem o essencial em texto, o botão "Planejar viagem" (#/ISO2/planejar,
// abre a confirmação do planejador) e o link secundário para o globo 3D (#/ISO2).
//
//   npm run build:pages
//
// Sem dependências; usa os mesmos dados do site (js/countries.dataset.js e
// data/summaries.pt.json). scripts/validate-country-pages.js confere se os
// arquivos estão em dia com os dados.
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { COUNTRIES, CONTINENT_LABELS } from '../js/countries.dataset.js';
import { CITY_PAGES_DIR, COUNTRY_PAGES_DIR, capitalLandmarks, capitalPagePath, cityPagePath, countrySlug, otherCities } from '../js/country.slug.js';
import { PARTNERS, klookUrl, subIdPart, tagPartnerUrl } from '../js/planner/partners.js';
import { cityHash, countryHash, planHash } from '../js/share.link.js';
import { withCsp, DRIVE_SCRIPT_TAG } from './csp.js';
import { DESTINATION_PROFILES } from '../js/destination.profiles.js';
import { localCostRange } from '../js/planner/cost.model.js';
import { createTrip } from '../js/planner/trip.model.js';
import { convertToBRL, rateTable } from '../js/planner/currency.js';
import { CITY_PRICES } from '../js/planner/city.prices.js';
import { displayCityName } from '../js/geo/city.names.js';
import { inCountry, ofCountry, toCountry } from '../js/country.grammar.js';

// Endereço público do site. Ao trocar de domínio, mude aqui e rode o gerador.
export const SITE_URL = 'https://vacationing.com.br/';
// Backend de preços (o mesmo da meta traveling-prices do index.html).
export const PRICES_API = 'https://traveling-api.travelingorgsenac.workers.dev/api/v1';

// Preço visto recentemente, buscado quando a página abre (preço muda todo dia,
// não pode ficar fixo no HTML). Ida e volta saindo de São Paulo no próximo mês.
// Sem resposta, a seção continua escondida.
const PRICE_SCRIPT = `<script>
  (function () {
    var box = document.getElementById('price');
    if (!box || !window.fetch) return;
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    var month = next.getFullYear() + '-' + String(next.getMonth() + 1).padStart(2, '0');
    var names = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var url = box.dataset.api + '/flights/cheapest?origin=GRU&destination=' + box.dataset.airport + '&departure=' + month + '&return=' + month;
    fetch(url).then(function (response) { return response.ok ? response.json() : null; }).then(function (body) {
      var offer = body && body.offers && body.offers[0];
      if (!offer || String(offer.url).indexOf('https://www.aviasales.com/') !== 0) return;
      var price = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(Number(offer.price.amount));
      var m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(String(offer.foundOn || ''));
      var t = new Date();
      var pad = function (n) { return String(n).padStart(2, '0'); };
      var seen = m ? m[3] + '/' + m[2] + '/' + m[1] : pad(t.getDate()) + '/' + pad(t.getMonth() + 1) + '/' + t.getFullYear();
      var seenVerb = m ? 'visto' : 'consultado';
      box.querySelector('[data-price]').textContent = price;
      box.querySelector('[data-when]').textContent = 'Ida e volta em ' + names[next.getMonth()] + ', por pessoa' + (offer.transfers === 0 ? ', voo direto' : '') + '.';
      box.querySelector('[data-seen]').textContent = 'Preço ' + seenVerb + ' em ' + seen + ' por outros viajantes; pode ter mudado.';
      box.querySelector('a').href = offer.url;
      box.hidden = false;
    }).catch(function () {});
  })();
  </script>`;
export const PAGES_UPDATED = '2026-11-15';

const ROOT = new URL('../', import.meta.url);
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const escapeHtml = value => String(value ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const plain = value => String(value ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
// Fotos do Wikimedia em duas larguras padrão (500 e 960). Special:FilePath continua
// como está (só muda ?width=); miniaturas de upload.wikimedia.org trocam o "960px-".
// .places: colunas de ao menos 220px, uma coluna só em telas estreitas.
const IMG_SIZES = '(max-width: 480px) 92vw, 240px';
export function imgSrcset(url) {
  let small = null;
  if (/^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/[^?]+\?width=960$/.test(url)) small = url.replace(/width=960$/, 'width=500');
  else if (/^https:\/\/upload\.wikimedia\.org\/.+\/960px-[^/]+$/.test(url)) small = url.replace(/\/960px-([^/]+)$/, '/500px-$1');
  return small ? ` srcset="${escapeHtml(small)} 500w, ${escapeHtml(url)} 960w" sizes="${IMG_SIZES}"` : '';
}

const httpsUrl = value =>(/^https:\/\/[^\s"'<>]+$/.test(value ?? '') ? value : null);
const brDate = iso => (/^\d{4}-\d{2}(-\d{2})?$/.test(iso ?? '') ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : null);
const clip = (text, max) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`);

function bestMonths(country) {
  const months = Array.isArray(country.months) ? country.months : [];
  return months.map((value, index) => (value === 2 ? MONTHS[index] : null)).filter(Boolean);
}

function visaInfo(country) {
  const policy = country.visaPolicyBR ?? {};
  const detail = plain(policy.detail || country.visaText);
  const source = httpsUrl(policy.source);
  const verified = brDate(policy.verifiedOn);
  return { detail, source, verified, domestic: policy.eligibility === 'domestic' };
}

// Frase curta da regra de entrada para a descrição (o detalhe vai na página).
const VISA_SHORT = {
  'visa-free': 'sem visto para brasileiros',
  evisa: 'visto eletrônico para brasileiros',
  'visa-on-arrival': 'visto na chegada para brasileiros',
  authorization: 'autorização eletrônica para brasileiros',
  'visa-required': 'exige visto de brasileiros',
  domestic: 'destino nacional',
  unknown: 'regras de entrada para brasileiros'
};

// ---------- Título e descrição no Google ----------
// O título responde a busca de quem vai viajar ("precisa de visto?", "melhor
// época") e a descrição dá a resposta curta + o que a página tem. Sem preço:
// as faixas de custo do país são editoriais, não cotações.

/** Meses ideais em faixas: [2,2,1,...] → "jan–fev e nov–dez". */
export function monthSpans(country) {
  const months = Array.isArray(country.months) ? country.months : [];
  const good = months.map(value => value === 2);
  if (!good.some(Boolean) || good.every(Boolean)) return good.every(Boolean) && good.length === 12 ? 'o ano todo' : null;
  // Começa num mês ruim para não partir uma faixa que vira o ano (nov–fev).
  const start = good.findIndex(value => !value);
  const spans = [];
  let run = null;
  for (let step = 1; step <= 12; step += 1) {
    const index = (start + step) % 12;
    if (good[index]) run = run ? { ...run, end: index } : { begin: index, end: index };
    else if (run) { spans.push(run); run = null; }
  }
  if (run) spans.push(run);
  spans.sort((a, b) => a.begin - b.begin);
  const text = spans.map(({ begin, end }) => (begin === end ? MONTHS[begin] : `${MONTHS[begin]}–${MONTHS[end]}`));
  return text.length > 1 ? `${text.slice(0, -1).join(', ')} e ${text.at(-1)}` : text[0];
}

/** Dias de permanência sem visto, quando a regra oficial diz ("até 30 dias"). */
function stayDays(country) {
  const match = /até (\d{1,3}) dias/.exec(plain(country.visaPolicyBR?.detail));
  return match ? Number(match[1]) : null;
}

const VISA_TITLE = {
  'visa-free': name => `${name} sem visto para brasileiros: melhor época e o que ver`,
  evisa: name => `${name}: visto eletrônico para brasileiros e melhor época`,
  'visa-on-arrival': name => `${name}: visto na chegada para brasileiros e melhor época`,
  authorization: name => `${name}: autorização eletrônica para brasileiros e melhor época`,
  'visa-required': name => `Visto ${toCountry(name)}: regras para brasileiros e melhor época`,
  domestic: name => `${name}: guia de viagem, melhor época e o que ver`,
  unknown: name => `${name}: guia para brasileiros, melhor época e o que ver`
};
const VISA_ANSWER = {
  'visa-free': (name, days) => `${name}: brasileiro entra sem visto${days ? ` por até ${days} dias` : ''}.`,
  evisa: name => `${name}: brasileiro pede visto eletrônico antes de embarcar.`,
  'visa-on-arrival': name => `${name}: brasileiro tira o visto na chegada.`,
  authorization: name => `${name}: brasileiro faz autorização eletrônica antes de embarcar.`,
  'visa-required': name => `${name}: brasileiro precisa de visto; veja o que é exigido.`,
  domestic: name => `${name}: viagem nacional, só com documento de identidade.`,
  unknown: name => `${name}: veja as regras de entrada para brasileiros.`
};

/** Título da página do país, sem passar de ~65 caracteres. */
export function pageTitle(country) {
  const kind = VISA_TITLE[country.visaPolicyBR?.eligibility] ? country.visaPolicyBR.eligibility : 'unknown';
  const title = VISA_TITLE[kind](country.namePt);
  return title.length <= 65 ? title : title.replace(/ e o que ver$/, '').replace(/ e melhor época$/, '');
}

export function pageDescription(country) {
  const kind = VISA_ANSWER[country.visaPolicyBR?.eligibility] ? country.visaPolicyBR.eligibility : 'unknown';
  const span = monthSpans(country);
  const answer = `${VISA_ANSWER[kind](country.namePt, stayDays(country))}${span ? ` Melhor época: ${span}.` : ''}`;
  const full = `${answer} O que ver, moeda e custo: planeje grátis no Vacationing.`;
  return full.length <= 158 ? full : clip(`${answer} Planeje grátis no Vacationing.`, 158);
}

const STYLE = `
    :root { color-scheme: dark; --bg: #05070c; --surface: #0d121c; --text: #e8edf3; --muted: #9aa8b8; --accent: #7cc9f5; --border: rgba(255, 255, 255, .1); --cta: #e8edf3; --cta-text: #05070c; }
    @media (prefers-color-scheme: light) { :root:not([data-theme='dark']) { color-scheme: light; --bg: #eef1f3; --surface: #ffffff; --text: #0b1220; --muted: #5f6f82; --accent: #0a6fa8; --border: #d3dbe1; --cta: #0b1220; --cta-text: #ffffff; } }
    [data-theme='light'] { color-scheme: light; --bg: #eef1f3; --surface: #ffffff; --text: #0b1220; --muted: #5f6f82; --accent: #0a6fa8; --border: #d3dbe1; --cta: #0b1220; --cta-text: #ffffff; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.6 Inter, system-ui, -apple-system, 'Segoe UI', sans-serif; }
    main { max-width: 760px; margin: 0 auto; padding: 24px 16px 64px; }
    a { color: var(--accent); }
    .back { display: inline-block; margin-bottom: 20px; font-size: .9rem; text-decoration: none; }
    .identity { display: flex; gap: 14px; align-items: center; margin-bottom: 8px; }
    .identity img { width: 56px; height: 42px; border-radius: 6px; object-fit: cover; border: 1px solid var(--border); }
    .eyebrow { color: var(--muted); font-size: .75rem; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; }
    h1 { margin: 0; font: 600 2.2rem/1.15 'Playfair Display', Georgia, serif; }
    h2 { margin: 32px 0 10px; font-size: 1.15rem; }
    .trail { margin-bottom: 20px; font-size: .9rem; }
    .trail ol { display: flex; flex-wrap: wrap; gap: 0 6px; margin: 0; padding: 0; list-style: none; }
    .trail li + li::before { content: '›'; content: '›' / ''; margin-right: 6px; color: var(--muted); }
    .trail a, .trail [aria-current] { display: inline-block; min-height: 24px; line-height: 24px; }
    .trail a { text-decoration: none; }
    .trail [aria-current] { color: var(--muted); }
    .cta { display: inline-flex; align-items: center; min-height: 48px; margin: 18px 0 8px; padding: 0 22px; border-radius: 999px; background: var(--cta); color: var(--cta-text); font-weight: 600; text-decoration: none; }
    .cta-alt { display: inline-flex; align-items: center; min-height: 48px; margin: 18px 0 8px 12px; font-weight: 600; }
    .lead { font-size: 1.05rem; }
    .muted, small { color: var(--muted); }
    .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1px; margin: 20px 0 0; overflow: hidden; border: 1px solid var(--border); border-radius: 14px; background: var(--border); }
    .facts div { padding: 12px 14px; background: var(--surface); }
    .facts dt { color: var(--muted); font-size: .78rem; }
    .facts dd { margin: 2px 0 0; font-weight: 600; }
    .note { padding: 14px 16px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); }
    .places { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; padding: 0; list-style: none; }
    .places li { overflow: hidden; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); }
    .places img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: var(--border); }
    .places div { padding: 10px 12px 12px; }
    .places strong { display: block; }
    .foods { padding-left: 18px; }
    .faq h3 { margin: 18px 0 4px; font-size: 1rem; }
    .faq p { margin: 0; color: var(--muted); }
    .price { margin-top: 28px; padding: 4px 18px 8px; border: 1px solid var(--border); border-radius: 16px; background: var(--surface); }
    .price h2 { margin-top: 16px; }
    .price__value { font-size: 1.8rem; }
    .partners { display: grid; gap: 8px; padding: 0; list-style: none; }
    .partners a { display: block; padding: 12px 14px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); text-decoration: none; font-weight: 600; }
    .list { columns: 2 180px; padding-left: 18px; }
    table.cost { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: .95rem; }
    table.cost th, table.cost td { padding: 8px 6px; border-bottom: 1px solid var(--border); text-align: left; vertical-align: top; }
    table.cost td.num, table.cost th.num { text-align: right; white-space: nowrap; }
    footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid var(--border); color: var(--muted); font-size: .85rem; }`;

const THEME_SCRIPT = `<script>
    try {
      var savedTheme = localStorage.getItem('traveling.theme');
      if (savedTheme === 'light' || savedTheme === 'dark') document.documentElement.dataset.theme = savedTheme;
    } catch (error) { /* armazenamento bloqueado */ }
  </script>`;

function head({ title, description, url, image, imageAlt, jsonLd }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(url)}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Vacationing">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:url" content="${escapeHtml(url)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:alt" content="${escapeHtml(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>
  ${THEME_SCRIPT}
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "bfcf66c2cb9f4a45ad35f88e629235c6"}'></script>
  ${DRIVE_SCRIPT_TAG}
  <style>${STYLE}
  </style>
</head>`;
}

// Trilha (Início › Países › País › Capital): o mesmo caminho vira BreadcrumbList
// no JSON-LD e a navegação visível no topo da página. O último item é a própria
// página, sem link.
function breadcrumbs(items) {
  const jsonLd = {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: item.url }))
  };
  const html = `<nav class="trail" aria-label="Trilha">
      <ol>
${items.map((item, i) => (i === items.length - 1
    ? `        <li><span aria-current="page">${escapeHtml(item.name)}</span></li>`
    : `        <li><a href="${escapeHtml(item.href)}">${escapeHtml(item.name)}</a></li>`)).join('\n')}
      </ol>
    </nav>`;
  return { jsonLd, html };
}

// Chamada principal: o planejador já com o destino escolhido (só a confirmação;
// nada é salvo até a pessoa confirmar). O globo fica como link secundário.
function planLinks(name, planHref, globeHref) {
  return `<a class="cta" href="${planHref}">Planejar viagem ${escapeHtml(toCountry(name))}</a>
    <a class="cta-alt" href="${globeHref}">Ver ${escapeHtml(name)} no globo 3D</a>`;
}

export function countryPage(country, summary, capitalPath = null) {
  const slug = countrySlug(country.namePt);
  const url = `${SITE_URL}${COUNTRY_PAGES_DIR}/${slug}/`;
  const globe = `../../${countryHash(country.alpha2)}`;
  const plan = `../../${planHash(country.alpha2)}`;
  const trail = breadcrumbs([
    { name: 'Início', url: SITE_URL, href: '../../' },
    { name: 'Países', url: `${SITE_URL}${COUNTRY_PAGES_DIR}/`, href: '../' },
    { name: country.namePt, url }
  ]);
  const visa = visaInfo(country);
  const landmarks = (country.landmarks ?? []).filter(item => httpsUrl(item.media?.url)).slice(0, 4);
  const cover = landmarks[0];
  const image = cover ? cover.media.url : `${SITE_URL}og-image.png`;
  const imageAlt = cover ? `${cover.name}, ${country.namePt}` : 'Globo 3D do Vacationing';
  const title = pageTitle(country);
  const description = pageDescription(country);
  const months = bestMonths(country);
  const foods = (Array.isArray(country.foods) ? country.foods : []).slice(0, 4);
  const flag = `https://flagcdn.com/w80/${country.alpha2.toLowerCase()}.png`;
  const summaryUrl = httpsUrl(summary?.url);
  const facts = [
    ['Capital', country.capital],
    ['Moeda', country.currency],
    ['Idioma', country.lang],
    ['Fuso horário', country.timezoneLabel],
    ['Tomada', country.voltage],
    ['Aeroporto principal', country.airport ? `${country.airport}${country.airportCity ? ` · ${country.airportCity}` : ''}` : null]
  ].filter(([, value]) => value);
  // Perguntas frequentes, respondidas com os mesmos dados da página.
  const sentence = text => (/[.!?]$/.test(text) ? text : `${text}.`);
  const faq = [
    [`${country.namePt}: brasileiro precisa de visto?`, visa.domestic
      ? 'Não. É destino nacional: basta documento de identidade válido.'
      : `${sentence(visa.detail)}${visa.verified ? ` Regra conferida em ${visa.verified} na fonte oficial.` : ''} Regras mudam: confirme antes de comprar a passagem.`],
    [`${country.namePt}: qual a melhor época para ir?`, country.bestTime ? `${sentence(plain(country.bestTime))}${months.length ? ` Meses mais indicados: ${months.join(', ')}.` : ''}` : ''],
    [`${country.namePt}: qual a moeda?`, country.currency ? sentence(plain(country.currency)) : ''],
    [`${country.namePt}: que tomada e voltagem usa?`, country.voltage ? sentence(plain(country.voltage)) : ''],
    [`${country.namePt}: qual o fuso horário?`, country.timezoneLabel ? sentence(plain(country.timezoneLabel)) : '']
  ].filter(([, answer]) => answer);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TouristDestination',
        name: country.namePt,
        description,
        url,
        image,
        containedInPlace: { '@type': 'Place', name: CONTINENT_LABELS[country.continent] ?? country.region }
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } }))
      },
      trail.jsonLd
    ]
  };

  return `${head({ title, description, url, image, imageAlt, jsonLd })}
<body>
  <main>
    ${trail.html}
    <div class="identity">
      <img src="${flag}" alt="" width="56" height="42">
      <div>
        <div class="eyebrow">${escapeHtml(CONTINENT_LABELS[country.continent] ?? country.region)}</div>
        <h1>${escapeHtml(country.namePt)}</h1>
      </div>
    </div>
    ${planLinks(country.namePt, plan, globe)}
    <p class="muted"><small>No Vacationing: planejador de viagem passo a passo, cidades, estados, voos e milhas no globo 3D.</small></p>
${summary?.text ? `
    <p class="lead">${escapeHtml(summary.text)}${summaryUrl ? ` <small><a href="${escapeHtml(summaryUrl)}" rel="noopener">Wikipédia</a> (CC BY-SA)</small>` : ''}</p>` : ''}

    <dl class="facts">
${facts.map(([label, value]) => `      <div><dt>${escapeHtml(label)}</dt><dd>${label === 'Capital' && capitalPath ? `<a href="${capitalPath}">${escapeHtml(value)}</a>` : escapeHtml(value)}</dd></div>`).join('\n')}
    </dl>

    <h2>Visto para brasileiros</h2>
    <p class="note">${escapeHtml(visa.detail)}${visa.domestic ? '' : `<br><small>${visa.source ? `Fonte oficial: <a href="${escapeHtml(visa.source)}" rel="noopener">${escapeHtml(new URL(visa.source).hostname)}</a>${visa.verified ? `, conferida em ${visa.verified}` : ''}. ` : ''}Regras mudam: confirme antes de comprar a passagem.</small>`}</p>
${country.passport && !visa.domestic ? `    <p><strong>Passaporte:</strong> ${escapeHtml(plain(country.passport))}</p>\n` : ''}${country.vaccines ? `    <p><strong>Saúde:</strong> ${escapeHtml(plain(country.vaccines))}</p>\n` : ''}
    <h2>Melhor época</h2>
    <p>${escapeHtml(plain(country.bestTime))}</p>
${months.length ? `    <p class="muted">Meses mais indicados: ${escapeHtml(months.join(', '))}.</p>\n` : ''}${landmarks.length ? `
    <h2>O que ver</h2>
    <ul class="places">
${landmarks.map(item => `      <li>
        <img src="${escapeHtml(item.media.url)}"${imgSrcset(item.media.url)} alt="${escapeHtml(item.name)}" loading="lazy" decoding="async">
        <div><strong>${escapeHtml(item.name)}</strong>${item.city ? `<small>${escapeHtml(item.city)}</small>` : ''}
          <br><small>Foto: ${httpsUrl(item.media.sourcePage) ? `<a href="${escapeHtml(item.media.sourcePage)}" rel="noopener">${escapeHtml(item.media.author ?? 'Wikimedia Commons')}</a>` : escapeHtml(item.media.author ?? 'Wikimedia Commons')}${item.media.license ? ` · ${escapeHtml(item.media.license)}` : ''}</small></div>
      </li>`).join('\n')}
    </ul>
` : ''}${foods.length ? `
    <h2>Para provar</h2>
    <ul class="foods">
${foods.map(food => `      <li><strong>${escapeHtml(food.name)}</strong>${food.desc ? `: ${escapeHtml(plain(food.desc))}` : ''}</li>`).join('\n')}
    </ul>
` : ''}
${country.airport && country.airport !== 'GRU' ? `    <section class="price" id="price" data-api="${PRICES_API}" data-airport="${escapeHtml(country.airport)}" hidden>
      <h2>Passagens: São Paulo → ${escapeHtml(country.namePt)}</h2>
      <p><span class="muted">a partir de</span> <strong class="price__value" data-price></strong></p>
      <p class="muted" data-when></p>
      <p><small data-seen></small></p>
      <p><a class="cta" href="${escapeHtml(tagPartnerUrl(PARTNERS.aviasales.home, `pais_${subIdPart(country.namePt)}`))}" rel="noopener sponsored">Ver esse preço no Aviasales ↗</a></p>
    </section>
    ${PRICE_SCRIPT}
` : ''}    <h2>Perguntas frequentes</h2>
    <div class="faq">
${faq.map(([question, answer]) => `      <h3>${escapeHtml(question)}</h3>
      <p>${escapeHtml(answer)}</p>`).join('\n')}
    </div>

    <h2>Planeje com parceiros</h2>
    <ul class="partners">
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.aviasales.home, `pais_${subIdPart(country.namePt)}`))}" rel="noopener sponsored">Comparar passagens no Aviasales ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(klookUrl(country.namePt), `pais_${subIdPart(country.namePt)}`))}" rel="noopener sponsored">Passeios ${escapeHtml(inCountry(country.namePt))} no Klook ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.tiqets.home, `pais_${subIdPart(country.namePt)}`))}" rel="noopener sponsored">Ingressos de museus e atrações no Tiqets ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.yesim.home, `pais_${subIdPart(country.namePt)}`))}" rel="noopener sponsored">Internet no destino: eSIM no Yesim ↗</a></li>
    </ul>
    <p class="muted"><small>Links de parceiro: o Vacationing pode receber comissão, sem custo extra para você. <a href="../../parceiros.html">Saiba mais</a></small></p>

    ${planLinks(country.namePt, plan, globe)}

    <footer>
      Informações editoriais do Vacationing, revisadas em fontes públicas; preços e regras mudam. Atualizado em ${PAGES_UPDATED.split('-').reverse().join('/')}.
      <br><a href="../">Todos os países</a> · <a href="../../cupons.html">Cupons</a> · <a href="../../parceiros.html">Parceiros</a> · <a href="../../privacidade.html">Privacidade</a>
    </footer>
  </main>
</body>
</html>
`;
}

export function indexPage(countries, capitals = [], others = []) {
  const url = `${SITE_URL}${COUNTRY_PAGES_DIR}/`;
  const title = 'Guias de viagem de 196 países para brasileiros | Vacationing';
  const description = 'Visto para brasileiros, melhor época, moeda e o que ver em 196 países. Escolha um destino e explore no globo 3D do Vacationing.';
  const byContinent = new Map();
  for (const country of countries) {
    const label = CONTINENT_LABELS[country.continent] ?? country.region;
    if (!byContinent.has(label)) byContinent.set(label, []);
    byContinent.get(label).push(country);
  }
  const groups = [...byContinent].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
  return `${head({ title, description, url, image: `${SITE_URL}og-image.png`, imageAlt: 'Globo 3D do Vacationing', jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url } })}
<body>
  <main>
    <a class="back" href="../">← Vacationing: explore o mundo</a>
    <h1>Guias de viagem</h1>
    <p class="lead">${escapeHtml(description)}</p>
    <a class="cta" href="../">Abrir o globo 3D</a>
${groups.map(([label, list]) => `
    <h2>${escapeHtml(label)}</h2>
    <ul class="list">
${list.sort((a, b) => a.namePt.localeCompare(b.namePt, 'pt-BR')).map(country => `      <li><a href="${countrySlug(country.namePt)}/">${escapeHtml(country.namePt)}</a></li>`).join('\n')}
    </ul>`).join('\n')}
${capitals.length ? `
    <h2>Guias de capitais</h2>
    <ul class="list">
${[...capitals].sort((a, b) => a.country.capital.localeCompare(b.country.capital, 'pt-BR')).map(({ country }) => `      <li><a href="../${capitalPagePath(country)}">${escapeHtml(country.capital)}</a> <small>${escapeHtml(country.namePt)}</small></li>`).join('\n')}
    </ul>
` : ''}${others.length ? `
    <h2>Guias de outras cidades</h2>
    <ul class="list">
${[...others].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map(({ country, name }) => `      <li><a href="../${cityPagePath(country, name)}">${escapeHtml(name)}</a> <small>${escapeHtml(country.namePt)}</small></li>`).join('\n')}
    </ul>
` : ''}
    <footer>
      Atualizado em ${PAGES_UPDATED.split('-').reverse().join('/')}. <a href="../cupons.html">Cupons</a> · <a href="../parceiros.html">Parceiros</a> · <a href="../privacidade.html">Privacidade</a>
    </footer>
  </main>
</body>
</html>
`;
}

// ---------- Páginas das capitais (cidades/<capital>-<país>/) ----------
// Só para capitais com pontos turísticos próprios no catálogo: sem conteúdo
// próprio, a página repetiria a do país.
// O critério (e o caminho) vem de js/country.slug.js, o mesmo que o site usa
// para compartilhar a capital.
export const capitalSlug = country => capitalPagePath(country).slice(CITY_PAGES_DIR.length + 1, -1);

function populationText(value) {
  if (!Number.isFinite(value) || value <= 0) return null;
  if (value >= 1_000_000) return `${String(Math.round(value / 100_000) / 10).replace('.', ',')} milhões de habitantes`;
  if (value >= 1000) return `${Math.round(value / 1000)} mil habitantes`;
  return `${value} habitantes`;
}

export function capitalPage(country, city, other = null) {
  const name = other?.name ?? country.capital;
  const url = `${SITE_URL}${other ? cityPagePath(country, name) : `${CITY_PAGES_DIR}/${capitalSlug(country)}/`}`;
  const countryPath = `../../${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/`;
  const cityRef = { country: country.alpha2, index: city.index };
  const globe = `../../${cityHash(cityRef)}`;
  const plan = `../../${planHash(country.alpha2, cityRef)}`;
  const trail = breadcrumbs([
    { name: 'Início', url: SITE_URL, href: '../../' },
    { name: 'Países', url: `${SITE_URL}${COUNTRY_PAGES_DIR}/`, href: `../../${COUNTRY_PAGES_DIR}/` },
    { name: country.namePt, url: `${SITE_URL}${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/`, href: countryPath },
    { name, url }
  ]);
  const landmarks = (other?.landmarks ?? capitalLandmarks(country)).filter(item => httpsUrl(item.media.url)).slice(0, 6);
  const visa = visaInfo(country);
  const months = bestMonths(country);
  const image = landmarks[0]?.media.url ?? `${SITE_URL}og-image.png`;
  const longTitle = name === country.namePt ? `O que fazer ${inCountry(name)}: pontos turísticos e dicas` : `O que fazer ${inCountry(name)}, ${country.namePt}: pontos turísticos e dicas`;
  const title = longTitle.length <= 65 ? longTitle : `O que fazer ${inCountry(name)}: pontos turísticos e dicas`;
  const span = monthSpans(country);
  const visaShort = VISA_SHORT[country.visaPolicyBR?.eligibility] ?? VISA_SHORT.unknown;
  const description = clip(`${name}: ${landmarks.slice(0, 3).map(item => item.name).join(', ')}. ${visaShort.charAt(0).toUpperCase()}${visaShort.slice(1)}${span ? `; melhor época: ${span}` : ''}. Planeje a viagem grátis no Vacationing.`, 158);
  const population = populationText(city.population);
  const sentence = text => (/[.!?]$/.test(text) ? text : `${text}.`);
  const facts = [
    ['País', country.namePt],
    ['População', population],
    ['Moeda', plain(country.currency)],
    ['Idioma', plain(country.lang)],
    ['Fuso horário', plain(country.timezoneLabel)],
    ['Aeroporto', !other && country.airport ? `${country.airport}${country.airportCity ? ` · ${country.airportCity}` : ''}` : null]
  ].filter(([, value]) => value);
  const faq = [
    [`O que ver ${inCountry(name)}?`, sentence(landmarks.map(item => item.name).join(', '))],
    [`${name}: brasileiro precisa de visto?`, visa.domestic
      ? 'Não. É destino nacional: basta documento de identidade válido.'
      : `${sentence(visa.detail)} Regras mudam: confirme na fonte oficial antes de comprar a passagem.`],
    [`${name}: qual a melhor época para ir?`, country.bestTime ? `${sentence(plain(country.bestTime))}${months.length ? ` Meses mais indicados: ${months.join(', ')}.` : ''}` : ''],
    [`${name}: qual a moeda?`, country.currency ? sentence(plain(country.currency)) : '']
  ].filter(([, answer]) => answer && answer !== '.');
  const place = { '@type': 'City', name, url, image, containedInPlace: { '@type': 'Country', name: country.namePt } };
  if (Number.isFinite(city.lat) && Number.isFinite(city.lng)) place.geo = { '@type': 'GeoCoordinates', latitude: city.lat, longitude: city.lng };
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      place,
      { '@type': 'FAQPage', mainEntity: faq.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
      trail.jsonLd
    ]
  };

  return `${head({ title, description, url, image, imageAlt: landmarks[0] ? `${landmarks[0].name}, ${name}` : name, jsonLd })}
<body>
  <main>
    ${trail.html}
    <div class="identity">
      <img src="https://flagcdn.com/w80/${country.alpha2.toLowerCase()}.png" alt="" width="56" height="42">
      <div>
        <div class="eyebrow">${other ? 'Cidade em' : 'Capital de'} ${escapeHtml(country.namePt)}</div>
        <h1>${escapeHtml(name)}</h1>
      </div>
    </div>
    ${planLinks(name, plan, globe)}

    <dl class="facts">
${facts.map(([label, value]) => `      <div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('\n')}
    </dl>

    <h2>O que ver ${escapeHtml(inCountry(name))}</h2>
    <ul class="places">
${landmarks.map(item => `      <li>
        <img src="${escapeHtml(item.media.url)}"${imgSrcset(item.media.url)} alt="${escapeHtml(item.name)}" loading="lazy" decoding="async">
        <div><strong>${escapeHtml(item.name)}</strong>
          <br><small>Foto: ${httpsUrl(item.media.sourcePage) ? `<a href="${escapeHtml(item.media.sourcePage)}" rel="noopener">${escapeHtml(item.media.author ?? 'Wikimedia Commons')}</a>` : escapeHtml(item.media.author ?? 'Wikimedia Commons')}${item.media.license ? ` · ${escapeHtml(item.media.license)}` : ''}</small></div>
      </li>`).join('\n')}
    </ul>

    <h2>Visto para brasileiros</h2>
    <p class="note">${escapeHtml(visa.detail)}${visa.domestic ? '' : `<br><small>${visa.source ? `Fonte oficial: <a href="${escapeHtml(visa.source)}" rel="noopener">${escapeHtml(new URL(visa.source).hostname)}</a>. ` : ''}Regras mudam: confirme antes de comprar a passagem.</small>`}</p>

    <h2>Melhor época</h2>
    <p>${escapeHtml(plain(country.bestTime))}</p>
${months.length ? `    <p class="muted">Meses mais indicados: ${escapeHtml(months.join(', '))}.</p>\n` : ''}
${!other && country.airport && country.airport !== 'GRU' ? `    <section class="price" id="price" data-api="${PRICES_API}" data-airport="${escapeHtml(country.airport)}" hidden>
      <h2>Passagens: São Paulo → ${escapeHtml(country.airportCity || name)}</h2>
      <p><span class="muted">a partir de</span> <strong class="price__value" data-price></strong></p>
      <p class="muted" data-when></p>
      <p><small data-seen></small></p>
      <p><a class="cta" href="${escapeHtml(tagPartnerUrl(PARTNERS.aviasales.home, `cidade_${subIdPart(name)}`))}" rel="noopener sponsored">Ver esse preço no Aviasales ↗</a></p>
    </section>
    ${PRICE_SCRIPT}
` : ''}    <h2>Perguntas frequentes</h2>
    <div class="faq">
${faq.map(([question, answer]) => `      <h3>${escapeHtml(question)}</h3>
      <p>${escapeHtml(answer)}</p>`).join('\n')}
    </div>

    <h2>Planeje com parceiros</h2>
    <ul class="partners">
      <li><a href="${escapeHtml(tagPartnerUrl(klookUrl(name), `cidade_${subIdPart(name)}`))}" rel="noopener sponsored">Passeios ${escapeHtml(inCountry(name))} no Klook ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.tiqets.home, `cidade_${subIdPart(name)}`))}" rel="noopener sponsored">Ingressos de museus e atrações no Tiqets ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.radicalstorage.home, `cidade_${subIdPart(name)}`))}" rel="noopener sponsored">Onde deixar a mala ${escapeHtml(inCountry(name))}: guarda-volumes no Radical Storage ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.aviasales.home, `cidade_${subIdPart(name)}`))}" rel="noopener sponsored">Comparar passagens no Aviasales ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.yesim.home, `cidade_${subIdPart(name)}`))}" rel="noopener sponsored">Internet no destino: eSIM no Yesim ↗</a></li>
    </ul>
    <p class="muted"><small>Links de parceiro: o Vacationing pode receber comissão, sem custo extra para você. <a href="../../parceiros.html">Saiba mais</a></small></p>

    ${planLinks(name, plan, globe)}

    <footer>
      Informações editoriais do Vacationing, revisadas em fontes públicas; preços e regras mudam. Atualizado em ${PAGES_UPDATED.split('-').reverse().join('/')}.
      <br><a href="${countryPath}">Guia ${escapeHtml(ofCountry(country.namePt))}</a> · <a href="../../${COUNTRY_PAGES_DIR}/">Todos os países</a> · <a href="../../cupons.html">Cupons</a> · <a href="../../parceiros.html">Parceiros</a> · <a href="../../privacidade.html">Privacidade</a>
    </footer>
  </main>
</body>
</html>
`;
}

// ---------- Seções extras dos guias: aeroporto → centro e roteiro ----------
// Só com dado existente: o traslado vem de js/planner/city.prices.js (item
// "airport", com fonte e data) e o roteiro distribui os pontos turísticos
// verificados (status "verified", com foto) do próprio guia. Sem dado, sem seção.
const moneyIn = (value, currency) => `${value.toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })} ${currency}`;
const moneyRange = (low, high, currency) => (low === high ? moneyIn(low, currency) : `${moneyIn(low, currency)} a ${moneyIn(high, currency)}`);
const checkedDate = iso => (/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '') ? iso.split('-').reverse().join('/') : /^\d{4}-\d{2}$/.test(iso ?? '') ? `${iso.slice(5)}/${iso.slice(0, 4)}` : null);

/** "Do aeroporto ao centro" para uma cidade com preços de fonte; '' sem item "airport" válido. */
export function airportSection(name, entry, rates) {
  const item = entry?.items?.airport;
  const url = httpsUrl(item?.url);
  if (!item || !url || !Number.isFinite(item.low) || !Number.isFinite(item.high) || !item.currency || !item.covers) return '';
  const low = convertToBRL(item.low, item.currency, rates);
  const high = convertToBRL(item.high, item.currency, rates);
  const date = checkedDate(item.checkedOn);
  const approx = low && high ? ` (cerca de ${brlRange(low.amountBRL, high.amountBRL)})` : '';
  const round = low && high ? `, ou cerca de ${brlRange(low.amountBRL * 2, high.amountBRL * 2)} na ida e volta` : '';
  return `    <h2>Do aeroporto ao centro ${escapeHtml(ofCountry(name))}</h2>
    <p>${escapeHtml(plain(item.covers).replace(/^./, letter => letter.toUpperCase()))}.</p>
    <p><strong>Por trecho, por pessoa:</strong> ${escapeHtml(moneyRange(item.low, item.high, item.currency))}${approx}${round}.</p>
    <p class="muted"><small>${item.kind === 'official' ? 'Fonte oficial' : 'Fonte'}: <a href="${escapeHtml(url)}" rel="noopener">${escapeHtml(plain(item.label) || new URL(url).hostname)}</a>${item.kind === 'estimate' ? ' (estimativa, fonte não oficial)' : ''}${date ? `, conferida em ${date}` : ''}. Tarifas mudam; o valor em reais é aproximado, com o câmbio do Banco Central usado nas páginas de custo.</small></p>

`;
}

/** Pontos verificados (status "verified", com foto https), sem repetir nome. */
function verifiedLandmarks(list) {
  const seen = new Set();
  return (list ?? []).filter(item => item.status === 'verified' && httpsUrl(item.media?.url) && !seen.has(plainName(item.name)) && seen.add(plainName(item.name)));
}

/** Divide `items` em `days` dias seguidos, o mais parelho possível. */
function splitDays(items, days) {
  const base = Math.floor(items.length / days);
  const extra = items.length % days;
  let start = 0;
  return Array.from({ length: days }, (_, day) => {
    const size = base + (day < extra ? 1 : 0);
    const part = items.slice(start, start + size);
    start += size;
    return part;
  });
}

/** Roteiros de 3 dias (3+ pontos) e 5 dias (10+), 1 a 3 pontos por dia; null com menos de 3. */
export function itineraryPlans(landmarks) {
  const list = verifiedLandmarks(landmarks);
  // Pontos da mesma cidade ficam juntos (ordem de aparição), para o dia não cruzar o país à toa.
  const order = [...new Set(list.map(item => item.city ?? ''))];
  const sorted = [...list].sort((a, b) => order.indexOf(a.city ?? '') - order.indexOf(b.city ?? ''));
  if (sorted.length < 3) return null;
  const plans = [{ days: 3, parts: splitDays(sorted.slice(0, 9), 3) }];
  if (sorted.length >= 10) plans.push({ days: 5, parts: splitDays(sorted.slice(0, 15), 5) });
  return plans;
}

/** "Sugestão de roteiro" com os pontos verificados do guia; '' com menos de 3. */
export function itinerarySection(name, landmarks, { showCity = false } = {}) {
  const plans = itineraryPlans(landmarks);
  if (!plans) return '';
  const label = item => `${escapeHtml(item.name)}${showCity && item.city ? ` <small>(${escapeHtml(item.city)})</small>` : ''}`;
  return `    <h2>Sugestão de roteiro ${escapeHtml(toCountry(name))}</h2>
    <p class="note">Ponto de partida montado só com as atrações verificadas do Vacationing, sem horários nem tempo de deslocamento. Ajuste ao seu ritmo e confira funcionamento e ingressos antes de ir.${showCity && new Set(plans[0].parts.flat().map(item => item.city)).size > 1 ? ' Os pontos ficam em cidades diferentes: considere o tempo de deslocamento entre elas.' : ''}</p>
${plans.map(plan => `    <h3>Roteiro de ${plan.days} dias</h3>
    <ol class="foods">
${plan.parts.map((part, index) => `      <li><strong>Dia ${index + 1}:</strong> ${part.map(label).join(', ')}.</li>`).join('\n')}
    </ol>
`).join('')}
`;
}

// ---------- "Para onde viajar em <mês>" (quando-ir/<mês>/) ----------
// Uma página por mês com os países em que o mês é um dos melhores (months[i] === 2
// nos dados dos guias: clima e temporada), por continente, com a regra de visto.
export const WHEN_PAGES_DIR = 'quando-ir';
const MONTH_FULL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const WHEN_MONTHS = Object.freeze(MONTH_FULL.map(name => ({ name, slug: name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') })));

/** Países em que o mês (0–11) é um dos melhores, em ordem alfabética. */
export function bestIn(countries, index) {
  return countries.filter(country => Array.isArray(country.months) && country.months[index] === 2)
    .sort((a, b) => a.namePt.localeCompare(b.namePt, 'pt-BR'));
}

export function whenPage(index, countries) {
  const month = WHEN_MONTHS[index];
  const list = bestIn(countries, index);
  const url = `${SITE_URL}${WHEN_PAGES_DIR}/${month.slug}/`;
  const title = `Para onde viajar em ${month.name}: destinos na melhor época`;
  const description = clip(`${list.length} destinos em que ${month.name} está entre os melhores meses para viajar, por continente, com a regra de visto para brasileiros de cada um.`, 158);
  const trail = breadcrumbs([
    { name: 'Início', url: SITE_URL, href: '../../' },
    { name: 'Países', url: `${SITE_URL}${COUNTRY_PAGES_DIR}/`, href: `../../${COUNTRY_PAGES_DIR}/` },
    { name: `Para onde viajar em ${month.name}`, url }
  ]);
  const byContinent = new Map();
  for (const country of list) {
    const label = CONTINENT_LABELS[country.continent] ?? country.region;
    if (!byContinent.has(label)) byContinent.set(label, []);
    byContinent.get(label).push(country);
  }
  const continents = [...byContinent].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ItemList', name: `Para onde viajar em ${month.name}`, numberOfItems: list.length, itemListElement: list.map((country, position) => ({ '@type': 'ListItem', position: position + 1, name: country.namePt, url: `${SITE_URL}${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/` })) },
    trail.jsonLd
  ] };
  return `${head({ title, description, url, image: `${SITE_URL}og-image.png`, imageAlt: `Para onde viajar em ${month.name}`, jsonLd })}
<body>
  <main>
    ${trail.html}
    <h1>Para onde viajar em ${escapeHtml(month.name)}</h1>
    <p class="lead">Em ${list.length} países, ${escapeHtml(month.name)} está entre os melhores meses para a viagem, segundo os guias do Vacationing (clima e temporada). Ao lado de cada destino, a regra de entrada para brasileiros.</p>
    <nav aria-label="Meses"><p class="muted">${WHEN_MONTHS.map((other, position) => (position === index ? `<strong aria-current="page">${MONTHS[position]}</strong>` : `<a href="../${other.slug}/">${MONTHS[position]}</a>`)).join(' · ')}</p></nav>
${continents.map(([label, items]) => `
    <h2>${escapeHtml(label)} <small class="muted">(${items.length})</small></h2>
    <ul class="list">
${items.map(country => `      <li><a href="../../${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/">${escapeHtml(country.namePt)}</a> <small>${escapeHtml(VISA_SHORT[country.visaPolicyBR?.eligibility] ?? VISA_SHORT.unknown)}</small></li>`).join('\n')}
    </ul>`).join('\n')}

    <p class="note">A melhor época de cada guia considera clima e temporada. Feriados, eventos e preços mudam a cada ano: confira o guia do destino antes de decidir.</p>
    <a class="cta" href="../../">Explorar destinos no globo 3D</a>

    <footer>
      Lista gerada a partir da melhor época dos guias do Vacationing. Atualizado em ${PAGES_UPDATED.split('-').reverse().join('/')}.
      <br><a href="../../${COUNTRY_PAGES_DIR}/">Todos os países</a> · <a href="../../${VISA_PAGES_DIR}/sem-visto/">Países sem visto</a> · <a href="../../cupons.html">Cupons</a> · <a href="../../parceiros.html">Parceiros</a> · <a href="../../sobre.html">Sobre</a> · <a href="../../privacidade.html">Privacidade</a>
    </footer>
  </main>
</body>
</html>
`;
}

// ---------- Países por regra de entrada (vistos/<regra>/) ----------
// Uma página por regra (sem visto, visto eletrônico...), com os países
// agrupados por continente e o link para o guia de cada um, onde fica a fonte
// oficial. A regra vem de visaPolicyBR.eligibility, a mesma dos guias.
export const VISA_PAGES_DIR = 'vistos';
export const VISA_PAGES = Object.freeze([
  { kind: 'visa-free', slug: 'sem-visto', title: 'Países sem visto para brasileiros', h1: 'Países que não exigem visto de brasileiros', link: 'Todos os países sem visto para brasileiros', intro: count => `${count} países recebem turistas brasileiros sem visto. Em muitos basta o passaporte válido; alguns pedem passagem de volta, seguro de viagem ou comprovante de hospedagem.` },
  { kind: 'evisa', slug: 'visto-eletronico', title: 'Países com visto eletrônico para brasileiros', h1: 'Países com visto eletrônico (e-Visa) para brasileiros', link: 'Todos os países com visto eletrônico para brasileiros', intro: count => `${count} países pedem que o brasileiro solicite o visto pela internet antes de embarcar.` },
  { kind: 'visa-on-arrival', slug: 'visto-na-chegada', title: 'Países com visto na chegada para brasileiros', h1: 'Países que dão visto na chegada a brasileiros', link: 'Todos os países com visto na chegada para brasileiros', intro: count => `${count} países emitem o visto do brasileiro no aeroporto ou na fronteira, na chegada.` },
  { kind: 'authorization', slug: 'autorizacao-eletronica', title: 'Países com autorização eletrônica para brasileiros', h1: 'Países que pedem autorização eletrônica a brasileiros', link: 'Todos os países com autorização eletrônica para brasileiros', intro: count => `${count} países não exigem visto do brasileiro, mas pedem uma autorização eletrônica de viagem antes do embarque.` },
  { kind: 'visa-required', slug: 'exigem-visto', title: 'Países que exigem visto de brasileiros', h1: 'Países que exigem visto de brasileiros', link: 'Todos os países que exigem visto de brasileiros', intro: count => `${count} países exigem do brasileiro um visto emitido antes da viagem, em geral pelo consulado ou pela embaixada.` }
]);

/** Países de cada regra: Map(kind → países em ordem alfabética). */
export function countriesByVisa(countries) {
  const groups = new Map(VISA_PAGES.map(page => [page.kind, []]));
  for (const country of countries) groups.get(country.visaPolicyBR?.eligibility)?.push(country);
  for (const list of groups.values()) list.sort((a, b) => a.namePt.localeCompare(b.namePt, 'pt-BR'));
  return groups;
}

export function visaListPage(page, groups) {
  const list = groups.get(page.kind) ?? [];
  const url = `${SITE_URL}${VISA_PAGES_DIR}/${page.slug}/`;
  const title = `${page.title}: lista por continente`;
  const description = clip(`Lista dos ${list.length} ${page.title.charAt(0).toLowerCase()}${page.title.slice(1)}, por continente, com o tempo de permanência e o guia de cada destino. Regras conferidas em fontes oficiais.`, 158);
  const trail = breadcrumbs([
    { name: 'Início', url: SITE_URL, href: '../../' },
    { name: 'Países', url: `${SITE_URL}${COUNTRY_PAGES_DIR}/`, href: `../../${COUNTRY_PAGES_DIR}/` },
    { name: page.title, url }
  ]);
  const byContinent = new Map();
  for (const country of list) {
    const label = CONTINENT_LABELS[country.continent] ?? country.region;
    if (!byContinent.has(label)) byContinent.set(label, []);
    byContinent.get(label).push(country);
  }
  const continents = [...byContinent].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ItemList', name: page.h1, numberOfItems: list.length, itemListElement: list.map((country, index) => ({ '@type': 'ListItem', position: index + 1, name: country.namePt, url: `${SITE_URL}${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/` })) },
    trail.jsonLd
  ] };
  const others = VISA_PAGES.filter(other => other !== page && (groups.get(other.kind) ?? []).length);
  return `${head({ title, description, url, image: `${SITE_URL}og-image.png`, imageAlt: page.h1, jsonLd })}
<body>
  <main>
    ${trail.html}
    <h1>${escapeHtml(page.h1)}</h1>
    <p class="lead">${escapeHtml(page.intro(list.length))}</p>
    <p class="note">Regras mudam. Cada guia mostra a fonte oficial e a data em que a regra foi conferida: confira antes de comprar a passagem.</p>
${continents.map(([label, items]) => `
    <h2>${escapeHtml(label)} <small class="muted">(${items.length})</small></h2>
    <ul class="list">
${items.map(country => { const days = stayDays(country); return `      <li><a href="../../${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/">${escapeHtml(country.namePt)}</a>${days ? ` <small>até ${days} dias</small>` : ''}</li>`; }).join('\n')}
    </ul>`).join('\n')}

    <h2>Outras regras de entrada</h2>
    <ul class="partners">
${others.map(other => `      <li><a href="../${other.slug}/">${escapeHtml(other.title)}</a> <small>(${(groups.get(other.kind) ?? []).length})</small></li>`).join('\n')}
    </ul>

    <a class="cta" href="../../">Explorar destinos no globo 3D</a>

    <footer>
      Lista gerada a partir das regras de entrada dos guias do Vacationing, revisadas em fontes oficiais. Atualizado em ${PAGES_UPDATED.split('-').reverse().join('/')}.
      <br><a href="../../${COUNTRY_PAGES_DIR}/">Todos os países</a> · <a href="../../cupons.html">Cupons</a> · <a href="../../parceiros.html">Parceiros</a> · <a href="../../sobre.html">Sobre</a> · <a href="../../privacidade.html">Privacidade</a>
    </footer>
  </main>
</body>
</html>
`;
}

// ---------- "Quanto custa viajar para <cidade>" (quanto-custa/<cidade>/) ----------
// Só para cidades com preços de fonte (js/planner/city.prices.js): as contas são
// as mesmas do planejador (localCostRange), para 7 dias, com o câmbio do BCB de
// data/fx-snapshot.json. Sem página por mês: o mês muda só a passagem, e a
// passagem fica com o preço real do parceiro (link) em vez de estimativa.
export const COST_PAGES_DIR = 'quanto-custa';
const plainName = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const costSlug = name => subIdPart(name).replaceAll('_', '-');
const brl = value => `R$ ${Math.round(value / 10) * 10 >= 1000 ? (Math.round(value / 10) * 10).toLocaleString('pt-BR') : Math.round(value).toLocaleString('pt-BR')}`;
const brlRange = (low, high) => (Math.round(low) === Math.round(high) ? brl(low) : `${brl(low)} a ${brl(high)}`);
const COST_LABELS = { lodging: 'Hospedagem', food: 'Alimentação', transport: 'Transporte na cidade', activities: 'Passeios' };
const PERIOD = { start: '2027-03-08', end: '2027-03-14' }; // 7 dias; o mês não muda os gastos na cidade.

/** Cidades com página de custo: [{ country, city: { index, name }, entry, slug }]. */
export async function costCities() {
  const list = [];
  for (const [key, entry] of Object.entries(CITY_PRICES)) {
    const [countryKey, cityKey] = key.split(':');
    const country = COUNTRIES[countryKey];
    if (!country?.alpha2) continue;
    let admin;
    try { admin = JSON.parse(await readFile(new URL(`data/admin/${country.alpha2}.json`, ROOT), 'utf8')); } catch { continue; }
    const index = (admin.cities ?? []).findIndex(row => plainName(displayCityName(country.alpha2, row[4], row[0])) === cityKey);
    if (index < 0) continue;
    const row = admin.cities[index];
    list.push({ country, countryKey, city: { index, name: displayCityName(country.alpha2, row[4], row[0]), lat: row[1], lng: row[2] }, entry, slug: costSlug(entry.city) });
  }
  return list.sort((a, b) => a.entry.city.localeCompare(b.entry.city, 'pt-BR'));
}

export function costPage({ country, countryKey, city, entry, slug }, rates, fxDate, guidePath = null) {
  const name = entry.city;
  const url = `${SITE_URL}${COST_PAGES_DIR}/${slug}/`;
  const cityRef = { country: country.alpha2, index: city.index };
  const plan = `../../${planHash(country.alpha2, cityRef)}`;
  const tripFor = travelers => createTrip({ countryKey, city: { id: `${country.alpha2}-${city.index}`, name: city.name, lat: city.lat, lng: city.lng }, startDate: PERIOD.start, endDate: PERIOD.end, travelers, now: new Date('2026-12-06T12:00:00Z') });
  const one = localCostRange(DESTINATION_PROFILES, tripFor(1), rates);
  const two = localCostRange(DESTINATION_PROFILES, tripFor(2), rates);
  if (!one || !two) return null;
  // Sem perfil de custo da própria cidade (ex.: Orlando cairia no de Nova York), a
  // estimativa de hospedagem seria de outro lugar: sem página até existir o perfil.
  if (!plainName(one.region).includes(plainName(name))) return null;
  const keys = ['lodging', 'food', 'transport', 'activities'];
  const total = (range, edge) => keys.reduce((sum, key) => sum + range.parts[key][edge], 0);
  const soloLow = total(one, 'low'), soloHigh = total(one, 'high');
  const pairLow = total(two, 'low'), pairHigh = total(two, 'high');
  const sourced = keys.filter(key => one.parts[key].basis === 'sourced');
  const sources = [];
  for (const key of sourced) for (const source of one.parts[key].sources ?? []) if (!sources.some(item => item.url === source.url)) sources.push({ ...source, part: COST_LABELS[key] });
  const tag = `custo_${subIdPart(name)}`;
  const trail = breadcrumbs([
    { name: 'Início', url: SITE_URL, href: '../../' },
    { name: 'Países', url: `${SITE_URL}${COUNTRY_PAGES_DIR}/`, href: `../../${COUNTRY_PAGES_DIR}/` },
    { name: country.namePt, url: `${SITE_URL}${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/`, href: `../../${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/` },
    { name: `Quanto custa: ${name}`, url }
  ]);
  const title = `Quanto custa viajar ${toCountry(name)}: gastos de 7 dias`;
  const description = clip(`Gastos de 7 dias ${inCountry(name)} sem passagem: ${brlRange(soloLow, soloHigh)} para 1 pessoa e ${brlRange(pairLow, pairHigh)} para 2. ${sourced.map(key => COST_LABELS[key].toLowerCase()).join(', ')} com fonte e data.`, 158);
  const faq = [
    [`Quanto custa uma semana ${inCountry(name)}?`, `Sem passagem, de ${brlRange(soloLow, soloHigh)} para uma pessoa e de ${brlRange(pairLow, pairHigh)} para duas, em hospedagem simples, com câmbio do Banco Central de ${fxDate.split('-').reverse().join('/')}.`],
    [`Quanto custa comer ${inCountry(name)}?`, one.parts.food.basis === 'sourced' ? `Cerca de ${brlRange(one.parts.food.low / 7, one.parts.food.high / 7)} por pessoa por dia, com 2 refeições em restaurante simples e um café da manhã.` : ''],
    [`Quanto custa o transporte ${inCountry(name)}?`, one.parts.transport.basis === 'sourced' ? `Cerca de ${brlRange(one.parts.transport.low / 7, one.parts.transport.high / 7)} por pessoa por dia, com 4 viagens de transporte público.` : '']
  ].filter(([, answer]) => answer);
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: title, description, url, dateModified: '2026-12-06' },
    { '@type': 'FAQPage', mainEntity: faq.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
    trail.jsonLd
  ] };
  const row = key => `      <tr><th scope="row">${COST_LABELS[key]}</th><td class="num">${brlRange(one.parts[key].low, one.parts[key].high)}</td><td class="num">${brlRange(two.parts[key].low, two.parts[key].high)}</td><td>${one.parts[key].basis === 'sourced' ? 'com fonte' : 'estimativa'}</td></tr>`;
  const date = value => String(value).split('-').reverse().join('/');
  return `${head({ title, description, url, image: `${SITE_URL}og-image.png`, imageAlt: `Quanto custa viajar ${toCountry(name)}`, jsonLd })}
<body>
  <main>
    ${trail.html}
    <div class="identity">
      <img src="https://flagcdn.com/w80/${country.alpha2.toLowerCase()}.png" alt="" width="56" height="42">
      <div>
        <div class="eyebrow">${escapeHtml(country.namePt)} · custo da viagem</div>
        <h1>Quanto custa viajar ${escapeHtml(toCountry(name))}</h1>
      </div>
    </div>
    <p class="lead">Uma semana ${escapeHtml(inCountry(name))}, sem a passagem, sai de <strong>${brlRange(soloLow, soloHigh)}</strong> para uma pessoa e de <strong>${brlRange(pairLow, pairHigh)}</strong> para duas (um quarto de casal).</p>
    <a class="cta" href="${plan}">Calcular a minha viagem ${escapeHtml(toCountry(name))}</a>

    <h2>Gastos de 7 dias na cidade</h2>
    <table class="cost">
      <thead><tr><th scope="col">Categoria</th><th scope="col" class="num">1 pessoa</th><th scope="col" class="num">2 pessoas</th><th scope="col">Base</th></tr></thead>
      <tbody>
${keys.map(row).join('\n')}
      <tr><th scope="row">Total</th><td class="num"><strong>${brlRange(soloLow, soloHigh)}</strong></td><td class="num"><strong>${brlRange(pairLow, pairHigh)}</strong></td><td></td></tr>
      </tbody>
    </table>
    <p class="muted"><small>Hospedagem simples (quarto privativo), 2 refeições e meia por dia, 4 viagens de transporte público por dia e 1 passeio pago por dia. Valores em reais com o câmbio do Banco Central de ${date(fxDate)}. "Estimativa" é a faixa editorial do Vacationing para a região; "com fonte" usa os preços abaixo.</small></p>

    <h2>Passagem</h2>
    <p>O preço da passagem muda muito com a data e a cidade de saída. Veja o valor real para as suas datas:</p>
    <p><a href="${escapeHtml(tagPartnerUrl(PARTNERS.aviasales.home, tag))}" rel="noopener sponsored">Comparar passagens ${escapeHtml(toCountry(name))} no Aviasales ↗</a></p>

${sources.length ? `    <h2>De onde vêm os preços</h2>
    <ul class="partners">
${sources.map(source => `      <li>${escapeHtml(source.part)}: <a href="${escapeHtml(source.url)}" rel="noopener">${escapeHtml(source.label)}</a> <small class="muted">(${source.kind === 'survey' ? 'levantamento de' : 'conferido em'} ${date(source.checkedOn)})</small></li>`).join('\n')}
    </ul>
` : ''}
    <h2>Perguntas frequentes</h2>
    <div class="faq">
${faq.map(([question, answer]) => `      <h3>${escapeHtml(question)}</h3>
      <p>${escapeHtml(answer)}</p>`).join('\n')}
    </div>

    <h2>Economize na viagem</h2>
    <ul class="partners">
      <li><a href="${escapeHtml(tagPartnerUrl(klookUrl(name), tag))}" rel="noopener sponsored">Passeios ${escapeHtml(inCountry(name))} no Klook ↗</a></li>
      <li><a href="${escapeHtml(tagPartnerUrl(PARTNERS.yesim.home, tag))}" rel="noopener sponsored">Internet no destino: eSIM no Yesim ↗</a></li>
    </ul>
    <p class="muted"><small>Links de parceiro: o Vacationing pode receber comissão, sem custo extra para você. <a href="../../parceiros.html">Saiba mais</a></small></p>

    <a class="cta" href="${plan}">Calcular a minha viagem ${escapeHtml(toCountry(name))}</a>

    <footer>
      Preços mudam: confira as datas de cada fonte. Atualizado em 06/12/2026.
      <br>${guidePath ? `<a href="${guidePath}">Guia ${escapeHtml(ofCountry(name))}</a> · ` : ''}<a href="../../${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/">Guia ${escapeHtml(ofCountry(country.namePt))}</a> · <a href="../../${COUNTRY_PAGES_DIR}/">Todos os países</a> · <a href="../../cupons.html">Cupons</a> · <a href="../../parceiros.html">Parceiros</a> · <a href="../../privacidade.html">Privacidade</a>
    </footer>
  </main>
</body>
</html>
`;
}

/** Capitais com página: [{ country, city }], com a linha da capital (rank 0) em data/admin. */
export async function capitalsWithPages(countries) {
  const list = [];
  for (const country of countries) {
    if (!capitalPagePath(country)) continue;
    let admin;
    try { admin = JSON.parse(await readFile(new URL(`data/admin/${country.alpha2}.json`, ROOT), 'utf8')); } catch { continue; }
    const index = (admin.cities ?? []).findIndex(row => row[4] === 0);
    if (index < 0) continue;
    const [, lat, lng, population] = admin.cities[index];
    list.push({ country, city: { index, lat, lng, population } });
  }
  return list;
}

/**
 * Cidades não capitais com página: [{ country, city, name, landmarks }]. Exige ao menos
 * MIN_CITY_LANDMARKS pontos turísticos com foto (otherCities) e a cidade em data/admin,
 * achada pelo nome (como costCities), para o botão Planejar levar o índice.
 */
// Nome em português do ponto turístico → nome do GeoNames em data/admin (que vem em inglês).
const GEONAMES_ALIAS = Object.freeze({ 'florenca': 'florence', 'veneza': 'venice', 'milao': 'milan', 'sevilha': 'sevilla', 'edimburgo': 'edinburgh', 'munique': 'munich', 'nova york': 'new york city', 'nova iorque': 'new york city', 'cusco': 'cuzco', 'bariloche': 'san carlos de bariloche' });

export async function otherCitiesWithPages(countries) {
  const list = [];
  for (const country of countries) {
    const groups = otherCities(country);
    if (!groups.length) continue;
    let admin;
    try { admin = JSON.parse(await readFile(new URL(`data/admin/${country.alpha2}.json`, ROOT), 'utf8')); } catch { continue; }
    for (const { name, landmarks } of groups) {
      const index = (admin.cities ?? []).findIndex(row => [displayCityName(country.alpha2, row[4], row[0]), row[0]].some(label => [plainName(name), GEONAMES_ALIAS[plainName(name)]].includes(plainName(label))));
      if (index < 0) continue;
      const [, lat, lng, population] = admin.cities[index];
      list.push({ country, city: { index, lat, lng, population }, name, landmarks });
    }
  }
  return list;
}

/**
 * 404.html (o GitHub Pages serve para qualquer endereço inexistente): sugere o
 * guia de nome mais parecido com o fim do endereço ("paises/portugall" →
 * Portugal). Links absolutos, porque a página aparece em qualquer caminho.
 */
export function notFoundPage(countries, capitals = [], others = []) {
  const pages = [
    ...countries.map(country => [`${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/`, country.namePt]),
    ...capitals.map(({ country }) => [capitalPagePath(country), `${country.capital} (${country.namePt})`]),
    ...others.map(({ country, name }) => [cityPagePath(country, name), `${name} (${country.namePt})`])
  ];
  const title = 'Página não encontrada | Vacationing';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="robots" content="noindex">
  ${THEME_SCRIPT}
  <style>${STYLE}
    .suggest { display: grid; gap: 8px; padding: 0; list-style: none; }
    .suggest a { display: block; padding: 12px 14px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <main>
    <a class="back" href="${SITE_URL}">← Vacationing: explore o mundo</a>
    <h1>Página não encontrada</h1>
    <p class="lead">Esse endereço não existe (ou mudou de lugar).</p>
    <div id="suggest" hidden>
      <h2>Você quis dizer…</h2>
      <ul class="suggest"></ul>
    </div>
    <a class="cta" href="${SITE_URL}">Abrir o globo 3D</a>
    <h2>Links úteis</h2>
    <ul class="suggest">
      <li><a href="${SITE_URL}${COUNTRY_PAGES_DIR}/">Guias de todos os países</a></li>
      <li><a href="${SITE_URL}${VISA_PAGES_DIR}/sem-visto/">Países sem visto para brasileiros</a></li>
    </ul>
    <p>Para onde viajar em: ${WHEN_MONTHS.map(month => `<a href="${SITE_URL}${WHEN_PAGES_DIR}/${month.slug}/">${month.name}</a>`).join(' · ')}.</p>
  </main>
  <script>
    (function () {
      var site = ${JSON.stringify(SITE_URL)};
      var pages = ${JSON.stringify(pages).replaceAll('<', '\\u003c')};
      var slug = function (text) {
        return String(text || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      };
      var distance = function (a, b) {
        var row = [];
        for (var j = 0; j <= b.length; j++) row[j] = j;
        for (var i = 1; i <= a.length; i++) {
          var previous = row[0];
          row[0] = i;
          for (var k = 1; k <= b.length; k++) {
            var current = row[k];
            row[k] = Math.min(row[k] + 1, row[k - 1] + 1, previous + (a[i - 1] === b[k - 1] ? 0 : 1));
            previous = current;
          }
        }
        return row[b.length];
      };
      var path = location.pathname;
      try { path = decodeURIComponent(path); } catch (error) { /* endereço malformado */ }
      var parts = path.split('/').filter(Boolean);
      if (!parts.length) return;
      var wanted = slug(parts[parts.length - 1] === 'index.html' ? parts[parts.length - 2] : parts[parts.length - 1]);
      if (wanted.length < 3) return;
      var scored = pages.map(function (page) {
        var name = page[0].split('/')[1];
        var score = name.indexOf(wanted) === 0 || wanted.indexOf(name) === 0 ? 0 : distance(wanted, name) / Math.max(wanted.length, name.length);
        return [score, page];
      }).filter(function (item) { return item[0] <= 0.4; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3);
      if (!scored.length) return;
      var list = document.querySelector('#suggest ul');
      scored.forEach(function (item) {
        var link = document.createElement('a');
        link.href = site + item[1][0];
        link.textContent = item[1][1];
        var li = document.createElement('li');
        li.appendChild(link);
        list.appendChild(li);
      });
      document.getElementById('suggest').hidden = false;
    })();
  </script>
</body>
</html>
`;
}

export function sitemap(countries, capitals = [], costs = [], visas = [], months = [], others = []) {
  const entry = (path, changefreq, priority) => `  <url><loc>${SITE_URL}${path}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[
    entry('', 'weekly', '1.0'),
    entry(`${COUNTRY_PAGES_DIR}/`, 'monthly', '0.8'),
    ...countries.map(country => entry(`${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/`, 'monthly', '0.7')),
    ...capitals.map(({ country }) => entry(`${CITY_PAGES_DIR}/${capitalSlug(country)}/`, 'monthly', '0.6')),
    ...others.map(({ country, name }) => entry(cityPagePath(country, name), 'monthly', '0.6')),
    ...costs.map(slug => entry(`${COST_PAGES_DIR}/${slug}/`, 'monthly', '0.7')),
    ...visas.map(slug => entry(`${VISA_PAGES_DIR}/${slug}/`, 'monthly', '0.7')),
    ...months.map(slug => entry(`${WHEN_PAGES_DIR}/${slug}/`, 'monthly', '0.6')),
    entry('cupons.html', 'weekly', '0.6'),
    entry('parceiros.html', 'monthly', '0.3'),
    entry('sobre.html', 'monthly', '0.4'),
    entry('privacidade.html', 'monthly', '0.3')
  ].join('\n')}
</urlset>
`;
}

/** Todos os arquivos gerados: { caminho relativo à raiz: conteúdo }. */
export async function buildAll() {
  const summaries = JSON.parse(await readFile(new URL('data/summaries.pt.json', ROOT), 'utf8'));
  const countries = Object.values(COUNTRIES).filter(country => country.alpha2 && country.namePt)
    .sort((a, b) => a.namePt.localeCompare(b.namePt, 'pt-BR'));
  const capitals = await capitalsWithPages(countries);
  const others = await otherCitiesWithPages(countries);
  const capitalPaths = new Map(capitals.map(({ country }) => [country.alpha2, `../../${CITY_PAGES_DIR}/${capitalSlug(country)}/`]));
  const visaGroups = countriesByVisa(countries);
  const visaPages = VISA_PAGES.filter(page => (visaGroups.get(page.kind) ?? []).length);
  const fx = JSON.parse(await readFile(new URL('data/fx-snapshot.json', ROOT), 'utf8'));
  const rates = rateTable({ snapshot: fx });
  const costs = [];
  const costFiles = {};
  for (const item of await costCities()) {
    const capital = capitals.find(({ country, city }) => country.alpha2 === item.country.alpha2 && city.index === item.city.index);
    const html = costPage(item, rates, fx.date, capital ? `../../${CITY_PAGES_DIR}/${capitalSlug(capital.country)}/` : null);
    if (!html) continue;
    costs.push(item.slug);
    costFiles[`${COST_PAGES_DIR}/${item.slug}/index.html`] = html;
  }
  const files = { [`${COUNTRY_PAGES_DIR}/index.html`]: indexPage(countries, capitals, others), 'sitemap.xml': sitemap(countries, capitals, costs, visaPages.map(page => page.slug), WHEN_MONTHS.map(month => month.slug), others), '404.html': notFoundPage(countries, capitals, others), ...costFiles,
    ...Object.fromEntries(visaPages.map(page => [`${VISA_PAGES_DIR}/${page.slug}/index.html`, visaListPage(page, visaGroups)])),
    ...Object.fromEntries(WHEN_MONTHS.map((month, index) => [`${WHEN_PAGES_DIR}/${month.slug}/index.html`, whenPage(index, countries)])) };
  for (const country of countries) {
    files[`${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/index.html`] = countryPage(country, summaries.countries?.[country.alpha2], capitalPaths.get(country.alpha2));
  }
  for (const { country, city } of capitals) files[`${CITY_PAGES_DIR}/${capitalSlug(country)}/index.html`] = capitalPage(country, city);
  for (const item of others) files[`${cityPagePath(item.country, item.name)}index.html`] = capitalPage(item.country, item.city, item);
  // Guia do país: link para as outras cidades com página.
  for (const country of countries) {
    const mine = others.filter(item => item.country === country);
    const path = `${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/index.html`;
    if (!mine.length || !files[path]) continue;
    files[path] = files[path].replace('\n    <footer>', `\n    <p class="note">Guias de cidades: ${mine.map(item => `<a href="../../${cityPagePath(country, item.name)}">${escapeHtml(item.name)}</a>`).join(' · ')}.</p>\n\n    <footer>`);
  }
  // Links entre guias: os 4 países mais próximos do mesmo continente (distância
  // entre os centros, js/countries.dataset.js latlng), com a regra de visto.
  const nearby = country => countries
    .filter(other => other !== country && other.continent === country.continent && Array.isArray(other.latlng) && Array.isArray(country.latlng))
    .map(other => ({ other, distance: Math.hypot(other.latlng[0] - country.latlng[0], (other.latlng[1] - country.latlng[1]) * Math.cos(country.latlng[0] * Math.PI / 180)) }))
    .sort((x, y) => x.distance - y.distance || x.other.namePt.localeCompare(y.other.namePt, 'pt-BR'))
    .slice(0, 4)
    .map(({ other }) => other);
  for (const country of countries) {
    const path = `${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/index.html`;
    const list = nearby(country);
    if (!files[path] || !list.length) continue;
    const items = list.map(other => `      <li><a href="../${countrySlug(other.namePt)}/">${escapeHtml(other.namePt)}</a> <small>${escapeHtml(VISA_SHORT[other.visaPolicyBR?.eligibility] ?? VISA_SHORT.unknown)}</small></li>`).join('\n');
    files[path] = files[path].replace('\n    <footer>', `\n    <h2>Perto ${escapeHtml(ofCountry(country.namePt))}</h2>\n    <ul class="partners">\n${items}\n    </ul>\n\n    <footer>`);
  }
  // Guias (país e capital): "Meses mais indicados" com link para a página de cada mês.
  const monthLinks = country => {
    const indexes = (Array.isArray(country.months) ? country.months : []).map((value, index) => (value === 2 ? index : -1)).filter(index => index >= 0);
    if (!indexes.length) return null;
    return [`    <p class="muted">Meses mais indicados: ${escapeHtml(indexes.map(index => MONTHS[index]).join(', '))}.</p>`,
      `    <p class="muted">Meses mais indicados: ${indexes.map(index => `<a href="../../${WHEN_PAGES_DIR}/${WHEN_MONTHS[index].slug}/">${MONTHS[index]}</a>`).join(', ')}.</p>`];
  };
  for (const country of countries) {
    const swap = monthLinks(country);
    if (!swap) continue;
    const paths = [`${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/index.html`];
    if (capitalPaths.has(country.alpha2)) paths.push(`${CITY_PAGES_DIR}/${capitalSlug(country)}/index.html`);
    for (const item of others) if (item.country === country) paths.push(`${cityPagePath(country, item.name)}index.html`);
    for (const path of paths) if (files[path]) files[path] = files[path].replace(swap[0], swap[1]);
  }
  // Índice e guias apontam para as listas por regra de entrada.
  files[`${COUNTRY_PAGES_DIR}/index.html`] = files[`${COUNTRY_PAGES_DIR}/index.html`].replace('<a class="cta" href="../">Abrir o globo 3D</a>',
    `<a class="cta" href="../">Abrir o globo 3D</a>\n    <p class="note">Por regra de entrada: ${visaPages.map(page => `<a href="../${VISA_PAGES_DIR}/${page.slug}/">${escapeHtml(page.title.replace(/ (para|de) brasileiros$/, '').replace(/^Países /, '').replace(/^que /, ''))}</a> (${visaGroups.get(page.kind).length})`).join(' · ')}.</p>`);
  for (const page of visaPages) {
    for (const country of visaGroups.get(page.kind)) {
      const path = `${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/index.html`;
      if (files[path]) files[path] = files[path].replace('Regras mudam: confirme antes de comprar a passagem.</small></p>',
        `Regras mudam: confirme antes de comprar a passagem.</small></p>\n    <p><small><a href="../../${VISA_PAGES_DIR}/${page.slug}/">${escapeHtml(page.link)}</a></small></p>`);
    }
  }
  // Aeroporto → centro (preços com fonte) e roteiro (atrações verificadas), antes das perguntas frequentes.
  const FAQ_MARK = '    <h2>Perguntas frequentes</h2>';
  const addBefore = (path, html) => { if (html && files[path]?.includes(FAQ_MARK)) files[path] = files[path].replace(FAQ_MARK, () => `${html}${FAQ_MARK}`); };
  const airportItems = new Map((await costCities()).map(item => [`${item.country.alpha2}:${item.city.index}`, item]));
  for (const country of countries) {
    const guide = `${COUNTRY_PAGES_DIR}/${countrySlug(country.namePt)}/index.html`;
    const capital = capitals.find(item => item.country === country);
    // Sem página de capital (ex.: Madri), casa pelo nome da capital para o guia do país ainda mostrar o traslado.
    const cost = capital
      ? airportItems.get(`${country.alpha2}:${capital.city.index}`)
      : [...airportItems.values()].find(item => item.country === country && plainName(item.city.name) === plainName(country.capital));
    if (cost) {
      const html = airportSection(country.capital, cost.entry, rates);
      addBefore(guide, html);
      addBefore(`${CITY_PAGES_DIR}/${capitalSlug(country)}/index.html`, html);
    }
    addBefore(guide, itinerarySection(country.namePt, country.landmarks, { showCity: true }));
    if (capital) addBefore(`${CITY_PAGES_DIR}/${capitalSlug(country)}/index.html`, itinerarySection(country.capital, capitalLandmarks(country)));
  }
  for (const item of others) {
    const path = `${cityPagePath(item.country, item.name)}index.html`;
    const cost = airportItems.get(`${item.country.alpha2}:${item.city.index}`);
    if (cost) addBefore(path, airportSection(item.name, cost.entry, rates));
    addBefore(path, itinerarySection(item.name, item.landmarks));
  }
  // Guias do país e da capital apontam para a página de custo (links internos).
  // Argentina tem duas cidades: os links ficam juntos num parágrafo só.
  const costLinks = new Map();
  for (const item of await costCities()) {
    if (!costs.includes(item.slug)) continue;
    const anchor = `<a href="../../${COST_PAGES_DIR}/${item.slug}/">${escapeHtml(item.entry.city)}</a>`;
    const targets = [`${COUNTRY_PAGES_DIR}/${countrySlug(item.country.namePt)}/index.html`];
    const capital = capitals.find(({ country, city }) => country.alpha2 === item.country.alpha2 && city.index === item.city.index);
    if (capital) targets.push(`${CITY_PAGES_DIR}/${capitalSlug(capital.country)}/index.html`);
    for (const path of targets) costLinks.set(path, [...(costLinks.get(path) ?? []), anchor]);
  }
  for (const [path, anchors] of costLinks) {
    if (!files[path]) continue;
    files[path] = files[path].replace('\n    <footer>', `\n    <p class="note">Quanto custa uma semana em ${anchors.join(' e ')}: gastos com fontes e datas.</p>\n\n    <footer>`);
  }
  // Content-Security-Policy com o hash dos scripts inline de cada página (scripts/csp.js).
  for (const path of Object.keys(files)) if (path.endsWith('.html')) files[path] = withCsp(files[path]);
  return files;
}

async function main() {
  const files = await buildAll();
  await rm(new URL(`${COUNTRY_PAGES_DIR}/`, ROOT), { recursive: true, force: true });
  await rm(new URL(`${CITY_PAGES_DIR}/`, ROOT), { recursive: true, force: true });
  await rm(new URL(`${COST_PAGES_DIR}/`, ROOT), { recursive: true, force: true });
  await rm(new URL(`${VISA_PAGES_DIR}/`, ROOT), { recursive: true, force: true });
  await rm(new URL(`${WHEN_PAGES_DIR}/`, ROOT), { recursive: true, force: true });
  for (const [path, content] of Object.entries(files)) {
    const target = new URL(path, ROOT);
    await mkdir(new URL('./', target), { recursive: true });
    await writeFile(target, content);
  }
  const pages = (await readdir(new URL(`${COUNTRY_PAGES_DIR}/`, ROOT))).filter(name => !name.endsWith('.html')).length;
  const cities = (await readdir(new URL(`${CITY_PAGES_DIR}/`, ROOT))).length;
  console.log(`${pages} páginas de país, ${cities} de cidades (capitais e outras), índice e sitemap gerados.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
