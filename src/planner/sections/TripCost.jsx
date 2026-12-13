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
import { t, useT } from '../../state/i18n.js';

// "Ver preço" ao lado da linha do custo: só onde há parceiro afiliado para aquilo.
function rowPartner(row, trip, route) {
  const tag = url => tagPartnerUrl(url, `planejador_custo_${row.id}`);
  if (row.id === 'flights') {
    const ready = route?.status === 'ready';
    return { href: tag(aviasalesUrl(trip, ready ? { origin: route.origin.iata, destination: route.destination.iata } : {})), label: t('cost.seeflights') };
  }
  if (row.id === 'activities') return { href: tag(klookUrl(trip.city?.name || COUNTRIES[trip.countryKey]?.namePt)), label: t('cost.seetours') };
  if (row.id === 'transport' && (trip.transport === 'car' || trip.transport === 'mixed')) return { href: tag(PARTNERS.getrentacar.home), label: t('cost.seecars') };
  return null;
}

/** Custo da viagem: { summary, local, loading }. */
export function useTripCost(trip) {
  const route = useRoute(trip);
  const offer = useRecentFare(trip, route);
  // Com datas exatas sem preço observado para elas, a tarifa do mês fica como referência.
  const monthOffer = useRecentFare(trip, route, { monthOnly: true });
  const seenOffer = offer ?? monthOffer;
  const suggestion = route?.status === 'ready' ? flightSuggestion(route.estimate, { travelers: 1, brlPerUsd: usdRate()?.rate ?? null, oneWay: trip.oneWay }) : null;
  const local = trip.oneWay ? null : localCostRange(DESTINATION_PROFILES, trip, rates());
  const summary = tripCostSummary({
    trip, local,
    flight: suggestion ? { low: suggestion.roundTripLow, high: suggestion.roundTripHigh } : null,
    // Sem data de volta, o preço visto é só de ida.
    seen: seenOffer ? { amount: Number(seenOffer.price.amount), foundOn: seenOffer.foundOn, departureAt: seenOffer.departureAt ?? null, returnAt: seenOffer.returnAt ?? null, oneWay: !seenOffer.returnAt } : null
  });
  return { summary, local, route, loading: !route || route.status === 'loading' };
}

export function TripCost({ trip, cost, onStep }) {
  useT();
  return (
    <div className="planner-card trip-cost">
      <h4 className="planner-block-title">{t('cost.title')}</h4>
      <div id="planner-trip-cost" aria-live="polite" aria-busy={cost.loading}><Content {...cost} trip={trip} onStep={onStep} /></div>
    </div>
  );
}

function Content({ summary, local, route, trip, loading, onStep }) {
  useT();
  if (!summary.rows.length) return <p className="planner-hint">{loading ? t('cost.calculating') : COST_EMPTY}</p>;
  const perPerson = summary.perPersonHigh !== summary.high;
  return (
    <>
      <div className="trip-cost__total">
        <span>{t('cost.total')}</span>
        <strong>{costRange(summary.low, summary.high)}</strong>
        {perPerson && <small>{t('cost.perperson', { amount: costRange(summary.perPersonLow, summary.perPersonHigh) })}</small>}
      </div>
      {summary.budget && <p className={`trip-cost__budget trip-cost__budget--${summary.budget.status}`}>{BUDGET_TEXT[summary.budget.status](formatBRL(summary.budget.amountBRL))}</p>}
      <ul className="trip-cost__rows">{summary.rows.map(row => <Row row={row} partner={trip ? rowPartner(row, trip, route) : null} onStep={onStep} key={row.id} />)}</ul>
      {summary.reference && (
        <div className="trip-cost__reference">
          <span>{t('cost.reference', { label: summary.reference.label })}</span>
          <small>{referenceText(summary.reference)}</small>
        </div>
      )}
      {summary.incomplete.length > 0 && <p className="planner-hint">{t('cost.incomplete', { head: loading ? t('cost.calc') : t('cost.noest'), list: summary.incomplete.join(', ').toLowerCase() })}</p>}
      <p className="planner-hint">{costAssumptions(local, trip)}</p>
    </>
  );
}

function Row({ row, partner, onStep }) {
  useT();
  const { kind, options } = costRowProvenance(row);
  const notes = row.kind === 'quote' ? row.quotes.map(quote => quote.note).filter(Boolean) : [];
  const step = costRowRefreshStep(row);
  return (
    <li className="trip-cost__row">
      <div className="trip-cost__head"><span>{row.label}</span><strong>{costRange(row.low, row.high)}</strong></div>
      {notes.length > 0 && <small className="trip-cost__note">{notes.join(' · ')}</small>}
      {row.formula && <small className="trip-cost__note">{row.formula}</small>}
      {row.covers && <small className="trip-cost__note">{t('cost.covers', { text: row.covers })}</small>}
      {row.sources?.length > 0 && (
        <small className="trip-cost__note">{t('cost.source')}: {row.sources.map((source, index) => <span key={source.url}>{index > 0 && '; '}<ExternalLink href={source.url}>{source.label}</ExternalLink>{source.kind === 'estimate' && t('cost.unofficial')}{source.fxDate && t('cost.fx', { date: source.fxDate.split('-').reverse().join('/') })}{priceStaleness(source.checkedOn) && <em className="trip-cost__stale"> ({priceStaleness(source.checkedOn)})</em>}</span>)}</small>
      )}
      <div className="trip-cost__foot">
        <Provenance kind={kind} tag="span" {...options} />
        {step && <button className="planner-text-action" type="button" onClick={() => onStep(step)}>{t('cost.refresh')}<span className="sr-only">{t('cost.refresh.of', { label: row.label })}</span></button>}
        {partner && <ExternalLink className="planner-text-action trip-cost__partner" href={partner.href} sponsored>{partner.label} ↗<span className="sr-only">{t('cost.partnerlink')}</span></ExternalLink>}
      </div>
    </li>
  );
}
