// Links de parceiros no planejador (só links, nenhum script de terceiros).
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { PARTNERS, aviasalesUrl, esimOffer, monthFareReference, klookUrl, tagPartnerUrl } from '../../../js/planner/partners.js';
import { useRecentFare, useRoute } from '../../hooks/useRoute.js';
import { ExternalLink, Provenance } from '../../components/ui.jsx';
import { PartnerNote } from '../../components/PartnerNote.jsx';
import { wholeReais } from '../../country/Overview.jsx';
import { t, useT } from '../../state/i18n.js';

// `from`: onde fica o link no planejador (SubID da Travelpayouts; ver partners.js).
const PartnerLink = ({ href, from, children }) => <ExternalLink className="secondary-button" href={tagPartnerUrl(href, `planejador_${from}`)} sponsored>{children} ↗</ExternalLink>;
const Note = () => <PartnerNote plural={false} className="" />;

export function PartnerFlight({ trip }) {
  useT();
  const route = useRoute(trip);
  const offer = useRecentFare(trip, route);
  const monthOffer = useRecentFare(trip, route, { monthOnly: true });
  const reference = monthFareReference(trip, offer, monthOffer, wholeReais);
  const ready = route?.status === 'ready';
  const url = aviasalesUrl(trip, ready ? { origin: route.origin.iata, destination: route.destination.iata } : {});
  const filled = url !== PARTNERS.aviasales.home;
  return (
    <section className="planner-card" aria-label={t('partner.compare')}>
      <h4 className="planner-block-title">{t('partner.compare')}</h4>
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
        <small>{t(filled ? 'partner.filled' : 'partner.notfilled')}</small>
        <Note />
      </p>
      <FlightProtection trip={trip} offer={offer} />
    </section>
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
  const seen = offer.foundOn ? offer.foundOn.split('-').reverse().slice(0, 2).join('/') : null;
  const stops = offer.transfers === 0 ? t('partner.stop.direct') : Number.isInteger(offer.transfers) ? t(offer.transfers === 1 ? 'partner.stop.one' : 'partner.stop.many', { n: offer.transfers }) : '';
  return (
    <>
      <div className="planner-fare">
        <span className="planner-fare__label">{t(offer.returnAt ? 'partner.fare.round' : 'partner.fare.oneway')}{t('partner.fare.from')}</span>
        <strong className="planner-fare__value">{wholeReais(Number(offer.price.amount))}</strong>
        <small>{[`${offer.origin} → ${offer.destination}`, stops].filter(Boolean).join(' · ')}</small>
      </div>
      <Provenance kind="cached" detail={seen ? t('partner.fare.seen', { date: seen }) : t('partner.fare.recent')} />
      <p className="live-hotel__external"><PartnerLink href={offer.url} from="preco_visto">{t('partner.fare.link')}</PartnerLink></p>
    </>
  );
}

export function PartnerStyle({ trip }) {
  useT();
  const car = trip.transport === 'car' || trip.transport === 'mixed';
  const place = trip.city?.name || COUNTRIES[trip.countryKey]?.namePt;
  return (
    <section className="planner-card" aria-label={t('partner.trip')}>
      <h4 className="planner-block-title">{t('partner.trip')}</h4>
      <div className="partner-links">
        {car && <PartnerLink href={PARTNERS.getrentacar.home} from="carro">{t('partner.car')}</PartnerLink>}
        <PartnerLink href={klookUrl(place)} from="passeios">{place ? t('partner.tours.in', { place }) : t('partner.tours')}</PartnerLink>
      </div>
      <details className="partner-more">
        <summary>{t('partner.more')}</summary>
        <div className="partner-links">
          <PartnerLink href={PARTNERS.tiqets.home} from="ingressos">{t('partner.tiqets')}</PartnerLink>
          <PartnerLink href={PARTNERS.gocity.home} from="passes">{t('partner.gocity')}</PartnerLink>
          <PartnerLink href={PARTNERS.kiwitaxi.home} from="transfer">{t('partner.kiwitaxi')}</PartnerLink>
        </div>
      </details>
      <p className="live-hotel__external">{!car && <small>{t('partner.carhint')}</small>}<Note /></p>
    </section>
  );
}

export function PartnerEsim() {
  useT();
  const offer = esimOffer();
  return (
    <section className="planner-card" aria-label={t('partner.esim')}>
      <h4 className="planner-block-title">{t('partner.esim')}</h4>
      <p className="planner-hint">{t('partner.esim.text')}</p>
      <p className="live-hotel__external"><PartnerLink href={offer.url} from="esim">{offer.label}</PartnerLink>{offer.note && <small>{offer.note}</small>}<Note /></p>
    </section>
  );
}
