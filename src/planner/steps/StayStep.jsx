// Etapa 3: onde a pessoa vai ficar. Hotel, aluguel, casa de amigos ou família,
// ou casa própria no destino. Casa própria e de amigos não têm diária na conta.
import { DESTINATION_PROFILES } from '../../../js/destination.profiles.js';
import { FREE_STAYS, STAY_TYPES } from '../../../js/planner/trip.model.js';
import { nightlyPrices } from '../../../js/planner/cost.model.js';
import { formatBRL } from '../../../js/planner/money.js';
import { Choices, Question, save } from '../Wizard.jsx';
import { rates } from '../../state/services.js';
import { LiveHotels } from '../sections/LiveHotels.jsx';
import { t, useT } from '../../state/i18n.js';
import { optEntries } from '../labels.js';

const STAY_HINTS = () => Object.fromEntries(['hotel', 'rental', 'hosted', 'own'].map(id => [id, t(`stay.hint.${id}`)]));
const HOTEL_LEVELS = ['hostel', 'simple', 'comfort', 'superior'];
const RENTAL_LEVELS = ['simple', 'comfort', 'superior'];

const priceText = price => (price ? t('stay.price.night', { low: formatBRL(price.low), high: formatBRL(price.high) }) : null);

export function StayStep({ trip }) {
  useT();
  const stay = trip.stay;
  const free = FREE_STAYS.includes(stay);
  return (
    <>
      <Question title={t('stay.q')} note={t('stay.note')}>
        <Choices trip={trip} field="stay" label={t('stay.type.label')} options={optEntries('stay', STAY_TYPES)} hints={STAY_HINTS()} />
      </Question>
      {free && <FreeStay trip={trip} />}
      {(stay === 'hotel' || stay === 'rental') && <Level trip={trip} rental={stay === 'rental'} />}
      {stay === 'hotel' && <LiveHotels trip={trip} />}
      {!stay && <p className="planner-hint">{t('stay.nochoice')}</p>}
    </>
  );
}

function Level({ trip, rental }) {
  useT();
  const levels = rental ? RENTAL_LEVELS : HOTEL_LEVELS;
  const group = rental ? 'rental' : 'hotel';
  const prices = nightlyPrices(DESTINATION_PROFILES, trip, levels, trip.stay, rates());
  const hints = Object.fromEntries(levels.map(id => [id, [t(`lvl.${group}hint.${id}`), priceText(prices?.[id])].filter(Boolean).join(' · ')]));
  // Albergue não existe em aluguel: mostra "Simples" marcado.
  const selected = rental && trip.lodging === 'hostel' ? 'simple' : trip.lodging;
  return (
    <Question title={t(rental ? 'stay.level.rental.q' : 'stay.level.hotel.q')} note={prices ? t('stay.ref.note', { who: trip.travelers === 1 ? t('stay.ref.one') : t('stay.ref.many', { n: trip.travelers }), kind: t(rental ? 'stay.ref.rental' : 'stay.ref.hotel'), src: t(Object.values(prices).some(price => price.sourced) ? 'stay.ref.sourced' : 'stay.ref.editorial') }) : null}>
      <Choices trip={trip} field="lodging" label={t(rental ? 'stay.level.rental.label' : 'stay.level.hotel.label')} options={levels.map(id => [id, t(`lvl.${group}.${id}`)])} hints={hints} selected={selected}
        onPick={value => save(trip, { lodging: value })} />
    </Question>
  );
}

function FreeStay({ trip }) {
  useT();
  const own = trip.stay === 'own';
  return (
    <div className="planner-card planner-card--quiet">
      <strong className="planner-card__title">{t(own ? 'stay.free.own' : 'stay.free.hosted')}</strong>
      <p className="planner-hint">
        {t(own ? 'stay.free.own.text' : 'stay.free.hosted.text')}
      </p>
      {trip.travelers > 1 && <p className="planner-hint">{t('stay.free.all', { n: trip.travelers })}</p>}
    </div>
  );
}
