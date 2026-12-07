// Confere as páginas de país (paises/) e o sitemap: em dia com os dados (o
// gerador produz exatamente o que está no disco), uma por país, com prévia de
// compartilhamento completa e link para o globo.
import { toCountry } from '../js/country.grammar.js';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { buildAll, SITE_URL } from './build-country-pages.js';
import { COUNTRIES } from '../js/countries.dataset.js';
import { MIN_CITY_LANDMARKS, capitalPagePath, cityPagePath, countrySlug, otherCities } from '../js/country.slug.js';

const root = new URL('../', import.meta.url);
const escapeHtml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const firstCta = html => /<a class="cta" [^>]*>[^<]*<\/a>/.exec(html)?.[0] ?? null;

// Trilha: BreadcrumbList no JSON-LD e <nav aria-label="Trilha"> visível, com os mesmos nomes.
function assertTrail(html, label, expected) {
  const ld = JSON.parse(/<script type="application\/ld\+json">([^<]*)<\/script>/.exec(html)?.[1] ?? '{}');
  const list = (ld['@graph'] ?? []).find(node => node['@type'] === 'BreadcrumbList');
  assert.ok(list, `${label}: BreadcrumbList no JSON-LD`);
  assert.deepEqual(list.itemListElement.map(item => [item.position, item.name, item.item]), expected.map(([name, url], i) => [i + 1, name, url]), `${label}: itens da trilha`);
  const nav = /<nav class="trail" aria-label="Trilha">([\s\S]*?)<\/nav>/.exec(html)?.[1];
  assert.ok(nav, `${label}: trilha visível`);
  const shown = [...nav.matchAll(/<li>(?:<a href="[^"]+">|<span aria-current="page">)([^<]*)<\/(?:a|span)><\/li>/g)].map(match => match[1]);
  assert.deepEqual(shown, expected.map(([name]) => escapeHtml(name)), `${label}: trilha visível igual à do JSON-LD`);
  assert.equal((nav.match(/aria-current="page"/g) ?? []).length, 1, `${label}: só a página atual marcada`);
}
const files = await buildAll();
for (const [path, content] of Object.entries(files)) {
  let disk = null;
  try { disk = await readFile(new URL(path, root), 'utf8'); } catch { /* falta */ }
  assert.equal(disk, content, `${path} desatualizado: rode npm run build:pages`);
}
// Links curtos da Travelpayouts levam a origem do clique (SubID: pais_/cidade_ + nome).
for (const [path, content] of Object.entries(files)) {
  if (!/^(paises|cidades|quanto-custa)\/[^/]+\/index\.html$/.test(path)) continue;
  for (const [, href] of content.matchAll(/href="(https:\/\/[a-z]+\.tpm\.lv\/[^"]+)"/g)) {
    assert.match(href, /\?sub_id=(pais|cidade|custo)_[a-z0-9_]+$/, `${path}: link de parceiro sem SubID (${href})`);
  }
}
const dirs = (await readdir(new URL('paises/', root), { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name);
const countries = Object.values(COUNTRIES);
assert.equal(dirs.length, countries.length, 'uma página por país, sem sobras');
for (const country of countries) {
  const html = files[`paises/${countrySlug(country.namePt)}/index.html`];
  assert.ok(html, `${country.namePt}: sem página`);
  for (const tag of ['og:title', 'og:description', 'og:image', 'og:url']) assert.match(html, new RegExp(`property="${tag}" content="[^"]+"`), `${country.namePt}: ${tag}`);
  // Resultado do Google: título até ~65 caracteres, descrição inteira (sem corte) até 158.
  const shownTitle = /<title>([^<]*)<\/title>/.exec(html)?.[1].replaceAll('&#39;', "'") ?? '';
  const shownDescription = /name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
  assert.ok(shownTitle.length > 20 && shownTitle.length <= 65, `${country.namePt}: título com ${shownTitle.length} caracteres`);
  assert.ok(shownDescription.length <= 158 && !shownDescription.endsWith('…'), `${country.namePt}: descrição cortada`);
  assert.match(shownDescription, /brasileiro|nacional/, `${country.namePt}: descrição responde a regra de entrada`);
  assert.match(html, /property="og:image" content="https:\/\//, `${country.namePt}: imagem https`);
  assert.ok(html.includes(`href="../../#/${country.alpha2}"`), `${country.namePt}: link para o globo`);
  // Chamada principal (primeiro .cta): o planejador com o país já escolhido.
  assert.equal(firstCta(html), `<a class="cta" href="../../#/${country.alpha2}/planejar">Planejar viagem ${escapeHtml(toCountry(country.namePt))}</a>`, `${country.namePt}: chamada principal leva ao planejador`);
  const slug = countrySlug(country.namePt);
  assertTrail(html, `paises/${slug}`, [
    ['Início', SITE_URL],
    ['Países', `${SITE_URL}paises/`],
    [country.namePt, `${SITE_URL}paises/${slug}/`]
  ]);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}paises/${countrySlug(country.namePt)}/">`), `${country.namePt}: canonical`);
  // Scripts externos permitidos: estatísticas sem cookies da Cloudflare e o Travelpayouts Drive.
  const scripts = html.match(/<script[^>]*src="[^"]*"/g) ?? [];
  assert.ok(scripts.every(tag => (tag.includes('src="https://static.cloudflareinsights.com/beacon.min.js"') || tag.includes('src="https://tpembars.com/NjA4ODkw.js?t=608890"'))), `${country.namePt}: script externo fora da lista`);
}
// Páginas das capitais: link para a cidade no globo, canonical e volta para o país.
const capitalPages = Object.keys(files).filter(path => path.startsWith('cidades/'));
const cityDirs = (await readdir(new URL('cidades/', root), { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name);
assert.equal(cityDirs.length, capitalPages.length, 'páginas de capitais sem sobras');
assert.ok(capitalPages.length >= 40, 'páginas de capitais: menos do que o esperado');
for (const path of capitalPages) {
  const html = files[path];
  assert.match(html, /href="\.\.\/\.\.\/#\/[A-Z]{2}\/i\d+"/, `${path}: link para a cidade no globo`);
  // Chamada principal: o planejador com o país e a capital já escolhidos.
  const dir = path.replace(/index\.html$/, '');
  const country = countries.find(item => capitalPagePath(item) === dir || otherCities(item).some(city => cityPagePath(item, city.name) === dir));
  assert.ok(country, `${path}: país da cidade`);
  const isCapital = capitalPagePath(country) === dir;
  const cityName = isCapital ? country.capital : otherCities(country).find(city => cityPagePath(country, city.name) === dir).name;
  if (!isCapital) {
    // Cidade não capital: ao menos MIN_CITY_LANDMARKS fotos, link do guia do país e do índice, SubID de cidade.
    const photos = (/<ul class="places">[\s\S]*?<\/ul>/.exec(html)?.[0].match(/<img /g) ?? []).length;
    assert.ok(photos >= MIN_CITY_LANDMARKS, `${path}: menos de ${MIN_CITY_LANDMARKS} pontos turísticos com foto`);
    assert.ok(files[`paises/${countrySlug(country.namePt)}/index.html`].includes(`href="../../${dir}"`), `${path}: sem link no guia do país`);
    assert.ok(files['paises/index.html'].includes(`href="../${dir}"`), `${path}: fora do índice de países`);
    assert.ok(files['sitemap.xml'].includes(`${SITE_URL}${dir}`), `${path}: fora do sitemap`);
    assert.match(html, /sub_id=cidade_/, `${path}: parceiros sem SubID de cidade`);
  }
  assert.match(firstCta(html) ?? '', new RegExp(`^<a class="cta" href="\\.\\./\\.\\./#/${country.alpha2}/i\\d+/planejar">Planejar viagem para [^<]+</a>$`), `${path}: chamada principal leva ao planejador`);
  const countryUrl = `${SITE_URL}paises/${countrySlug(country.namePt)}/`;
  assertTrail(html, path, [
    ['Início', SITE_URL],
    ['Países', `${SITE_URL}paises/`],
    [country.namePt, countryUrl],
    [cityName, `${SITE_URL}${dir}`]
  ]);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${path.replace(/index\.html$/, '')}">`), `${path}: canonical`);
  assert.match(html, /href="\.\.\/\.\.\/paises\/[a-z0-9-]+\/"/, `${path}: volta para o país`);
  assert.match(html, /property="og:image" content="https:\/\//, `${path}: imagem https`);
  const scripts = html.match(/<script[^>]*src="[^"]*"/g) ?? [];
  assert.ok(scripts.every(tag => (tag.includes('src="https://static.cloudflareinsights.com/beacon.min.js"') || tag.includes('src="https://tpembars.com/NjA4ODkw.js?t=608890"'))), `${path}: script externo fora da lista`);
}
const sitemap = files['sitemap.xml'];
assert.equal((sitemap.match(/<loc>/g) ?? []).length, countries.length + capitalPages.length + Object.keys(files).filter(path => path.startsWith('quanto-custa/') || path.startsWith('vistos/') || path.startsWith('quando-ir/')).length + 6, 'sitemap: início, índice, países, capitais, custos, vistos, meses, cupons, parceiros, sobre e privacidade');
// Fotos do Wikimedia: srcset 500w/960w, sizes e carregamento preguiçoso.
for (const [path, content] of Object.entries(files)) {
  for (const [tag] of content.matchAll(/<img src="https:\/\/(?:commons|upload)\.wikimedia\.org[^>]*>/g)) {
    assert.match(tag, / srcset="[^"]+ 500w, [^"]+ 960w" sizes="[^"]+"/, `${path}: foto sem srcset 500w/960w`);
    assert.ok(tag.includes('loading="lazy"') && tag.includes('decoding="async"'), `${path}: foto sem lazy/async`);
  }
}
// 404: links úteis.
for (const part of ['vistos/sem-visto/', 'quando-ir/janeiro/', 'paises/']) assert.ok(files['404.html'].includes(`${SITE_URL}${part}`), `404.html: link para ${part}`);
console.log(`Páginas de país:${countries.length} páginas, ${capitalPages.length} de capitais, índice e sitemap em dia com os dados.`);

// Páginas "Quanto custa": uma por cidade com preços de fonte, no sitemap, com o planejador e a tabela.
const costPages = Object.keys(files).filter(path => path.startsWith('quanto-custa/'));
assert.ok(costPages.length >= 10, 'páginas de custo geradas');
for (const path of costPages) {
  const html = files[path];
  assert.match(html, /<a class="cta" href="\.\.\/\.\.\/#\/[A-Z]{2}\/(i|c)\d+\/planejar">/, `${path}: botão do planejador com a cidade`);
  assert.match(html, /<table class="cost">/, `${path}: tabela de custos`);
  assert.ok(files['sitemap.xml'].includes(path.replace('index.html', '')), `${path}: no sitemap`);
}
console.log(`Páginas de custo: ${costPages.length} cidades.`);

// Seções "Do aeroporto ao centro" e "Sugestão de roteiro": presentes só com dado, com fonte https e ordem de títulos.
{
  const { CITY_PRICES } = await import('../js/planner/city.prices.js');
  const { itineraryPlans, costCities } = await import('./build-country-pages.js');
  const { capitalLandmarks } = await import('../js/country.slug.js');
  const airportKeys = new Set((await costCities()).filter(item => item.entry.items?.airport?.url).map(item => `${item.country.alpha2}:${item.city.index}`));
  assert.ok(Object.values(CITY_PRICES).some(entry => entry.items?.airport), 'city.prices tem item airport');
  let airports = 0, plans = 0;
  for (const [path, html] of Object.entries(files)) {
    if (!/^(paises|cidades)\/[^/]+\/index\.html$/.test(path)) continue;
    const hasAirport = html.includes('<h2>Do aeroporto ao centro de ');
    const hasPlan = html.includes('<h2>Sugestão de roteiro para ');
    if (hasAirport) {
      airports += 1;
      const block = /<h2>Do aeroporto ao centro de [\s\S]*?(?=<h2>)/.exec(html)[0];
      assert.match(block, /<a href="https:\/\/[^"\s]+" rel="noopener">/, `${path}: aeroporto sem link https de fonte`);
      assert.match(block, /conferida em \d{2}\/\d{2}\/\d{4}|conferida em \d{2}\/\d{4}/, `${path}: aeroporto sem data da fonte`);
      assert.match(block, /Por trecho, por pessoa:/, `${path}: aeroporto sem preço por trecho`);
      assert.ok(html.indexOf('<h2>Do aeroporto ao centro de ') < html.indexOf('<h2>Perguntas frequentes</h2>'), `${path}: aeroporto antes das perguntas`);
    }
    if (hasPlan) {
      plans += 1;
      const block = /<h2>Sugestão de roteiro para [\s\S]*?(?=<h2>)/.exec(html)[0];
      assert.match(block, /<h3>Roteiro de 3 dias<\/h3>\s*<ol class="foods">/, `${path}: roteiro de 3 dias em lista ordenada`);
      assert.match(block, /ponto de partida|Ponto de partida/, `${path}: roteiro sem aviso de ponto de partida`);
      for (const [, list] of block.matchAll(/<ol class="foods">([\s\S]*?)<\/ol>/g)) {
        for (const [, day] of list.matchAll(/<li><strong>Dia \d+:<\/strong>([^]*?)<\/li>/g)) assert.ok((day.match(/\./g) ?? []).length >= 1 && day.split(', ').length <= 3, `${path}: dia do roteiro com 1 a 3 pontos`);
      }
    }
  }
  // Presença igual ao dado: capital com item airport e página; guia/cidade com 3+ pontos verificados.
  for (const country of countries) {
    const guide = files[`paises/${countrySlug(country.namePt)}/index.html`];
    const expectedPlan = Boolean(itineraryPlans(country.landmarks));
    assert.equal(guide.includes('<h2>Sugestão de roteiro para '), expectedPlan, `${country.namePt}: roteiro presente só com 3+ pontos verificados`);
    const capital = capitalPagePath(country);
    if (capital) assert.equal(files[`${capital}index.html`].includes('<h2>Sugestão de roteiro para '), Boolean(itineraryPlans(capitalLandmarks(country))), `${capital}: roteiro conforme pontos da cidade`);
  }
  const expectedAirports = [...airportKeys].filter(key => capitalPages.some(path => files[path].includes('href="../../#/' + key.split(':')[0] + '/i' + key.split(':')[1] + '"'))).length;
  assert.ok(airports >= expectedAirports, `aeroporto: ${airports} páginas, esperado ao menos ${expectedAirports}`);
  console.log(`Seções extras: ${airports} páginas com aeroporto → centro, ${plans} com roteiro.`);
}

// Listas por regra de entrada: cada país da regra aparece uma vez, com link para o guia.
const { VISA_PAGES, countriesByVisa } = await import('./build-country-pages.js');
const visaGroups = countriesByVisa(Object.values(COUNTRIES).filter(country => country.alpha2 && country.namePt));
for (const page of VISA_PAGES) {
  const path = `vistos/${page.slug}/index.html`;
  const expected = visaGroups.get(page.kind) ?? [];
  if (!expected.length) continue;
  const html = files[path];
  assert.ok(html, `${path}: gerada`);
  const listed = [...html.matchAll(/<li><a href="\.\.\/\.\.\/paises\/([^/]+)\/">/g)].map(match => match[1]);
  assert.equal(listed.length, expected.length, `${path}: ${expected.length} países`);
  assert.equal(new Set(listed).size, listed.length, `${path}: sem repetição`);
  for (const slug of listed) assert.ok(files[`paises/${slug}/index.html`], `${path}: guia ${slug} existe`);
  assert.ok(files['sitemap.xml'].includes(`vistos/${page.slug}/`), `${path}: no sitemap`);
}
console.log(`Listas por regra de entrada: ${VISA_PAGES.filter(page => (visaGroups.get(page.kind) ?? []).length).length} páginas.`);

// "Para onde viajar em <mês>": 12 páginas, cada uma com os países em que o mês é ideal.
const { WHEN_MONTHS, bestIn } = await import('./build-country-pages.js');
const allCountries = Object.values(COUNTRIES).filter(country => country.alpha2 && country.namePt);
WHEN_MONTHS.forEach((month, index) => {
  const path = `quando-ir/${month.slug}/index.html`;
  const html = files[path];
  assert.ok(html, `${path}: gerada`);
  const listed = [...html.matchAll(/<li><a href="\.\.\/\.\.\/paises\/([^/]+)\/">/g)].map(match => match[1]);
  assert.equal(listed.length, bestIn(allCountries, index).length, `${path}: países do mês`);
  for (const slug of listed) assert.ok(files[`paises/${slug}/index.html`], `${path}: guia ${slug} existe`);
  assert.ok(files['sitemap.xml'].includes(`quando-ir/${month.slug}/`), `${path}: no sitemap`);
});
console.log('Para onde viajar: 12 meses.');
