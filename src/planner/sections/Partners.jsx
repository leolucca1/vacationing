// Links de parceiros no planejador (só links, nenhum script de terceiros).
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { PARTNERS, aviasalesUrl, esimOffer, monthFareReference, klookUrl, tagPartnerUrl } from '../../../js/planner/partners.js';
import { useRecentFare, useRoute } from '../../hooks/useRoute.js';
import { ExternalLink, Provenance } from '../../components/ui.jsx';
import { PartnerNote } from '../../components/PartnerNote.jsx';
import { wholeReais } from '../../country/Overview.jsx';

// `from`: onde fica o link no planejador (SubID da Travelpayouts; ver partners.js).
const PartnerLink = ({ href, from, children }) => <ExternalLink className="secondary-button" href={tagPartnerUrl(href, `planejador_${from}`)} sponsored>{children} ↗</ExternalLink>;
const Note = () => <PartnerNote plural={false} className="" />;

export function PartnerFlight({ trip }) {
  const route = useRoute(trip);
  const offer = useRecentFare(trip, route);
  const monthOffer = useRecentFare(trip, route, { monthOnly: true });
  const reference = monthFareReference(trip, offer, monthOffer, wholeReais);
  const ready = route?.status === 'ready';
  const url = aviasalesUrl(trip, ready ? { origin: route.origin.iata, destination: route.destination.iata } : {});
  const filled = url !== PARTNERS.aviasales.home;
  return (
    <section className="planner-card" aria-label="Comparar passagens">
      <h4 className="planner-block-title">Comparar passagens</h4>
      {offer && <RecentFare offer={offer} />}
      {reference && (
        <>
          <p className="planner-fare__reference"><strong>Referência do mês, fora do total.</strong> {reference.text}. Fora da melhor época a passagem costuma sair mais barata.</p>
          <p className="live-hotel__external">
            <PartnerLink href={url} from="voo_flex">Abrir no Aviasales e conferir datas próximas</PartnerLink>
            <small>O Aviasales não tem parâmetro de link para datas flexíveis (±3 dias). Na página da busca, use o calendário de preços para comparar dias vizinhos.</small>
          </p>
        </>
      )}
      <p className="live-hotel__external">
        <PartnerLink href={url} from="voo">{filled ? `Ver voos ${route.origin.iata} → ${route.destination.iata} no Aviasales` : 'Buscar voos no Aviasales'}</PartnerLink>
        <small>{filled ? 'Abre a busca com aeroportos, datas e passageiros da viagem.' : 'Defina datas exatas para abrir a busca já preenchida.'}</small>
        <Note />
      </p>
      <FlightProtection trip={trip} offer={offer} />
    </section>
  );
}

// AirHelp só quando faz sentido: voo visto com escala, ou viagem para a Europa.
// Sem valores no texto: as condições mudam por plano e região; a pessoa confere no site.
function FlightProtection({ trip, offer }) {
  const connection = Number.isInteger(offer?.transfers) && offer.transfers > 0;
  const europe = COUNTRIES[trip.countryKey]?.region === 'Europa';
  if (!connection && !europe) return null;
  return (
    <p className="live-hotel__external">
      {connection
        ? <PartnerLink href={PARTNERS.airhelp.connection} from="conexao">Proteção para conexão perdida na AirHelp</PartnerLink>
        : <PartnerLink href={PARTNERS.airhelp.home} from="atraso">Ajuda com voo atrasado ou cancelado na AirHelp</PartnerLink>}
      <small>{connection
        ? 'O voo visto tem escala. A AirHelp oferece um pagamento se você perder a conexão por atraso do voo anterior; a viagem precisa ser registrada antes. Confira as condições no site.'
        : 'Voos de e para a Europa podem dar direito a indenização por atraso ou cancelamento. A AirHelp ajuda a pedir; confira no site o que vale para a sua viagem.'}</small>
    </p>
  );
}

// Preço visto recentemente por outros viajantes (Travelpayouts).
function RecentFare({ offer }) {
  const seen = offer.foundOn ? offer.foundOn.split('-').reverse().slice(0, 2).join('/') : null;
  const stops = offer.transfers === 0 ? 'voo direto' : Number.isInteger(offer.transfers) ? `${offer.transfers} ${offer.transfers === 1 ? 'escala' : 'escalas'} na ida` : '';
  return (
    <>
      <div className="planner-fare">
        <span className="planner-fare__label">{offer.returnAt ? 'Ida e volta' : 'Só ida'}, por pessoa, a partir de</span>
        <strong className="planner-fare__value">{wholeReais(Number(offer.price.amount))}</strong>
        <small>{[`${offer.origin} → ${offer.destination}`, stops].filter(Boolean).join(' · ')}</small>
      </div>
      <Provenance kind="cached" detail={`${seen ? `visto em ${seen}` : 'visto recentemente'} por outros viajantes; pode ter mudado`} />
      <p className="live-hotel__external"><PartnerLink href={offer.url} from="preco_visto">Ver esse preço no Aviasales</PartnerLink></p>
    </>
  );
}

export function PartnerStyle({ trip }) {
  const car = trip.transport === 'car' || trip.transport === 'mixed';
  const place = trip.city?.name || COUNTRIES[trip.countryKey]?.namePt;
  return (
    <section className="planner-card" aria-label="Para a viagem">
      <h4 className="planner-block-title">Para a viagem</h4>
      <div className="partner-links">
        {car && <PartnerLink href={PARTNERS.getrentacar.home} from="carro">Alugar carro no GetRentacar</PartnerLink>}
        <PartnerLink href={klookUrl(place)} from="passeios">{place ? `Passeios em ${place} no Klook` : 'Passeios no Klook'}</PartnerLink>
      </div>
      <details className="partner-more">
        <summary>Mais opções: ingressos, passes e transfer</summary>
        <div className="partner-links">
          <PartnerLink href={PARTNERS.tiqets.home} from="ingressos">Ingressos de museus e atrações no Tiqets</PartnerLink>
          <PartnerLink href={PARTNERS.gocity.home} from="passes">Passes de atrações no Go City</PartnerLink>
          <PartnerLink href={PARTNERS.kiwitaxi.home} from="transfer">Transfer do aeroporto no Kiwitaxi</PartnerLink>
        </div>
      </details>
      <p className="live-hotel__external">{!car && <small>Escolheu carro alugado? O link de aluguel aparece aqui.</small>}<Note /></p>
    </section>
  );
}

export function PartnerEsim() {
  const offer = esimOffer();
  return (
    <section className="planner-card" aria-label="Internet no destino">
      <h4 className="planner-block-title">Internet no destino</h4>
      <p className="planner-hint">Um eSIM de viagem funciona no celular sem trocar de chip, se o aparelho for compatível.</p>
      <p className="live-hotel__external"><PartnerLink href={offer.url} from="esim">{offer.label}</PartnerLink>{offer.note && <small>{offer.note}</small>}<Note /></p>
    </section>
  );
}
