// Etapa 2: quando, quanto tempo, quantos viajantes e de onde sai.
import { useEffect, useState } from 'react';
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { MAX_TRAVELERS, ORIGIN_AIRPORTS, TRIP_DURATIONS, tripDays, tripMonth } from '../../../js/planner/trip.model.js';
import { announce } from '../../state/focus.js';
import { monthName, monthShort, opt, people } from '../labels.js';
import { t, useT } from '../../state/i18n.js';
import { Choices, Question, save } from '../Wizard.jsx';

// Dias contam ida e volta; noites de hospedagem são um a menos.
const nights = n => t(n === 1 ? 'stay.night.one' : 'stay.night.many', { n });
const stayLength = days => t('stay.length', { days: t(days === 1 ? 'stay.day.one' : 'stay.day.many', { n: days }), nights: nights(days - 1) });
// "5 dias" já diz os dias: a dica mostra só as noites.
const durationHints = () => Object.fromEntries(TRIP_DURATIONS.map(item => [item.days, /dias/.test(item.label) ? nights(item.days - 1) : stayLength(item.days)]));
const SEASON_CLASS = { 2: 'great', 1: 'good', 0: 'low' };
const isListed = code => ORIGIN_AIRPORTS.some(([value]) => value === code);

export function DatesStep({ trip }) {
  useT();
  const country = COUNTRIES[trip.countryKey];
  const [exactOpen, setExactOpen] = useState(false);
  const exact = exactOpen || Boolean(trip.startDate);

  const oneWay = Boolean(trip.oneWay);
  const durations = TRIP_DURATIONS.filter(item => oneWay || !item.oneWay);
  // Mês e duração substituem datas exatas. Só ida: a duração é o período de gastos e convive com a data de ida.
  const pickDuration = value => save(trip, oneWay ? { duration: trip.duration === value ? null : value } : { duration: trip.duration === value ? null : value, startDate: null, endDate: null });
  // Voltar para ida e volta tira os períodos só de mudança (3 e 6 meses).
  const pickOneWay = value => save(trip, value ? { oneWay: true, endDate: null } : { oneWay: false, ...(TRIP_DURATIONS.find(item => item.days === trip.duration)?.oneWay ? { duration: null } : {}) });
  const toggleExact = () => {
    setExactOpen(!exact);
    if (exact) save(trip, { startDate: null, endDate: null });
  };
  const setTravelers = value => {
    save(trip, { travelers: value });
    announce(people(value));
  };

  return (
    <>
      <Question title={t('dates.month.q')} note={country?.bestTime}><Months trip={trip} country={country} /></Question>
      <Question title={t('flight.trip.q')}><Choices trip={trip} field="oneWay" label={t('flight.trip.q')} options={[[false, t('flight.trip.round')], [true, t('flight.trip.oneway')]]} selected={trip.oneWay} onPick={pickOneWay} /></Question>
      <Question title={t(oneWay ? 'dates.duration.oneway.q' : 'dates.duration.q')} note={oneWay ? t('dates.duration.oneway.note') : undefined}>
        <Choices trip={trip} field="duration" label={t('dates.duration.label')} columns={4} options={durations.map(item => [item.days, opt('duration', item.days)])} hints={durationHints()} selected={trip.startDate && !oneWay ? null : trip.duration} onPick={pickDuration} />
      </Question>
      <div className="planner-exact">
        <button className="planner-text-action" type="button" aria-expanded={exact} aria-controls="planner-exact-dates" onClick={toggleExact}>{t(exact ? 'dates.exact.off' : 'dates.exact.on')}</button>
        <div className="form-grid" id="planner-exact-dates" hidden={!exact}>
          <DateField id="planner-start" label={t('dates.start')} value={trip.startDate} onSave={startDate => save(trip, { startDate })} />
          {!oneWay && <DateField id="planner-end" label={t('dates.end')} value={trip.endDate} min={trip.startDate} onSave={endDate => save(trip, { endDate })} />}
          {!oneWay && tripDays(trip) !== null && trip.startDate && trip.endDate && <p className="planner-hint planner-stay-length" role="status">{stayLength(tripDays(trip))}</p>}
        </div>
      </div>
      <Question title={t('dates.travelers.q')} note={t('dates.travelers.note')}>
        <div className="planner-counter" role="group" aria-label={t('dates.travelers.aria')}>
          <button className="icon-button" type="button" aria-label={t('dates.travelers.less')} disabled={trip.travelers <= 1} onClick={() => setTravelers(trip.travelers - 1)}>−</button>
          <output>{trip.travelers}</output>
          <button className="icon-button" type="button" aria-label={t('dates.travelers.more')} disabled={trip.travelers >= MAX_TRAVELERS} onClick={() => setTravelers(trip.travelers + 1)}>＋</button>
        </div>
      </Question>
      <Question title={t('dates.origin.q')}><Origin trip={trip} /></Question>
    </>
  );
}

function Months({ trip, country }) {
  useT();
  const scores = country?.months?.length === 12 ? country.months : null;
  const selected = tripMonth(trip);
  return (
    <>
      <div className="month-grid" role="group" aria-label={t('dates.month.aria')}>
        {Array.from({ length: 12 }, (_, index) => {
          const label = monthShort(index);
          const score = scores?.[index];
          const on = selected === index;
          return (
            <button className={`month-choice month-choice--${SEASON_CLASS[score] ?? 'none'} ${on ? 'choice--on' : ''}`} type="button" key={label} aria-pressed={on} disabled={Boolean(trip.startDate)}
              aria-label={`${label} (${monthName(index)}${score === 2 ? t('dates.month.great') : score === 0 ? t('dates.month.bad') : ''})`}
              onClick={() => save(trip, { month: trip.month === index ? null : index, startDate: null, endDate: null })}>{label}</button>
          );
        })}
      </div>
      {scores && <p className="planner-legend" aria-hidden="true"><i className="planner-legend__great" /><span className="planner-legend__title">{t('dates.legend.title')}</span> <i className="planner-legend__great" />{t('dates.legend.great')} <i className="planner-legend__good" />{t('dates.legend.good')} <i className="planner-legend__low" />{t('dates.legend.low')}</p>}
    </>
  );
}

// Salva assim que a data fica completa (ano digitado pela metade, como 0002, não
// conta) e mostra o valor como foi guardado (o modelo troca datas invertidas).
function DateField({ id, label, value, min, onSave }) {
  const [draft, setDraft] = useState(value ?? '');
  useEffect(() => { setDraft(value ?? ''); }, [value]);
  const change = next => {
    setDraft(next);
    if (next === '' || Number(next.slice(0, 4)) >= 2000) onSave(next);
  };
  return (
    <label className="form-field" htmlFor={id}>
      <span className="form-field__label">{label}</span>
      <input className="form-field__control" id={id} type="date" value={draft} min={min || undefined} onChange={event => change(event.target.value)} />
    </label>
  );
}

function Origin({ trip }) {
  useT();
  const other = isListed(trip.origin) ? '' : trip.origin;
  const [code, setCode] = useState(other);
  useEffect(() => { setCode(other); }, [other]);
  const options = isListed(trip.origin) ? ORIGIN_AIRPORTS : [[trip.origin, trip.origin], ...ORIGIN_AIRPORTS];
  const commit = () => {
    const value = code.trim().toUpperCase();
    if (value && value !== trip.origin) save(trip, { origin: value });
    setCode(isListed(value) ? '' : value || other);
  };
  return (
    <>
      <label className="sr-only" htmlFor="planner-origin">{t('dates.origin.label')}</label>
      <select className="form-field__control" id="planner-origin" value={trip.origin} onChange={event => save(trip, { origin: event.target.value })}>
        {options.map(([value, name]) => <option value={value} key={value}>{name} ({value})</option>)}
      </select>
      <label className="planner-origin-other" htmlFor="planner-origin-code">
        <span className="planner-hint">{t('dates.origin.other')}</span>
        <input className="form-field__control" id="planner-origin-code" type="text" inputMode="latin" maxLength={4} autoComplete="off" spellCheck={false} placeholder={t('dates.origin.code')} value={code}
          onChange={event => setCode(event.target.value)} onBlur={commit} onKeyDown={event => { if (event.key === 'Enter') commit(); }} />
      </label>
    </>
  );
}
