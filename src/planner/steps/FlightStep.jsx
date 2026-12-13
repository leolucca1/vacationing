// Etapa 3: voo.
import { FLIGHT_PREFERENCES, PAY_OPTIONS } from '../../../js/planner/trip.model.js';
import { CABINS } from '../../../js/planner/route.estimator.js';
import { t, useT } from '../../state/i18n.js';
import { optEntries } from '../labels.js';
import { isEnabled } from '../../../js/api/travel.client.js';
import { Choices, Question, save } from '../Wizard.jsx';
import { FlightInfo } from '../sections/FlightInfo.jsx';
import { LiveFlights } from '../sections/LiveFlights.jsx';
import { PartnerFlight } from '../sections/Partners.jsx';

const hints = ids => Object.fromEntries(ids.map(id => [id, t(`flight.hint.${id}`)]));

export function FlightStep({ trip }) {
  useT();
  return (
    <>
      <Question title={t('flight.trip.q')}><Choices trip={trip} field="oneWay" label={t('flight.trip.q')} options={[[false, t('flight.trip.round')], [true, t('flight.trip.oneway')]]} selected={trip.oneWay} onPick={oneWay => save(trip, { oneWay })} /></Question>
      <Question title={t('flight.pay.q')}><Choices trip={trip} field="payWith" label={t('flight.pay.label')} columns={3} options={optEntries('pay', PAY_OPTIONS)} hints={hints(Object.keys(PAY_OPTIONS))} /></Question>
      <Question title={t('flight.cabin.q')}><Choices trip={trip} field="cabin" label={t('flight.cabin.label')} columns={3} options={optEntries('cabin', CABINS)} hints={hints(Object.keys(CABINS))} /></Question>
      <Question title={t('flight.pref.q')}><Choices trip={trip} field="flightPreference" label={t('flight.pref.q')} options={optEntries('flightPref', FLIGHT_PREFERENCES)} hints={hints(Object.keys(FLIGHT_PREFERENCES))} /></Question>
      <FlightInfo trip={trip} />
      {/* Busca de voos reais (fase 3.3): só com o backend ligado (meta traveling-api). */}
      {isEnabled() && <LiveFlights trip={trip} />}
      <PartnerFlight trip={trip} />
    </>
  );
}
