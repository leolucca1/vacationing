// Etapa 5: estilo, locomoção, interesses e quanto quer gastar.
import { DESTINATION_PROFILES } from '../../../js/destination.profiles.js';
import { INTERESTS, LOCAL_TRANSPORT, TRAVEL_STYLES } from '../../../js/planner/trip.model.js';
import { dailyPrices } from '../../../js/planner/cost.model.js';
import { formatBRL } from '../../../js/planner/money.js';
import { Choices, Question, save } from '../Wizard.jsx';
import { PartnerStyle } from '../sections/Partners.jsx';
import { t, useT } from '../../state/i18n.js';
import { optEntries } from '../labels.js';
import { rates } from '../../state/services.js';

// Orçamento total da viagem (todas as pessoas), em reais.
const BUDGETS = () => [5000, 10000, 15000, 25000, 40000, 60000].map(value => [value, t('style.budget', { n: value / 1000 })]);
const hints = (ids, prefix) => Object.fromEntries(ids.map(id => [id, t(`style.hint.${id}`)]));

export function StyleStep({ trip }) {
  useT();
  const BUDGET_LIST = BUDGETS();
  const prices = dailyPrices(DESTINATION_PROFILES, trip, Object.keys(TRAVEL_STYLES), rates());
  const styleHints = Object.fromEntries(Object.keys(TRAVEL_STYLES).map(id => [id, [t(`style.hint.${id}`), prices ? t('style.perday', { low: formatBRL(prices[id].low), high: formatBRL(prices[id].high) }) : null].filter(Boolean).join(' · ')]));
  const known = BUDGET_LIST.some(([value]) => value === trip.budgetBRL);
  const budgets = trip.budgetBRL && !known ? [[trip.budgetBRL, t('style.budget.custom', { value: formatBRL(trip.budgetBRL) })], ...BUDGET_LIST] : BUDGET_LIST;
  return (
    <>
      <Question title={t('style.q')} note={t('style.note')}>
        <Choices trip={trip} field="style" label={t('style.label')} columns={3} options={optEntries('style', TRAVEL_STYLES)} hints={styleHints} />
      </Question>
      <Question title={t('style.transport.q')}><Choices trip={trip} field="transport" label={t('style.transport.label')} options={optEntries('transport', LOCAL_TRANSPORT)} hints={hints(Object.keys(LOCAL_TRANSPORT))} /></Question>
      <Question title={t('style.budget.q')} note={t('style.budget.note')}>
        <Choices trip={trip} field="budgetBRL" label={t('style.budget.label')} columns={3} options={budgets} selected={trip.budgetBRL}
          onPick={value => save(trip, { budgetBRL: trip.budgetBRL === value ? null : value })} />
      </Question>
      <Question title={t('style.interests.q')} note={t('style.interests.note')}><Choices trip={trip} field="interests" label={t('style.interests.label')} options={optEntries('interest', INTERESTS)} multi /></Question>
      <PartnerStyle trip={trip} />
    </>
  );
}
