// Etapa 6: resumo da viagem.
import { useState } from 'react';
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { MAX_ITINERARY_TEXT, tripDayList, tripProgress, tripSteps } from '../../../js/planner/trip.model.js';
import { showCountryFromPlanner, tripShareUrl } from '../../state/actions.js';
import { useShare } from '../../components/ui.jsx';
import { tripIcs } from '../../../js/planner/trip.export.js';
import { countryName, opt, tripFacts, tripName } from '../labels.js';
import { goToStep, save } from '../Wizard.jsx';
import { t, useT } from '../../state/i18n.js';
import { SavedNote } from '../Planner.jsx';
import { TripCost, useTripCost } from '../sections/TripCost.jsx';
import { TripLinks } from '../sections/Partners.jsx';
import { costSummaryText } from '../../../js/planner/cost.model.js';

const shortDay = iso => iso.split('-').reverse().slice(0, 2).join('/');

// Pontos turísticos do país já no site; os da cidade escolhida vêm primeiro.
function suggestedPlaces(trip) {
  const city = (trip.city?.name ?? '').toLowerCase();
  const all = (COUNTRIES[trip.countryKey]?.landmarks ?? []).filter(item => item?.name && item.status === 'verified');
  const inCity = city ? all.filter(item => String(item.city ?? '').toLowerCase().includes(city)) : [];
  return [...new Set([...inCity, ...all].map(item => item.name))].slice(0, 8);
}

function itineraryLines(trip) {
  const lines = tripDayList(trip).filter(day => trip.itinerary?.[day.date]).map(day => `${shortDay(day.date)} (${day.weekday}): ${trip.itinerary[day.date].replace(/\n+/g, ' / ')}`);
  return lines.length ? [t('sum.itinerary'), ...lines] : [];
}

function summaryText(trip, cost) {
  return [
    t('sum.text.title', { name: countryName(trip) }),
    ...tripFacts(trip).map(([label, value]) => `${label}: ${value}`),
    trip.interests.length ? t('sum.text.interests', { list: trip.interests.map(id => opt('interest', id)).join(', ') }) : '',
    '',
    ...costSummaryText(cost),
    '',
    ...itineraryLines(trip),
    '',
    t('sum.text.footer')
  ].filter((line, index, all) => line || all[index - 1]).join('\n').trim();
}

// A folha de impressão mostra só o resumo da viagem (styles.css, @media print).
function print() {
  document.body.classList.add('printing-trip');
  const done = () => {
    document.body.classList.remove('printing-trip');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
  setTimeout(done, 1000);
}

function downloadIcs(trip) {
  const text = tripIcs({ id: trip.id, title: t('sum.text.title', { name: tripName(trip) }), startDate: trip.startDate, endDate: trip.endDate });
  if (!text) return;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'viagem-vacationing.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ItineraryDay({ trip, day, places }) {
  useT();
  const saved = trip.itinerary?.[day.date] ?? '';
  const [draft, setDraft] = useState(saved);
  const commit = value => save(trip, { itinerary: { ...trip.itinerary, [day.date]: value } });
  const add = name => {
    const next = [draft.trim(), name].filter(Boolean).join('\n').slice(0, MAX_ITINERARY_TEXT);
    setDraft(next);
    commit(next);
  };
  const id = `planner-day-${day.date}`;
  return (
    <div className="planner-day">
      <label className="planner-block-title" htmlFor={id}>{t('sum.day', { n: day.number, date: shortDay(day.date) })} <small>{day.weekday}</small></label>
      <textarea className="form-field__control" id={id} rows={2} maxLength={MAX_ITINERARY_TEXT} placeholder={t('sum.day.ph')} value={draft} onChange={event => setDraft(event.target.value)} onBlur={() => { if (draft !== saved) commit(draft); }} />
      {places.length > 0 && <div className="planner-tags" role="group" aria-label={t('sum.day.add', { n: day.number })}>{places.map(name => <button type="button" className="planner-tag" key={name} onClick={() => add(name)}>+ {name}</button>)}</div>}
    </div>
  );
}

function Itinerary({ trip }) {
  useT();
  const days = tripDayList(trip);
  const places = suggestedPlaces(trip);
  if (!days.length) return null;
  return (
    <details className="planner-card">
      <summary className="planner-block-title">{t('sum.itin.title')}</summary>
      <p className="planner-hint">{t('sum.itin.hint')}{places.length > 0 && t('sum.itin.places')}</p>
      {days.map(day => <ItineraryDay trip={trip} day={day} places={places} key={day.date} />)}
    </details>
  );
}

export function SummaryStep({ trip, onDelete }) {
  const t = useT();
  const [status, setStatus] = useState('');
  const [share, shareResult] = useShare();
  const cost = useTripCost(trip);
  const progress = tripProgress(trip);

  const copy = () => {
    if (!navigator.clipboard) return setStatus(t('sum.copy.fail'));
    return navigator.clipboard.writeText(summaryText(trip, cost.summary))
      .then(() => setStatus(t('sum.copy.ok')))
      .catch(() => setStatus(t('sum.copy.fail')));
  };

  return (
    <>
      <div className="planner-recap">
        <dl className="planner-recap__facts">{tripFacts(trip).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <TripCost trip={trip} cost={cost} onStep={step => goToStep(trip, step)} />
      <TripLinks trip={trip} />
      <Itinerary trip={trip} />
      {trip.interests.length > 0 && (
        <div className="planner-card">
          <h4 className="planner-block-title">{t('sum.interests')}</h4>
          <div className="planner-tags">{trip.interests.map(id => <span className="planner-tag" key={id}>{opt('interest', id)}</span>)}</div>
        </div>
      )}
      <div className="planner-card">
        <h4 className="planner-block-title">{t('sum.progress')}</h4>
        <ul className="planner-todo">
          {tripSteps(trip).slice(0, -1).map((step, index) => (
            <li className={progress.done[index] ? 'planner-todo--done' : ''} key={step.id}>
              <span className="planner-todo__mark" aria-hidden="true">{progress.done[index] ? '✓' : ''}</span>
              <span>{t(`step.${step.id}.label`)}</span>
              {progress.done[index] ? <small>{t('sum.done')}</small> : <button className="planner-text-action" type="button" aria-label={t('sum.complete.aria', { label: t(`step.${step.id}.label`) })} onClick={() => goToStep(trip, index + 1)}>{t('sum.complete')}</button>}
            </li>
          ))}
        </ul>
      </div>
      <div className="planner-actions">
        <button className="secondary-button" type="button" onClick={copy}>{t('sum.copy')}</button>
        <button className="secondary-button" type="button" onClick={() => share({ title: t('sum.text.title', { name: countryName(trip) }), text: t('sum.share.text', { name: countryName(trip) }), url: tripShareUrl(trip) })}>{shareResult || t('sum.share')}</button>
        {tripIcs({ id: trip.id, title: 'x', startDate: trip.startDate, endDate: trip.endDate }) && <button className="secondary-button" type="button" onClick={() => downloadIcs(trip)}>{t('sum.calendar')}</button>}
        <button className="secondary-button" type="button" onClick={print}>{t('sum.print')}</button>
        <button className="secondary-button" type="button" onClick={() => showCountryFromPlanner(trip.countryKey)}>{t('sum.guide', { name: countryName(trip) })}</button>
      </div>
      {tripIcs({ id: trip.id, title: 'x', startDate: trip.startDate, endDate: trip.endDate }) && <p className="planner-hint">{t('sum.calendar.hint')}</p>}
      <p className="planner-hint" role="status" aria-live="polite">{status}</p>
      <div className="planner-footer">
        <SavedNote />
        <div className="planner-delete"><button className="planner-text-button" type="button" onClick={onDelete}>{t('sum.delete')}</button></div>
      </div>
    </>
  );
}
