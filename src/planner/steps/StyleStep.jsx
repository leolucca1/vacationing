// Etapa 5: estilo, locomoção, interesses e quanto quer gastar.
import { DESTINATION_PROFILES } from '../../../js/destination.profiles.js';
import { INTERESTS, LOCAL_TRANSPORT, TRAVEL_STYLES } from '../../../js/planner/trip.model.js';
import { dailyPrices } from '../../../js/planner/cost.model.js';
import { formatBRL } from '../../../js/planner/money.js';
import { Choices, Question, save } from '../Wizard.jsx';
import { PartnerStyle } from '../sections/Partners.jsx';
import { rates } from '../../state/services.js';

const HINTS = {
  style: { economic: 'Mercado, comida de rua, passeios grátis', balanced: 'Restaurantes simples e alguns passeios pagos', comfort: 'Bons restaurantes e passeios guiados' },
  transport: { public: 'Metrô, ônibus, trem', car: 'Liberdade para rodar (diária e combustível)', tours: 'Tudo organizado, custa mais', mixed: 'Depende do dia' }
};
// Orçamento total da viagem (todas as pessoas), em reais.
const BUDGETS = [[5000, 'Até R$ 5 mil'], [10000, 'Até R$ 10 mil'], [15000, 'Até R$ 15 mil'], [25000, 'Até R$ 25 mil'], [40000, 'Até R$ 40 mil'], [60000, 'Até R$ 60 mil']];

export function StyleStep({ trip }) {
  const prices = dailyPrices(DESTINATION_PROFILES, trip, Object.keys(TRAVEL_STYLES), rates());
  const styleHints = Object.fromEntries(Object.keys(TRAVEL_STYLES).map(id => [id, [HINTS.style[id], prices ? `≈ ${formatBRL(prices[id].low)}–${formatBRL(prices[id].high)} por dia/pessoa` : null].filter(Boolean).join(' · ')]));
  const known = BUDGETS.some(([value]) => value === trip.budgetBRL);
  const budgets = trip.budgetBRL && !known ? [[trip.budgetBRL, `Até ${formatBRL(trip.budgetBRL)}`], ...BUDGETS] : BUDGETS;
  return (
    <>
      <Question title="Qual o seu estilo de viagem?" note="Pesa em comida e passeios. A hospedagem você escolheu na etapa anterior.">
        <Choices trip={trip} field="style" label="Estilo de viagem" columns={3} options={Object.entries(TRAVEL_STYLES)} hints={styleHints} />
      </Question>
      <Question title="Como vai se locomover lá?"><Choices trip={trip} field="transport" label="Locomoção" options={Object.entries(LOCAL_TRANSPORT)} hints={HINTS.transport} /></Question>
      <Question title="Quanto quer gastar, no total?" note="Opcional. A conta avisa se a viagem passar disso.">
        <Choices trip={trip} field="budgetBRL" label="Orçamento total" columns={3} options={budgets} selected={trip.budgetBRL}
          onPick={value => save(trip, { budgetBRL: trip.budgetBRL === value ? null : value })} />
      </Question>
      <Question title="O que você mais quer fazer?" note="Escolha quantos quiser."><Choices trip={trip} field="interests" label="Interesses" options={Object.entries(INTERESTS)} multi /></Question>
      <PartnerStyle trip={trip} />
    </>
  );
}
