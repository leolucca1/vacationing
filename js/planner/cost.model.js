// "Quanto vai custar", no resumo da viagem. Junta o que o Vacationing sabe:
// a estimativa da passagem (rota, mês e cabine), os gastos no destino a partir
// dos perfis revisados da Descoberta, as cotações que a pessoa anexou nas
// etapas Voo e Estilo e os gastos que ela anotou. Cotação anexada substitui a
// estimativa da mesma categoria. Cada número diz de onde vem. Só cálculo: a tela
// é src/planner/sections/TripCost.jsx.
import { LOCAL_SHARES, localCostBreakdown, lodgingPerNight, ROUND_TRIP_FACTOR, tripCostOptions } from './planner.estimates.js';
import { fareSeen } from '../fare.date.js';
import { COUNTRIES } from '../countries.dataset.js';
import { ONE_WEEK_STAY, tripDays, tripNights, tripMonth, stepNumber, BUDGET_CATEGORIES, FREE_STAYS, STAY_TYPES } from './trip.model.js';
import { cityCostParts, cityPricesFor } from './city.prices.js';
import { formatBRL } from './money.js';

const roundTo = (value, step) => Math.round(value / step) * step;
const CATEGORY_LABELS = Object.fromEntries(BUDGET_CATEGORIES.map(category => [category.id, category.label]));
const plain = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Nome da região sem a parte sazonal ("Andes próximos a Santiago: inverno" → "andes proximos a santiago").
const placeOf = region => plain(region).split(':')[0];
const words = text => plain(text).split(/[^a-z0-9]+/).filter(Boolean);

/**
 * Perfil de custo da viagem: uma região só. Ordem: a escolhida na Descoberta;
 * a região que começa pelo nome da cidade (Santiago → "Santiago e Valparaíso",
 * não "Andes próximos a Santiago"); outra que cite a cidade; a principal do país.
 * Com mês definido, regiões fora de época (seasonSuitability 0, ex.: perfil de
 * esqui em dezembro) só entram se não houver outra.
 */
export function costProfile(profiles, trip) {
  const usable = (profiles ?? []).filter(profile => profile?.countryKey === trip.countryKey
    && Array.isArray(profile.localWeekBRL) && profile.localWeekBRL.length === 2
    && profile.localWeekBRL.every(value => Number.isFinite(value) && value > 0));
  if (!usable.length) return continentAverage(profiles, trip.countryKey);
  const chosen = usable.find(profile => profile.id === trip.profileId);
  if (chosen) return chosen;
  const month = tripMonth(trip);
  const inSeason = Number.isInteger(month) ? usable.filter(profile => (profile.seasonSuitability?.[month] ?? 1) > 0) : usable;
  const pool = inSeason.length ? inSeason : usable;
  const city = words(trip.city?.name).join(' ');
  if (city) {
    const named = list => list.find(profile => placeOf(profile.region).startsWith(city))
      // "San Carlos de Bariloche" → região "Bariloche: ...": o nome da região está dentro do nome da cidade.
      || list.find(profile => placeOf(profile.region) && ` ${city} `.includes(` ${words(placeOf(profile.region)).join(' ')} `));
    const match = named(pool) || pool.find(profile => ` ${words(placeOf(profile.region)).join(' ')} `.includes(` ${city} `))
      // Cidade de região só de uma estação (Bariloche em janeiro): o custo da cidade vale mais que a época.
      || named(usable);
    if (match) return match;
  }
  return pool[0];
}

const CONTINENTS = { AF: 'da África', AS: 'da Ásia', EU: 'da Europa', NA: 'das Américas do Norte e Central', SA: 'da América do Sul', OC: 'da Oceania' };

// País sem perfil revisado: mediana dos perfis do mesmo continente, identificada
// como média (senão o total teria só a passagem e não mudaria com as escolhas).
function continentAverage(profiles, countryKey) {
  const continent = COUNTRIES[countryKey]?.continent;
  const peers = (profiles ?? []).filter(profile => continent && COUNTRIES[profile.countryKey]?.continent === continent && profile.localWeekBRL?.every(value => value > 0));
  if (!peers.length) return null;
  const median = side => peers.map(profile => profile.localWeekBRL[side]).sort((a, b) => a - b)[Math.floor(peers.length / 2)];
  return {
    id: `average-${continent}`,
    countryKey,
    region: `média dos destinos ${CONTINENTS[continent] ?? 'do continente'} (país ainda sem perfil próprio; confira os preços locais)`,
    localWeekBRL: [median(0), median(1)],
    reviewedOn: peers[0].reviewedOn ?? null
  };
}

/** Partes do custo no destino (faixa baixa e alta) para a viagem, ou null sem perfil revisado. */
export function localCostRange(profiles, trip, rates = null) {
  const profile = costProfile(profiles, trip);
  if (!profile) return null;
  const days = tripDays(trip) ?? ONE_WEEK_STAY.days;
  const nights = tripDays(trip) === null ? ONE_WEEK_STAY.nights : tripNights(trip);
  const options = { days, nights, ...tripCostOptions(trip) };
  const [weekLow, weekHigh] = profile.localWeekBRL;
  const low = localCostBreakdown(weekLow, options);
  const high = localCostBreakdown(weekHigh, options);
  // Categoria a categoria: preço da cidade com fonte quando existe; senão a faixa editorial do perfil.
  const city = cityCostParts(cityPricesFor(trip), options, rates);
  const parts = Object.fromEntries(LOCAL_PARTS.map(key => [key, city?.parts[key]
    ? { ...city.parts[key], basis: 'sourced' }
    : { low: low[key], high: high[key], basis: 'editorial', formula: `perfil "${profile.region}": R$ ${weekLow}–${weekHigh} por pessoa/semana × ${Math.round(LOCAL_SHARES[key] * 100)}%` }]));
  // Traslado do aeroporto: categoria à parte, só quando há tarifa oficial (não existe faixa editorial).
  if (city?.parts.transfer) parts.transfer = { ...city.parts.transfer, basis: 'sourced' };
  return {
    low,
    high,
    parts,
    days,
    nights,
    region: profile.region ?? null,
    profileId: profile.id,
    city: city?.city ?? null,
    assumedStay: tripDays(trip) === null,
    reviewedOn: profile.reviewedOn ?? null
  };
}
const LOCAL_PARTS = ['lodging', 'food', 'transport', 'activities'];

/**
 * Preço de referência por noite para cada opção (para mostrar ao lado dos
 * botões da etapa Hospedagem). { [lodging]: { low, high } } ou null.
 */
export function nightlyPrices(profiles, trip, levels, stay = trip.stay, rates = null) {
  const profile = costProfile(profiles, trip);
  if (!profile) return null;
  const [weekLow, weekHigh] = profile.localWeekBRL;
  const city = cityPricesFor(trip);
  return Object.fromEntries(levels.map(lodging => {
    const sourced = cityCostParts(city, { days: 1, nights: 1, travelers: trip.travelers, lodging, stay }, rates)?.parts.lodging;
    if (sourced) return [lodging, { low: roundTo(sourced.low, 10), high: roundTo(sourced.high, 10), sourced: true }];
    const options = { travelers: trip.travelers, lodging, stay };
    return [lodging, { low: roundTo(lodgingPerNight(weekLow, options).amount, 10), high: roundTo(lodgingPerNight(weekHigh, options).amount, 10) }];
  }));
}

/** Gasto por dia e por pessoa com comida e passeios em cada estilo: { [style]: { low, high } } ou null. */
export function dailyPrices(profiles, trip, styles, rates = null) {
  const profile = costProfile(profiles, trip);
  if (!profile) return null;
  return Object.fromEntries(styles.map(style => {
    const range = localCostRange(profiles, { ...trip, travelers: 1, startDate: null, endDate: null, duration: 1, style }, rates);
    const sum = side => ['food', 'transport', 'activities'].reduce((total, key) => total + range.parts[key][side], 0);
    return [style, { low: roundTo(sum('low'), 5), high: roundTo(sum('high'), 5) }];
  }));
}

// Linha de gasto no destino: 'sourced' = calculada com preços de fonte e data;
// 'estimate' = faixa editorial do perfil da região.
function localRow(local, key, label, step) {
  const part = local.parts?.[key] ?? { low: local.low[key], high: local.high[key], basis: 'editorial' };
  return { id: key, label, step, kind: part.basis === 'sourced' ? 'sourced' : 'estimate', low: roundTo(part.low, 10), high: roundTo(part.high, 10), formula: part.formula ?? null, sources: part.sources ?? [], covers: part.covers ?? EDITORIAL_COVERS[key] };
}
const EDITORIAL_COVERS = {
  lodging: 'faixa da região para o tipo de hospedagem escolhido',
  food: 'refeições do dia a dia na faixa da região',
  transport: 'transporte público e deslocamentos curtos na faixa da região; não inclui traslados longos',
  activities: 'passeios básicos na faixa da região; não inclui excursões, neve ou grandes expedições'
};
const isoDay = value => String(value ?? '').slice(0, 10);

/**
 * Preço observado serve para a conta só quando é da mesma viagem: com datas
 * exatas, mesmo dia de ida e de volta; sem datas, mesma duração (±2 noites).
 * Fora disso vira referência, mostrada à parte e fora do total.
 */
export function seenFitsTrip(seen, trip) {
  if (trip.oneWay) return Boolean(seen.oneWay) && (!trip.startDate || isoDay(seen.departureAt) === trip.startDate);
  if (seen.oneWay) return false;
  if (trip.startDate && trip.endDate) return isoDay(seen.departureAt) === trip.startDate && isoDay(seen.returnAt) === trip.endDate;
  if (!seen.departureAt || !seen.returnAt) return true;
  const seenNights = Math.round((Date.parse(seen.returnAt) - Date.parse(seen.departureAt)) / 86_400_000);
  const nights = tripDays(trip) === null ? null : tripDays(trip) - 1;
  return nights === null || Math.abs(seenNights - nights) <= 2;
}

function quoteState(line, now) {
  const expiresAt = line.source.expiresAt ? Date.parse(line.source.expiresAt) : NaN;
  return {
    id: line.id,
    note: line.note || line.source.summary || '',
    amountBRL: line.amountBRL,
    fetchedAt: line.source.fetchedAt,
    dataSource: line.source.dataSource,
    expired: Number.isFinite(expiresAt) && expiresAt <= now.getTime()
  };
}

/**
 * Custo da viagem por partes, sem efeitos colaterais.
 * @param {object} input
 * @param {object} input.trip
 * @param {{ low: number, high: number } | null} input.flight Passagem por pessoa (ida e volta, ou só ida), em reais.
 * @param {ReturnType<typeof localCostRange>} input.local
 * @param {Date} [input.now]
 * @returns {{ rows: object[], low: number, high: number, perPersonLow: number, perPersonHigh: number, incomplete: string[], budget: object | null }}
 */
export function tripCostSummary({ trip, flight = null, seen = null, local = null, now = new Date() }) {
  const travelers = Math.max(1, trip.travelers || 1);
  const offers = category => trip.lines.filter(line => line.source?.kind === 'provider-offer' && line.category === category);
  const rows = [];
  const incomplete = [];

  const quoted = (id, label, step, lines) => {
    const quotes = lines.map(line => quoteState(line, now));
    const total = Math.round(quotes.reduce((sum, quote) => sum + quote.amountBRL, 0) * 100) / 100;
    rows.push({ id, label, step, kind: 'quote', low: total, high: total, quotes });
  };

  const flightStep = stepNumber('flight');
  const stayStep = stepNumber('stay');
  const flightOffers = offers('flights');
  let reference = null;
  // O preço visto (Travelpayouts) é de classe econômica: não vale para outras cabines.
  const seenFits = seen && seen.amount > 0 && (trip.cabin ?? 'economy') === 'economy';
  const flightEstimate = flight && flight.high > 0 ? { low: roundTo(flight.low * travelers, 10), high: roundTo(flight.high * travelers, 10) } : null;
  if (flightOffers.length) quoted('flights', 'Passagens', flightStep, flightOffers);
  else if (seenFits && seenFitsTrip(seen, trip)) {
    // Preço observado (Travelpayouts) para estas datas ou esta duração.
    const total = roundTo(seen.amount * travelers, 1);
    rows.push({ id: 'flights', label: 'Passagens', step: flightStep, kind: 'seen', low: total, high: total, foundOn: seen.foundOn ?? null, departureAt: seen.departureAt ?? null, returnAt: seen.returnAt ?? null, formula: `${travelers} × preço observado ${trip.oneWay ? 'só ida' : 'ida e volta'}` });
  } else if (flightEstimate) {
    rows.push({ id: 'flights', label: 'Passagens', step: flightStep, kind: 'estimate', ...flightEstimate, formula: 'por distância, mês e cabine (não é cotação)' });
  } else incomplete.push('Passagens');
  // Tarifa observada de outros dias: só referência, fora do total.
  if (!flightOffers.length && seenFits && !rows.some(row => row.kind === 'seen')) {
    reference = { label: 'Passagem vista para outras datas', amountBRL: Math.round(seen.amount), perPerson: true, oneWay: Boolean(seen.oneWay), departureAt: seen.departureAt ?? null, returnAt: seen.returnAt ?? null, foundOn: seen.foundOn ?? null };
  }

  const lodgingOffers = offers('lodging');
  if (lodgingOffers.length) quoted('lodging', 'Hospedagem', stayStep, lodgingOffers);
  else if (FREE_STAYS.includes(trip.stay)) rows.push({ id: 'lodging', label: 'Hospedagem', step: stayStep, kind: 'free', low: 0, high: 0, detail: STAY_TYPES[trip.stay] });
  else if (local) rows.push(localRow(local, 'lodging', trip.stay === 'rental' ? 'Hospedagem (aluguel)' : 'Hospedagem', stayStep));
  else incomplete.push('Hospedagem');

  if (local) {
    const budgetStep = stepNumber('budget');
    rows.push(localRow(local, 'food', 'Comida', budgetStep), localRow(local, 'transport', 'Transporte local', budgetStep), ...(local.parts?.transfer ? [localRow(local, 'transfer', 'Traslado do aeroporto', budgetStep)] : []), localRow(local, 'activities', 'Passeios', budgetStep));
  } else incomplete.push('Gastos no destino');

  // Gastos anotados pela pessoa (inclui os de versões anteriores do Planner).
  const own = trip.lines.filter(line => !line.source || line.source.kind === 'user');
  if (own.length) {
    const total = Math.round(own.reduce((sum, line) => sum + line.amountBRL, 0) * 100) / 100;
    const categories = [...new Set(own.map(line => CATEGORY_LABELS[line.category] ?? 'Outros'))];
    rows.push({ id: 'own', label: 'Seus gastos anotados', kind: 'user', low: total, high: total, detail: categories.join(', ') });
  }

  const low = Math.round(rows.reduce((sum, row) => sum + row.low, 0));
  const high = Math.round(rows.reduce((sum, row) => sum + row.high, 0));
  const budgetBRL = Number.isFinite(trip.budgetBRL) && trip.budgetBRL > 0 ? trip.budgetBRL : null;
  const budget = budgetBRL === null || !rows.length ? null : {
    amountBRL: budgetBRL,
    status: budgetStatus(low, high, budgetBRL)
  };
  return {
    rows,
    low,
    high,
    perPersonLow: Math.round(low / travelers),
    perPersonHigh: Math.round(high / travelers),
    reference,
    incomplete,
    budget
  };
}

export const costRange = (low, high) => (Math.abs(high - low) < 1 ? formatBRL(low) : `${formatBRL(low)} – ${formatBRL(high)}`);
const shortDate = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const sourceDate = value => String(value).split('-').reverse().join('/');
const SOURCE_KIND = { listing: 'anúncios', survey: 'levantamento', official: 'tarifa oficial', estimate: 'estimativa, fonte não oficial' };
const capitalize = value => value.charAt(0).toUpperCase() + value.slice(1);
const QUOTE_KIND = { live: 'cached', cached: 'cached', test: 'test' };

/** Linhas de texto para "Copiar resumo". */
export function costSummaryText(summary) {
  if (!summary.rows.length) return [];
  return [
    `Custo estimado: ${costRange(summary.low, summary.high)}${summary.perPersonHigh !== summary.high ? ` (${costRange(summary.perPersonLow, summary.perPersonHigh)} por pessoa)` : ''}`,
    ...(summary.reference ? [`- Referência fora do total: ${referenceText(summary.reference)}`] : []),
    ...summary.rows.map(row => `- ${row.label}: ${costRange(row.low, row.high)}${row.kind === 'quote' ? ' (cotação, pode ter mudado)' : row.kind === 'seen' ? ' (preço observado, pode ter mudado)' : row.kind === 'sourced' ? ' (estimativa com preços de fonte)' : row.kind === 'estimate' ? ' (estimativa)' : row.kind === 'free' ? ` (${row.detail.toLowerCase()})` : ''}`)
  ];
}

/** Etiqueta de procedência de uma linha: { kind, options } para <Provenance>. */
export function costRowProvenance(row) {
  if (row.kind === 'quote') {
    if (row.quotes.some(quote => quote.expired)) {
      return { kind: 'unverified', options: { label: 'Preço expirado', detail: 'busque de novo para confirmar' } };
    }
    const [first] = row.quotes;
    return { kind: QUOTE_KIND[first.dataSource] ?? 'cached', options: { detail: `cotação de ${shortDate(first.fetchedAt)} · pode ter mudado` } };
  }
  if (row.kind === 'seen') {
    const dates = row.departureAt && row.returnAt ? `${shortDate(row.departureAt)}–${shortDate(row.returnAt)}` : null;
    return { kind: 'cached', options: { label: 'Preço observado', detail: [dates ? `voo de ${dates}` : null, (({ date, observed }) => `${observed ? 'visto' : 'consultado'} em ${date}`)(fareSeen(row.foundOn)), 'Travelpayouts', 'pode ter mudado'].filter(Boolean).join(' · ') } };
  }
  if (row.kind === 'sourced') return { kind: 'estimate', options: { label: 'Estimativa com preços de fonte', detail: [...new Set(row.sources.map(source => `${SOURCE_KIND[source.kind] ?? 'fonte'} de ${sourceDate(source.checkedOn)}`))].join('; ') } };
  if (row.kind === 'estimate') return { kind: 'estimate', options: { detail: 'faixa editorial, não é cotação' } };
  return { kind: 'calculated', options: { detail: row.detail } };
}

/** Etapa do Planner onde uma cotação vencida pode ser refeita, ou null. */
export function costRowRefreshStep(row) {
  return row.kind === 'quote' && row.step && row.quotes.some(quote => quote.expired) ? row.step : null;
}

/** Texto quando não há linha nenhuma para somar. */
export const COST_EMPTY = 'Ainda não há estimativa de custo para este destino. Complete as etapas Hospedagem e Voo.';

const editorialIn = local => Boolean(local?.region) && Object.values(local.parts ?? { all: { basis: 'editorial' } }).some(part => part.basis === 'editorial');

/** Frase com o que foi considerado na conta. */
export function costAssumptions(local) {
  return `${capitalize([
    local?.city ? `preços de ${local.city} com fonte e data onde indicado` : null,
    editorialIn(local) ? `faixa editorial: ${local.region}` : null,
    local?.assumedStay ? 'sem datas, considera 7 dias' : null,
    editorialIn(local) && local?.reviewedOn ? `faixa editorial revisada em ${new Date(`${local.reviewedOn}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}` : null,
    'estimativas sem compras, seguro e documentos'
  ].filter(Boolean).join(' · '))}.`;
}

/** Faixa × limite: 'within' (teto ≤ limite), 'over' (piso > limite) ou 'tight' (cruza). */
export const budgetStatus = (low, high, limit) => (high <= limit ? 'within' : low > limit ? 'over' : 'tight');

// within: a faixa inteira cabe (teto ≤ limite); over: a faixa inteira passa
// (piso > limite); tight: a faixa cruza o limite.
export const BUDGET_TEXT = {
  within: amount => `Cabe no seu orçamento de ${amount}.`,
  tight: amount => `Pode ultrapassar seu orçamento de ${amount}.`,
  over: amount => `Ultrapassa seu orçamento de ${amount}.`
};

/** Referência fora do total, em texto. */
export function referenceText(reference) {
  const dates = reference.departureAt && reference.returnAt ? `${shortDate(reference.departureAt)}–${shortDate(reference.returnAt)}` : reference.departureAt ? `ida ${shortDate(reference.departureAt)}` : null;
  return `${formatBRL(reference.amountBRL)} por pessoa${reference.oneWay ? ', só ida' : ', ida e volta'}${dates ? `, voo de ${dates}` : ''}${(({ date, observed }) => `, ${observed ? 'visto' : 'consultado'} em ${date}`)(fareSeen(reference.foundOn))} (Travelpayouts). Não entra no total: não é das suas datas.`;
}
