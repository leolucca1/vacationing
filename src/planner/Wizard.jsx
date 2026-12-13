// Passo a passo de uma viagem: cabeçalho, etapas e navegação.
import { COUNTRIES } from '../../js/countries.dataset.js';
import { stepNumber, tripProgress, tripSteps, updateTrip } from '../../js/planner/trip.model.js';
import { BUDGET_TEXT, costRange } from '../../js/planner/cost.model.js';
import { formatBRL } from '../../js/planner/money.js';
import { tripStore } from '../state/services.js';
import { focusSoon } from '../state/focus.js';
import { Flag } from '../components/ui.jsx';
import { useT } from '../state/i18n.js';
import { setView } from './Planner.jsx';
import { countryName, tripMeta } from './labels.js';
import { DestinationStep } from './steps/DestinationStep.jsx';
import { DatesStep } from './steps/DatesStep.jsx';
import { StayStep } from './steps/StayStep.jsx';
import { FlightStep } from './steps/FlightStep.jsx';
import { StyleStep } from './steps/StyleStep.jsx';
import { PrepStep } from './steps/PrepStep.jsx';
import { SummaryStep } from './steps/SummaryStep.jsx';
import { useTripCost } from './sections/TripCost.jsx';


const STEPS = { destination: DestinationStep, dates: DatesStep, stay: StayStep, flight: FlightStep, budget: StyleStep, prep: PrepStep, summary: SummaryStep };

// Título e texto da etapa: o só ida tem os seus em Datas, Voo, Preparação e Resumo.
const ONE_WAY_TEXTS = ['dates', 'flight', 'prep', 'summary'];
export const stepKey = (trip, id, part) => (trip?.oneWay && ONE_WAY_TEXTS.includes(id) ? `step.oneway.${id}.${part}` : `step.${id}.${part}`);

/** Salva mudanças na viagem. */
export const save = (trip, changes) => tripStore.save(updateTrip(trip, changes));

export function goToStep(trip, step) {
  save(trip, { step });
  document.getElementById('planner-panel')?.scrollTo({ top: 0 });
  focusSoon('#wizard-title');
}

export function Wizard({ trip, onDelete }) {
  const t = useT();
  const country = COUNTRIES[trip.countryKey];
  const steps = tripSteps(trip);
  const step = steps[Math.min(trip.step, steps.length) - 1];
  const next = steps[trip.step];
  const Body = STEPS[step.id];
  const toList = () => {
    setView('home');
    focusSoon(`[data-planner-open="${CSS.escape(trip.id)}"]`);
  };
  return (
    <div className="wizard">
      <button className="planner-back" type="button" data-planner-action="home" onClick={toList}>{t('planner.back')}</button>
      <div className="wizard__trip">
        <Flag country={country} className="wizard__flag" />
        <div>
          <strong className="wizard__trip-name">{countryName(trip)}</strong>
          <small className="wizard__trip-meta">{tripMeta(trip)}</small>
        </div>
      </div>
      <Stepper trip={trip} current={trip.step} />
      <section className="wizard__step" aria-labelledby="wizard-title" key={step.id}>
        <span className="eyebrow">{t('planner.stepOf', { n: trip.step, total: steps.length })}</span>
        <h3 className="wizard__title" id="wizard-title" tabIndex={-1} aria-describedby="wizard-step">{step.id === 'summary' ? countryName(trip) : t(stepKey(trip, step.id, 'title'))}</h3>
        <span className="sr-only" id="wizard-step">{t('planner.stepOfLabel', { n: trip.step, total: steps.length, label: t(`step.${step.id}.label`) })}</span>
        <p className="wizard__lead">{t(stepKey(trip, step.id, 'lead'))}</p>
        <Body trip={trip} onDelete={onDelete} />
      </section>
      <footer className="wizard__nav">
        {step.id !== 'summary' && step.id !== 'destination' && <CostPeek trip={trip} />}
        {trip.step > 1 ? <button className="secondary-button" type="button" data-planner-action="prev" onClick={() => goToStep(trip, trip.step - 1)}>{t('planner.prev')}</button> : <span />}
        {next
          ? <button className="primary-button" type="button" data-planner-action="next" onClick={() => goToStep(trip, trip.step + 1)}>{t('planner.next')} <span className="wizard__nav-next">· {t(`step.${next.id}.label`)}</span></button>
          : <button className="primary-button" type="button" onClick={toList}>{t('planner.finish')}</button>}
      </footer>
    </div>
  );
}

// Estimativa sempre à vista no rodapé: cada escolha mostra na hora quanto a
// viagem passa a custar. Tocar abre o resumo com a conta detalhada.
function CostPeek({ trip }) {
  const t = useT();
  const { summary, loading } = useTripCost(trip);
  const has = summary.rows.length > 0;
  const total = has ? costRange(summary.low, summary.high) : loading ? t('planner.cost.loading') : t('planner.cost.none');
  const perPerson = has && summary.perPersonHigh !== summary.high ? t('planner.cost.perPerson', { amount: costRange(summary.perPersonLow, summary.perPersonHigh) }) : null;
  const budget = summary.budget ? BUDGET_TEXT[summary.budget.status](formatBRL(summary.budget.amountBRL)) : null;
  return (
    <button className={`wizard__cost ${summary.budget ? `wizard__cost--${summary.budget.status}` : ''}`} type="button" data-planner-action="cost" onClick={() => goToStep(trip, stepNumber('summary', trip))}>
      <span className="wizard__cost-label">{t('planner.cost')}</span>
      <strong className="wizard__cost-total">{total}</strong>
      {(perPerson || budget) && <small className="wizard__cost-meta">{[perPerson, budget].filter(Boolean).join(' · ')}</small>}
      <span className="sr-only">{t('planner.cost.sr')}</span>
    </button>
  );
}

export function Stepper({ trip, current }) {
  const t = useT();
  const steps = tripSteps(trip);
  const done = trip ? tripProgress(trip).done : steps.map(() => false);
  return (
    <nav aria-label={t('planner.steps')}>
      <ol className="stepper">
        {steps.map((step, index) => {
          const number = index + 1;
          const isCurrent = number === current;
          return (
            <li className={`stepper__item stepper__item--${isCurrent ? 'current' : done[index] ? 'done' : 'todo'}`} key={step.id}>
              <button type="button" className="stepper__button" data-planner-step={number} disabled={!trip} aria-current={isCurrent ? 'step' : undefined} aria-label={t('planner.stepAria', { n: number, label: t(`step.${step.id}.label`) }) + (done[index] ? t('planner.stepDone') : '')} onClick={() => goToStep(trip, number)}>
                <span className="stepper__dot">{done[index] && !isCurrent ? '✓' : number}</span>{' '}
                <span className="stepper__label">{t(`step.${step.id}.label`)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Pergunta do passo a passo: título, dica opcional e as opções. */
export function Question({ title, note, children }) {
  return <div className="planner-question"><h4 className="planner-question__title">{title}</h4>{note && <p className="planner-hint">{note}</p>}{children}</div>;
}

/** Cartões de escolha única (ou múltipla, com `multi`). */
export function Choices({ trip, field, label, options, hints = {}, columns = 2, multi = false, selected = trip[field], onPick }) {
  const isOn = value => (multi ? selected.includes(value) : String(selected ?? '') === String(value));
  const pick = onPick ?? (value => {
    if (multi) return save(trip, { [field]: selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value] });
    // Tocar de novo na opção marcada desmarca (exceto as que sempre têm valor).
    const keep = field === 'cabin' || field === 'lodging';
    return save(trip, { [field]: !keep && trip[field] === value ? null : value });
  });
  return (
    <div className={`choice-grid choice-grid--${columns}`} role="group" aria-label={label}>
      {options.map(([value, text]) => (
        <button className={`choice ${isOn(value) ? 'choice--on' : ''}`} type="button" key={value} aria-pressed={isOn(value)} onClick={() => pick(value)}>
          <span className="choice__title">{text}</span>
          {hints[value] && <span className="choice__hint">{hints[value]}</span>}
        </button>
      ))}
    </div>
  );
}
