// Calculations and matching stay local. The UI provides only source-backed card facts.
export function parseBrazilianNumber(value, { whole = false } = {}) {
  if (typeof value === 'number') return Number.isFinite(value) && (!whole || Number.isInteger(value)) ? value : null;
  const raw = String(value ?? '').trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (!raw || !/^[\d.,]+$/.test(raw)) return null;
  if (whole) return /^\d{1,3}(?:\.\d{3})+$|^\d+$/.test(raw) ? Number(raw.replaceAll('.', '')) : null;
  let canonical;
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(raw)) canonical = raw.replaceAll('.', '').replace(',', '.');
  else if (/^\d+(?:,\d{1,2})?$/.test(raw)) canonical = raw.replace(',', '.');
  else if (/^\d+\.\d{1,2}$/.test(raw)) canonical = raw;
  else return null;
  const number = Number(canonical);
  return Number.isFinite(number) ? number : null;
}

export function evaluateRedemption({ cashFare, points, fees }) {
  const fare = parseBrazilianNumber(cashFare);
  const used = parseBrazilianNumber(points, { whole: true });
  const taxes = String(fees ?? '').trim() === '' ? 0 : parseBrazilianNumber(fees);
  if (fare === null || used === null || taxes === null) return { error: 'Preencha preço, pontos e taxas com números válidos.' };
  if (fare <= 0 || used <= 0) return { error: 'O preço da passagem e os pontos devem ser maiores que zero.' };
  if (taxes < 0 || taxes > fare) return { error: 'As taxas não podem superar o preço da passagem.' };
  if (fare > 100000000 || used > 1000000000 || taxes > 100000000) return { error: 'Confira os valores: um deles está acima do limite desta comparação.' };
  const replaced = fare - taxes;
  return { fare, used, taxes, replaced, perThousand: replaced / used * 1000 };
}

// Pontos → milhas com paridade (pontos por 1 milha) e bônus (%) informados:
// milhas = pontos ÷ paridade × (1 + bônus ÷ 100), arredondado para baixo.
// Sem tabela de parceiros: paridade e bônus vêm sempre da pessoa.
export function convertPoints({ points, ratio, bonus }) {
  const used = parseBrazilianNumber(points, { whole: true });
  const per = parseBrazilianNumber(ratio);
  const extra = String(bonus ?? '').trim() === '' ? 0 : parseBrazilianNumber(bonus);
  if (used === null || per === null || extra === null || used <= 0 || per <= 0 || extra < 0) return { error: 'invalid' };
  if (used > 1000000000 || per > 1000 || extra > 1000) return { error: 'range' };
  // Inteiros em centésimos evitam erro de ponto flutuante antes do arredondamento.
  const ratioCents = Math.round(per * 100);
  const bonusCents = Math.round(extra * 100);
  const miles = Math.floor(used * (10000 + bonusCents) / (ratioCents * 100));
  return { points: used, ratio: ratioCents / 100, bonus: bonusCents / 100, miles };
}

// Quanto cada 1.000 milhas substituem da passagem em dinheiro neste resgate,
// com os números que a pessoa viu no site da companhia:
// (preço em dinheiro − taxas) ÷ milhas × 1000. Não é preço de compra e não emite veredito.
export function impliedMilheiro({ cashFare, miles, fees }) {
  const result = evaluateRedemption({ cashFare, points: miles, fees });
  return result.error ? result : { ...result, milheiro: result.perThousand };
}

// Referência de compra de milhas: só vale com fonte pública (https) e data
// AAAA-MM; sem isso devolve null e a tela não mostra referência.
export function milesPurchaseReference(reference) {
  const date = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(reference?.date ?? '');
  const price = Number(reference?.brlPer1000);
  let url = null;
  try { url = new URL(reference?.sourceUrl); } catch { /* sem fonte */ }
  if (!date || !(price > 0) || !Number.isFinite(price) || url?.protocol !== 'https:' || !String(reference?.sourceName ?? '').trim()) return null;
  return { brlPer1000: price, date: reference.date, sourceUrl: url.href, sourceName: String(reference.sourceName).trim() };
}

export function verifiedRecord(item) {
  const date = /^(\d{4})-(\d{2})(?:-(?:0[1-9]|[12]\d|3[01]))?$/.exec(item?.verifiedAt ?? '');
  if (item?.status !== 'verified' || !date || Number(date[2]) < 1 || Number(date[2]) > 12) return false;
  try { return new URL(item.officialSource).protocol === 'https:'; } catch { return false; }
}

const httpsUrl = url => { try { return new URL(url).protocol === 'https:'; } catch { return false; } };

// Campo divergente: as páginas oficiais do emissor informam valores diferentes. Formato:
// { divergent: true, values: ['texto A', 'texto B'], sources: ['https://…', 'https://…'] }
// Nunca se escolhe um valor em silêncio: a tela mostra todos, com todas as fontes.
export function isDivergent(value) {
  return Boolean(value && typeof value === 'object' && value.divergent === true
    && Array.isArray(value.values) && value.values.length >= 2 && value.values.every(v => typeof v === 'string' && v.trim())
    && Array.isArray(value.sources) && value.sources.length >= 2 && value.sources.every(httpsUrl));
}

// Texto simples do campo (valores divergentes unidos por " ou "); null se não houver valor.
export function cardFieldText(card, field) {
  const value = card?.[field];
  if (isDivergent(value)) return value.values.join(' ou ');
  return typeof value === 'string' && value ? value : null;
}

// Fontes oficiais https de um campo: divergente traz a lista própria; senão fieldSources/officialSource.
export function cardFieldSources(card, field) {
  const value = card?.[field];
  if (isDivergent(value)) return value.sources;
  const url = card?.fieldSources?.[field] ?? card?.officialSource;
  return httpsUrl(url) ? [url] : [];
}

// Primeira fonte oficial https de um campo do cartão; null se não houver.
export function cardFieldSource(card, field) {
  return cardFieldSources(card, field)[0] ?? null;
}

// Anuidade anual em R$. Se as páginas oficiais divergem, usa o MAIOR valor (critério conservador:
// nunca subestimar o custo); a tela mostra todos os valores informados.
export function annualFeeAmount(card) {
  const fee = card.annualFee;
  if (isDivergent(fee)) {
    const amounts = fee.values.map(feeAmount);
    return amounts.every(a => a !== null) ? Math.max(...amounts) : null;
  }
  return feeAmount(fee || '');
}

function feeAmount(fee) {
  if (/^Sem anuidade\b/i.test(fee)) return 0;
  const installment = fee.match(/12\s*[×x]\s*R\$\s*([\d.,]+)/i);
  if (installment) return parseBrazilianNumber(installment[1]) * 12;
  const monthly = fee.match(/R\$\s*([\d.,]+)\s*\/\s*m[eê]s/i);
  if (monthly) return parseBrazilianNumber(monthly[1]) * 12;
  const yearly = fee.match(/R\$\s*([\d.,]+)\s*\/\s*ano/i);
  return yearly ? parseBrazilianNumber(yearly[1]) : null;
}

export function cardMatches(cards, preferences) {
  const values = new Set(preferences.values || []);
  const scored = cards.filter(verifiedRecord).filter(card => !/\bPrivate\b/i.test(card.issuer || '')).map(card => {
    const fee = annualFeeAmount(card);
    const loungeText = cardFieldText(card, 'loungeAccess');
    const feeText = cardFieldText(card, 'annualFee');
    const waiverText = cardFieldText(card, 'feeWaiver');
    const unlimited = /(?:LoungeKey|Visa Airport Companion):?[^;]*acessos (?:gratuitos )?ilimitad/i.test(loungeText || '');
    const lounge = Boolean(loungeText);
    const flexible = /transfer[ií]veis|Esfera|Itaú Pontos/i.test(card.loyaltyProgram || '');
    const international = /exterior|internacion/i.test(card.earning || '');
    const airport = /bagagem|upgrade|salas/i.test(card.travelBenefits || '');
    let score = 0;
    const reasons = [];
    if (values.has('points') && card.earning) { score += 4; reasons.push(`Acúmulo informado: ${card.earning}`); }
    if (values.has('points') && flexible) { score += 2; reasons.push(`Programa informado: ${card.loyaltyProgram}`); }
    if ((values.has('lounges') || preferences.lounge === 'important') && lounge) {
      score += unlimited ? 7 : 4;
      reasons.push(`Acesso descrito: ${loungeText}`);
    } else if (preferences.lounge === 'useful' && lounge) { score += unlimited ? 3 : 2; reasons.push(`Acesso descrito: ${loungeText}`); }
    if (values.has('airports') && airport) { score += 3; reasons.push(`Viagem: ${card.travelBenefits}`); }
    if ((values.has('international') || preferences.abroad === 'often') && international) {
      score += 2; reasons.push(`No exterior: ${card.earning}`);
    }
    if (preferences.trips === '6+' && lounge) score += unlimited ? 3 : 1;
    if (preferences.fee === 'avoid' && fee !== null) score += fee === 0 ? 8 : fee <= 1200 ? 4 : fee <= 1800 ? 2 : 0;
    else if (preferences.fee === 'conditional' && waiverText) score += 1;
    if (fee !== null && preferences.fee === 'avoid') reasons.push(`Anuidade informada: ${feeText}`);
    const warnings = [feeText ? `Anuidade: ${feeText}${waiverText ? `. Isenção: ${waiverText}` : ''}${isDivergent(card.annualFee) ? '. As páginas do banco divergem; confirme antes de contratar' : ''}` : null].filter(Boolean);
    return { card, score, reasons: [...new Set(reasons)].slice(0, 3), warnings };
  }).sort((a, b) => b.score - a.score || a.card.name.localeCompare(b.card.name, 'pt-BR'));
  return { matches: scored, similar: scored.length > 1 && scored[0].score - scored[1].score <= 2 };
}

export function loungeNetworks(guides) {
  const names = new Set(guides.flatMap(guide => verifiedRecord(guide) ? (guide.lounges || []).filter(verifiedRecord).flatMap(lounge => lounge.networks || []) : []));
  return [...names].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function findVerifiedLounges(guides, airportCode, network = 'all') {
  const guide = guides.find(item => item.iata === airportCode);
  if (!verifiedRecord(guide)) return [];
  return (guide.lounges || []).filter(verifiedRecord).filter(lounge => network === 'all' ||
    (network === 'card' ? !(lounge.networks || []).length : (lounge.networks || []).includes(network)));
}

export function filterLoungesByTerminal(lounges, terminal = 'all') {
  if (terminal === 'all') return lounges;
  return lounges.filter(lounge => String(lounge.terminal ?? '').toUpperCase().startsWith(terminal.toUpperCase()));
}

function normalizeSearch(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

// Consulta de 3 letras igual a um código IATA: só esse aeroporto e quem começa pela consulta
// na cidade ou no nome entram; nunca trechos no meio de outro nome (ex.: "Muscle" para SCL).
function hasExactCode(scored, term) {
  return /^[a-z]{3}$/.test(term) && scored.some(item => normalizeSearch(item.airport.iata) === term);
}

export function rankAirportMatches(airports, query) {
  const term = normalizeSearch(query);
  if (!term) return [];
  return airports.map(airport => {
    const code = normalizeSearch(airport.iata);
    const icao = normalizeSearch(airport.icao);
    const city = normalizeSearch(airport.city);
    const name = normalizeSearch(airport.name);
    const score = code === term ? 100 : icao === term ? 95
      : city === term ? 90 : city.startsWith(term) ? 82
        : name === term ? 78 : name.startsWith(term) ? 70
          : city.includes(term) ? 60 : name.includes(term) ? 50
            : code.startsWith(term) || (term.length < 3 && icao.startsWith(term)) ? 45
              : normalizeSearch(airport.country) === term ? 20 : 0;
    return { airport, score };
  }).filter((item, _index, all) => item.score > 0 && (!hasExactCode(all, term) || item.score >= 70))
    .sort((a, b) => b.score - a.score || String(a.airport.iata).localeCompare(String(b.airport.iata)))
    .map(item => item.airport);
}
