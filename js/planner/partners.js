// Links de parceiros (programas de afiliado via Travelpayouts) no Planner.
// Só links: nenhum script de terceiros, nenhum preço inventado. Cada link diz
// que é de parceiro e leva à página /parceiros.html.
//
// Aviasales aceita o marcador de parceiro em qualquer endereço, então a busca
// vai preenchida com origem, destino, datas e passageiros da viagem. Os demais
// parceiros usam o link curto gerado no painel (página inicial do parceiro).
import { fareSeen } from '../fare.date.js';
export const PARTNER_MARKER = '806253';

export const PARTNERS = Object.freeze({
  aviasales: { name: 'Aviasales', home: 'https://aviasales.tpm.lv/Eg0icasT' },
  getrentacar: { name: 'GetRentacar', home: 'https://getrentacar.tpm.lv/G75hgOpK' },
  yesim: { name: 'Yesim', home: 'https://yesim.tpm.lv/q8EBVN9W' },
  gocity: { name: 'Go City', home: 'https://gocity.tpm.lv/2QJBoDDe' },
  klook: { name: 'Klook', home: 'https://klook.tpm.lv/4Qabt2g9' },
  kiwitaxi: { name: 'Kiwitaxi', home: 'https://kiwitaxi.tpm.lv/TltcqdfY' },
  tiqets: { name: 'Tiqets', home: 'https://tiqets.tpm.lv/75M0ZNHQ' },
  radicalstorage: { name: 'Radical Storage', home: 'https://radicalstorage.tpm.lv/Q1l5ZR1b' },
  // AirHelp: assinatura AirHelp+ e o produto de conexão perdida (links prontos da marca).
  airhelp: { name: 'AirHelp', home: 'https://airhelp.tpm.lv/3lAlcQUh', connection: 'https://airhelp.tpm.lv/6O659nxA' }
});

// ---------- Origem do clique (SubID) ----------
// O painel da Travelpayouts agrupa cliques, vendas e comissão por SubID. Cada
// link leva só o lugar do site de onde saiu (ex.: "pais_japao",
// "planejador_voo"): nada sobre quem clicou.
//   - links curtos (*.tpm.lv, *.tp.st): parâmetro sub_id;
//   - busca do Aviasales: marcador "806253.<subid>";
//   - os demais (ex.: Klook, que redireciona por conta própria) ficam como estão.
const SUB_ID = /^[a-z0-9_]{1,48}$/;

/** Texto qualquer → SubID aceito ("Japão" → "japao"). */
export const subIdPart = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);

/** Link de parceiro com a origem do clique. Link inválido ou de outro tipo volta igual. */
export function tagPartnerUrl(url, subId) {
  if (!SUB_ID.test(subId ?? '')) return url;
  let parsed;
  try { parsed = new URL(url); } catch { return url; }
  if (parsed.protocol !== 'https:') return url;
  if (/(^|.)tpm.lv$|(^|.)tp.st$/.test(parsed.hostname)) parsed.searchParams.set('sub_id', subId);
  else if (parsed.hostname === 'www.aviasales.com' || parsed.hostname === 'aviasales.com') parsed.searchParams.set('marker', `${PARTNER_MARKER}.${subId}`);
  else return url;
  return parsed.href;
}

const IATA = /^[A-Z]{3}$/;
const ddmm = iso => `${iso.slice(8, 10)}${iso.slice(5, 7)}`;

/**
 * Busca do Aviasales para a viagem: /search/GRU0304LIS10041 (origem, dia e mês
 * da ida, destino, dia e mês da volta, passageiros). Sem aeroportos ou datas
 * exatas, a página inicial com o marcador.
 */
export function aviasalesUrl(trip, { origin = null, destination = null, now = new Date() } = {}) {
  const passengers = Math.min(9, Math.max(1, trip?.travelers || 1));
  // Só o mês escolhido: dia 15 desse mês (no próximo ano em que ele ocorre) e a duração escolhida.
  const approx = !trip?.startDate && Number.isInteger(trip?.month) ? monthDates(trip, now) : null;
  const start = trip?.startDate ?? approx?.start;
  const end = trip?.startDate ? trip?.endDate : approx?.end;
  if (!IATA.test(origin ?? '') || !IATA.test(destination ?? '') || origin === destination || !/^\d{4}-\d{2}-\d{2}$/.test(start ?? '')) {
    return PARTNERS.aviasales.home;
  }
  const back = !trip.oneWay && /^\d{4}-\d{2}-\d{2}$/.test(end ?? '') && end > start ? ddmm(end) : '';
  const path = `${origin}${ddmm(start)}${destination}${back}${passengers}`;
  return `https://www.aviasales.com/search/${path}?marker=${PARTNER_MARKER}`;
}

const isoPlus = (date, days) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days)).toISOString().slice(0, 10);

/** Datas aproximadas para uma viagem com só o mês: { start, end } (end null no só ida). */
export function monthDates(trip, now = new Date()) {
  const year = trip.month > now.getMonth() || (trip.month === now.getMonth() && now.getDate() < 15) ? now.getFullYear() : now.getFullYear() + 1;
  const first = new Date(Date.UTC(year, trip.month, 15));
  return { start: isoPlus(first, 0), end: trip.oneWay ? null : isoPlus(first, Math.max(1, (trip.duration || 8) - 1)) };
}

/**
 * Busca do Aviasales para um país, sem viagem montada: São Paulo (GRU) → aeroporto
 * principal, ida daqui a 30 dias e volta 7 dias depois (datas de exemplo, a
 * pessoa troca na página). Sem aeroporto, a página inicial com o marcador.
 */
export function countryFlightUrl(country, now = new Date()) {
  const airport = country?.airport;
  if (!IATA.test(airport ?? '') || airport === 'GRU') return PARTNERS.aviasales.home;
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const start = isoPlus(today, 30);
  return `https://www.aviasales.com/search/GRU${ddmm(start)}${airport}${ddmm(isoPlus(today, 37))}1?marker=${PARTNER_MARKER}`;
}

/**
 * Datas exatas sem preço visto: a tarifa do mês vira referência explícita, fora
 * de qualquer total. Devolve { price, seen, text } ou null (sem datas exatas,
 * com preço visto para elas, ou sem tarifa do mês). `price` já formatado por `format`.
 * O Aviasales não documenta parâmetro de flexibilidade (±3 dias) na busca por
 * link; por isso não há link "flexível" inventado: só esta referência do mês.
 */
export function monthFareReference(trip, exactOffer, monthOffer, format = value => String(value)) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trip?.startDate ?? '') || exactOffer) return null;
  const amount = Number(monthOffer?.price?.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const { date: seen, observed } = fareSeen(monthOffer.foundOn);
  const price = format(amount);
  return { price, seen, text: `Para essas datas não há preço visto; no mês, a partir de ${price} (${observed ? 'visto' : 'consultado'} em ${seen})` };
}

// Klook: o link de parceiro aceita o destino em k_site, então abre a busca de
// passeios da cidade (ou do país) da viagem.
const KLOOK_AID = 'api|13694|06faab81c58f40e7a915a1d89-806253|pid|806253';

export function klookUrl(place) {
  const query = String(place ?? '').trim();
  if (!query) return PARTNERS.klook.home;
  const target = `https://www.klook.com/pt-BR/search/result/?query=${encodeURIComponent(query)}`;
  return `https://affiliate.klook.com/redirect?aid=${encodeURIComponent(KLOOK_AID)}&k_site=${encodeURIComponent(target)}`;
}

// Cupons do painel de parceiros: só aparecem dentro da validade (até o fim do
// dia `until`, horário de Brasília), para o site nunca anunciar cupom vencido.
export const PROMOS = Object.freeze({
  yesim: { url: 'https://yesim.tpm.lv/UXcEZPli', discount: '20%', until: '2027-02-28' }
});

export function activePromo(id, now = new Date()) {
  const promo = PROMOS[id];
  return promo && now.getTime() <= Date.parse(`${promo.until}T23:59:59-03:00`) ? promo : null;
}

/** Link e textos do eSIM, com o cupom só dentro da validade. */
export function esimOffer(now = new Date()) {
  const promo = activePromo('yesim', now);
  return {
    url: promo?.url ?? PARTNERS.yesim.home,
    label: promo ? `Ver eSIM no Yesim · ${promo.discount} de desconto` : 'Ver eSIM no Yesim',
    note: promo ? `Desconto de ${promo.discount} pelo link, válido até ${promo.until.split('-').reverse().join('/')}.` : ''
  };
}
