// Etapa 5: regras de entrada e checklist. O checklist é salvo dentro da viagem
// (trip.checklist): marcar numa viagem não muda nenhuma outra.
import { COUNTRIES } from '../../../js/countries.dataset.js';
import { checklistGroups, checklistProgress } from '../../../js/checklist.engine.js';
import { entryPresentation } from '../../../js/entry.presentation.js';
import { setChecklistItems, tripMonth } from '../../../js/planner/trip.model.js';
import { documentFeesFor, TRAVEL_INSURANCE_NOTE } from '../../../js/planner/document.fees.js';
import { formatBRL } from '../../../js/planner/money.js';
import { rates, tripStore } from '../../state/services.js';
import { announce } from '../../state/focus.js';
import { ExternalLink, Provenance } from '../../components/ui.jsx';
import { monthName } from '../labels.js';
import { t, useT } from '../../state/i18n.js';
import { save } from '../Wizard.jsx';

export function PrepStep({ trip }) {
  useT();
  const country = COUNTRIES[trip.countryKey];
  return (
    <>
      <div id="planner-prep">
        {trip.oneWay && <Moving />}
        <h4 className="planner-block-title">{t('prep.docs')}</h4>
        <div className="planner-card" id="planner-prep-entry"><Entry country={country} /></div>
        <Fees trip={trip} country={country} />
        <label className="planner-confirm">
          <input type="checkbox" checked={trip.entryReviewed} onChange={event => save(trip, { entryReviewed: event.target.checked })} />
          <span>
            <strong>{t('prep.reviewed')}</strong>
            <span className="planner-hint">{t('prep.reviewed.hint')}</span>
          </span>
        </label>
        <h4 className="planner-block-title">{t('prep.checklist')}</h4>
        <div className="planner-card" id="planner-prep-checklist"><Checklist trip={trip} country={country} /></div>
      </div>
    </>
  );
}

// Só ida: o que muda para quem vai sem passagem de volta.
function Moving() {
  useT();
  return (
    <div className="planner-card" id="planner-prep-moving">
      <strong>{t('prep.moving.title')}</strong>
      <ul className="entry-list">
        {['onward', 'visa', 'docs', 'exit', 'health'].map(id => <li key={id}>{t(`prep.moving.${id}`)}</li>)}
      </ul>
      <p className="planner-hint">{t('prep.moving.note')}</p>
    </div>
  );
}

const feeAmount = fee => (fee.currency === 'BRL' ? formatBRL(fee.amount, { cents: true }) : `${fee.currency} ${fee.amount.toLocaleString('pt-BR')}${fee.amountBRL ? ` (${t('prep.about', { value: formatBRL(fee.amountBRL, { cents: true }) })})` : ''}`);

// Taxas oficiais dos documentos que este país exige, com fonte e data. Seguro: só recomendação.
function Fees({ trip, country }) {
  useT();
  const fees = documentFeesFor(trip.countryKey, country, rates());
  if (!fees.length) return null;
  return (
    <div className="planner-card" id="planner-prep-fees">
      <strong>{t('prep.fees')}</strong>
      <ul className="entry-list">
        {fees.map(fee => (
          <li key={fee.id}>
            <strong>{fee.label}:</strong> {feeAmount(fee)} {t('prep.perperson')}{fee.when ? `, ${fee.when}` : ''}. {fee.note}{' '}
            <ExternalLink href={fee.url}>{fee.sourceLabel}</ExternalLink>, {t('prep.checked')} {fee.checkedOn.split('-').reverse().join('/')}{fee.fxDate && `, ${t('prep.fx')} ${fee.fxDate.split('-').reverse().join('/')}`}.
          </li>
        ))}
      </ul>
      <p className="planner-hint">{TRAVEL_INSURANCE_NOTE}</p>
    </div>
  );
}

function Entry({ country }) {
  useT();
  const entry = entryPresentation(country);
  const official = entry.sources.find(([label]) => label === 'Fonte oficial de entrada')?.[1];
  const domestic = country.visaPolicyBR?.eligibility === 'domestic';
  return (
    <>
      <div className="planner-prep__row">
        <div>
          <strong className={`planner-prep__status planner-prep__status--${entry.status.tone}`}>{entry.status.title}</strong>
          <span className="planner-hint">{entry.status.detail}</span>
        </div>
      </div>
      {!domestic && (official && entry.verifiedAt
        ? <Provenance kind="verified" date={entry.verifiedAt} dateLabel={t('prov.on')} source={official} sourceText={t('prep.official')} detail={t('prep.confirmbuy')} />
        : <Provenance kind="unverified" detail={t('prep.nosource')} />)}
      <details className="planner-prep__details">
        <summary>{t('prep.fullrules')}</summary>
        <EntryDetails view={entry} />
      </details>
    </>
  );
}

// Regras de entrada para passaporte brasileiro, com fonte e data de verificação.
function EntryDetails({ view }) {
  useT();
  const verified = /^\d{4}-\d{2}$/.test(view.verifiedAt || '') ? `${view.verifiedAt.slice(5)}/${view.verifiedAt.slice(0, 4)}` : null;
  return (
    <div className="stack entry-details">
      <article className={`detail-card detail-card--${view.status.tone}`}>
        <div className="detail-card__label">{t('prep.status')}</div>
        <div className="detail-card__value"><strong className="entry-status__title">{view.status.title}</strong><span>{view.status.detail}</span></div>
      </article>
      <article className="detail-card"><div className="detail-card__label">{t('prep.stay')}</div><div className="detail-card__value">{view.stay}</div></article>
      <article className="detail-card">
        <div className="detail-card__label">{t('prep.before')}</div>
        {view.preparation.length
          ? <ul className="entry-list">{view.preparation.map(([label, value]) => <li key={label}><strong>{label}:</strong> {value}</li>)}</ul>
          : <div className="detail-card__value">{t('prep.confirmdocs')}</div>}
      </article>
      {view.notes.length > 0 && <article className="detail-card"><div className="detail-card__label">{t('prep.attention')}</div><ul className="entry-list">{view.notes.map(note => <li key={note}>{note}</li>)}</ul></article>}
      {(verified || view.sources.length > 0) && (
        <p className="entry-source">
          {verified && t('prep.verifiedon', { date: verified })}{verified && view.sources.length > 0 && ' · '}
          {view.sources.map(([label, url], index) => <span key={url + label}>{index > 0 && ' · '}<ExternalLink href={url}>{label}</ExternalLink></span>)}
        </p>
      )}
      <p className="entry-reminder">{t('prep.reminder')}</p>
    </div>
  );
}

function Checklist({ trip, country }) {
  useT();
  const month = tripMonth(trip);
  const groups = checklistGroups(trip.countryKey, country, month ?? new Date().getMonth());
  if (!groups.length) return <p className="planner-hint">{t('prep.nochecklist')}</p>;
  const { done, total } = checklistProgress(groups, trip.checklist);
  const keys = groups.flatMap(group => group.items.map(item => item.key));
  const set = (list, value) => tripStore.save(setChecklistItems(trip, list, value));
  const toggle = item => {
    const value = !trip.checklist[item.key];
    set([item.key], value);
    announce(t('prep.done.say', { done: done + (value ? 1 : -1), total }));
  };
  return (
    <>
      <div className="planner-prep__row">
        <div>
          <strong>{t(total === 1 ? 'prep.done.one' : 'prep.done.many', { done, total })}</strong>
          <span className="planner-hint">{month === null ? t('prep.nomonth') : t('prep.month', { month: monthName(month) })}</span>
        </div>
      </div>
      <div className="planner-meter planner-meter--success" role="progressbar" aria-label={t('prep.progress')} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${(total ? done / total * 100 : 0).toFixed(1)}%` }} />
      </div>
      <div className="checklist planner-checklist">
        {groups.map(group => (
          <div className="checklist__group" role="group" key={group.group} aria-label={group.group}>
            <h5 className="checklist__title">{group.group}</h5>
            {group.items.map(item => {
              const complete = Boolean(trip.checklist[item.key]);
              return (
                <button className={`checklist__item ${complete ? 'checklist__item--complete' : ''}`} type="button" role="checkbox" aria-checked={complete} key={item.key} onClick={() => toggle(item)}>
                  <span className="checklist__box" aria-hidden="true">{complete ? '✓' : ''}</span>
                  <span aria-hidden="true">{item.icon || '•'}</span>
                  <span className="checklist__label">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="checklist__actions">
        <button className="secondary-button" type="button" onClick={() => { set(keys, true); announce(t('prep.allmarked')); }}>{t('prep.markall')}</button>
        <button className="secondary-button" type="button" onClick={() => { set(keys, false); announce(t('prep.allcleared')); }}>{t('prep.clear')}</button>
      </div>
    </>
  );
}
