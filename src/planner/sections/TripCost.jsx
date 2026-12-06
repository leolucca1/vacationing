// "Quanto vai custar", no resumo. As contas estão em js/planner/cost.model.js.
import { DESTINATION_PROFILES } from '../../../js/destination.profiles.js';
import { BUDGET_TEXT, COST_EMPTY, costAssumptions, costRange, costRowProvenance, costRowRefreshStep, localCostRange, referenceText, tripCostSummary } from '../../../js/planner/cost.model.js';
import { flightSuggestion } from '../../../js/planner/planner.estimates.js';
import { formatBRL } from '../../../js/planner/money.js';
import { rates, usdRate } from '../../state/services.js';
import { useRecentFare, useRoute } from '../../hooks/useRoute.js';
import { ExternalLink, Provenance } from '../../components/ui.jsx';
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { priceStaleness } from '../../../js/planner/trip.export.js';
import { PARTNERS, aviasalesUrl, klookUrl, tagPartnerUrl } from '../../../js/planner/partners.js';

// "Ver preço" ao lado da linha do custo: só onde há parceiro afiliado para aquilo.
function rowPartner(row, trip, route) {
  const tag = url => tagPartnerUrl(url, `planejador_custo_${row.id}`);
  if (row.id === 'flights') {
    const ready = route?.status === 'ready';
    return { href: tag(aviasalesUrl(trip, ready ? { origin: route.origin.iata, destination: route.destination.iata } : {})), label: 'Ver passagens' };
  }
  if (row.id === 'activities') return { href: tag(klookUrl(trip.city?.name || COUNTRIES[trip.countryKey]?.namePt)), label: 'Ver passeios' };
  if (row.id === 'transport' && (trip.transport === 'car' || trip.transport === 'mixed')) return { href: tag(PARTNERS.getrentacar.home), label: 'Ver aluguel de carro' };
  return null;
}

/** Custo da viagem: { summary, local, loading }. */
export function useTripCost(trip) {
  const route = useRoute(trip);
  const offer = useRecentFare(trip, route);
  // Com datas exatas sem preço observado para elas, a tarifa do mês fica como referência.
  const monthOffer = useRecentFare(trip, route, { monthOnly: true });
  const seenOffer = offer ?? monthOffer;
  const suggestion = route?.status === 'ready' ? flightSuggestion(route.estimate, { travelers: 1, brlPerUsd: usdRate()?.rate ?? null }) : null;
  const local = localCostRange(DESTINATION_PROFILES, trip, rates());
  const summary = tripCostSummary({
    trip, local,
    flight: suggestion ? { low: suggestion.roundTripLow, high: suggestion.roundTripHigh } : null,
    // Sem data de volta, o preço visto é só de ida.
    seen: seenOffer ? { amount: Number(seenOffer.price.amount), foundOn: seenOffer.foundOn, departureAt: seenOffer.departureAt ?? null, returnAt: seenOffer.returnAt ?? null, oneWay: !seenOffer.returnAt } : null
  });
  return { summary, local, route, loading: !route || route.status === 'loading' };
}

export function TripCost({ trip, cost, onStep }) {
  return (
    <div className="planner-card trip-cost">
      <h4 className="planner-block-title">Quanto vai custar</h4>
      <div id="planner-trip-cost" aria-live="polite" aria-busy={cost.loading}><Content {...cost} trip={trip} onStep={onStep} /></div>
    </div>
  );
}

function Content({ summary, local, route, trip, loading, onStep }) {
  if (!summary.rows.length) return <p className="planner-hint">{loading ? 'Calculando…' : COST_EMPTY}</p>;
  const perPerson = summary.perPersonHigh !== summary.high;
  return (
    <>
      <div className="trip-cost__total">
        <span>Total</span>
        <strong>{costRange(summary.low, summary.high)}</strong>
        {perPerson && <small>{costRange(summary.perPersonLow, summary.perPersonHigh)} por pessoa</small>}
      </div>
      {summary.budget && <p className={`trip-cost__budget trip-cost__budget--${summary.budget.status}`}>{BUDGET_TEXT[summary.budget.status](formatBRL(summary.budget.amountBRL))}</p>}
      <ul className="trip-cost__rows">{summary.rows.map(row => <Row row={row} partner={trip ? rowPartner(row, trip, route) : null} onStep={onStep} key={row.id} />)}</ul>
      {summary.reference && (
        <div className="trip-cost__reference">
          <span>Referência fora do total · {summary.reference.label}</span>
          <small>{referenceText(summary.reference)}</small>
        </div>
      )}
      {summary.incomplete.length > 0 && <p className="planner-hint">{loading ? 'Calculando' : 'Sem estimativa'}: {summary.incomplete.join(', ').toLowerCase()}.</p>}
      <p className="planner-hint">{costAssumptions(local)}</p>
    </>
  );
}

function Row({ row, partner, onStep }) {
  const { kind, options } = costRowProvenance(row);
  const notes = row.kind === 'quote' ? row.quotes.map(quote => quote.note).filter(Boolean) : [];
  const step = costRowRefreshStep(row);
  return (
    <li className="trip-cost__row">
      <div className="trip-cost__head"><span>{row.label}</span><strong>{costRange(row.low, row.high)}</strong></div>
      {notes.length > 0 && <small className="trip-cost__note">{notes.join(' · ')}</small>}
      {row.formula && <small className="trip-cost__note">{row.formula}</small>}
      {row.covers && <small className="trip-cost__note">Cobre: {row.covers}</small>}
      {row.sources?.length > 0 && (
        <small className="trip-cost__note">Fonte: {row.sources.map((source, index) => <span key={source.url}>{index > 0 && '; '}<ExternalLink href={source.url}>{source.label}</ExternalLink>{source.fxDate && `, câmbio BCB ${source.fxDate.split('-').reverse().join('/')}`}{priceStaleness(source.checkedOn) && <em className="trip-cost__stale"> ({priceStaleness(source.checkedOn)})</em>}</span>)}</small>
      )}
      <div className="trip-cost__foot">
        <Provenance kind={kind} tag="span" {...options} />
        {step && <button className="planner-text-action" type="button" onClick={() => onStep(step)}>Atualizar preço<span className="sr-only"> de {row.label}</span></button>}
        {partner && <ExternalLink className="planner-text-action trip-cost__partner" href={partner.href} sponsored>{partner.label} ↗<span className="sr-only"> (link de parceiro)</span></ExternalLink>}
      </div>
    </li>
  );
}
