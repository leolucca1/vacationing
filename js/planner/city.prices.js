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
      // Quarto privativo simples (hostel ou pousada, não apartamento), por quarto e noite.
      // Piso: filtro "quartos privativos" do Hostelworld. Teto: diária média do
      // quarto duplo padrão de um hostel com quartos privativos em Bellavista.
      roomNight: {
        kind: 'listing',
        covers: 'quarto privativo em hostel ou pousada simples; não inclui apartamento nem hotel 3★+',
        samples: [
          { low: 18, high: 30, currency: 'EUR', checkedOn: '2026-12-06', label: 'Hostelworld, quartos privativos em Santiago (anúncios)', url: 'https://www.hostelworld.com/hotels/south-america/chile/santiago/f/private-rooms/' },
          { low: 64, high: 72, currency: 'USD', checkedOn: '2026-12-06', label: 'The Bellavista Hostel, quarto padrão (diária média, Tripadvisor)', url: 'https://www.tripadvisor.com/Hotel_Review-g294305-d304894-Reviews-or20-The_Bellavista_Hostel-Santiago_Santiago_Metropolitan_Region.html' }
        ]
      },
      // Refeição em restaurante simples, por pessoa.
      meal: { low: 5000, mid: 10000, high: 16000, currency: 'CLP', kind: 'survey', checkedOn: '2026-11', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Santiago' },
      // Uma viagem de metrô, tarifa adulta (horário baixo a pico).
      ride: { low: 735, high: 895, currency: 'CLP', kind: 'official', checkedOn: '2026-02-22', covers: '4 viagens por dia de metrô ou ônibus Red na cidade (horário baixo a pico); não inclui traslado do aeroporto, táxi, aplicativo nem bate-volta (Valparaíso, Cajón del Maipo, vinícolas)', label: 'Metrô de Santiago, tarifa adulta vigente desde 22/02/2026 (Diário Oficial)', url: 'https://www.diariooficial.interior.gob.cl/publicaciones/2026/02/21/44382/01/2774190.pdf' },
      // Um passeio pago por dia: funicular ida e volta até o combo do Parquemet.
      attraction: { low: 4000, high: 8000, currency: 'CLP', kind: 'listing', checkedOn: '2026-05-16', covers: '1 atração paga por dia no Cerro San Cristóbal: funicular ida e volta até o combo funicular + teleférico; caminhadas, praças e museus gratuitos sem custo; não inclui tours de vinícola, neve ou Valparaíso', label: 'Parquemet: funicular ida e volta (chile.travel) a "Combo Vive el Parque" (En Cancha, 16/05/2026)', url: 'https://www.encancha.cl/enlahora/panoramas/2026/05/16/teleferico-de-santiago-precios-horarios-y-entretenidos-panoramas-para-realizar-en-el-cerro-san-cristobal/' }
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

/** Fonte resumida de um item (ou de cada amostra dele), para mostrar junto do valor. */
export function priceSources(item, rates) {
  return (item.samples ?? [item]).map(sample => {
    const fx = sample.currency === 'BRL' ? null : convertToBRL(1, sample.currency, rates);
    return { label: sample.label, url: sample.url, kind: item.kind, checkedOn: sample.checkedOn, currency: sample.currency, low: sample.low, high: sample.high, ...(fx ? { fxRate: fx.rate, fxDate: fx.date } : {}) };
  });
}
const money = (currency, value) => `${currency} ${value.toLocaleString('pt-BR')}`;
const sampleText = item => (item.samples ?? [item]).map(sample => `${money(sample.currency, sample.low)}–${sample.high.toLocaleString('pt-BR')}`).join(' a ');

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
  // Faixa em reais: o menor piso e o maior teto entre as amostras, cada uma convertida da sua moeda.
  const range = (item, factor) => {
    const values = (item.samples ?? [item]).map(sample => [toBRL(sample, sample.low * factor, rates), toBRL(sample, sample.high * factor, rates)]);
    if (values.some(([low, high]) => !low || !high)) return null;
    return { low: Math.min(...values.map(([low]) => low.amountBRL)), high: Math.max(...values.map(([, high]) => high.amountBRL)) };
  };

  // Hospedagem: só quarto privativo simples em hotel ou pousada (2 pessoas por quarto).
  if ((stay === null || stay === 'hotel') && (lodging ?? 'simple') === 'simple' && items.roomNight) {
    const rooms = Math.ceil(count / 2);
    const value = range(items.roomNight, rooms * nights);
    if (value) parts.lodging = { ...value, sources: priceSources(items.roomNight, rates), covers: items.roomNight.covers, formula: `${nights} noites × ${rooms} ${rooms === 1 ? 'quarto' : 'quartos'} × ${sampleText(items.roomNight)} por noite` };
  }
  const styled = STYLE_FACTORS[style] ?? STYLE_FACTORS.balanced;
  const styleNote = factor => (factor === 1 ? '' : ` × ${String(factor).replace('.', ',')} (estilo)`);
  if (items.meal && (stay === null || stay === 'hotel')) {
    const value = range(items.meal, perDay.meals * days * count * styled.food);
    if (value) parts.food = { ...value, sources: priceSources(items.meal, rates), covers: items.meal.covers, formula: `${days} dias × ${count} × ${String(perDay.meals).replace('.', ',')} refeições × CLP ${items.meal.low.toLocaleString('pt-BR')}–${items.meal.high.toLocaleString('pt-BR')}${styleNote(styled.food)}` };
  }
  if (items.ride && (transport === null || transport === 'public' || transport === 'mixed')) {
    const value = range(items.ride, perDay.rides * days * count);
    if (value) parts.transport = { ...value, sources: priceSources(items.ride, rates), covers: items.ride.covers, formula: `${days} dias × ${count} × ${perDay.rides} viagens de metrô × CLP ${items.ride.low}–${items.ride.high}` };
  }
  if (items.attraction) {
    const value = range(items.attraction, perDay.attractions * days * count * styled.activities);
    if (value) parts.activities = { ...value, sources: priceSources(items.attraction, rates), covers: items.attraction.covers, formula: `${days} dias × ${count} × 1 passeio pago × CLP ${items.attraction.low.toLocaleString('pt-BR')}–${items.attraction.high.toLocaleString('pt-BR')}${styleNote(styled.activities)}` };
  }
  return Object.keys(parts).length ? { city: entry.city, parts } : null;
}
