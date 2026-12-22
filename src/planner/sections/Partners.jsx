// Links de parceiros no planejador (só links, nenhum script de terceiros).
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { inCountry } from '../../../js/country.grammar.js';
import { PARTNERS, activePromo, aviasalesUrl, countryFlightUrl, esimOffer, monthFareReference, klookUrl, tagPartnerUrl } from '../../../js/planner/partners.js';
import { useRecentFare, useRoute } from '../../hooks/useRoute.js';
import { ExternalLink, Provenance } from '../../components/ui.jsx';
import { PartnerNote } from '../../components/PartnerNote.jsx';
import { wholeReais } from '../../country/Overview.jsx';
import { fareSeen } from '../../../js/fare.date.js';
import { t, useT } from '../../state/i18n.js';

// `from`: onde fica o link no planejador (SubID da Travelpayouts; ver partners.js).
const PartnerLink = ({ href, from, children }) => <ExternalLink className="secondary-button" href={tagPartnerUrl(href, `planejador_${from}`)} sponsored>{children} ↗</ExternalLink>;
const Note = () => <PartnerNote plural={false} className="" />;

function FlightLinks({ trip }) {
  useT();
  const route = useRoute(trip);
  const offer = useRecentFare(trip, route);
  const monthOffer = useRecentFare(trip, route, { monthOnly: true });
  const reference = monthFareReference(trip, offer, monthOffer, wholeReais);
  const ready = route?.status === 'ready';
  const url = aviasalesUrl(trip, ready ? { origin: route.origin.iata, destination: route.destination.iata } : {});
  const filled = url !== PARTNERS.aviasales.home;
  return (
    <>
      <h5 className="trip-links__group">{t('partner.compare')}</h5>
      {offer && <RecentFare offer={offer} />}
      {reference && (
        <>
          <p className="planner-fare__reference"><strong>{t('partner.monthref')}</strong> {reference.text}. {t('partner.offseason')}</p>
          <p className="live-hotel__external">
            <PartnerLink href={url} from="voo_flex">{t('partner.flex')}</PartnerLink>
            <small>{t('partner.flex.note')}</small>
          </p>
        </>
      )}
      <p className="live-hotel__external">
        <PartnerLink href={url} from="voo">{filled ? t('partner.seeflights', { from: route.origin.iata, to: route.destination.iata }) : t('partner.searchflights')}</PartnerLink>
        <small>{t(filled ? (trip.oneWay ? 'links.filled.oneway' : 'partner.filled') : 'partner.notfilled')}</small>
      </p>
      <FlightProtection trip={trip} offer={offer} />
    </>
  );
}

// AirHelp só quando faz sentido: voo visto com escala, ou viagem para a Europa.
// Sem valores no texto: as condições mudam por plano e região; a pessoa confere no site.
function FlightProtection({ trip, offer }) {
  useT();
  const connection = Number.isInteger(offer?.transfers) && offer.transfers > 0;
  const europe = COUNTRIES[trip.countryKey]?.region === 'Europa';
  if (!connection && !europe) return null;
  return (
    <p className="live-hotel__external">
      {connection
        ? <PartnerLink href={PARTNERS.airhelp.connection} from="conexao">{t('partner.connection')}</PartnerLink>
        : <PartnerLink href={PARTNERS.airhelp.home} from="atraso">{t('partner.delay')}</PartnerLink>}
      <small>{t(connection ? 'partner.connection.note' : 'partner.delay.note')}</small>
    </p>
  );
}

// Preço visto recentemente por outros viajantes (Travelpayouts).
function RecentFare({ offer }) {
  useT();
  const { date, observed } = fareSeen(offer.foundOn);
  const stops = offer.transfers === 0 ? t('partner.stop.direct') : Number.isInteger(offer.transfers) ? t(offer.transfers === 1 ? 'partner.stop.one' : 'partner.stop.many', { n: offer.transfers }) : '';
  return (
    <>
      <div className="planner-fare">
        <span className="planner-fare__label">{t(offer.returnAt ? 'partner.fare.round' : 'partner.fare.oneway')}{t('partner.fare.from')}</span>
        <strong className="planner-fare__value">{wholeReais(Number(offer.price.amount))}</strong>
        <small>{[`${offer.origin} → ${offer.destination}`, stops].filter(Boolean).join(' · ')}</small>
      </div>
      <Provenance kind="cached" detail={t(observed ? 'partner.fare.seen' : 'fare.queried', { date })} />
      <p className="live-hotel__external"><PartnerLink href={offer.url} from="preco_visto">{t('partner.fare.link')}</PartnerLink></p>
    </>
  );
}

// Resumo: todos os links de parceiro da viagem num lugar só, escolhidos pelo que
// a pessoa respondeu e já abrindo no que ela procura (busca preenchida, cidade).
export function TripLinks({ trip }) {
  useT();
  const place = trip.city?.name || COUNTRIES[trip.countryKey]?.namePt;
  const car = !trip.oneWay && (trip.transport === 'car' || trip.transport === 'mixed');
  const tours = !trip.oneWay && trip.transport !== 'car';
  const culture = !trip.oneWay && trip.interests.includes('cultura');
  const city = !trip.oneWay && trip.interests.includes('cidade');
  const offer = esimOffer();
  return (
    <section className="planner-card trip-links" aria-labelledby="trip-links-title">
      <h4 className="planner-block-title" id="trip-links-title">{t('links.title')}</h4>
      <p className="planner-hint">{t(trip.oneWay ? 'links.lead.oneway' : 'links.lead')}</p>
      <FlightLinks trip={trip} />
      <h5 className="trip-links__group">{t('links.arrival')}</h5>
      <p className="live-hotel__external"><PartnerLink href={PARTNERS.kiwitaxi.home} from="transfer">{t('partner.kiwitaxi')}</PartnerLink><small>{t('links.transfer.note')}</small></p>
      {car && <p className="live-hotel__external"><PartnerLink href={PARTNERS.getrentacar.home} from="carro">{t('partner.car')}</PartnerLink><small>{t('links.car.note')}</small></p>}
      {trip.oneWay && <p className="live-hotel__external"><PartnerLink href={PARTNERS.radicalstorage.home} from="bagagem">{t('links.storage')}</PartnerLink><small>{t('links.storage.note')}</small></p>}
      <p className="live-hotel__external"><PartnerLink href={offer.url} from="esim">{offer.label}</PartnerLink><small>{[t('partner.esim.text'), offer.note].filter(Boolean).join(' ')}</small></p>
      {(tours || culture || city) && <h5 className="trip-links__group">{t('links.fun')}</h5>}
      {tours && <p className="live-hotel__external"><PartnerLink href={klookUrl(place)} from="passeios">{place ? t('partner.tours.in', { in: inCountry(place), place }) : t('partner.tours')}</PartnerLink><small>{t('links.tours.note')}</small></p>}
      {culture && <p className="live-hotel__external"><PartnerLink href={PARTNERS.tiqets.home} from="ingressos">{t('partner.tiqets')}</PartnerLink><small>{t('links.tiqets.note')}</small></p>}
      {city && <p className="live-hotel__external"><PartnerLink href={PARTNERS.gocity.home} from="passes">{t('partner.gocity')}</PartnerLink><small>{t('links.gocity.note')}</small></p>}
      <Note />
    </section>
  );
}

// Etapa Datas: assim que há destino e mês (ou dia do voo), já dá para buscar a passagem.
export function QuickFlight({ trip }) {
  useT();
  const route = useRoute(trip);
  if (!trip.startDate && !Number.isInteger(trip.month)) return null;
  const ready = route?.status === 'ready';
  const url = aviasalesUrl(trip, ready ? { origin: route.origin.iata, destination: route.destination.iata } : {});
  if (url === PARTNERS.aviasales.home) return null;
  return (
    <p className="live-hotel__external quick-flight">
      <PartnerLink href={url} from="datas_voo">{t('partner.seeflights', { from: route.origin.iata, to: route.destination.iata })}</PartnerLink>
      <small>{t(trip.startDate ? (trip.oneWay ? 'links.filled.oneway' : 'partner.filled') : 'links.filled.month')}</small>
    </p>
  );
}

// Guia do país: reservar direto, sem montar viagem. Logo abaixo de "Planejar viagem".
export function BookHere({ country }) {
  useT();
  const offer = esimOffer();
  const tag = (url, from) => tagPartnerUrl(url, `pais_reservar_${from}`);
  const flights = countryFlightUrl(country);
  return (
    <section className="book-here" aria-labelledby="book-here-title">
      <h3 className="book-here__title" id="book-here-title">{t('book.title')}</h3>
      <div className="book-here__links">
        <ExternalLink className="book-here__link" href={tag(flights, 'voos')} sponsored>{t('book.flights')} ↗</ExternalLink>
        <ExternalLink className="book-here__link" href={tag(PARTNERS.kiwitaxi.home, 'transfer')} sponsored>{t('book.transfer')} ↗</ExternalLink>
        <ExternalLink className="book-here__link" href={tag(PARTNERS.radicalstorage.home, 'bagagem')} sponsored>{t('book.storage')} ↗</ExternalLink>
        <ExternalLink className="book-here__link" href={tag(offer.url, 'esim')} sponsored>{offer.note ? t('book.esim.promo', { discount: activeDiscount() }) : t('book.esim')} ↗</ExternalLink>
      </div>
      <small className="book-here__note">{flights === PARTNERS.aviasales.home ? t('book.flights.home') : t('book.flights.note')} <PartnerNote plural className="" /></small>
    </section>
  );
}
const activeDiscount = () => activePromo('yesim')?.discount ?? '';
