// "Onde ficar" (fase 3.4): link do Booking.com sempre que há cidade e datas; busca
// com preços só com o backend ligado (<meta name="traveling-api">).
import { useEffect, useRef, useState } from 'react';
import { addLine } from '../../../js/planner/trip.model.js';
import { convertToBRL } from '../../../js/planner/currency.js';
import { formatBRL, formatMoney } from '../../../js/planner/money.js';
import { hotelSearchFromTrip, isEnabled, searchHotels } from '../../../js/api/travel.client.js';
import { BOARD_LABELS, HOTEL_SORTS, affiliateId, attachedHotels, bookingSearchUrl, filterByLodging, hotelOfferLine, isHotelOfferExpired, sortHotelOffers } from '../../../js/planner/hotel.offers.js';
import { clock } from '../../../js/planner/flight.offers.js';
import { rates, tripStore } from '../../state/services.js';
import { announce } from '../../state/focus.js';
import { ExternalLink, Provenance } from '../../components/ui.jsx';
import { AttachedLines } from './LiveFlights.jsx';
import { t, useT } from '../../state/i18n.js';

const dayMonth = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export function LiveHotels({ trip }) {
  return <Search trip={trip} key={[trip.id, trip.city?.id ?? '', trip.startDate, trip.endDate, trip.travelers].join('|')} />;
}

function Search({ trip }) {
  useT();
  const [state, setState] = useState({ status: 'idle' });
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);

  const aid = affiliateId();
  const link = bookingSearchUrl(trip, { aid });
  const { request, missing } = hotelSearchFromTrip(trip);
  const live = isEnabled();

  const search = async () => {
    controller.current?.abort();
    controller.current = new AbortController();
    setState({ status: 'loading' });
    try {
      const result = await searchHotels(request, { signal: controller.current.signal });
      setState({ status: 'done', result });
      announce(t('hotels.found.say', { n: result.offers.length }));
    } catch (error) {
      if (error.code !== 'CANCELLED') setState({ status: 'error', error });
    }
  };

  return (
    <section className="planner-card live-search" aria-label={t('hotels.title')}>
      <div className="live-search__head">
        <div>
          <h4 className="planner-block-title">{t('hotels.title')}</h4>
          <p className="planner-hint">
            {request
              ? t('hotels.summary', { city: trip.city.name, from: dayMonth(request.checkIn), to: dayMonth(request.checkOut), guests: request.guests.adults, guestWord: t(request.guests.adults === 1 ? 'hotels.guest.one' : 'hotels.guest.many'), rooms: request.rooms, roomWord: t(request.rooms === 1 ? 'hotels.room.one' : 'hotels.room.many') })
              : t(`hotels.hint.${missing}`)}
          </p>
        </div>
        {live && request && <button className="primary-button" type="button" disabled={state.status === 'loading'} onClick={search}>{t(state.status === 'done' ? 'live.search.again' : 'live.search')}</button>}
      </div>
      {live && (
        <div aria-busy={state.status === 'loading'}>
          {state.status === 'loading' && <p className="planner-hint" role="status">{t('hotels.searching')}</p>}
          {state.status === 'error' && (
            <>
              <p className="planner-hint live-search__status--error" role="alert">{state.error.message}</p>
              {state.error.retryable && <button className="secondary-button" type="button" onClick={search}>{t('live.retry')}</button>}
            </>
          )}
          {state.status === 'done' && <Results trip={trip} result={state.result} />}
        </div>
      )}
      {link && (
        <p className="live-hotel__external">
          <ExternalLink className="secondary-button" href={link} sponsored={Boolean(aid)}>{t('hotels.booking', { city: trip.city.name })}</ExternalLink>
          <small>
            {aid
              ? <>{t('hotels.partner')} <a href="privacidade.html" target="_blank" rel="noopener">{t('hotels.more')}<span className="sr-only">{t('ui.newtab')}</span></a></>
              : t('hotels.opens')}
          </small>
        </p>
      )}
      <AttachedLines trip={trip} lines={attachedHotels(trip)} fallback={t('live.fallback.hotel')} />
    </section>
  );
}

function Results({ trip, result }) {
  useT();
  const [sort, setSort] = useState('price');
  const [styleOnly, setStyleOnly] = useState(true);
  const { offers, properties, warnings, providers } = result;
  if (!offers.length) return <p className="planner-hint" role="status">{t('hotels.none')}</p>;
  const byId = new Map(properties.map(property => [property.propertyId, property]));
  const style = filterByLodging(offers, byId, trip.lodging);
  const shown = styleOnly && style.applied ? style.offers : offers;
  const stars = style.range ? `${style.range[0]}–${style.range[1]}★` : '';
  return (
    <>
      <div className="live-search__toolbar" role="group" aria-label={t('hotels.sortfilter')}>
        {Object.keys(HOTEL_SORTS).map(id => <button type="button" className="discovery-chip" key={id} aria-pressed={sort === id} onClick={() => setSort(id)}>{t(`live.sort.${id}`)}</button>)}
        {style.applied && <button type="button" className="discovery-chip" aria-pressed={styleOnly} onClick={() => setStyleOnly(!styleOnly)}>{t('hotels.only', { stars })}</button>}
      </div>
      {style.applied && styleOnly && shown.length < offers.length && <p className="planner-hint">{t('hotels.instyle', { shown: shown.length, total: offers.length, stars })}</p>}
      {style.empty && <p className="planner-hint">{t('hotels.nostyle', { stars })}</p>}
      <ul className="live-offers">{sortHotelOffers(shown, byId, sort).slice(0, 12).map(offer => <Offer trip={trip} offer={offer} property={byId.get(offer.propertyId)} key={`${offer.provider}${offer.offerId}`} />)}</ul>
      {warnings.map(warning => <p className="planner-hint" key={warning}>{warning}</p>)}
      <p className="planner-hint">{t('hotels.source', { list: providers.filter(provider => provider.status === 'ok').map(provider => provider.id).join(', ') })}</p>
    </>
  );
}

function Offer({ trip, offer, property }) {
  useT();
  const attached = attachedHotels(trip).some(line => line.source.provider === offer.provider && line.source.offerId === offer.offerId);
  const expired = isHotelOfferExpired(offer);
  const { amount, currency } = offer.price.total;
  const total = Number(amount);
  const converted = currency === 'BRL' ? null : convertToBRL(total, currency, rates());
  const name = property?.name ?? t('live.fallback.hotel');
  const facts = [
    offer.room?.name,
    offer.board ? (BOARD_LABELS[offer.board] ? t(`live.board.${offer.board}`) : BOARD_LABELS[offer.board]) : null,
    offer.cancellation?.refundable === true ? t('hotels.freecancel') : offer.cancellation?.refundable === false ? t('hotels.nonrefundable') : null
  ].filter(Boolean);
  const price = [
    t(offer.nights === 1 ? 'hotels.night.one' : 'hotels.night.many', { n: offer.nights }),
    offer.price.perNight ? t('hotels.pernight', { value: formatMoney(Number(offer.price.perNight.amount), offer.price.perNight.currency) }) : null,
    converted ? `≈ ${formatBRL(converted.amountBRL)}` : null,
    offer.price.taxesIncluded === true ? t('hotels.taxes') : null
  ].filter(Boolean).join(' · ');
  const attach = () => {
    if (attached || isHotelOfferExpired(offer)) return;
    tripStore.save(addLine(trip, hotelOfferLine(offer, property, rates())));
    announce(t('hotels.added.say'));
  };
  return (
    <li className={`live-offer${expired ? ' live-offer--expired' : ''}`}>
      <div className="live-offer__head">
        <span className="live-hotel__name"><strong>{name}</strong>{property?.rating?.stars && <small role="img" aria-label={t('hotels.stars', { n: property.rating.stars })}>{'★'.repeat(property.rating.stars)}</small>}</span>
        <span className="live-offer__price"><strong>{formatMoney(total, currency)}</strong><small>{price}</small></span>
      </div>
      {facts.length > 0 && <p className="live-hotel__facts">{facts.join(' · ')}</p>}
      <div className="live-offer__foot">
        <Provenance kind={offer.dataSource === 'live' ? 'live' : offer.dataSource === 'cached' ? 'cached' : 'test'} tag="span" detail={expired ? t('live.expired') : t('live.queried', { time: clock(offer.searchedAt) })} />
        <div className="live-offer__actions">
          <button className={attached ? 'secondary-button' : 'primary-button'} type="button" disabled={attached || expired} onClick={attach}>{t(attached ? 'live.intrip' : 'live.addtrip')}<span className="sr-only">: {name}</span></button>
          {offer.reservationUrl && !expired && <ExternalLink className="secondary-button" href={offer.reservationUrl} sponsored>{t('live.book')}</ExternalLink>}
        </div>
      </div>
    </li>
  );
}
