// Destinos salvos e comparação lado a lado.
import { useEffect, useState } from 'react';
import { COUNTRIES } from '../../js/countries.dataset.js';
import { MAX_COMPARE, compareRows } from '../../js/compare.js';
import { app, useApp, useExternal } from '../state/store.js';
import { savedStore } from '../state/services.js';
import { openSaved, planSaved } from '../state/actions.js';
import { announce, focusSoon } from '../state/focus.js';
import { t, useT } from '../state/i18n.js';
import { ExternalLink, Flag } from './ui.jsx';
import { recentFare, wholeReais } from '../country/Overview.jsx';

export function Saved() {
  useT();
  const items = useExternal(savedStore, () => savedStore.items);
  const compare = useApp(state => state.compare);
  // Países salvos (sem repetir): com 2 ou mais, dá para comparar lado a lado.
  const keys = [...new Set(items.filter(item => item.type === 'country').map(item => item.countryKey))].filter(key => COUNTRIES[key]);
  if (compare.open && keys.length >= 2) return <div className="saved-list" id="saved-content"><Compare keys={keys} /></div>;

  if (!items.length) {
    return (
      <div className="saved-list" id="saved-content">
        <div className="saved-empty">
          <strong>{t('saved.empty.title')}</strong>
          <p>{t('saved.empty.text')}</p>
        </div>
      </div>
    );
  }

  const remove = (item, index) => {
    savedStore.remove(item.id);
    announce(t('saved.removed', { name: item.name }));
    const next = items[index + 1] ?? items[index - 1];
    focusSoon(next ? `[data-saved-open="${CSS.escape(next.id)}"]` : '#saved-close-button');
  };

  return (
    <div className="saved-list" id="saved-content">
      {keys.length >= 2 && (
        <button className="primary-button saved-compare-button" type="button" onClick={() => { app.set({ compare: { open: true, keys: null } }); focusSoon('#compare-back'); }}>
          {t(keys.length >= 3 ? 'saved.compare.three' : 'saved.compare.two')}
        </button>
      )}
      <ul className="saved-items">
        {items.map((item, index) => (
          <li className="saved-item" key={item.id}>
            {item.image ? <img className="saved-item__image" src={item.image} alt="" loading="lazy" decoding="async" /> : <Flag country={COUNTRIES[item.countryKey]} className="saved-item__flag" />}
            <div className="saved-item__body">
              <span className="eyebrow">{t(`saved.type.${item.type}`)}</span>
              <strong>{item.name}</strong>
              {item.context && <small>{item.context}</small>}
              <div className="saved-item__actions">
                <button className="secondary-button" type="button" data-saved-open={item.id} aria-label={t('saved.open.aria', { name: item.name })} onClick={() => openSaved(item)}>{t('saved.open')}</button>
                <button className="secondary-button" type="button" aria-label={t('saved.plan.aria', { name: item.name })} onClick={() => planSaved(item)}>{t('saved.plan')}</button>
                <button className="planner-text-button" type="button" aria-label={t('saved.remove.aria', { name: item.name })} onClick={() => remove(item, index)}>{t('saved.remove')}</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {savedStore.persistent
        ? <p className="planner-saved">{t('saved.persist')}</p>
        : <p className="planner-saved planner-saved--warning" role="status">{t('saved.nopersist')}</p>}
    </div>
  );
}

function Compare({ keys }) {
  useT();
  const chosen = useApp(state => state.compare.keys);
  const valid = (chosen ?? []).filter(key => keys.includes(key));
  const shown = valid.length >= 2 ? valid : keys.slice(0, MAX_COMPARE);
  const countries = shown.map(key => COUNTRIES[key]);
  const rows = compareRows(countries);

  const toggle = key => {
    const next = shown.includes(key) ? (shown.length > 2 ? shown.filter(item => item !== key) : shown) : [...shown, key].slice(-MAX_COMPARE);
    app.set({ compare: { open: true, keys: next } });
  };

  return (
    <>
      <button className="planner-text-action" id="compare-back" type="button" onClick={() => { app.set({ compare: { open: false, keys: null } }); focusSoon('.saved-compare-button'); }}>{t('compare.back')}</button>
      {keys.length > 2 && (
        <div className="compare-pick" role="group" aria-label={t('compare.pick', { max: MAX_COMPARE })}>
          {keys.map(key => <button className="discovery-chip" type="button" key={key} aria-pressed={shown.includes(key)} onClick={() => toggle(key)}>{COUNTRIES[key].namePt}</button>)}
        </div>
      )}
      <div className="compare-scroll" role="region" aria-label={t('compare.region')} tabIndex={0}>
        <table className="compare-table">
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">{t('compare.criterion')}</span></th>
              {countries.map(country => <th scope="col" key={country.key}><Flag country={country} className="compare-table__flag" width={28} height={21} /><span>{country.namePt}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id}>
                <th scope="row">{row.label}</th>
                {row.cells.map((cell, index) => (
                  <td className={cell.tone ? `compare--${cell.tone}` : undefined} key={countries[index].key}>
                    {row.id === 'flight' ? <FareCell country={countries[index]} /> : cell.text}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="planner-hint">{t('compare.note')}</p>
    </>
  );
}

// Passagem vista recentemente (São Paulo → país, próximo mês), quando o backend responde.
function FareCell({ country }) {
  useT();
  const [offer, setOffer] = useState(undefined);
  useEffect(() => {
    let current = true;
    recentFare(country).then(value => { if (current) setOffer(value); }).catch(() => { if (current) setOffer(null); });
    return () => { current = false; };
  }, [country]);
  if (offer === undefined) return <span aria-label={t('ui.loading')}>…</span>;
  if (!offer) return '—';
  return <>{t('compare.from')} <strong>{wholeReais(Number(offer.price.amount))}</strong><br /><ExternalLink href={offer.url} sponsored>{t('compare.aviasales')}</ExternalLink></>;
}
