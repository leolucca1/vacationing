// Preços de referência por cidade, cada um com fonte, data e moeda de origem.
// Substituem as faixas editoriais por semana (destination.profiles.js) só nas
// categorias e opções que a fonte cobre; o resto continua estimativa editorial.
// A conversão para reais é feita uma vez, a partir da moeda de origem, com a
// cotação do BCB que a interface passa (currency.rateTable).
//
// Tipos de preço (kind):
//   'listing'  anúncios vistos numa data, não cotação das datas da viagem;
//   'survey'   levantamento de preços (ex.: Numbeo), com o mês da coleta;
//   'official' tarifa oficial publicada, com a data de vigência.
import { convertToBRL } from './currency.js';
import { STYLE_FACTORS } from './planner.estimates.js';

const plain = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export const CITY_PRICES = Object.freeze({
  'Chile:santiago': Object.freeze({
    city: 'Santiago',
    items: Object.freeze({
      // Quarto privativo simples, por quarto e noite.
      roomNight: { low: 46, high: 93, currency: 'USD', kind: 'listing', checkedOn: '2026-12-05', label: 'Booking.com, hotéis baratos em Santiago (anúncios)', url: 'https://www.booking.com/cheap/city/cl/santiago.html', note: 'faixa de anúncios, não das suas datas; dezembro é alta temporada' },
      // Refeição em restaurante simples, por pessoa.
      meal: { low: 5000, mid: 10000, high: 16000, currency: 'CLP', kind: 'survey', checkedOn: '2026-11', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Santiago' },
      // Uma viagem de metrô, tarifa adulta (horário baixo a pico).
      ride: { low: 735, high: 895, currency: 'CLP', kind: 'official', checkedOn: '2026-02-22', label: 'Metrô de Santiago, tarifa adulta vigente desde 22/02/2026 (Diário Oficial)', url: 'https://www.diariooficial.interior.gob.cl/publicaciones/2026/02/21/44382/01/2774190.pdf' },
      // Um passeio pago por dia: funicular ida e volta até o combo do Parquemet.
      attraction: { low: 4000, high: 8000, currency: 'CLP', kind: 'listing', checkedOn: '2026-05-16', label: 'Parquemet: funicular ida e volta (chile.travel) a "Combo Vive el Parque" (En Cancha, 16/05/2026)', url: 'https://www.encancha.cl/enlahora/panoramas/2026/05/16/teleferico-de-santiago-precios-horarios-y-entretenidos-panoramas-para-realizar-en-el-cerro-san-cristobal/' }
    }),
    // Quanto de cada item uma pessoa usa por dia (premissas visíveis na interface).
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  })
});

/** Preços da cidade da viagem, ou null (sem cidade ou cidade sem levantamento). */
export function cityPricesFor(trip) {
  if (!trip?.city?.name) return null;
  return CITY_PRICES[`${trip.countryKey}:${plain(trip.city.name)}`] ?? null;
}

const toBRL = (item, value, rates) => convertToBRL(value, item.currency, rates);

/** Fonte resumida de um item, para mostrar junto do valor. */
export function priceSource(item, rates) {
  const fx = item.currency === 'BRL' ? null : convertToBRL(1, item.currency, rates);
  return { label: item.label, url: item.url, kind: item.kind, checkedOn: item.checkedOn, currency: item.currency, low: item.low, high: item.high, ...(fx ? { fxRate: fx.rate, fxDate: fx.date } : {}) };
}

/**
 * Custo por categoria a partir dos preços da cidade. Cada categoria só aparece
 * quando a fonte cobre a escolha da viagem; as outras ficam para a estimativa
 * editorial. Valores em reais, faixa baixa e alta.
 * @returns {{ city: string, parts: Record<string, { low: number, high: number, sources: object[], formula: string }> } | null}
 */
export function cityCostParts(entry, { days, nights, travelers = 1, lodging = 'simple', stay = null, style = null, transport = null }, rates) {
  if (!entry || !rates || days > 28) return null;
  const count = Math.max(1, travelers);
  const { items, perDay } = entry;
  const parts = {};
  const range = (item, factor) => {
    const low = toBRL(item, item.low * factor, rates);
    const high = toBRL(item, item.high * factor, rates);
    return low && high ? { low: low.amountBRL, high: high.amountBRL } : null;
  };

  // Hospedagem: só quarto privativo simples em hotel ou pousada (2 pessoas por quarto).
  if ((stay === null || stay === 'hotel') && (lodging ?? 'simple') === 'simple' && items.roomNight) {
    const rooms = Math.ceil(count / 2);
    const value = range(items.roomNight, rooms * nights);
    if (value) parts.lodging = { ...value, sources: [priceSource(items.roomNight, rates)], formula: `${nights} noites × ${rooms} ${rooms === 1 ? 'quarto' : 'quartos'} × US$ ${items.roomNight.low}–${items.roomNight.high}` };
  }
  const styled = STYLE_FACTORS[style] ?? STYLE_FACTORS.balanced;
  const styleNote = factor => (factor === 1 ? '' : ` × ${String(factor).replace('.', ',')} (estilo)`);
  if (items.meal && (stay === null || stay === 'hotel')) {
    const value = range(items.meal, perDay.meals * days * count * styled.food);
    if (value) parts.food = { ...value, sources: [priceSource(items.meal, rates)], formula: `${days} dias × ${count} × ${String(perDay.meals).replace('.', ',')} refeições × CLP ${items.meal.low.toLocaleString('pt-BR')}–${items.meal.high.toLocaleString('pt-BR')}${styleNote(styled.food)}` };
  }
  if (items.ride && (transport === null || transport === 'public' || transport === 'mixed')) {
    const value = range(items.ride, perDay.rides * days * count);
    if (value) parts.transport = { ...value, sources: [priceSource(items.ride, rates)], formula: `${days} dias × ${count} × ${perDay.rides} viagens de metrô × CLP ${items.ride.low}–${items.ride.high}` };
  }
  if (items.attraction) {
    const value = range(items.attraction, perDay.attractions * days * count * styled.activities);
    if (value) parts.activities = { ...value, sources: [priceSource(items.attraction, rates)], formula: `${days} dias × ${count} × 1 passeio pago × CLP ${items.attraction.low.toLocaleString('pt-BR')}–${items.attraction.high.toLocaleString('pt-BR')}${styleNote(styled.activities)}` };
  }
  return Object.keys(parts).length ? { city: entry.city, parts } : null;
}
