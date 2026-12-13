// Busca de voos reais pelo backend (fase 3.3). Só aparece com o backend ligado
// (<meta name="traveling-api">). "Adicionar à viagem" grava uma cotação no orçamento.
import { useEffect, useRef, useState } from 'react';
import { addLine, removeLine } from '../../../js/planner/trip.model.js';
import { convertToBRL } from '../../../js/planner/currency.js';
import { formatBRL, formatMoney } from '../../../js/planner/money.js';
import { flightSearchFromTrip, searchFlights } from '../../../js/api/travel.client.js';
import { FLIGHT_SORTS, attachedFlights, carriers, clock, flightOfferLine, isOfferExpired, minutesLabel, offerTime, sortOffers, } from '../../../js/planner/flight.offers.js';
import { airports, rates, resolveCityAirport, resolveDestinationAirport, tripStore } from '../../state/services.js';
import { announce } from '../../state/focus.js';
import { useAsync } from '../../hooks/useAsync.js';
import { ExternalLink, Provenance } from '../../components/ui.jsx';
import { PartnerNote } from '../../components/PartnerNote.jsx';
import { previewTripRoute } from './FlightInfo.jsx';
import { t, useT } from '../../state/i18n.js';
import { locale, people } from '../labels.js';

const KINDS = { live: 'live', cached: 'cached', test: 'test' };
const dayMonth = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const stops = count => (count === 0 ? t('live.stops.direct') : count === 1 ? t('live.stops.one') : t('live.stops.many', { n: count }));

async function tripAirports(trip) {
  const [origin, cityAirport] = await Promise.all([
    airports.resolve(trip.origin),
    trip.city ? resolveCityAirport(trip.city.lat, trip.city.lng) : null
  ]);
  return { origin, destination: cityAirport ?? await resolveDestinationAirport(trip.countryKey) };
}

export function LiveFlights({ trip }) {
  const tripKey = [trip.id, trip.origin, trip.countryKey, trip.city?.id ?? '', trip.startDate, trip.endDate, trip.travelers, trip.cabin, trip.oneWay].join('|');
  // Mudou origem, datas, viajantes ou cabine: resultados antigos não valem mais.
  return <Search trip={trip} key={tripKey} />;
}

function Search({ trip }) {
  useT();
  const { value: pair } = useAsync(() => tripAirports(trip).catch(() => ({ origin: null, destination: null })), []);
  const [state, setState] = useState({ status: 'idle' });
  const [sort, setSort] = useState('price');
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);

  const built = flightSearchFromTrip(trip, { origin: pair?.origin?.iata, destination: pair?.destination?.iata });
  const ready = 'request' in built;

  const search = async () => {
    if (!ready) return;
    controller.current?.abort();
    controller.current = new AbortController();
    setState({ status: 'loading' });
    try {
      const result = await searchFlights(built.request, { signal: controller.current.signal });
      setState({ status: 'done', result });
      announce(t('live.found.say', { n: result.offers.length }));
    } catch (error) {
      if (error.code !== 'CANCELLED') setState({ status: 'error', error });
    }
  };

  const where = pair?.origin && pair?.destination ? `${pair.origin.iata} → ${pair.destination.iata}` : t('live.where');
  const when = trip.startDate ? `${dayMonth(trip.startDate)}${trip.endDate ? `–${dayMonth(trip.endDate)}` : ''}` : t('live.when.tbd');

  return (
    <section className="planner-card live-search" aria-label={t('live.flights.title')}>
      <div className="live-search__head">
        <div>
          <h4 className="planner-block-title">{t('live.flights.title')}</h4>
          <p className="planner-hint">{where} · {when} · {people(trip.travelers)}</p>
        </div>
        <button className="primary-button" type="button" disabled={!ready || state.status === 'loading'} onClick={search}>{t(state.status === 'done' ? 'live.search.again' : 'live.search')}</button>
      </div>
      {!trip.startDate && <p className="planner-hint">{t('live.needdates')}</p>}
      {trip.startDate && built.missing === 'airports' && pair && <p className="planner-hint">{t('live.noiata')}</p>}
      <div aria-busy={state.status === 'loading'}>
        {state.status === 'loading' && <p className="planner-hint live-search__status" role="status">{t('live.searching.flights')}</p>}
        {state.status === 'error' && (
          <>
            <p className="planner-hint live-search__status live-search__status--error" role="alert">{state.error.message}</p>
            {state.error.retryable && <button className="secondary-button" type="button" onClick={search}>{t('live.retry')}</button>}
          </>
        )}
        {state.status === 'done' && <Results trip={trip} pair={pair} result={state.result} sort={sort} onSort={setSort} />}
      </div>
      <Attached trip={trip} />
    </section>
  );
}

function Results({ trip, pair, result, sort, onSort }) {
  useT();
  const { offers, warnings, providers } = result;
  if (!offers.length) return <p className="planner-hint" role="status">{t('live.noflights')}</p>;
  return (
    <>
      <div className="live-search__toolbar" role="group" aria-label={t('live.sortflights')}>
        {Object.keys(FLIGHT_SORTS).map(id => <button type="button" className="discovery-chip" key={id} aria-pressed={sort === id} onClick={() => onSort(id)}>{t(`live.sort.${id}`)}</button>)}
      </div>
      <ul className="live-offers">{sortOffers(offers, sort).slice(0, 12).map(offer => <Offer trip={trip} pair={pair} offer={offer} key={`${offer.provider}${offer.offerId}`} />)}</ul>
      {warnings.map(warning => <p className="planner-hint" key={warning}>{warning}</p>)}
      <p className="planner-hint">{t('live.source.flights', { list: providers.filter(provider => provider.status === 'ok').map(provider => provider.id).join(', ') })}</p>
      {offers.some(offer => offer.bookingUrl) && <PartnerNote />}
    </>
  );
}

function Offer({ trip, pair, offer }) {
  useT();
  const expired = isOfferExpired(offer);
  const attached = attachedFlights(trip).some(line => line.source.provider === offer.provider && line.source.offerId === offer.offerId);
  const { amount, currency } = offer.price.total;
  const total = Number(amount);
  const converted = currency === 'BRL' ? null : convertToBRL(total, currency, rates());
  const name = carriers(offer);
  const detail = expired ? t('live.expired') : offer.dataSource === 'cached' && offer.observedAt
    ? t('live.seen', { date: new Date(offer.observedAt).toLocaleDateString(locale()) })
    : `${t('live.queried', { time: clock(offer.searchedAt) })}${offer.expiresAt ? t('live.validuntil', { time: clock(offer.expiresAt) }) : ''}`;
  const attach = () => {
    if (attached || isOfferExpired(offer)) return;
    tripStore.save(addLine(trip, flightOfferLine(offer, rates())));
    announce(t('live.attached.flight'));
  };
  return (
    <li className={`live-offer${expired ? ' live-offer--expired' : ''}`}>
      <div className="live-offer__head">
        <strong className="live-offer__carrier">{name}</strong>
        <span className="live-offer__price">
          <strong>{formatMoney(total, currency)}</strong>
          <small>{t('live.total', { n: offer.passengers.adults, who: t(offer.passengers.adults === 1 ? 'live.adult.one' : 'live.adult.many') })}{converted && ` · ≈ ${formatBRL(converted.amountBRL)}`}</small>
        </span>
      </div>
      {offer.slices.map((slice, index) => (
        <div className="live-offer__slice" key={slice.departAt}>
          <span className="live-offer__tag">{t(index ? 'live.back' : 'live.out')} {dayMonth(slice.departAt)}</span>
          <strong>{offerTime(slice.departAt)} {slice.origin}</strong>
          <span className="live-offer__line" aria-hidden="true" />
          <strong>{offerTime(slice.arriveAt)} {slice.destination}</strong>
          <small>{minutesLabel(slice.durationMinutes)} · {stops(slice.stops)}{slice.connections.length > 0 && ` (${slice.connections.join(', ')})`}</small>
        </div>
      ))}
      <div className="live-offer__foot">
        <Provenance kind={KINDS[offer.dataSource] ?? 'unverified'} tag="span" detail={detail} />
        <div className="live-offer__actions">
          <button className="secondary-button" type="button" disabled={!pair?.origin || !pair?.destination} onClick={event => previewTripRoute(trip, pair.origin, pair.destination, event.currentTarget)}>{t('live.viewroute')}</button>
          <button className={attached ? 'secondary-button' : 'primary-button'} type="button" disabled={attached || expired} onClick={attach}>{t(attached ? 'live.intrip' : 'live.addtrip')}<span className="sr-only">: {name}</span></button>
          {offer.bookingUrl && !expired && <ExternalLink className="secondary-button" href={offer.bookingUrl} sponsored>{t('live.book')}</ExternalLink>}
        </div>
      </div>
    </li>
  );
}

function Attached({ trip }) {
  useT();
  const lines = attachedFlights(trip);
  return <AttachedLines trip={trip} lines={lines} fallback={t('live.fallback.flight')} />;
}

/** Cotações já na viagem (voos ou hospedagem), com Remover. */
export function AttachedLines({ trip, lines, fallback }) {
  useT();
  if (!lines.length) return null;
  const remove = line => {
    tripStore.save(removeLine(trip, line.id));
    announce(t('live.removed', { what: fallback }));
  };
  return (
    <div className="live-attached">
      <h5 className="planner-block-title">{t('live.intripTitle')}</h5>
      <ul>
        {lines.map(line => {
          const title = line.note || line.source.summary || fallback;
          return (
            <li key={line.id}>
              <span>
                <strong>{title}</strong>
                <small>{t('live.quote', { date: new Date(line.source.fetchedAt).toLocaleDateString(locale()), value: line.currency ? formatMoney(line.amount, line.currency) : formatBRL(line.amountBRL) })}</small>
              </span>
              <button className="planner-text-action" type="button" aria-label={t('live.remove.aria', { title })} onClick={() => remove(line)}>{t('live.remove')}</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
