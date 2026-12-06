// Barra de baixo: países visitados, continentes e filtros do globo.
import { useRef, useState } from 'react';
import { COUNTRIES } from '../../js/countries.dataset.js';
import { useApp } from '../state/store.js';
import { VISA_FREE_KEYS, seasonKeys, selectContinent, setSeasonMonth, toggleVisaFilter } from '../state/actions.js';
import { announce } from '../state/focus.js';
import { Icon, Indicator } from './ui.jsx';
import { useT } from '../state/i18n.js';

const CONTINENTS = ['EU', 'NA', 'SA', 'AF', 'AS', 'OC'];
const TOTAL = Object.keys(COUNTRIES).length;

const MONTH_INDEXES = Array.from({ length: 12 }, (_, index) => index);

export function Dock({ inert }) {
  const t = useT();
  const monthName = month => t(`month.name.${month}`);
  const monthShort = month => t(`month.short.${month}`);
  const visited = useApp(state => state.visited.size);
  const continent = useApp(state => state.continent);
  const visaFilter = useApp(state => state.visaFilter);
  const seasonMonth = useApp(state => state.seasonMonth);
  const [picking, setPicking] = useState(false);
  const seasonButton = useRef(null);
  const hasSeason = Number.isInteger(seasonMonth);

  const chooseMonth = month => {
    const next = month === seasonMonth ? null : month;
    setSeasonMonth(month);
    setPicking(false);
    seasonButton.current?.focus({ preventScroll: true });
    announce(next === null ? t('dock.season.off') : t('dock.season.announce', { n: seasonKeys(next).length, month: monthName(next) }));
  };

  return (
    <>
      <div className="dock" role="group" aria-label={t('dock.group')} inert={inert}>
        <div className="dock__stat" title={t('dock.visited.title')}>
          <Icon name="globe" />
          <span className="sr-only">{t('dock.visited.sr')}</span>
          <strong id="visited-count">{visited}</strong><span className="dock__stat-total" id="visited-total">/ {TOTAL}</span>
        </div>
        <div className="continent-nav has-indicator" role="group" aria-label={t('dock.continents')}>
          <Indicator active=".continent-nav__button--active" dependency={continent} />
          {CONTINENTS.map(code => {
            const label = t(`dock.continent.${code}.short`);
            const name = t(`dock.continent.${code}`);
            return (
            <button className={`continent-nav__button${continent === code ? ' continent-nav__button--active' : ''}`} type="button" key={code} data-continent={code} aria-pressed={continent === code} aria-label={label === name ? undefined : `${label} (${name})`}
              onClick={() => { selectContinent(code); announce(t('dock.continent.on', { name })); }}>{label}</button>
            );
          })}
        </div>
        <button className={`visa-filter${visaFilter ? ' visa-filter--active' : ''}`} id="visa-free-filter" type="button" aria-pressed={visaFilter}
          title={t(visaFilter ? 'dock.visa.off' : 'dock.visa.on')}
          aria-label={t('dock.visa.aria', { n: VISA_FREE_KEYS.length })}
          onClick={toggleVisaFilter}>
          <Icon name="shield" />
          <span className="visa-filter__label">{t('dock.visa.label')}</span>{' '}
          <strong className="visa-filter__count" id="visa-free-count">{VISA_FREE_KEYS.length}</strong>
        </button>
        <button className={`visa-filter season-filter${hasSeason ? ' visa-filter--active' : ''}`} id="season-filter" type="button" aria-expanded={picking} aria-controls="season-picker" ref={seasonButton}
          aria-label={hasSeason ? t('dock.season.active.aria', { month: monthName(seasonMonth), n: seasonKeys(seasonMonth).length }) : t('dock.season.aria')}
          onClick={() => setPicking(!picking)}>
          <span aria-hidden="true">📅</span>
          <span className="visa-filter__label" id="season-label">{hasSeason ? t('dock.season.active.label', { month: monthShort(seasonMonth), n: seasonKeys(seasonMonth).length }) : t('dock.season.label')}</span>
        </button>
      </div>
      <div className="season-picker" id="season-picker" role="group" aria-label={t('dock.season.picker')} hidden={!picking} inert={inert}
        onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); setPicking(false); seasonButton.current?.focus(); } }}>
        {MONTH_INDEXES.map(month => (
          <button className="discovery-chip" type="button" key={month} data-season-month={month} aria-pressed={month === seasonMonth} aria-label={`${monthShort(month)} (${monthName(month)})`} onClick={() => chooseMonth(month)}>{monthShort(month)}</button>
        ))}
        {hasSeason && <button className="planner-text-action" type="button" data-season-month="off" onClick={() => chooseMonth(seasonMonth)}>{t('dock.season.clear')}</button>}
      </div>
    </>
  );
}
