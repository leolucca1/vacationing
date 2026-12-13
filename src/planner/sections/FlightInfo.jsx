// Etapa Voo: estimativa da passagem (ida e volta) e, para quem pensa em usar
// milhas, quantas milhas cada programa brasileiro pediria nessa rota.
import { formatMiles } from '../../../js/pricing.engine.js';
import { awardComparison, flightSuggestion } from '../../../js/planner/planner.estimates.js';
import { formatBRL } from '../../../js/planner/money.js';
import { app } from '../../state/store.js';
import { usdRate } from '../../state/services.js';
import { openRoute } from '../../state/route.js';
import { openHub } from '../../state/actions.js';
import { useRoute } from '../../hooks/useRoute.js';
import { Provenance } from '../../components/ui.jsx';
import { t, useT } from '../../state/i18n.js';
import { opt } from '../labels.js';

const codeOf = airport => airport.iata || airport.icao;

/** Mostra no globo a rota da viagem. */
export function previewTripRoute(trip, origin, destination, button) {
  return openRoute({
    countryKey: trip.countryKey, originCode: codeOf(origin), airportCode: codeOf(destination), focusBack: button,
    isCurrent: () => app.get().hub === 'planner'
  }).catch(() => false);
}

export function FlightInfo({ trip }) {
  useT();
  const route = useRoute(trip);
  return (
    <div className="planner-card">
      <h4 className="planner-block-title">{t('flightinfo.title')}</h4>
      <div id="planner-flight-info" aria-live="polite" aria-busy={!route || route.status === 'loading'}><Info trip={trip} route={route} /></div>
    </div>
  );
}

function Info({ trip, route }) {
  useT();
  if (!route || route.status === 'loading') return <p className="planner-hint">{t('flightinfo.calc')}</p>;
  if (route.status === 'error') return <p className="planner-hint">{route.message}</p>;
  const brlPerUsd = usdRate()?.rate ?? null;
  const suggestion = flightSuggestion(route.estimate, { travelers: 1, brlPerUsd, oneWay: trip.oneWay });
  if (!suggestion) return <p className="planner-hint">{t('flightinfo.nofx')}</p>;
  const domestic = Boolean(route.origin.country) && route.origin.country === route.destination.country;
  const comparison = trip.payWith === 'cash' ? null : awardComparison({ estimate: route.estimate, travelers: 1, brlPerUsd, domestic, cabin: trip.cabin, oneWay: trip.oneWay });
  return (
    <>
      <div className="planner-fare">
        <span className="planner-fare__label">{t(trip.oneWay ? 'flightinfo.fare.oneway' : 'flightinfo.fare')}</span>
        <strong className="planner-fare__value">{formatBRL(suggestion.roundTripLow)} – {formatBRL(suggestion.roundTripHigh)}</strong>
        <small>{codeOf(route.origin)} {trip.oneWay ? '→' : '⇄'} {codeOf(route.destination)} · {opt('cabin', trip.cabin)}{trip.city && t('flightinfo.airport', { name: trip.city.name })}</small>
      </div>
      {comparison && (
        <>
          <ul className="planner-miles-list" aria-label={t('flightinfo.miles.aria')}>
            {comparison.options.map(option => (
              <li key={option.name}>
                <strong>{option.name}</strong>
                <span>{t('flightinfo.miles.line', { miles: formatMiles(option.miles), fees: formatBRL(option.feesBRL) })}</span>
                <em>{t('flightinfo.estimate')}</em>
              </li>
            ))}
          </ul>
          <p className="planner-hint">{t('flightinfo.miles.note1')} <button className="planner-text-action" type="button" onClick={() => openHub('miles')}>{t('flightinfo.miles.link')}</button>.</p>
        </>
      )}
      <Provenance kind="estimate" detail={t('flightinfo.detail')} />
      <button className="secondary-button planner-route-preview" type="button" onClick={event => previewTripRoute(trip, route.origin, route.destination, event.currentTarget)}>{t('flightinfo.route')}</button>
    </>
  );
}
