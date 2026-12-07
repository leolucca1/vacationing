import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AIRPORT_GUIDES, CARD_FIELDS, CARD_OFFERS, LOUNGE_TYPES, UPGRADE_METHODS } from '../js/miles.data.js';
import { AirportRepository } from '../js/airports.repository.js';
import { annualFeeAmount, cardFieldSource, cardFieldSources, cardFieldText, isDivergent, cardMatches, convertPoints, evaluateRedemption, impliedMilheiro, milesPurchaseReference, filterLoungesByTerminal, findVerifiedLounges, loungeNetworks, parseBrazilianNumber, rankAirportMatches, verifiedRecord } from '../js/miles.tools.js';

const result = evaluateRedemption({ cashFare: 'R$ 4.200,00', points: '80.000', fees: 'R$ 350,00' });
assert.equal(result.replaced, 3850);
assert.equal(result.perThousand, 48.125);
assert.equal(parseBrazilianNumber('4.200,50'), 4200.5);
assert.equal(parseBrazilianNumber('80.000', { whole: true }), 80000);
for (const input of [
  { cashFare: '', points: '80000', fees: '' },
  { cashFare: '0', points: '80000', fees: '' },
  { cashFare: '4200', points: '0', fees: '' },
  { cashFare: '4200', points: '80000', fees: '4300' },
  { cashFare: '999999999', points: '80000', fees: '' },
  { cashFare: '4.200', points: '80,000', fees: '' }
]) assert.ok(evaluateRedemption(input).error, JSON.stringify(input));
assert.equal(evaluateRedemption({ cashFare: '4200', points: '80000', fees: '' }).taxes, 0);
assert.equal(evaluateRedemption({ cashFare: '4200', points: '80000', fees: '4200' }).perThousand, 0);

const implied = impliedMilheiro({ cashFare: 'R$ 4.200,00', miles: '80.000', fees: 'R$ 350,00' });
assert.equal(implied.milheiro, 48.125);
assert.ok(impliedMilheiro({ cashFare: '300', miles: '80.000', fees: '350' }).error);
assert.ok(impliedMilheiro({ cashFare: '', miles: '80.000', fees: '' }).error);
// Conversor: milhas = pontos ÷ paridade × (1 + bônus ÷ 100), arredondado para baixo.
assert.equal(convertPoints({ points: 50000, ratio: '1', bonus: '0' }).miles, 50000);
assert.equal(convertPoints({ points: 50000, ratio: '1', bonus: '50' }).miles, 75000);
assert.equal(convertPoints({ points: '50.000', ratio: '2', bonus: '' }).miles, 25000);
assert.equal(convertPoints({ points: 10000, ratio: '3', bonus: '0' }).miles, 3333);
assert.equal(convertPoints({ points: 10000, ratio: '1,5', bonus: '25,5' }).miles, 8366);
assert.equal(convertPoints({ points: 1000, ratio: '1', bonus: '30' }).miles, 1300);
for (const bad of [{ points: 0, ratio: '1', bonus: '0' }, { points: 1000, ratio: '0', bonus: '0' }, { points: 1000, ratio: 'x', bonus: '0' }, { points: 1000, ratio: '1', bonus: '-5' }, { points: 1000, ratio: '1', bonus: '5000' }, { points: null, ratio: '1', bonus: '0' }]) assert.ok(convertPoints(bad).error, JSON.stringify(bad));
// A aba Milhas não usa o milheiro editorial do planner nem tabela de parceiros.
const hub = readFileSync(new URL('../src/components/MilesHub.jsx', import.meta.url), 'utf8');
assert.ok(!/milheiroBRL|AWARD_PROGRAMS|MILHEIRO_REFERENCE/.test(hub));
for (const lang of ['pt', 'en', 'es']) {
  const dict = readFileSync(new URL(`../js/i18n/${lang}.js`, import.meta.url), 'utf8');
  assert.ok(dict.includes('// miles.convert (2026-12)'), lang);
  assert.ok(!/'miles\.foot\.ref'|'miles\.ref\.detail'/.test(dict), lang);
  assert.ok(/cada 1\.000 milhas substituem|each 1,000 miles replace|cada 1\.000 millas reemplazan/.test(dict), lang);
  assert.ok(!/estaria pagando|would be paying|Estarías pagando/.test(dict), lang);
}
const ref = { brlPer1000: 30, date: '2026-11', sourceName: 'Programa X', sourceUrl: 'https://exemplo.com.br/milhas' };
assert.equal(milesPurchaseReference(ref).brlPer1000, 30);
for (const bad of [null, {}, { ...ref, date: '2026-13' }, { ...ref, date: undefined }, { ...ref, sourceUrl: 'http://x.com' }, { ...ref, sourceUrl: 'javascript:1' }, { ...ref, sourceName: '' }, { ...ref, brlPer1000: 0 }]) assert.equal(milesPurchaseReference(bad), null);

assert.equal(CARD_OFFERS.length, 8);
for (const card of CARD_OFFERS) { assert.ok(verifiedRecord(card), card.id); assert.equal(annualFeeAmount(card) === null, !card.annualFee, card.id); }
// Divergentes: o MAIOR valor entra em annualFeeAmount (conservador).
assert.equal(annualFeeAmount(CARD_OFFERS.find(c => c.id === 'santander-unlimited')), 2199.96);
assert.equal(annualFeeAmount(CARD_OFFERS.find(c => c.id === 'latam-visa-infinite')), 1356);
// Todo campo exibido precisa de fonte oficial https e data; sem isso o valor tem de ser null (a tela mostra "não confirmado").
for (const card of CARD_OFFERS) {
  assert.match(card.officialSource, /^https:\/\//, card.id);
  assert.match(card.verifiedAt, /^\d{4}-(0[1-9]|1[0-2])$/, card.id);
  assert.ok(['direct', 'indirect'].includes(card.verification), card.id);
  for (const field of CARD_FIELDS) {
    if (isDivergent(card[field])) assert.ok(cardFieldSources(card, field).length >= 2 && cardFieldText(card, field), `${card.id}.${field} divergente precisa de >=2 fontes https`);
    else if (card[field] && typeof card[field] === 'object') assert.fail(`${card.id}.${field}: objeto divergente inválido (divergent:true, >=2 values e >=2 fontes https)`);
    else assert.ok(card[field] === null || (typeof card[field] === 'string' && card[field].trim()), `${card.id}.${field}`);
    if (card[field]) assert.ok(cardFieldSource(card, field), `${card.id}.${field} sem fonte https`);
  }
  for (const [field, url] of Object.entries(card.fieldSources ?? {})) {
    assert.ok(CARD_FIELDS.includes(field) && /^https:\/\//.test(url) && card[field], `${card.id}.fieldSources.${field}`);
  }
}
// Redes de salas: fonte https, data AAAA-MM e verificação direta/indireta.
assert.equal(LOUNGE_TYPES.length, 5);
for (const item of LOUNGE_TYPES) {
  assert.match(item.officialSource, /^https:\/\//, item.id);
  assert.match(item.verifiedAt, /^\d{4}-(0[1-9]|1[0-2])$/, item.id);
  assert.ok(['direct', 'indirect'].includes(item.verification), item.id);
  assert.ok(verifiedRecord(item), item.id);
  assert.equal(item.verifiedAt, '2026-12', item.id);
}
for (const lang of ['pt', 'en', 'es']) assert.ok(readFileSync(new URL(`../js/i18n/${lang}.js`, import.meta.url), 'utf8').includes('// miles.divergent (2026-12)'), lang);
const profiles = [
  { trips: 'start', lounge: 'none', abroad: 'rare', fee: 'avoid', values: ['points'] },
  { trips: '6+', lounge: 'important', abroad: 'sometimes', fee: 'conditional', values: ['lounges'] },
  { trips: '6+', lounge: 'useful', abroad: 'often', fee: 'any', values: ['international', 'points'] },
  { trips: '1-2', lounge: 'none', abroad: 'rare', fee: 'avoid', values: ['simple', 'airports'] }
];
for (const preferences of profiles) {
  const { matches } = cardMatches(CARD_OFFERS, preferences);
  assert.ok(matches.length >= 2);
  assert.equal(matches.some(match => match.card.id === 'itau-private-visa'), false);
  for (const match of matches) {
    assert.ok(match.reasons.every(reason => [match.card.earning, match.card.loyaltyProgram, cardFieldText(match.card, 'loungeAccess'), match.card.travelBenefits, cardFieldText(match.card, 'annualFee')].some(fact => fact && reason.includes(fact))), match.card.id);
  }
}
assert.equal(cardMatches(CARD_OFFERS, { trips: 'start', lounge: 'none', abroad: 'rare', fee: 'any', values: ['simple'] }).matches[0].score, 0);

assert.deepEqual(loungeNetworks(AIRPORT_GUIDES), ['DragonPass', 'LoungeKey', 'Priority Pass', 'Visa Airport Companion']);
const LOUNGE_AIRPORTS = ['GRU', 'GIG', 'BSB', 'JFK', 'MIA', 'MCO', 'LHR', 'CDG', 'MAD', 'LIS', 'FCO', 'DXB', 'SCL', 'EZE', 'AEP', 'MVD', 'LIM', 'BOG', 'MEX', 'CUN', 'VCP', 'CNF', 'REC', 'SSA', 'FOR', 'POA', 'CWB', 'FLN', 'BEL'];
assert.deepEqual(AIRPORT_GUIDES.map(guide => guide.iata), LOUNGE_AIRPORTS);
for (const code of LOUNGE_AIRPORTS) assert.ok(findVerifiedLounges(AIRPORT_GUIDES, code).length, code);
// Toda sala e todo aeroporto: fonte https, data AAAA-MM-DD, nome e terminal.
for (const guide of AIRPORT_GUIDES) {
  assert.ok(/^https:\/\//.test(guide.officialSource) && /^\d{4}-\d{2}-\d{2}$/.test(guide.verifiedAt), guide.iata);
  const seen = new Set();
  for (const lounge of guide.lounges) {
    const id = `${guide.iata} ${lounge.name} ${lounge.terminal}`;
    assert.ok(/^https:\/\//.test(lounge.officialSource), `${id}: fonte https`);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(lounge.verifiedAt), `${id}: data`);
    assert.ok(lounge.name && lounge.terminal && lounge.eligibility, `${id}: campos`);
    assert.ok(Array.isArray(lounge.networks), `${id}: redes`);
    assert.ok(!seen.has(`${lounge.name}|${lounge.terminal}`), `${id}: duplicada`);
    seen.add(`${lounge.name}|${lounge.terminal}`);
  }
}
assert.equal(findVerifiedLounges(AIRPORT_GUIDES, 'LAX').length, 0);
assert.equal(findVerifiedLounges(AIRPORT_GUIDES, 'FLL').length, 0);
assert.equal(findVerifiedLounges(AIRPORT_GUIDES, 'FCO', 'DragonPass').length, 0);
assert.ok(findVerifiedLounges(AIRPORT_GUIDES, 'FCO', 'Priority Pass').length >= 1);
assert.ok(findVerifiedLounges(AIRPORT_GUIDES, 'GRU', 'DragonPass').length >= 1);
assert.ok(findVerifiedLounges(AIRPORT_GUIDES, 'SCL', 'Priority Pass').some(item => item.name.includes('Pacific Club')));
assert.equal(filterLoungesByTerminal(findVerifiedLounges(AIRPORT_GUIDES, 'GRU'), 'T3').length, 5);
assert.equal(filterLoungesByTerminal(findVerifiedLounges(AIRPORT_GUIDES, 'GRU'), 'T1').length, 1);
const rankedAirports = rankAirportMatches([
  { iata: 'XXX', name: 'GRU Regional', city: 'Outra cidade' },
  { iata: 'GRU', name: 'São Paulo/Guarulhos', city: 'São Paulo' },
  { iata: 'VIE', name: 'Vienna International', city: 'Vienna' },
  { iata: 'ABC', name: 'Vienna Regional', city: 'Outra cidade' }
], 'GRU');
assert.equal(rankedAirports[0].iata, 'GRU');
assert.equal(rankAirportMatches([
  { iata: 'ABC', name: 'Vienna Regional', city: 'Outra cidade' },
  { iata: 'VIE', name: 'Vienna International', city: 'Vienna' }
], 'Vienna')[0].iata, 'VIE');
assert.equal(rankAirportMatches([{ iata: 'LIS', name: 'Lisbon', city: 'Lisboa' }], 'Lisboa')[0].iata, 'LIS');
assert.equal(rankAirportMatches([{ iata: 'BOE', icao: 'FCOB', name: 'Boundji', city: 'Boundji' }], 'FCO').length, 0);
// Código IATA exato de 3 letras: só esse aeroporto vem primeiro; nada de "MSL" (Muscle Shoals) para "SCL".
const iataPool = [
  { iata: 'MSL', icao: 'KMSL', name: 'Northwest Alabama Regional', city: 'Muscle Shoals', country: 'US' },
  { iata: 'SCL', icao: 'SCEL', name: 'Comodoro Arturo Merino Benítez', city: 'Santiago', country: 'CL' },
  { iata: 'SCLX', name: 'Outro', city: 'Outra', country: 'XX' },
  { iata: 'XYZ', name: 'SCL Regional', city: 'Outra cidade', country: 'XX' }
];
const sclMatches = rankAirportMatches(iataPool, 'SCL').map(item => item.iata);
assert.equal(sclMatches[0], 'SCL');
assert.equal(sclMatches.includes('MSL'), false);
assert.deepEqual(rankAirportMatches(iataPool, 'scl').map(item => item.iata), ['SCL', 'XYZ']);
assert.deepEqual(rankAirportMatches(iataPool, 'MSL').map(item => item.iata), ['MSL']);
assert.equal(rankAirportMatches(iataPool, 'muscle')[0].iata, 'MSL'); // sem código igual: busca parcial continua
const airports = new AirportRepository();
await airports.loadAll().catch(() => {});
{
  const scl = airports.search('SCL', 10).map(item => item.iata);
  assert.equal(scl[0], 'SCL');
  assert.equal(scl.includes('MSL'), false);
}
for (const code of ['GRU', 'GIG', 'BSB', 'FCO', 'JFK', 'LIS', 'LAX', 'VIE']) {
  if (code === 'VIE') continue; // VIE is resolved from the on-demand global repository.
  assert.equal((await airports.resolve(code)).iata, code);
}
for (const method of ['advance', 'checkin', 'miles', 'status']) assert.ok(UPGRADE_METHODS.some(item => item.id === method));
console.log(`Miles: resgate, 4 perfis de cartão, 8 fontes, ${AIRPORT_GUIDES.length} aeroportos com sala (fonte https + data), filtros, 4 upgrades e repositório OK.`);
