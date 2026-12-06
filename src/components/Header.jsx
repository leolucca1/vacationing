import { useEffect, useRef } from 'react';
import { app, useApp, useExternal } from '../state/store.js';
import { savedStore, tripStore } from '../state/services.js';
import { home, openDiscovery, setA11yOpen, toggleHub, toggleTheme } from '../state/actions.js';
import { Icon } from './ui.jsx';
import { Search } from './Search.jsx';
import { useT } from '../state/i18n.js';

export function Header({ inert }) {
  const t = useT();
  const header = useRef(null);
  const brand = useRef(null);
  const actions = useRef(null);
  const hub = useApp(state => state.hub);
  const theme = useApp(state => state.theme);
  const discoveryOpen = useApp(state => state.discoveryOpen);
  const a11yOpen = useApp(state => state.a11yOpen);
  const listening = useApp(state => state.listening);
  const trips = useExternal(tripStore, () => tripStore.trips).length;
  const saved = useExternal(savedStore, () => savedStore.items).length;

  // As duas laterais recebem a largura da maior, para a busca ficar no centro.
  useEffect(() => {
    if (!('ResizeObserver' in window)) return undefined;
    const sides = [brand.current, actions.current];
    const sync = () => header.current?.style.setProperty('--header-side', `${Math.ceil(Math.max(...sides.map(side => side.scrollWidth)))}px`);
    const observer = new ResizeObserver(sync);
    sides.forEach(side => observer.observe(side));
    sync();
    return () => observer.disconnect();
  }, []);

  const openSearch = () => { app.set({ searchOpen: true }); requestAnimationFrame(() => document.getElementById('country-search-input')?.focus()); };

  return (
    <>
    <header className="app-header" ref={header} inert={inert}>
      <button className="app-header__brand" id="home-button" type="button" aria-label={t('header.brand.aria')} ref={brand} onClick={home}>
        <Icon name="globe" className="app-header__brand-mark" />
        <span className="app-header__brand-word">Vacationing</span>
      </button>

      <Search />

      <nav className="app-header__actions" aria-label={t('header.nav.aria')} ref={actions}>
        <button className="header-action header-action--search" id="search-toggle" type="button" aria-label={t('header.search.aria')} aria-controls="country-search"
          onClick={openSearch}>
          <Icon name="search" />
        </button>
        <button className="header-action header-action--primary" id="discover-button" type="button" aria-label={t('header.discover.aria')} title={t('header.discover.title')} aria-expanded={discoveryOpen} aria-controls="discovery-panel" onClick={openDiscovery}>
          <Icon name="spark" /><span className="header-action__label" aria-hidden="true">{t('header.discover.label')}</span>
        </button>
        <button className="header-action" id="trips-launcher" type="button" aria-expanded={hub === 'planner'} aria-controls="planner-panel" title={t('header.trips.title')}
          aria-label={trips ? t(trips === 1 ? 'header.trips.one' : 'header.trips.many', { n: trips }) : t('header.trips.label')} onClick={() => toggleHub('planner')}>
          <Icon name="suitcase" /><span className="header-action__label" aria-hidden="true">{t('header.trips.label')}</span>{' '}
          <span className="header-action__badge" id="trips-count" hidden={!trips}>{trips}</span>
        </button>
        <button className="header-action" id="saved-launcher" type="button" aria-expanded={hub === 'saved'} aria-controls="saved-panel" title={t('header.saved.title')}
          aria-label={saved ? t(saved === 1 ? 'header.saved.one' : 'header.saved.many', { n: saved }) : t('header.saved.none')} onClick={() => toggleHub('saved')}>
          <Icon name="bookmark" /><span className="header-action__label" aria-hidden="true">{t('header.saved.label')}</span>{' '}
          <span className="header-action__badge" id="saved-count" hidden={!saved}>{saved}</span>
        </button>
        <button className="header-action" id="miles-launcher" type="button" aria-expanded={hub === 'miles'} aria-controls="miles-hub" aria-label={t('header.miles.aria')} title={t('header.miles.aria')} onClick={() => toggleHub('miles')}>
          <Icon name="plane" /><span className="header-action__label" aria-hidden="true">{t('header.miles.label')}</span>
        </button>
        <button className={`header-action${listening ? ' header-action--live' : ''}`} id="a11y-button" type="button" aria-expanded={a11yOpen} aria-controls="a11y-panel" aria-label={t('header.a11y.aria')} title={t('header.a11y.label')} onClick={() => setA11yOpen(!a11yOpen)}>
          <Icon name="access" /><span className="header-action__label" aria-hidden="true">{t('header.a11y.label')}</span>
        </button>
        <button className="header-action header-action--theme" id="theme-button" type="button" aria-label={t(theme === 'dark' ? 'header.theme.light' : 'header.theme.dark')} onClick={toggleTheme}>
          <Icon name="sun" className="icon--sun" />
          <Icon name="moon" className="icon--moon" />
        </button>
      </nav>
    </header>
    {/* Celular, tela inicial: atalho visível para a mesma busca do topo (o CSS esconde em painéis, tour e telas largas). */}
    <button className="search-pill" id="search-pill" type="button" aria-label={t('header.search.pill')} aria-controls="country-search" inert={inert} onClick={openSearch}>
      <Icon name="search" /><span>{t('header.search.pill')}</span>
    </button>
    </>
  );
}
