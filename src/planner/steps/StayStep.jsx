// Etapa 3: onde a pessoa vai ficar. Hotel, aluguel, casa de amigos ou família,
// ou casa própria no destino. Casa própria e de amigos não têm diária na conta.
import { DESTINATION_PROFILES } from '../../../js/destination.profiles.js';
import { FREE_STAYS, STAY_TYPES } from '../../../js/planner/trip.model.js';
import { nightlyPrices } from '../../../js/planner/cost.model.js';
import { formatBRL } from '../../../js/planner/money.js';
import { Choices, Question, save } from '../Wizard.jsx';
import { rates } from '../../state/services.js';
import { LiveHotels } from '../sections/LiveHotels.jsx';

const STAY_HINTS = {
  hotel: 'Paga por noite, por quarto ou cama',
  rental: 'Imóvel inteiro com cozinha (Airbnb, temporada)',
  hosted: 'Sem diária: fica com alguém que mora lá',
  own: 'Sem diária: você já tem onde ficar'
};
const HOTEL_LEVELS = { hostel: 'Albergue', simple: 'Simples', comfort: 'Conforto', superior: 'Superior' };
const HOTEL_HINTS = { hostel: 'Cama em quarto compartilhado', simple: 'Quarto privativo', comfort: 'Hotel 3–4★', superior: 'Hotel 4–5★' };
const RENTAL_LEVELS = { simple: 'Simples', comfort: 'Confortável', superior: 'Alto padrão' };
const RENTAL_HINTS = { simple: 'Estúdio ou apê básico', comfort: 'Bem localizado e equipado', superior: 'Casa ou apê de luxo' };

const priceText = price => (price ? `≈ ${formatBRL(price.low)}–${formatBRL(price.high)} por noite` : null);

export function StayStep({ trip }) {
  const stay = trip.stay;
  const free = FREE_STAYS.includes(stay);
  return (
    <>
      <Question title="Onde você vai dormir?" note="Muda bastante o custo: quem fica em casa própria ou de amigos não paga hospedagem.">
        <Choices trip={trip} field="stay" label="Tipo de hospedagem" options={Object.entries(STAY_TYPES)} hints={STAY_HINTS} />
      </Question>
      {free && <FreeStay trip={trip} />}
      {(stay === 'hotel' || stay === 'rental') && <Level trip={trip} rental={stay === 'rental'} />}
      {stay === 'hotel' && <LiveHotels trip={trip} />}
      {!stay && <p className="planner-hint">Sem escolha, a conta considera um quarto simples em hotel ou pousada.</p>}
    </>
  );
}

function Level({ trip, rental }) {
  const levels = rental ? RENTAL_LEVELS : HOTEL_LEVELS;
  const prices = nightlyPrices(DESTINATION_PROFILES, trip, Object.keys(levels), trip.stay, rates());
  const hints = Object.fromEntries(Object.keys(levels).map(id => [id, [(rental ? RENTAL_HINTS : HOTEL_HINTS)[id], priceText(prices?.[id])].filter(Boolean).join(' · ')]));
  // Albergue não existe em aluguel: mostra "Simples" marcado.
  const selected = rental && trip.lodging === 'hostel' ? 'simple' : trip.lodging;
  return (
    <Question title={rental ? 'Que tipo de imóvel?' : 'Qual categoria?'} note={prices ? `Preço de referência para ${trip.travelers === 1 ? '1 pessoa' : `${trip.travelers} pessoas`}${rental ? ' (um imóvel para até 4)' : ' (até 2 por quarto)'}. ${Object.values(prices).some(price => price.sourced) ? 'Simples: preço do quarto inteiro por noite (individual para 1 adulto, duplo para 2), do site do Hostal Forestal ao quarto padrão do The Bellavista Hostel, vistos em 06/12/2026; as demais são faixa editorial.' : 'Faixa editorial.'} Não é cotação.` : null}>
      <Choices trip={trip} field="lodging" label={rental ? 'Tipo de imóvel' : 'Categoria da hospedagem'} options={Object.entries(levels)} hints={hints} selected={selected}
        onPick={value => save(trip, { lodging: value })} />
    </Question>
  );
}

function FreeStay({ trip }) {
  const own = trip.stay === 'own';
  return (
    <div className="planner-card planner-card--quiet">
      <strong className="planner-card__title">{own ? 'Casa própria: hospedagem fora da conta' : 'Casa de amigos ou família: hospedagem fora da conta'}</strong>
      <p className="planner-hint">
        {own
          ? 'A conta deixa de fora a diária e considera que parte das refeições é feita em casa. Contas da casa (luz, internet, condomínio) não entram; anote em gastos se quiser.'
          : 'A conta deixa de fora a diária e considera que parte das refeições é feita em casa. Vale separar algo para ajudar nas compras ou levar um presente.'}
      </p>
      {trip.travelers > 1 && <p className="planner-hint">Vale para as {trip.travelers} pessoas da viagem.</p>}
    </div>
  );
}
