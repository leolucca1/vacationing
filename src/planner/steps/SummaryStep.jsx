// Etapa 6: resumo da viagem.
import { useState } from 'react';
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { INTERESTS, MAX_ITINERARY_TEXT, PLANNER_STEPS, tripDayList, tripProgress } from '../../../js/planner/trip.model.js';
import { showCountryFromPlanner, tripShareUrl } from '../../state/actions.js';
import { useShare } from '../../components/ui.jsx';
import { tripIcs } from '../../../js/planner/trip.export.js';
import { countryName, tripFacts, tripName } from '../labels.js';
import { goToStep, save } from '../Wizard.jsx';
import { useT } from '../../state/i18n.js';
import { SavedNote } from '../Planner.jsx';
import { TripCost, useTripCost } from '../sections/TripCost.jsx';
import { PartnerEsim } from '../sections/Partners.jsx';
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
  return lines.length ? ['Roteiro:', ...lines] : [];
}

function summaryText(trip, cost) {
  return [
    `Viagem para ${countryName(trip)}`,
    ...tripFacts(trip).map(([label, value]) => `${label}: ${value}`),
    trip.interests.length ? `Interesses: ${trip.interests.map(id => INTERESTS[id]).join(', ')}` : '',
    '',
    ...costSummaryText(cost),
    '',
    ...itineraryLines(trip),
    '',
    'Planejado no Vacationing.'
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
  const text = tripIcs({ id: trip.id, title: `Viagem para ${tripName(trip)}`, startDate: trip.startDate, endDate: trip.endDate });
  if (!text) return;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'viagem-vacationing.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ItineraryDay({ trip, day, places }) {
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
      <label className="planner-block-title" htmlFor={id}>Dia {day.number} · {shortDay(day.date)} <small>{day.weekday}</small></label>
      <textarea className="form-field__control" id={id} rows={2} maxLength={MAX_ITINERARY_TEXT} placeholder="O que você vai fazer neste dia?" value={draft} onChange={event => setDraft(event.target.value)} onBlur={() => { if (draft !== saved) commit(draft); }} />
      {places.length > 0 && <div className="planner-tags" role="group" aria-label={`Adicionar ao dia ${day.number}`}>{places.map(name => <button type="button" className="planner-tag" key={name} onClick={() => add(name)}>+ {name}</button>)}</div>}
    </div>
  );
}

function Itinerary({ trip }) {
  const days = tripDayList(trip);
  const places = suggestedPlaces(trip);
  if (!days.length) return null;
  return (
    <details className="planner-card">
      <summary className="planner-block-title">Roteiro (opcional)</summary>
      <p className="planner-hint">Anote o que pretende fazer em cada dia. Fica salvo na viagem e vai no resumo copiado.{places.length > 0 && ' Os atalhos são pontos turísticos do destino.'}</p>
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
    if (!navigator.clipboard) return setStatus('Não foi possível copiar neste navegador.');
    return navigator.clipboard.writeText(summaryText(trip, cost.summary))
      .then(() => setStatus('Resumo copiado. Cole onde quiser compartilhar.'))
      .catch(() => setStatus('Não foi possível copiar neste navegador.'));
  };

  return (
    <>
      <div className="planner-recap">
        <dl className="planner-recap__facts">{tripFacts(trip).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <TripCost trip={trip} cost={cost} onStep={step => goToStep(trip, step)} />
      <PartnerEsim />
      <Itinerary trip={trip} />
      {trip.interests.length > 0 && (
        <div className="planner-card">
          <h4 className="planner-block-title">Interesses</h4>
          <div className="planner-tags">{trip.interests.map(id => <span className="planner-tag" key={id}>{INTERESTS[id]}</span>)}</div>
        </div>
      )}
      <div className="planner-card">
        <h4 className="planner-block-title">Andamento</h4>
        <ul className="planner-todo">
          {PLANNER_STEPS.slice(0, -1).map((step, index) => (
            <li className={progress.done[index] ? 'planner-todo--done' : ''} key={step.id}>
              <span className="planner-todo__mark" aria-hidden="true">{progress.done[index] ? '✓' : ''}</span>
              <span>{t(`step.${step.id}.label`)}</span>
              {progress.done[index] ? <small>Concluída</small> : <button className="planner-text-action" type="button" aria-label={`Completar a etapa ${t(`step.${step.id}.label`)}`} onClick={() => goToStep(trip, index + 1)}>Completar</button>}
            </li>
          ))}
        </ul>
      </div>
      <div className="planner-actions">
        <button className="secondary-button" type="button" onClick={copy}>Copiar resumo</button>
        <button className="secondary-button" type="button" onClick={() => share({ title: `Viagem para ${countryName(trip)}`, text: `Olha o roteiro da viagem para ${countryName(trip)} no Vacationing`, url: tripShareUrl(trip) })}>{shareResult || 'Compartilhar viagem'}</button>
        {tripIcs({ id: trip.id, title: 'x', startDate: trip.startDate, endDate: trip.endDate }) && <button className="secondary-button" type="button" onClick={() => downloadIcs(trip)}>Adicionar ao calendário</button>}
        <button className="secondary-button" type="button" onClick={print}>Imprimir / salvar PDF</button>
        <button className="secondary-button" type="button" onClick={() => showCountryFromPlanner(trip.countryKey)}>Ver guia de {countryName(trip)}</button>
      </div>
      {tripIcs({ id: trip.id, title: 'x', startDate: trip.startDate, endDate: trip.endDate }) && <p className="planner-hint">O calendário avisa 30 e 3 dias antes da viagem para você conferir os documentos.</p>}
      <p className="planner-hint" role="status" aria-live="polite">{status}</p>
      <div className="planner-footer">
        <SavedNote />
        <div className="planner-delete"><button className="planner-text-button" type="button" onClick={onDelete}>Excluir viagem</button></div>
      </div>
    </>
  );
}
