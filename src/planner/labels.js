// Textos das viagens (nome, quando, quem, resumo), no idioma da interface. Sem DOM.
import { COUNTRIES } from '../../js/countries.dataset.js';
import { FREE_STAYS, ORIGIN_AIRPORTS, tripDays, tripMonth } from '../../js/planner/trip.model.js';
import { getLang } from '../../js/i18n/index.js';
import { t } from '../state/i18n.js';

const LOCALES = { pt: 'pt-BR', en: 'en-US', es: 'es' };
/** Código de idioma para datas e números, conforme o idioma da interface. */
export const locale = () => LOCALES[getLang()];

/** Rótulo de uma opção do modelo (estilo, cabine, pagamento…) no idioma atual; o valor guardado não muda. */
export const opt = (group, id) => t(`opt.${group}.${id}`);
/** [id, rótulo][] de um objeto de opções do modelo. */
export const optEntries = (group, source) => Object.keys(source).map(id => [id, opt(group, id)]);

export const monthName = index => t(`month.long.${index}`);
export const monthShort = index => t(`month.short.${index}`).toLowerCase();

// "2027-04-02" → "2 abr 2027".
function shortDate(iso, { year = true } = {}) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${monthShort(m - 1)}${year ? ` ${y}` : ''}`;
}

export function whenLabel(trip) {
  if (trip.startDate && trip.endDate) {
    const sameYear = trip.startDate.slice(0, 4) === trip.endDate.slice(0, 4);
    return `${shortDate(trip.startDate, { year: !sameYear })} – ${shortDate(trip.endDate)}`;
  }
  if (trip.oneWay && trip.startDate) {
    return t('when.oneway', { date: shortDate(trip.startDate) });
  }
  const month = tripMonth(trip);
  if (trip.oneWay) return month === null ? t('when.tbd') : `${t('when.in', { month: monthName(month) })} · ${t('flight.trip.oneway').toLowerCase()}`;
  const duration = trip.duration ? opt('duration', trip.duration) : null;
  if (month === null && !duration) return t('when.tbd');
  return [month === null ? null : t('when.in', { month: monthName(month) }), duration?.toLowerCase()].filter(Boolean).join(' · ');
}

export const people = count => t(count === 1 ? 'people.one' : 'people.many', { n: count });

export const countryName = trip => COUNTRIES[trip.countryKey]?.namePt || trip.countryKey;

export const tripName = trip => `${trip.city ? `${trip.city.name}, ` : ''}${countryName(trip)}`;

export function tripMeta(trip) {
  const days = tripDays(trip);
  return [trip.city?.name, whenLabel(trip), days && trip.startDate ? t('trip.days', { n: days }) : null, people(trip.travelers)].filter(Boolean).join(' · ');
}

export function tripFacts(trip) {
  const country = COUNTRIES[trip.countryKey];
  const origin = ORIGIN_AIRPORTS.find(([code]) => code === trip.origin)?.[1] ?? trip.origin;
  const rental = { hostel: 'simple', simple: 'simple', comfort: 'comfort', superior: 'superior' }[trip.lodging];
  return [
    [t('fact.city'), trip.city ? [trip.city.name, trip.city.region].filter(Boolean).join(' · ') : t('fact.tbd')],
    [t('fact.when'), whenLabel(trip)],
    [t('fact.travelers'), people(trip.travelers)],
    [t('fact.flight'), `${origin} → ${trip.city?.name || country?.capital || country?.namePt || ''} · ${opt('cabin', trip.cabin)}`],
    [t('fact.payment'), trip.payWith ? opt('pay', trip.payWith) : '—'],
    [t('fact.style'), trip.style ? opt('style', trip.style) : '—'],
    [t('fact.stay'), FREE_STAYS.includes(trip.stay) ? opt('stay', trip.stay) : trip.stay === 'rental' ? `${opt('stay', 'rental')} · ${t(`fact.rental.${rental}`)}` : opt('lodging', trip.lodging)],
    [t('fact.transport'), trip.transport ? opt('transport', trip.transport) : '—']
  ].filter(([label]) => !trip.oneWay || ![t('fact.style'), t('fact.stay'), t('fact.transport')].includes(label));
}
