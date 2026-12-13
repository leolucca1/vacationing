// Auditoria offline do modelo e do armazenamento do Planner v0.
import assert from 'node:assert/strict';
import { COUNTRIES } from '../js/countries.dataset.js';
import {
  BUDGET_CATEGORIES, LINE_STATUSES, MAX_LINES, MAX_TRAVELERS, TRIP_SCHEMA_VERSION,
  addLine, createTrip, duplicateTrip, isEstimateLine, isoDate, normalizeChecklist, normalizeItinerary, normalizeLine, tripDayList, MAX_ITINERARY_TEXT, normalizeStore, normalizeTrip, removeLine,
  setChecklistItems, tripDays, tripMonth, tripStatus, tripTotals, updateLine, updateTrip
} from '../js/planner/trip.model.js';
import { createTripStore } from '../js/planner/trip.store.js';
import {
  AWARD_PROGRAMS, awardComparison, compareCashAndMiles, flightLine, flightSuggestion, localCostSuggestion, localLine, repriceLines
} from '../js/planner/planner.estimates.js';
import { priceStaleness, tripIcs } from '../js/planner/trip.export.js';
import { convertToBRL, currencyChoices, rateFor, rateTable } from '../js/planner/currency.js';

let counter = 0;
const idFactory = prefix => `${prefix}_test${String(++counter).padStart(4, '0')}`;
const now = new Date(2026, 10, 13);

// Criação e normalização.
const trip = createTrip({ countryKey: 'Japan', travelers: 2, budgetBRL: 30000, startDate: '2027-04-02', endDate: '2027-04-14', now, idFactory });
assert.equal(trip.countryKey, 'Japan');
assert.equal(trip.origin, 'GRU');
assert.equal(trip.cabin, 'economy');
assert.equal(trip.createdAt, '2026-11-13');
assert.deepEqual(trip.lines, []);
assert.equal(tripDays(trip), 13, 'conta o dia de ida e o de volta');
assert.equal(tripMonth(trip), 3);
assert.equal(createTrip({ countryKey: 'Japan', idFactory }).startDate, null);
assert.equal(tripDays({ startDate: '2027-04-02', endDate: null }), null);

assert.equal(isoDate('2027-02-29'), null, '2027 não é bissexto');
assert.equal(isoDate('2028-02-29'), '2028-02-29');
assert.equal(isoDate('29/02/2028'), null);
const swapped = normalizeTrip({ countryKey: 'Japan', startDate: '2027-05-10', endDate: '2027-05-01' }, { idFactory });
assert.deepEqual([swapped.startDate, swapped.endDate], ['2027-05-01', '2027-05-10'], 'datas invertidas são trocadas');
assert.equal(normalizeTrip({ countryKey: 'Japan', travelers: 40 }, { idFactory }).travelers, MAX_TRAVELERS);
assert.equal(normalizeTrip({ countryKey: 'Japan', travelers: 0 }, { idFactory }).travelers, 1);
assert.equal(normalizeTrip({ countryKey: 'Japan', origin: 'gig' }, { idFactory }).origin, 'GIG');
assert.equal(normalizeTrip({ countryKey: 'Japan', origin: '<x>' }, { idFactory }).origin, 'GRU');
assert.equal(normalizeTrip({ countryKey: 'Japan', budgetBRL: -5 }, { idFactory }).budgetBRL, null);
assert.equal(normalizeTrip({ countryKey: 'Atlantis' }, { countries: COUNTRIES, idFactory }), null, 'destino inexistente');
assert.equal(normalizeTrip(null), null);
assert.equal(normalizeTrip({}), null);

// Linhas de orçamento.
let edited = addLine(trip, { category: 'flights', amountBRL: 18600, status: 'estimate', note: 'GRU ⇄ NRT', source: { kind: 'traveling-estimate', model: 'pricing.engine', fx: 'PTAX 2026-11-13' } }, { now });
edited = addLine(edited, { category: 'lodging', amountBRL: '7200.5', status: 'quote', note: '  Hotel   em Shinjuku ' }, { now });
edited = addLine(edited, { category: 'insurance', amountBRL: 450, status: 'paid' }, { now });
edited = addLine(edited, { category: 'flights', amountBRL: 'abc' }, { now });
assert.equal(edited.lines.length, 3, 'valor inválido não entra');
assert.equal(edited.lines[1].amountBRL, 7200.5);
assert.equal(edited.lines[1].note, 'Hotel em Shinjuku');
assert.equal(edited.lines[0].source.model, 'pricing.engine');
assert.equal(normalizeTrip({ countryKey: 'Japan', lines: [{ amountBRL: 10, category: 'spaceship', status: 'maybe' }] }, { idFactory }).lines[0].category, 'other');
assert.equal(normalizeTrip({ countryKey: 'Japan', lines: [{ amountBRL: 10, status: 'maybe' }] }, { idFactory }).lines[0].status, 'estimate');
assert.equal(trip.lines.length, 0, 'funções não alteram o original');

// Roteiro dia a dia
const itineraryTrip = normalizeTrip({ countryKey: 'Japan', startDate: '2027-05-01', endDate: '2027-05-03', itinerary: {
  '2027-05-01': '  Templo\u0000 Senso-ji \n\n\n\n Asakusa ', '2027-05-02': '   ', '2027-05-09': 'fora da viagem', 'lixo': 'x', '2027-05-03': 42, '__proto__': 'x'
} }, { idFactory });
assert.deepEqual(itineraryTrip.itinerary, { '2027-05-01': 'Templo Senso-ji\n\nAsakusa' });
assert.equal(normalizeTrip({ countryKey: 'Japan', itinerary: [1, 2] }, { idFactory }).itinerary && Object.keys(normalizeTrip({ countryKey: 'Japan', itinerary: [1, 2] }, { idFactory }).itinerary).length, 0);
assert.deepEqual(normalizeTrip({ countryKey: 'Japan' }, { idFactory }).itinerary, {});
assert.equal(normalizeItinerary({ '2027-05-01': 'x'.repeat(5000) })['2027-05-01'].length, MAX_ITINERARY_TEXT);
const manyDays = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), 'a']));
assert.equal(Object.keys(normalizeItinerary(manyDays)).length, 60);
assert.deepEqual(tripDayList(itineraryTrip).map(day => [day.date, day.weekday]), [['2027-05-01', 'sábado'], ['2027-05-02', 'domingo'], ['2027-05-03', 'segunda-feira']]);
assert.deepEqual(tripDayList({ startDate: null, endDate: null }), []);
assert.ok(tripDayList({ startDate: '2027-01-01', endDate: '2029-01-01' }).length <= 60);

const totals = tripTotals(edited);
assert.equal(totals.total, 26250.5);
assert.equal(totals.perPerson, 13125.25);
assert.deepEqual(totals.byStatus, { estimate: 18600, quote: 7200.5, paid: 450 });
assert.equal(totals.byCategory.flights, 18600);
assert.equal(totals.remaining, 3749.5);
assert.equal(totals.overBudget, false);
assert.equal(totals.paidShare, 0.02);
assert.deepEqual(Object.keys(totals.byCategory), BUDGET_CATEGORIES.map(category => category.id));
assert.deepEqual(Object.keys(totals.byStatus), Object.keys(LINE_STATUSES));
const over = updateTrip(edited, { budgetBRL: 20000 }, { now });
assert.equal(tripTotals(over).overBudget, true);
assert.equal(tripTotals(over).remaining, -6250.5);
assert.equal(tripTotals(updateTrip(edited, { budgetBRL: null })).remaining, null);
assert.equal(tripTotals(createTrip({ countryKey: 'Japan', idFactory })).paidShare, 0);

const lodgingId = edited.lines[1].id;
const paidLodging = updateLine(edited, lodgingId, { status: 'paid', id: 'l_hacked' }, { now });
assert.equal(paidLodging.lines[1].id, lodgingId, 'id da linha não muda');
assert.equal(tripTotals(paidLodging).byStatus.paid, 7650.5);
assert.equal(removeLine(paidLodging, lodgingId).lines.length, 2);
let full = trip;
for (let index = 0; index < MAX_LINES + 5; index += 1) full = addLine(full, { amountBRL: 1 });
assert.equal(full.lines.length, MAX_LINES);

// Conjunto salvo: dados corrompidos, duplicados e versão.
assert.deepEqual(normalizeStore('lixo'), { version: TRIP_SCHEMA_VERSION, activeTripId: null, trips: [] });
const store = normalizeStore({ activeTripId: 't_none', trips: [edited, edited, { countryKey: 'Atlantis' }, null] }, { countries: COUNTRIES });
assert.equal(store.trips.length, 1, 'duplicados e destinos inválidos saem');
assert.equal(store.activeTripId, edited.id, 'ativo inexistente cai na primeira viagem');
assert.deepEqual(normalizeStore(JSON.parse(JSON.stringify(store)), { countries: COUNTRIES }), store, 'ida e volta por JSON');

// Armazenamento com leitura/escrita injetadas.
const memory = new Map();
const tripStore = createTripStore({
  countries: COUNTRIES,
  read: (key, fallback) => memory.has(key) ? JSON.parse(memory.get(key)) : fallback,
  write: (key, value) => { memory.set(key, JSON.stringify(value)); return true; }
});
let notified = 0;
tripStore.subscribe(() => { notified += 1; });
tripStore.save(edited);
const second = tripStore.save(createTrip({ countryKey: 'Portugal', idFactory }));
assert.equal(tripStore.trips.length, 2);
assert.equal(tripStore.activeTripId, second.id);
assert.equal(tripStore.findByCountry('Japan').id, edited.id);
tripStore.setActive(edited.id);
assert.equal(tripStore.active().id, edited.id);
tripStore.remove(edited.id);
assert.equal(tripStore.activeTripId, second.id, 'remover a ativa escolhe outra');
assert.equal(notified, 4);
assert.equal(JSON.parse(memory.get('traveling.trips')).trips.length, 1);
assert.equal(tripStore.persistent, true);
const blocked = createTripStore({ read: () => null, write: () => false });
blocked.save(createTrip({ countryKey: 'Japan', idFactory }));
assert.equal(blocked.persistent, false, 'armazenamento bloqueado é sinalizado');
assert.equal(blocked.trips.length, 1, 'mas a viagem continua na sessão');

// Dinheiro × milhas guardado na viagem: campo apagado some, não vira zero.
const withMiles = updateTrip(trip, { miles: { fareBRL: 9300, points: 70000, taxesBRL: 450, myCostPer1000BRL: null } });
assert.deepEqual(withMiles.miles, { fareBRL: 9300, points: 70000, taxesBRL: 450 });
assert.equal(updateTrip(trip, { miles: { fareBRL: '' } }).miles, undefined);

// Sugestões e comparação (planner.estimates.js).
assert.deepEqual(flightSuggestion({ cash: { brl: { low: 4630, high: 8160 } } }, { travelers: 2 }), { amountBRL: 15350, perLegLow: 4630, perLegHigh: 8160, roundTripLow: 5560, roundTripHigh: 9790, basis: { brlLow: 4630, brlHigh: 8160 } }, 'média × ida e volta (1,2 × trecho) × 2 pessoas');
assert.equal(flightSuggestion({ cash: { brl: null, usd: { low: 1, high: 2 } } }), null, 'sem câmbio, sem sugestão em reais');
assert.equal(flightSuggestion(null), null);
assert.equal(flightSuggestion({ cash: { usd: { low: 800, high: 1400 }, brl: { low: 1, high: 1 } } }, { travelers: 2, brlPerUsd: 5.5 }).amountBRL, 14520, 'converte do dólar uma vez: 1.100 × 5,5 × 1,2 (ida e volta) × 2');

// Gastos no destino: referência = 1 pessoa, 7 dias/7 noites, quarto simples.
const week = [{ localWeekBRL: [7000, 7000] }];
const localFor = (days, nights, travelers, lodging = 'simple') => localCostSuggestion(week, { days, nights, travelers, lodging }).amountBRL;
assert.equal(localFor(7, 7, 1), 7000, 'reproduz a referência');
assert.equal(localCostSuggestion(week).amountBRL, localFor(8, 7, 1), 'sem datas: igual a "1 semana" (7 noites, 8 dias)');
assert.equal(localFor(14, 13, 2), 21250, '2 pessoas dividem o quarto: 450 × 13 noites + 550 × 14 dias × 2');
assert.equal(localFor(14, 13, 3), 34800, '3 pessoas: 2 quartos');
assert.equal(localFor(7, 6, 1, 'hostel'), 4930, 'albergue: cama a 40% do quarto');
assert.ok(localFor(14, 13, 2, 'hostel') < localFor(14, 13, 2) && localFor(14, 13, 2) < localFor(14, 13, 2, 'comfort') && localFor(14, 13, 2, 'comfort') < localFor(14, 13, 2, 'superior'), 'categorias em ordem de preço');
assert.equal(localFor(305, 304, 2), 270270, 'estadia longa: após 28 dias, valores mensais');
assert.ok(localFor(305, 304, 2) < 7000 * (305 / 7) * 2 * 0.65, 'longa estadia não é a semana × 43,6 × 2');
const japan = localCostSuggestion([
  { localWeekBRL: [3000, 5000], region: 'Tóquio', reviewedOn: '2026-09-26' },
  { localWeekBRL: [2500, 6000], region: 'Quioto', reviewedOn: '2026-09-20' },
  { localWeekBRL: [0, 5000] }
], { days: 14, nights: 13, travelers: 2 });
assert.deepEqual([japan.weekLow, japan.weekHigh, japan.basis.weekMid, japan.regions, japan.reviewedOn], [2500, 6000, 4125, ['Tóquio', 'Quioto'], '2026-09-20'], 'média dos pontos médios; faixa do menor ao maior');
assert.ok(japan.low < japan.amountBRL && japan.amountBRL < japan.high);
assert.equal(localCostSuggestion([], { days: 7 }), null, 'sem perfil revisado, sem sugestão');
assert.equal(normalizeTrip({ countryKey: 'Japan', lodging: 'palacio' }, { idFactory }).lodging, 'simple');

// Portugal, 2 viajantes, 305 dias: o valor antigo (R$ 501.070) multiplicava a
// semana individual, com hospedagem, por 43,6 semanas e por 2 pessoas.
{
  const { DESTINATION_PROFILES } = await import('../js/destination.profiles.js');
  const { formatBRL } = await import('../js/planner/money.js');
  const portugal = DESTINATION_PROFILES.filter(profile => profile.countryKey === 'Portugal');
  let pt = createTrip({ countryKey: 'Portugal', travelers: 2, startDate: '2027-01-01', endDate: '2027-11-01', idFactory });
  assert.equal(tripDays(pt), 305);
  const suggestion = localCostSuggestion(portugal, { trip: pt });
  assert.ok(suggestion.amountBRL < 250_000 && suggestion.amountBRL > 150_000, `Portugal 305 dias × 2: ${suggestion.amountBRL}`);
  assert.ok(suggestion.amountBRL / 305 / 2 < 450, 'menos de R$ 450 por pessoa/dia em estadia longa');
  // Linha antiga, sem base: recalculada a partir da faixa gravada na descrição.
  pt = addLine(pt, { category: 'local', amountBRL: 501070, status: 'estimate', note: 'Hospedagem simples · 305 dias', source: { kind: 'traveling-estimate', model: 'discovery.localWeekBRL', detail: `faixa de ${formatBRL(4500)}–${formatBRL(7000)} por pessoa por semana (Lisboa e Sintra), revisada em 26/09/2026` } });
  const migrated = repriceLines(pt, {});
  assert.equal(migrated[0].amountBRL, suggestion.amountBRL, 'linha salva com o cálculo antigo é corrigida');
  assert.ok(migrated[0].source.basis.weekMid === 5750);
  assert.equal(repriceLines({ ...pt, lines: migrated }, {}), null, 'recalcular de novo não muda nada');
}

// Recalcular: viajantes, datas e hospedagem mudam as estimativas; valores do usuário não.
{
  let base = createTrip({ countryKey: 'Portugal', travelers: 2, startDate: '2027-05-01', endDate: '2027-05-14', idFactory });
  base = addLine(base, localLine(localCostSuggestion(week, { trip: base }).basis, base));
  base = addLine(base, flightLine({ usdLow: 800, usdHigh: 1400, route: 'GRU ⇄ LIS', cabin: 'economy' }, base, { rate: 5.5, date: '2026-11-13', label: 'PTAX' }));
  base = addLine(base, { category: 'lodging', amountBRL: 3000, status: 'quote', note: 'Hotel' });
  assert.deepEqual(base.lines.map(line => line.amountBRL), [21250, 14520, 3000]);
  const usd = { USD: { rate: 5.5, date: '2026-11-13', kind: 'live', label: 'PTAX' } };
  assert.equal(repriceLines(base, usd), null, 'sem mudança, nada a salvar');
  const three = updateTrip(base, { travelers: 3 });
  assert.deepEqual(repriceLines(three, usd).map(line => line.amountBRL), [34800, 21780, 3000], 'viajantes: quartos e passagens; cotação do usuário intacta');
  assert.match(repriceLines(three, usd)[0].note, /3 pessoas/);
  assert.equal(repriceLines(updateTrip(base, { lodging: 'comfort' }), usd)[0].amountBRL > 21250, true, 'hospedagem melhor custa mais');
  assert.equal(repriceLines(updateTrip(base, { endDate: '2027-05-07' }), usd)[0].amountBRL, 10400, '7 dias/6 noites, 2 pessoas');
  assert.equal(repriceLines(base, { USD: { rate: 6, date: '2026-11-14', kind: 'live' } })[1].amountBRL, 15840, 'câmbio novo recalcula a partir do dólar');
  assert.equal(repriceLines(base, {})?.[1]?.amountBRL ?? 14520, 14520, 'sem cotação do dólar, a passagem fica como está');
  assert.equal(isEstimateLine(base.lines[0]), true);
  assert.equal(isEstimateLine(base.lines[2]), false);
}

// Câmbio: tabela, conversão única e gastos em moeda estrangeira.
{
  const table = rateTable({
    snapshot: { date: '2026-11-13', rates: { EUR: { sell: 6.2 }, USD: { sell: 5.3 }, JPY: { sell: 0.0354 } }, sourceUrl: 'https://www.bcb.gov.br/' },
    live: { USD: { rate: 5.4, date: '2026-11-14', label: 'Cotação PTAX (BCB)' }, EUR: { rate: 6, date: '2026-11-01' }, XXX: { rate: -1, date: '2026-11-14' } }
  });
  assert.equal(table.USD.rate, 5.4, 'PTAX do dia vale mais que o boletim');
  assert.equal(table.EUR.rate, 6.2, 'cotação ao vivo mais antiga que o boletim é ignorada');
  assert.equal(table.XXX, undefined);
  assert.equal(rateFor('BRL', table).rate, 1);
  assert.deepEqual(convertToBRL(100, 'EUR', table), { amountBRL: 620, rate: 6.2, date: '2026-11-13' });
  assert.equal(convertToBRL(100, 'ABC', table), null);
  assert.equal(convertToBRL(12000, 'JPY', table).amountBRL, 424.8);
  assert.deepEqual(currencyChoices('EUR', table), ['BRL', 'EUR', 'USD']);
  assert.deepEqual(currencyChoices('JPY', table), ['BRL', 'JPY', 'USD', 'EUR']);

  let euro = addLine(createTrip({ countryKey: 'Portugal', idFactory }), { category: 'lodging', currency: 'eur', amount: 100, amountBRL: 0, status: 'quote' });
  assert.deepEqual([euro.lines[0].currency, euro.lines[0].amount], ['EUR', 100]);
  euro = { ...euro, lines: repriceLines(euro, table) };
  assert.equal(euro.lines[0].amountBRL, 620);
  assert.deepEqual(euro.lines[0].fx, { rate: 6.2, date: '2026-11-13' });
  assert.equal(repriceLines(euro, table), null, 'sem conversão dupla: o resultado não é convertido de novo');
  const later = rateTable({ snapshot: { date: '2026-11-20', rates: { EUR: { sell: 6.5 } } } });
  assert.equal(repriceLines(euro, later)[0].amountBRL, 650, 'nova cotação parte dos € 100, não dos R$ 620');
  assert.deepEqual(normalizeStore(JSON.parse(JSON.stringify({ trips: [euro] }))).trips[0].lines[0], euro.lines[0], 'moeda sobrevive ao armazenamento');
  const inReais = updateLine(euro, euro.lines[0].id, { currency: 'BRL', amountBRL: 100 });
  assert.deepEqual([inReais.lines[0].currency, inReais.lines[0].amount, inReais.lines[0].fx, inReais.lines[0].amountBRL], [undefined, undefined, undefined, 100]);
  assert.equal(normalizeLine({ amountBRL: 50, currency: 'BRL', amount: 9 }).currency, undefined, 'real não é moeda estrangeira');
  assert.equal(tripTotals(euro).total, 620, 'totais somam só reais');
}

// Milhas: comparação automática por programa.
{
  const estimate = { distanceKm: 8000, cash: { usd: { low: 800, high: 1400 } }, awards: { 'LATAM Pass': { low: 30000, high: 50000 }, Smiles: { low: 32000, high: 54000 }, Azul: { low: 31000, high: 52000 } } };
  const auto = awardComparison({ estimate, travelers: 1, brlPerUsd: 5 });
  assert.equal(auto.cashBRL, 6600, 'US$ 1.100 × 5 × 1,2 (bilhete de ida e volta)');
  assert.equal(auto.cashSource, 'estimate');
  assert.deepEqual(auto.options.map(option => [option.name, option.miles, option.feesBRL, option.effectiveBRL]), [
    ['Azul Fidelidade', 83000, 850, 2180],
    ['Smiles', 86000, 850, 2400],
    ['LATAM Pass', 80000, 850, 3090]
  ], 'milhas × milheiro de referência + taxas, do menor custo efetivo ao maior');
  assert.equal(auto.best.name, 'Azul Fidelidade');
  assert.equal(auto.best.savingBRL, 4420);
  assert.equal(auto.recommendation, null, 'milhas por distância e milheiro de referência: sem veredito');
  assert.equal(auto.verifiable, false);
  assert.equal(awardComparison({ estimate, travelers: 2, brlPerUsd: 5 }).options[0].miles, 166000, '2 pessoas: dobro de milhas');
  const own = awardComparison({ estimate, travelers: 1, brlPerUsd: 5, myCostPer1000BRL: 200 });
  assert.equal(own.recommendation, null, 'mesmo com milheiro próprio, as milhas são estimadas: sem veredito');
  assert.equal(own.best.name, 'LATAM Pass', 'com o mesmo milheiro, vence quem pede menos milhas');
  assert.ok(own.best.savingBRL < 0);
  const quoted = awardComparison({ estimate, travelers: 1, brlPerUsd: 5, cashBRL: 5000 });
  assert.deepEqual([quoted.cashBRL, quoted.cashSource], [5000, 'quote'], 'usa o preço que o usuário cotou');
  assert.equal(awardComparison({ estimate, travelers: 1, brlPerUsd: null }), null, 'sem câmbio, sem comparação');
  assert.ok(awardComparison({ estimate, travelers: 1, brlPerUsd: 5, domestic: true }).best.feesBRL < auto.best.feesBRL, 'taxas domésticas menores');
  assert.deepEqual(AWARD_PROGRAMS.map(program => program.name), ['LATAM Pass', 'Smiles', 'Azul Fidelidade']);
}
assert.equal(compareCashAndMiles({ fareBRL: 3000 }), null);
const cashVsMiles = compareCashAndMiles({ fareBRL: 3000, points: 40000, taxesBRL: 200, myCostPer1000BRL: 50 });
assert.equal(cashVsMiles.perThousand, 70);
assert.equal(cashVsMiles.better, 'points', 'R$ 70 por mil > milheiro de R$ 50');
assert.equal(compareCashAndMiles({ fareBRL: 3000, points: 40000, taxesBRL: 200, myCostPer1000BRL: 90 }).better, 'cash');
assert.equal(compareCashAndMiles({ fareBRL: 3000, points: 40000, taxesBRL: 200 }).better, null);
assert.ok(compareCashAndMiles({ fareBRL: 300, points: 40000, taxesBRL: 500 }).error, 'taxas acima do preço');

console.log('Planner: modelo, totais, normalização, armazenamento, sugestões e milhas verificados.');

// Passo a passo: etapa salva e progresso.
{
  const { PLANNER_STEPS, tripProgress } = await import('../js/planner/trip.model.js');
  assert.equal(PLANNER_STEPS.length, 7);
  assert.deepEqual(PLANNER_STEPS.map(step => step.id), ['destination', 'dates', 'stay', 'flight', 'budget', 'prep', 'summary']);
  const fresh = createTrip({ countryKey: 'Japan', idFactory });
  assert.equal(fresh.step, 1);
  assert.equal(fresh.entryReviewed, false);
  assert.equal(normalizeTrip({ countryKey: 'Japan', step: 99 }, { idFactory }).step, 7);
  assert.equal(normalizeTrip({ countryKey: 'Japan', step: 'x' }, { idFactory }).step, 1);
  assert.equal(normalizeTrip({ countryKey: 'Japan', entryReviewed: 'yes' }, { idFactory }).entryReviewed, false);
  let progress = tripProgress(fresh);
  assert.deepEqual(progress.done, [true, false, false, false, false, false, false]);
  assert.equal(progress.next, 2);
  assert.equal(progress.completed, 1);
  let planned = updateTrip(fresh, { startDate: '2027-04-02', endDate: '2027-04-10', budgetBRL: 20000, entryReviewed: true, stay: 'hosted', step: 4 });
  planned = addLine(planned, { category: 'flights', amountBRL: 9000 });
  progress = tripProgress(planned);
  assert.deepEqual(progress.done, [true, true, true, true, true, true, true]);
  assert.equal(progress.next, null);
  assert.equal(planned.step, 4);
  assert.equal(tripProgress(updateTrip(planned, { budgetBRL: null })).done[4], false, 'sem orçamento nem outros gastos');
  console.log('Planner: passo a passo (etapas, progresso e etapa salva) verificado.');
}

// Escolhas por toque: mês, duração, grupo, pagamento, estilo e interesses.
{
  const { TRIP_DURATIONS, tripProgress } = await import('../js/planner/trip.model.js');
  const base = createTrip({ countryKey: 'Japan', idFactory });
  assert.equal(base.month, null);
  assert.deepEqual(base.interests, []);
  const chosen = updateTrip(base, { month: 4, duration: 10, group: 'couple', payWith: 'miles', style: 'balanced', interests: ['food', 'food', 'spaceship', 'culture'] });
  assert.equal(tripMonth(chosen), 4, 'mês escolhido vale sem datas');
  assert.equal(tripDays(chosen), 10, 'duração escolhida vale sem datas');
  assert.deepEqual(chosen.interests, ['food', 'culture'], 'interesses sem repetição nem valores desconhecidos');
  assert.deepEqual([0, 1, 3, 4].map(index => tripProgress(chosen).done[index]), [true, true, true, true]);
  assert.equal(tripProgress(chosen).done[2], false, 'hospedagem ainda não escolhida');
  assert.equal(tripProgress(updateTrip(chosen, { stay: 'own' })).done[2], true);
  const invalid = updateTrip(base, { month: 12, duration: 4, group: 'x', payWith: 'x', style: 'x', transport: 'x' });
  assert.deepEqual([invalid.month, invalid.duration, invalid.group, invalid.payWith, invalid.style, invalid.transport], [null, null, null, null, null, null]);
  const exact = updateTrip(chosen, { startDate: '2027-09-01', endDate: '2027-09-05' });
  assert.equal(tripMonth(exact), 8, 'datas exatas têm prioridade sobre o mês');
  assert.equal(tripDays(exact), 5, 'datas exatas têm prioridade sobre a duração');
  assert.ok(TRIP_DURATIONS.every(item => Number.isInteger(item.days) && item.label));
  // Cidade do destino: só formato válido e do mesmo país.
  const { normalizeCity } = await import('../js/planner/trip.model.js');
  assert.equal(normalizeCity({ id: 'BR-1', name: 'São Paulo', lat: -23.5471, lng: -46.6361, region: 'São Paulo' }).lat, -23.547);
  assert.equal(normalizeCity({ id: 'x', name: 'A', lat: 0, lng: 0 }), null);
  assert.equal(normalizeCity({ id: 'BR-1', name: 'A', lat: 120, lng: 0 }), null);
  const withCity = normalizeTrip({ countryKey: 'Japan', city: { id: 'JP-3', name: 'Kyoto', lat: 35.02, lng: 135.75 } }, { countries: COUNTRIES, idFactory });
  assert.equal(withCity.city.name, 'Kyoto');
  assert.equal(normalizeTrip({ countryKey: 'Japan', city: { id: 'BR-3', name: 'Recife', lat: -8, lng: -35 } }, { countries: COUNTRIES, idFactory }).city, null, 'cidade de outro país é descartada');
  assert.equal(createTrip({ countryKey: 'Japan', city: { id: 'JP-3', name: 'Kyoto', lat: 35.02, lng: 135.75 }, idFactory }).city.id, 'JP-3');
  console.log('Planner: escolhas por toque verificadas.');
}

// ---------- Fase 1: checklist por viagem, duplicar, excluir e desfazer ----------
{
  // Checklist guardado na viagem: só chaves do próprio destino e só "true".
  assert.deepEqual(normalizeChecklist({ 'Japan:0:1': true, 'Italy:0:1': true, 'Japan:x': 'sim' }, 'Japan'), { 'Japan:0:1': true });
  assert.deepEqual(createTrip({ countryKey: 'Japan', idFactory }).checklist, {});

  // Duas viagens ao mesmo país têm checklists independentes.
  const a = createTrip({ countryKey: 'Japan', idFactory });
  const b = createTrip({ countryKey: 'Japan', idFactory });
  const aDone = setChecklistItems(a, ['Japan:0:0', 'Japan:0:1'], true);
  assert.deepEqual(aDone.checklist, { 'Japan:0:0': true, 'Japan:0:1': true });
  assert.deepEqual(b.checklist, {}, 'marcar na viagem A não marca na B');
  assert.deepEqual(setChecklistItems(aDone, ['Japan:0:0'], false).checklist, { 'Japan:0:1': true });

  // Migração da versão 1: cada viagem herda o progresso antigo do país dela;
  // dados da versão 2 não são tocados.
  const legacy = { 'Japan:0:0': true, 'Japan:0:1': false, 'Italy:1:0': true };
  const migrated = normalizeStore({ version: 1, trips: [a, createTrip({ countryKey: 'Italy', idFactory })] }, { countries: COUNTRIES, legacyChecklist: legacy });
  assert.equal(migrated.version, TRIP_SCHEMA_VERSION);
  assert.deepEqual(migrated.trips[0].checklist, { 'Japan:0:0': true });
  assert.deepEqual(migrated.trips[1].checklist, { 'Italy:1:0': true });
  const current = normalizeStore({ version: 2, trips: [b] }, { countries: COUNTRIES, legacyChecklist: legacy });
  assert.deepEqual(current.trips[0].checklist, {}, 'versão 2 não herda de novo');

  // Store: migração grava o formato novo uma vez, sem apagar a chave antiga.
  const memory = new Map([
    ['traveling.trips', JSON.stringify({ version: 1, activeTripId: a.id, trips: [a] })],
    ['traveling.checklist', JSON.stringify(legacy)]
  ]);
  const io = {
    countries: COUNTRIES,
    read: (key, fallback) => memory.has(key) ? JSON.parse(memory.get(key)) : fallback,
    write: (key, value) => { memory.set(key, JSON.stringify(value)); return true; }
  };
  const store = createTripStore(io);
  assert.deepEqual(store.trips[0].checklist, { 'Japan:0:0': true });
  assert.equal(JSON.parse(memory.get('traveling.trips')).version, TRIP_SCHEMA_VERSION, 'formato novo gravado');
  assert.ok(memory.has('traveling.checklist'), 'chave antiga preservada');
  const backup = JSON.parse(memory.get('traveling.trips.backup-v1'));
  assert.equal(backup.data.version, 1, 'backup guarda o conjunto antigo intacto');
  assert.equal(backup.data.trips[0].id, a.id);
  // Abrir de novo: já está na versão 2, não migra nem mexe no backup.
  const backupBefore = memory.get('traveling.trips.backup-v1');
  createTripStore(io);
  assert.equal(memory.get('traveling.trips.backup-v1'), backupBefore, 'migração roda uma vez só');
  // Backup bloqueado: nada é gravado, o conjunto antigo continua no armazenamento.
  const locked = new Map([['traveling.trips', JSON.stringify({ version: 1, trips: [a] })]]);
  const lockedStore = createTripStore({
    countries: COUNTRIES,
    read: (key, fallback) => locked.has(key) ? JSON.parse(locked.get(key)) : fallback,
    write: key => key !== 'traveling.trips.backup-v1' && (locked.set(key, 'x'), true)
  });
  assert.equal(JSON.parse(locked.get('traveling.trips')).version, 1, 'sem backup, o formato antigo não é sobrescrito');
  assert.equal(lockedStore.trips.length, 1, 'mas as viagens abrem normalmente na sessão');

  // Duplicar: id novo, logo depois da original, checklist e conferência zerados.
  store.save(updateTrip(store.trips[0], { entryReviewed: true }));
  const copy = store.duplicate(a.id);
  assert.notEqual(copy.id, a.id);
  assert.equal(store.trips.length, 2);
  assert.equal(store.trips[1].id, copy.id);
  assert.deepEqual(copy.checklist, {});
  assert.equal(copy.entryReviewed, false);
  assert.equal(copy.countryKey, 'Japan');
  assert.equal(duplicateTrip(a, { idFactory }).id.startsWith('t_'), true);

  // Excluir remove exatamente uma viagem; desfazer devolve na mesma posição.
  const third = store.save(createTrip({ countryKey: 'Portugal', idFactory }));
  const removed = store.remove(copy.id);
  assert.equal(removed.trip.id, copy.id);
  assert.equal(removed.index, 1);
  assert.deepEqual(store.trips.map(item => item.id), [a.id, third.id], 'as outras viagens continuam');
  assert.deepEqual(store.get(a.id).checklist, { 'Japan:0:0': true }, 'checklist da outra viagem intacto');
  assert.equal(store.remove('t_naoexiste'), null);
  store.restore(removed);
  assert.deepEqual(store.trips.map(item => item.id), [a.id, copy.id, third.id]);
  assert.equal(store.restore(removed), null, 'não duplica ao desfazer duas vezes');

  // Situação pela data, só com ida e volta exatas.
  const dated = createTrip({ countryKey: 'Japan', startDate: '2026-11-10', endDate: '2026-11-20', idFactory });
  assert.equal(tripStatus(dated, new Date(2026, 10, 1)), 'planned');
  assert.equal(tripStatus(dated, new Date(2026, 10, 15)), 'ongoing');
  assert.equal(tripStatus(dated, new Date(2026, 10, 25)), 'completed');
  assert.equal(tripStatus(createTrip({ countryKey: 'Japan', idFactory })), 'planned');
  console.log('Planner: checklist por viagem, migração, duplicar, excluir e desfazer verificados.');
}

// Oferta de fornecedor anexada à viagem (fase 3.3): só resumo e referência, validados.
{
  let id = 0;
  const idFactory = prefix => `${prefix}_offer${String(++id).padStart(4, '0')}`;
  const base = createTrip({ countryKey: 'Portugal', travelers: 2, idFactory });
  const source = { kind: 'provider-offer', provider: 'duffel', offerId: 'off_123', dataSource: 'live', fetchedAt: '2026-11-15T12:00:00Z', expiresAt: '2026-11-15T12:30:00Z', summary: 'TAP · GRU→LIS', url: 'https://example.com/reserva' };
  const withOffer = addLine(base, { category: 'flights', status: 'quote', amountBRL: 8420.5, note: 'TAP', source }, { idFactory });
  assert.deepEqual(withOffer.lines[0].source, source);
  assert.equal(tripTotals(withOffer).byCategory.flights, 8420.5, 'entra no orçamento');
  const clean = raw => addLine(base, { category: 'flights', amountBRL: 1, source: { ...source, ...raw } }, { idFactory }).lines[0].source;
  assert.equal(clean({ url: 'http://example.com' }).url, undefined, 'só https');
  assert.equal(clean({ url: 'javascript:alert(1)' }).url, undefined);
  assert.equal(clean({ dataSource: 'magic' }), undefined, 'origem desconhecida descarta a referência');
  assert.equal(clean({ fetchedAt: 'ontem' }), undefined);
  assert.equal(clean({ provider: 'Duffel Inc' }), undefined);
  assert.equal(clean({ expiresAt: 'logo' }).expiresAt, undefined);
  console.log('Planner: ofertas de fornecedor anexadas à viagem verificadas.');
}

// Quanto vai custar (resumo): estimativas, cotações anexadas, gastos anotados e orçamento.
{
  const { tripCostSummary, localCostRange, costSummaryText, costRowProvenance, costRowRefreshStep } = await import('../js/planner/cost.model.js');
  const { DESTINATION_PROFILES } = await import('../js/destination.profiles.js');
  let id = 0;
  const idFactory = prefix => `${prefix}_cost${String(++id).padStart(4, '0')}`;
  const at = new Date('2026-11-15T12:10:00Z');
  const base = createTrip({ countryKey: 'Portugal', travelers: 2, startDate: '2027-04-03', endDate: '2027-04-10', budgetBRL: 20000, idFactory });

  const local = localCostRange(DESTINATION_PROFILES, base);
  assert.ok(local, 'Portugal tem perfil revisado');
  assert.equal(local.days, 8);
  assert.equal(local.nights, 7);
  assert.equal(local.assumedStay, false);
  assert.ok(local.low.total < local.high.total);
  assert.equal(localCostRange(DESTINATION_PROFILES, { ...base, countryKey: 'Nowhere' }), null);
  const undated = localCostRange(DESTINATION_PROFILES, { ...base, startDate: null, endDate: null });
  assert.equal(undated.assumedStay, true);
  assert.equal(undated.days, 8);
  assert.equal(undated.nights, 7, '#61: orçamento inicial = opção "1 semana" (7 noites)');
  const { TRIP_DURATIONS: DURATIONS, tripNights: nightsOf, updateTrip: updateAny, createTrip: createAny } = await import('../js/planner/trip.model.js');
  const weekOption = DURATIONS.find(item => item.label === '1 semana');
  assert.equal(weekOption.days - 1, undated.nights, '#61: "1 semana" e orçamento inicial usam as mesmas 7 noites');
  assert.equal(nightsOf({ duration: weekOption.days }), 7);
  assert.equal(updateAny(createAny({ countryKey: 'Chile', idFactory }), { duration: 7 }).duration, 8, '#61: viagem salva com 7 dias migra para 1 semana');
  const region = DESTINATION_PROFILES.find(profile => profile.countryKey === 'Portugal');
  const narrowed = localCostRange(DESTINATION_PROFILES, { ...base, profileId: region.id });
  assert.ok(narrowed.low.total >= local.low.total && narrowed.high.total <= local.high.total, 'região escolhida restringe a faixa');

  const flight = { low: 4000, high: 6000 };
  const estimate = tripCostSummary({ trip: base, flight, local, now: at });
  assert.deepEqual(estimate.rows.map(row => [row.id, row.kind]), [['flights', 'estimate'], ['lodging', 'estimate'], ['food', 'estimate'], ['transport', 'estimate'], ['activities', 'estimate']]);
  assert.equal(estimate.rows[0].low, 8000, 'passagem × viajantes');
  assert.equal(estimate.rows[0].high, 12000);
  assert.equal(estimate.low, estimate.rows.reduce((sum, row) => sum + row.low, 0));
  assert.equal(estimate.perPersonHigh, Math.round(estimate.high / 2));
  assert.deepEqual(estimate.incomplete, []);
  assert.ok(['within', 'tight', 'over'].includes(estimate.budget.status));

  // Cotação anexada substitui a estimativa da categoria; vencida aparece como tal.
  const source = { kind: 'provider-offer', provider: 'mock', offerId: 'o1', dataSource: 'test', fetchedAt: '2026-11-15T12:00:00Z', expiresAt: '2026-11-15T12:05:00Z' };
  let quoted = addLine(base, { category: 'flights', status: 'quote', amountBRL: 9000.5, note: 'Voo de teste', source }, { idFactory });
  quoted = addLine(quoted, { category: 'lodging', status: 'quote', amountBRL: 1500, note: 'Hotel', source: { ...source, offerId: 'h1', expiresAt: undefined } }, { idFactory });
  quoted = addLine(quoted, { category: 'insurance', status: 'paid', amountBRL: 300, note: 'Seguro', source: { kind: 'user' } }, { idFactory });
  quoted = addLine(quoted, { category: 'flights', status: 'estimate', amountBRL: 99999, note: 'antiga', source: { kind: 'traveling-estimate', model: 'pricing.engine' } }, { idFactory });
  const withQuotes = tripCostSummary({ trip: quoted, flight, local, now: at });
  const byId = Object.fromEntries(withQuotes.rows.map(row => [row.id, row]));
  assert.equal(byId.flights.kind, 'quote');
  assert.equal(byId.flights.low, 9000.5);
  assert.equal(byId.flights.quotes[0].expired, true);
  assert.equal(byId.lodging.quotes[0].expired, false, 'sem prazo não vence');
  assert.equal(byId.own.low, 300);
  assert.equal(byId.own.detail, 'Seguro e documentos');
  assert.ok(withQuotes.high < 99999, 'estimativas antigas guardadas não entram (o cálculo é refeito)');
  assert.equal(costRowProvenance(byId.flights).options.label, 'Preço expirado');
  assert.equal(costRowRefreshStep(byId.flights), 4, 'cotação vencida oferece atualizar na etapa Voo');
  assert.equal(costRowProvenance(byId.lodging).kind, 'test', 'dados de teste declarados');
  assert.equal(costRowRefreshStep(byId.lodging), null);
  assert.ok(costSummaryText(withQuotes)[0].startsWith('Custo estimado: '));

  // Caso auditado: GRU → Santiago, dezembro, 1 pessoa, 14 noites, quarto simples.
  {
    const { costProfile, costAssumptions, BUDGET_TEXT, budgetStatus, referenceText } = await import('../js/planner/cost.model.js');
    const rates = { USD: { rate: 5.6934, date: '2026-12-04' }, EUR: { rate: 6.5076, date: '2026-11-23' }, CLP: { rate: 0.005882, date: '2026-11-23' } };
    const scl = createTrip({ countryKey: 'Chile', city: { id: 'CL-1', name: 'Santiago', lat: -33.45, lng: -70.66 }, startDate: '2026-12-10', endDate: '2026-12-24', travelers: 1, stay: 'hotel', lodging: 'simple', idFactory });
    assert.equal(costProfile(DESTINATION_PROFILES, scl).region, 'Santiago e Valparaíso', 'Santiago em dezembro não usa o perfil de esqui dos Andes');
    const julyAndes = costProfile(DESTINATION_PROFILES, { ...scl, city: null, startDate: '2026-07-10', endDate: '2026-07-24' });
    assert.ok(julyAndes, 'sem cidade, ainda há perfil');
    const sclLocal = localCostRange(DESTINATION_PROFILES, scl, rates);
    assert.equal(sclLocal.nights, 14);
    for (const key of ['lodging', 'food', 'transport', 'activities']) assert.equal(sclLocal.parts[key].basis, 'sourced', `${key}: preço de Santiago com fonte`);
    // Hospedagem cobrada por quarto e noite, conforme a ocupação.
    const lodgingFor = travelers => localCostRange(DESTINATION_PROFILES, { ...scl, travelers }, rates).parts.lodging;
    const one = lodgingFor(1);
    assert.deepEqual(one.rooms, { double: 0, single: 1 }, '1 adulto: 1 quarto individual');
    assert.equal(one.low, Math.round(18000 * 14 * 0.005882 * 100) / 100, '1 adulto: 14 × CLP 18.000 (quarto individual inteiro)');
    assert.equal(one.high, Math.round(72 * 14 * 5.6934 * 100) / 100, '1 adulto: teto 14 × US$ 72');
    const two = lodgingFor(2);
    assert.deepEqual(two.rooms, { double: 1, single: 0 }, '2 adultos: 1 quarto duplo');
    assert.equal(two.low, Math.round(25000 * 14 * 0.005882 * 100) / 100, '2 adultos: 14 × CLP 25.000, não 2 × individual nem metade');
    assert.ok(two.low !== one.low * 2 && two.low !== one.low / 2, 'quarto não é duplicado nem dividido');
    assert.equal(two.high, one.high, '2 adultos dividem o mesmo quarto: teto igual ao de 1 quarto');
    const three = lodgingFor(3);
    assert.deepEqual(three.rooms, { double: 1, single: 1 }, '3 adultos: duplo + individual');
    assert.equal(Math.round(three.low * 100), Math.round((25000 + 18000) * 14 * 0.005882 * 100));
    assert.ok(one.sources.every(source => source.unit === 'por quarto e noite' && source.occupancy), 'fonte com unidade e ocupação');
    assert.match(one.sources[0].label, /Hostal Forestal.*individual.*18.000.*ocupação: 1 adulto/);
    for (const key of ['lodging', 'transport', 'activities']) assert.ok(sclLocal.parts[key].covers, `${key}: diz o que cobre`);
    assert.match(sclLocal.parts.transport.covers, /não inclui traslado/);
    assert.equal(Math.round(sclLocal.parts.transport.high), Math.round(15 * 4 * 895 * 0.005882), 'metrô = dias × 4 × tarifa pico');
    assert.ok(!costAssumptions(sclLocal).includes('Andes'), 'o resumo não cita os Andes');
    const comfort = localCostRange(DESTINATION_PROFILES, { ...scl, lodging: 'comfort' }, rates);
    assert.equal(comfort.parts.lodging.basis, 'editorial', 'categoria sem fonte continua estimativa editorial');
    const noRates = localCostRange(DESTINATION_PROFILES, scl, null);
    assert.equal(noRates.parts.food.basis, 'editorial', 'sem câmbio, sem conversão de preço em peso');
    // Traslado do aeroporto: categoria própria, com tarifa oficial ou estimativa rotulada (fonte não oficial).
    assert.equal(sclLocal.parts.transfer.basis, 'sourced', 'Santiago: traslado Centropuerto com fonte');
    assert.ok(tripCostSummary({ trip: scl, local: sclLocal, now: at }).rows.some(row => row.id === 'transfer'), 'Santiago: linha de traslado');
    const { CITY_PRICES } = await import('../js/planner/city.prices.js');
    for (const [key, entry] of Object.entries(CITY_PRICES)) {
      if (!entry.items.airport) continue;
      const item = entry.items.airport;
      assert.ok(item.url?.startsWith('https://') && item.label && /^\d{4}-\d{2}-\d{2}$/.test(item.checkedOn) && item.currency && ['official', 'estimate'].includes(item.kind), `${key}: traslado com url, rótulo, data, moeda e tipo official ou estimate`);
    }
    const rome = createTrip({ countryKey: 'Italy', city: { id: 'IT-1', name: 'Roma', lat: 41.9, lng: 12.5 }, startDate: '2026-12-10', endDate: '2026-12-17', travelers: 2, stay: 'hotel', lodging: 'simple', idFactory });
    const romeLocal = localCostRange(DESTINATION_PROFILES, rome, rates);
    assert.equal(romeLocal.parts.transfer.low, Math.round(14 * 2 * 2 * 6.5076 * 100) / 100, 'Roma: 2 pessoas × 2 trechos × EUR 14 (Leonardo Express)');
    assert.equal(romeLocal.parts.transfer.basis, 'sourced');
    const romeRow = tripCostSummary({ trip: rome, local: romeLocal, now: at }).rows.find(row => row.id === 'transfer');
    assert.equal(romeRow.label, 'Traslado do aeroporto');
    assert.ok(romeRow.sources[0].url && romeRow.sources[0].checkedOn && romeRow.sources[0].currency === 'EUR', 'linha de traslado com fonte, data e moeda');
    // Documentos com valor: só o que o país exige; passaporte fora de viagem nacional.
    const { documentFeesFor, DOCUMENT_FEES } = await import('../js/planner/document.fees.js');
    for (const fee of DOCUMENT_FEES) assert.ok(fee.url.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(fee.checkedOn) && fee.currency && fee.amount > 0, `${fee.id}: taxa com url, data e moeda`);
    const feeIds = key => documentFeesFor(key, COUNTRIES[key], rates).map(fee => fee.id);
    assert.deepEqual(feeIds('United States of America'), ['passport', 'us-visa']);
    assert.deepEqual(feeIds('United Kingdom'), ['passport', 'uk-eta']);
    assert.deepEqual(feeIds('Canada'), ['passport', 'ca-eta']);
    assert.deepEqual(feeIds('Portugal'), ['passport'], 'país sem visto: só o passaporte');
    assert.deepEqual(feeIds('Mexico'), ['passport'], 'México: sem taxa publicada para brasileiros');
    assert.equal(documentFeesFor('Brazil', COUNTRIES.Brazil, rates).length, 0, 'viagem nacional: sem taxa de documento');
    assert.equal(documentFeesFor('United States of America', COUNTRIES['United States of America'], rates).find(fee => fee.id === 'us-visa').amountBRL, Math.round(185 * 5.6934 * 100) / 100);
    // Datas exatas: tarifa observada de outros dias fica fora do total, como referência.
    const otherDays = { amount: 1617, foundOn: '2026-11-30', departureAt: '2026-12-16T22:40:00-03:00', returnAt: '2026-12-20T06:15:00-03:00' };
    const sclSummary = tripCostSummary({ trip: scl, local: sclLocal, flight: { low: 1980, high: 3480 }, seen: otherDays, now: at });
    const sclFlight = sclSummary.rows.find(row => row.id === 'flights');
    assert.deepEqual([sclFlight.kind, sclFlight.low, sclFlight.high], ['estimate', 1980, 3480], 'passagem segue estimada para 10–24/12');
    assert.equal(sclSummary.reference.amountBRL, 1617, 'tarifa de 16–20/12 vira referência');
    assert.equal(sclSummary.low, sclSummary.rows.reduce((sum, row) => sum + row.low, 0), 'referência não entra no total');
    assert.match(referenceText(sclSummary.reference), /Não entra no total/);
    const sameDays = tripCostSummary({ trip: scl, local: sclLocal, flight: { low: 1980, high: 3480 }, seen: { ...otherDays, departureAt: '2026-12-10T08:00:00-03:00', returnAt: '2026-12-24T20:00:00-03:00' }, now: at });
    assert.deepEqual([sameDays.rows[0].kind, sameDays.rows[0].low, sameDays.reference], ['seen', 1617, null], 'mesmas datas: preço observado entra no total');
    assert.equal(costRowProvenance(sameDays.rows[0]).options.label, 'Preço observado');
    assert.equal(costRowProvenance(sclSummary.rows.find(row => row.id === 'food')).options.label, 'Estimativa com preços de fonte');

    // Alertas de orçamento: faixa toda abaixo, cruzando e toda acima do limite.
    const withBudget = budgetBRL => tripCostSummary({ trip: { ...scl, budgetBRL }, local: sclLocal, flight: { low: 1980, high: 3480 }, now: at }).budget;
    const { low: totalLow, high: totalHigh } = sclSummary;
    assert.equal(withBudget(totalHigh).status, 'within', 'teto igual ao limite: cabe');
    assert.equal(withBudget(totalHigh + 1000).status, 'within', 'faixa inteira abaixo: cabe');
    assert.equal(withBudget(totalLow - 1).status, 'over', 'faixa inteira acima: ultrapassa');
    assert.equal(withBudget(totalLow).status, 'tight', 'piso igual ao limite: pode ultrapassar');
    assert.equal(BUDGET_TEXT.within('R$ 1'), 'Cabe no seu orçamento de R$ 1.');
    assert.equal(BUDGET_TEXT.over('R$ 1'), 'Ultrapassa seu orçamento de R$ 1.');
    // Caso pedido: R$ 7.360–15.450 com limite de R$ 10 mil, e as duas pontas.
    assert.equal(BUDGET_TEXT[budgetStatus(7360, 15450, 10000)]('R$ 10.000'), 'Pode ultrapassar seu orçamento de R$ 10.000.');
    assert.equal(budgetStatus(7360, 9800, 10000), 'within');
    assert.equal(budgetStatus(10200, 15450, 10000), 'over');
    const legacyRange = { trip: { ...scl, budgetBRL: 10000, lines: [] }, local: null, flight: null, now: at };
    const fixed = tripCostSummary(legacyRange);
    assert.equal(fixed.budget, null, 'sem linhas, sem alerta');
    const crossing = withBudget(10000);
    assert.ok(totalLow < 10000 && totalHigh > 10000, `Santiago (R$ ${totalLow}–${totalHigh}) cruza R$ 10 mil`);
    assert.equal(crossing.status, 'tight');
    assert.ok(BUDGET_TEXT[crossing.status]('R$ 10.000').startsWith('Pode ultrapassar seu orçamento'));
    console.log(`Santiago 10–24/12: R$ ${totalLow}–${totalHigh}; com limite de R$ 10.000 → ${BUDGET_TEXT[crossing.status]('R$ 10.000')}`);
  }

  // Sem nada para estimar: avisa o que falta, sem inventar valor.
  const empty = tripCostSummary({ trip: { ...base, countryKey: 'Nowhere' }, flight: null, local: null, now: at });
  assert.deepEqual(empty.rows, []);
  assert.deepEqual(empty.incomplete, ['Passagens', 'Hospedagem', 'Gastos no destino']);
  assert.equal(empty.budget, null);
  assert.deepEqual(costSummaryText(empty), []);
  const over = tripCostSummary({ trip: { ...base, budgetBRL: 100 }, flight, local, now: at });
  assert.equal(over.budget.status, 'over');
  console.log('Planner: custo da viagem no resumo (estimativas, cotações, gastos anotados, orçamento) verificado.');
}

// Links de parceiros: busca do Aviasales preenchida com a viagem, com o marcador.
{
  const { aviasalesUrl, PARTNERS, PARTNER_MARKER } = await import('../js/planner/partners.js');
  const trip = { travelers: 2, startDate: '2027-04-03', endDate: '2027-04-10' };
  assert.equal(aviasalesUrl(trip, { origin: 'GRU', destination: 'LIS' }), `https://www.aviasales.com/search/GRU0304LIS10042?marker=${PARTNER_MARKER}`);
  assert.equal(aviasalesUrl({ ...trip, endDate: null }, { origin: 'GRU', destination: 'LIS' }), `https://www.aviasales.com/search/GRU0304LIS2?marker=${PARTNER_MARKER}`, 'só ida');
  assert.equal(aviasalesUrl({ ...trip, startDate: null }, { origin: 'GRU', destination: 'LIS' }), PARTNERS.aviasales.home, 'sem datas: página inicial');
  assert.equal(aviasalesUrl(trip, { origin: 'GRU', destination: 'GRU' }), PARTNERS.aviasales.home);
  assert.equal(aviasalesUrl(trip, {}), PARTNERS.aviasales.home);
  assert.ok(Object.values(PARTNERS).every(partner => partner.home.startsWith('https://')));
  const { monthFareReference } = await import('../js/planner/partners.js');
  const monthOffer = { price: { amount: '3200' }, foundOn: '2026-11-20' };
  assert.equal(monthFareReference(trip, null, monthOffer, value => `R$ ${value}`).text, 'Para essas datas não há preço visto; no mês, a partir de R$ 3200 (visto em 20/11/2026)');
  assert.equal(monthFareReference(trip, { price: { amount: '3000' } }, monthOffer), null, 'com preço visto nas datas: sem referência');
  assert.equal(monthFareReference({ ...trip, startDate: null }, null, monthOffer), null, 'sem datas exatas');
  assert.equal(monthFareReference(trip, null, null), null, 'sem tarifa do mês');
  assert.equal(monthFareReference(trip, null, { price: { amount: 'x' } }), null);
  assert.match(monthFareReference(trip, null, { price: { amount: '10' } }).text, /consultado em \d{2}\/\d{2}\/\d{4}/, '#65: sem data de visto, mostra a data da consulta');
  const { klookUrl } = await import('../js/planner/partners.js');
  const klook = new URL(klookUrl('São Paulo'));
  assert.equal(klook.origin + klook.pathname, 'https://affiliate.klook.com/redirect');
  assert.ok(klook.searchParams.get('aid').includes('806253'), 'marcador de parceiro');
  assert.equal(new URL(klook.searchParams.get('k_site')).searchParams.get('query'), 'São Paulo', 'busca da cidade');
  assert.equal(klookUrl(''), PARTNERS.klook.home);
  // Origem do clique (SubID): só o lugar do site, nunca dado de quem clicou.
  const { tagPartnerUrl, subIdPart } = await import('../js/planner/partners.js');
  assert.equal(tagPartnerUrl(PARTNERS.yesim.home, 'pais_japao'), `${PARTNERS.yesim.home}?sub_id=pais_japao`, 'link curto: sub_id');
  assert.equal(new URL(tagPartnerUrl(aviasalesUrl(trip, { origin: 'GRU', destination: 'LIS' }), 'planejador_voo')).searchParams.get('marker'), `${PARTNER_MARKER}.planejador_voo`, 'Aviasales: marcador.subid');
  assert.equal(tagPartnerUrl(klookUrl('Lima'), 'pais_peru'), klookUrl('Lima'), 'Klook fica como está');
  assert.equal(tagPartnerUrl('http://x.tpm.lv/a', 'ok'), 'http://x.tpm.lv/a', 'só https');
  assert.equal(tagPartnerUrl(PARTNERS.yesim.home, 'Com Espaço'), PARTNERS.yesim.home, 'SubID inválido não entra');
  assert.equal(subIdPart('São Tomé e Príncipe'), 'sao_tome_e_principe');
  const { esimOffer, activePromo } = await import('../js/planner/partners.js');
  assert.ok(esimOffer(new Date('2026-12-01T12:00:00Z')).label.includes('20% de desconto'), 'cupom dentro da validade');
  assert.ok(activePromo('yesim', new Date('2027-02-28T23:00:00-03:00')), 'vale até o fim do último dia');
  assert.equal(activePromo('yesim', new Date('2027-03-01T00:30:00-03:00')), null, 'some depois de vencer');
  assert.deepEqual(esimOffer(new Date('2027-03-02T12:00:00Z')), { url: PARTNERS.yesim.home, label: 'Ver eSIM no Yesim', note: '' }, 'sem cupom: link normal');
  console.log('Planner: links de parceiros (Aviasales e Klook preenchidos) verificados.');
}

// Backup das viagens: exportar e importar sem duplicar nem perder dados.
{
  let saved = null;
  const store = createTripStore({ read: () => null, write: (key, value) => { saved = value; return true; } });
  const trip = store.save(createTrip({ countryKey: 'Japan', travelers: 2 }));
  const backup = JSON.parse(JSON.stringify(store.exportData()));
  assert.equal(backup.app, 'traveling');
  assert.equal(store.importData(backup), 0, 'mesma viagem não entra de novo');
  const other = createTripStore({ read: () => null, write: () => true });
  assert.equal(other.importData(backup), 1, 'outro navegador recebe a viagem');
  assert.equal(other.trips[0].countryKey, 'Japan');
  const changed = { ...backup, trips: [{ ...backup.trips[0], travelers: 5 }] };
  assert.equal(store.importData(changed), 1, 'mesmo id com conteúdo diferente vira cópia');
  assert.equal(store.trips.length, 2);
  assert.notEqual(store.trips[1].id, trip.id);
  assert.equal(store.importData({ lixo: true }), 0, 'arquivo estranho não importa nada');
  assert.equal(store.importData(null), 0);
  assert.ok(saved);
  console.log('Planner: backup das viagens (exportar e importar) verificado.');
}

// Custo: preço de passagem visto recentemente entra no lugar da estimativa.
{
  const { tripCostSummary } = await import('../js/planner/cost.model.js');
  const base = createTrip({ countryKey: 'Portugal', travelers: 2, startDate: '2027-04-03', endDate: '2027-04-10' });
  const withSeen = tripCostSummary({ trip: base, flight: { low: 4000, high: 6000 }, seen: { amount: 4608, foundOn: '2026-11-13', departureAt: '2027-04-03T10:00:00Z', returnAt: '2027-04-10T18:00:00Z' } });
  const flights = withSeen.rows.find(row => row.id === 'flights');
  assert.equal(flights.kind, 'seen');
  assert.equal(flights.low, 9216, 'preço visto × viajantes');
  const estimateOnly = tripCostSummary({ trip: base, flight: { low: 4000, high: 6000 } });
  assert.equal(estimateOnly.rows.find(row => row.id === 'flights').kind, 'estimate', 'sem preço visto, estimativa');
  const business = tripCostSummary({ trip: { ...base, cabin: 'business' }, flight: { low: 12000, high: 18000 }, seen: { amount: 4608 } });
  assert.equal(business.rows.find(row => row.id === 'flights').kind, 'estimate', 'preço visto é de econômica: não vale para executiva');
  const oneWay = tripCostSummary({ trip: base, flight: { low: 4000, high: 6000 }, seen: { amount: 3000, oneWay: true } });
  assert.equal(oneWay.rows.find(row => row.id === 'flights').kind, 'estimate', 'só ida não é o preço da viagem: fica como referência');
  assert.equal(oneWay.reference.amountBRL, 3000);
  const undated = tripCostSummary({ trip: base, flight: { low: 4000, high: 6000 }, seen: { amount: 4608 } });
  assert.equal(undated.rows[0].kind, 'estimate', 'datas exatas e preço sem datas: só referência');
  console.log('Planner: custo com passagem vista recentemente verificado.');
}

// Hospedagem: casa própria, casa de amigos, aluguel; estilo e locomoção na conta.
{
  const { tripCostSummary, localCostRange, costProfile, nightlyPrices, dailyPrices } = await import('../js/planner/cost.model.js');
  const { DESTINATION_PROFILES } = await import('../js/destination.profiles.js');
  const { localCostBreakdown } = await import('../js/planner/planner.estimates.js');
  const { normalizeStore } = await import('../js/planner/trip.model.js');
  const opts = extra => ({ days: 7, nights: 7, travelers: 2, ...extra });
  const hotel = localCostBreakdown(7000, opts({}));
  assert.equal(localCostBreakdown(7000, opts({ stay: 'own' })).lodging, 0, 'casa própria: sem diária');
  assert.equal(localCostBreakdown(7000, opts({ stay: 'hosted' })).lodging, 0, 'casa de amigos: sem diária');
  assert.ok(localCostBreakdown(7000, opts({ stay: 'own' })).food < hotel.food, 'quem tem cozinha gasta menos com comida');
  const four = { days: 7, nights: 7, travelers: 4 };
  assert.ok(localCostBreakdown(7000, { ...four, stay: 'rental' }).lodging < localCostBreakdown(7000, four).lodging, '4 pessoas: um apartamento sai mais barato que 2 quartos');
  assert.ok(localCostBreakdown(7000, opts({ stay: 'rental' })).lodging > hotel.lodging, 'casal: apartamento inteiro custa mais que um quarto');
  assert.ok(localCostBreakdown(7000, opts({ style: 'economic' })).total < hotel.total && hotel.total < localCostBreakdown(7000, opts({ style: 'comfort' })).total, 'estilo pesa na conta');
  assert.equal(localCostBreakdown(7000, { ...four, transport: 'car' }).transport, localCostBreakdown(7000, { ...four, travelers: 1, transport: 'car' }).transport, 'carro é por carro, não por pessoa');

  const trip = createTrip({ countryKey: 'Portugal', travelers: 2, startDate: '2027-04-03', endDate: '2027-04-10', idFactory });
  const free = { ...trip, stay: 'hosted' };
  const summary = tripCostSummary({ trip: free, flight: { low: 4000, high: 6000 }, local: localCostRange(DESTINATION_PROFILES, free) });
  const lodging = summary.rows.find(row => row.id === 'lodging');
  assert.deepEqual([lodging.kind, lodging.low, lodging.high], ['free', 0, 0]);
  const paid = tripCostSummary({ trip, flight: { low: 4000, high: 6000 }, local: localCostRange(DESTINATION_PROFILES, trip) });
  assert.ok(summary.high < paid.high, 'ficar com amigos baixa o total');
  const noProfile = tripCostSummary({ trip: { ...trip, countryKey: 'Nowhere', stay: 'own' }, local: null });
  assert.equal(noProfile.rows.find(row => row.id === 'lodging').low, 0, 'sem perfil, casa própria ainda é zero');

  // Uma região por vez: a Argentina não mistura Buenos Aires com Bariloche.
  const ar = createTrip({ countryKey: 'Argentina', idFactory });
  assert.equal(costProfile(DESTINATION_PROFILES, ar).id, 'ar-buenos-aires', 'sem cidade: região principal');
  const bariloche = { ...ar, city: { id: 'AR-1', name: 'Bariloche', lat: -41.1, lng: -71.3 } };
  assert.equal(costProfile(DESTINATION_PROFILES, bariloche).id, 'ar-bariloche', 'cidade escolhida: região dela');
  // Perfis de outros países: cidade com o nome do site × mês (janeiro/julho).
  {
    const codes = { Argentina: 'AR', 'United States of America': 'US', France: 'FR', Portugal: 'PT', Japan: 'JP', Mexico: 'MX', Italy: 'IT', Chile: 'CL' };
    const pick = (countryKey, name, month) => costProfile(DESTINATION_PROFILES, createTrip({
      countryKey, city: { id: `${codes[countryKey]}-1`, name, lat: 1, lng: 1 },
      startDate: `2027-${month}-10`, endDate: `2027-${month}-20`, idFactory
    }));
    const cases = [
      ['Argentina', 'Buenos Aires', '01', 'ar-buenos-aires'], ['Argentina', 'Buenos Aires', '07', 'ar-buenos-aires'],
      ['Argentina', 'San Carlos de Bariloche', '01', 'ar-bariloche'], ['Argentina', 'San Carlos de Bariloche', '07', 'ar-bariloche'],
      ['United States of America', 'New York City', '01', 'us-new-york'], ['United States of America', 'New York City', '07', 'us-new-york'],
      ['France', 'Paris', '01', 'fr-paris'], ['France', 'Paris', '07', 'fr-paris'],
      ['Portugal', 'Lisboa', '01', 'pt-lisbon'], ['Portugal', 'Lisboa', '07', 'pt-lisbon'],
      ['Japan', 'Tokyo', '01', 'jp-tokyo'], ['Japan', 'Tokyo', '07', 'jp-tokyo'],
      ['Mexico', 'Cancún', '01', 'regional-MX-CUN'], ['Mexico', 'Cancún', '07', 'regional-MX-CUN'],
      ['Mexico', 'Mexico City', '01', 'mx-city'], ['Mexico', 'Mexico City', '07', 'mx-city'],
      ['Italy', 'Roma', '01', 'it-rome'], ['Italy', 'Roma', '07', 'it-rome']
    ];
    for (const [country, name, month, id] of cases) assert.equal(pick(country, name, month)?.id, id, `${name} no mês ${month} usa o perfil ${id}`);
    assert.equal(pick('Argentina', 'San Carlos de Bariloche', '07').seasonSuitability[6], 3, 'Bariloche em julho é época ideal (alta temporada)');
    assert.ok(pick('Argentina', 'San Carlos de Bariloche', '07').peakMonths.includes(7), 'julho é alta temporada em Bariloche');
    // Orlando não tem perfil próprio: cai no principal dos EUA (Nova York); falta dado, não regra.
    assert.ok(pick('United States of America', 'Orlando', '01'), 'Orlando ao menos recebe um perfil dos EUA');
    const week = (country, name) => pick(country, name, '07').localWeekBRL;
    assert.ok(week('France', 'Paris')[1] > week('Portugal', 'Lisboa')[1] && week('France', 'Paris')[0] > week('Portugal', 'Lisboa')[0], 'Paris mais caro que Lisboa');
    assert.ok(week('United States of America', 'New York City')[0] > week('France', 'Paris')[0], 'Nova York mais caro que Paris');
    assert.ok(week('Argentina', 'San Carlos de Bariloche')[0] > week('Argentina', 'Buenos Aires')[0], 'Bariloche (inverno) mais caro que Buenos Aires');
    for (const [country, name] of [['Chile', 'Santiago']]) assert.ok(pick(country, name, '01'), `${name} tem perfil`);
  }
  const range = localCostRange(DESTINATION_PROFILES, ar);
  assert.ok(range.high.total / range.low.total < 2, 'faixa de uma região só, não do mais barato ao mais caro do país');
  assert.ok(nightlyPrices(DESTINATION_PROFILES, trip, ['simple', 'comfort']).simple.high < nightlyPrices(DESTINATION_PROFILES, trip, ['simple', 'comfort']).comfort.low * 2);
  assert.ok(dailyPrices(DESTINATION_PROFILES, trip, ['economic', 'comfort']).economic.high < dailyPrices(DESTINATION_PROFILES, trip, ['economic', 'comfort']).comfort.high);

  // Viagens salvas antes da etapa Hospedagem: a etapa salva anda uma casa.
  const migrated = normalizeStore({ version: 2, trips: [{ ...trip, id: 't_old1', step: 3 }, { ...trip, id: 't_old2', step: 2 }] });
  assert.deepEqual(migrated.trips.map(item => item.step), [4, 2]);
  assert.deepEqual(normalizeStore({ version: 3, trips: [{ ...trip, id: 't_new1', step: 3 }] }).trips[0].step, 3, 'versão 3 não muda');
  assert.equal(normalizeTrip({ countryKey: 'Japan', stay: 'castle' }, { idFactory }).stay, null);
  console.log('Planner: hospedagem (casa própria, amigos, aluguel), estilo, locomoção e região de custo verificados.');
}

// Validade das fontes de preço e exportação .ics.
{
  const today = new Date(2026, 11, 6);
  assert.equal(priceStaleness('2026-12-06', today), null);
  assert.equal(priceStaleness('2026-06-06', today), null, 'exatamente 6 meses ainda vale');
  assert.equal(priceStaleness('2026-06', today), null);
  assert.equal(priceStaleness('2026-05-30', today), 'preço de mai/2026, pode ter mudado');
  assert.equal(priceStaleness('2025-11', today), 'preço de nov/2025, pode ter mudado');
  assert.equal(priceStaleness(undefined, today), null);
  assert.equal(priceStaleness('lixo', today), null);

  const ics = tripIcs({ id: 't_abc', title: 'Viagem para Foz, Brasil; a\nb', startDate: '2027-04-02', endDate: '2027-04-14' }, new Date(Date.UTC(2026, 11, 6, 10, 0, 0)));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(ics), 'só CRLF');
  assert.ok(ics.includes('UID:t_abc@vacationing\r\n'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270402\r\n'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20270415\r\n'), 'DTEND exclusivo');
  assert.ok(ics.includes('SUMMARY:Viagem para Foz\\, Brasil\\; a\\nb\r\n'));
  assert.ok(ics.includes('DTSTAMP:20261206T100000Z'));
  assert.equal((ics.match(/BEGIN:VALARM\r\n/g) || []).length, 2, 'dois alarmes');
  assert.ok(ics.includes('ACTION:DISPLAY\r\n'));
  assert.ok(ics.includes('TRIGGER:-P30D\r\n') && ics.includes('TRIGGER:-P3D\r\n'));
  const unfolded = ics.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('DESCRIPTION:Conferir passaporte\\, visto e seguro da viagem para Foz\\, Brasil\\; a\\nb\r\n'));
  assert.ok(unfolded.includes('DESCRIPTION:Check-in e documentos da viagem para Foz\\, Brasil\\; a\\nb\r\n'));
  assert.ok(ics.split('\r\n').every(line => new TextEncoder().encode(line).length <= 75), 'linhas dobradas em 75 octetos');
  assert.ok(ics.indexOf('END:VALARM') < ics.indexOf('END:VEVENT'), 'alarmes dentro do VEVENT');
  assert.equal(tripIcs({ id: 't_abc', title: 'x', startDate: '2027-12-31', endDate: '2027-12-31' }).includes('DTEND;VALUE=DATE:20280101'), true, 'virada de ano');
  assert.equal(tripIcs({ id: 't_abc', title: 'x', startDate: null, endDate: null }), null);
  assert.equal(tripIcs({ id: 't_abc', title: 'x', startDate: '2027-04-14', endDate: '2027-04-02' }), null);
  console.log('Planner: validade das fontes de preço e exportação .ics verificadas.');
}

// Todo país do catálogo tem custo no destino: perfil regional ou faixa do país.
{
  const { COUNTRIES } = await import('../js/countries.dataset.js');
  const { DESTINATION_PROFILES } = await import('../js/destination.profiles.js');
  const { COUNTRY_COSTS } = await import('../js/country.costs.js');
  const { localCostRange } = await import('../js/planner/cost.model.js');
  const profiled = new Set(DESTINATION_PROFILES.map(profile => profile.countryKey));
  for (const key of Object.keys(COUNTRY_COSTS)) {
    assert.ok(COUNTRIES[key], `country.costs: país desconhecido ${key}`);
    assert.ok(!profiled.has(key), `country.costs: ${key} já tem perfil regional`);
    const [low, high] = COUNTRY_COSTS[key];
    assert.ok(Number.isInteger(low) && low >= 1000 && high > low && high <= 20000, `country.costs: faixa inválida em ${key}`);
  }
  const trip = { travelers: 1, lodging: 'simple', stay: 'hotel', style: 'balanced', transport: 'public', duration: 8, month: 3, lines: [] };
  for (const key of Object.keys(COUNTRIES)) {
    const total = changes => Math.round(Object.values(localCostRange(DESTINATION_PROFILES, { ...trip, ...changes, countryKey: key }).parts).reduce((sum, part) => sum + part.high, 0));
    assert.ok(profiled.has(key) || COUNTRY_COSTS[key], `${key} sem custo no destino`);
    assert.notEqual(total({ duration: 15 }), total({}), `${key}: custo não muda com a duração`);
    assert.notEqual(total({ style: 'comfort' }), total({}), `${key}: custo não muda com o estilo`);
    assert.notEqual(total({ lodging: 'superior' }), total({}), `${key}: custo não muda com a hospedagem`);
  }
  console.log(`Custo no destino: ${Object.keys(COUNTRIES).length} países (${Object.keys(COUNTRY_COSTS).length} pela faixa do país).`);
}

// Só ida (mudança, intercâmbio): passo a passo próprio e a conta é só a passagem de ida.
{
  const { tripProgress, tripSteps, stepNumber, createTrip, updateTrip, normalizeTrip } = await import('../js/planner/trip.model.js');
  const { tripCostSummary } = await import('../js/planner/cost.model.js');
  const moving = updateTrip(createTrip({ countryKey: 'Portugal', idFactory: () => 'mudanca' }), { oneWay: true, startDate: '2027-03-01', travelers: 2 });
  assert.deepEqual(tripSteps(moving).map(step => step.id), ['destination', 'dates', 'flight', 'prep', 'summary']);
  assert.equal(stepNumber('summary', moving), 5);
  assert.equal(stepNumber('stay', moving), 0);
  assert.equal(tripProgress(moving).done.length, 5);
  assert.equal(tripProgress(moving).done[1], true, 'só ida: data do voo basta');
  assert.equal(normalizeTrip({ ...moving, step: 7 }).step, 5, 'só ida não passa da etapa 5');
  const cost = tripCostSummary({ trip: { ...moving, stay: 'hotel' }, flight: { low: 3000, high: 4000 }, local: null });
  assert.deepEqual(cost.rows.map(row => row.id), ['flights'], 'só ida: só a passagem entra na conta');
  assert.equal(cost.high, 8000);
  assert.deepEqual(cost.incomplete, []);
  console.log('Planner: só ida com passo a passo próprio e conta só da passagem verificado.');
}
