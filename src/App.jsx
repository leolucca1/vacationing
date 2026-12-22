// Estrutura da página. A ordem aqui é a ordem do Tab: atalhos, cabeçalho, globo,
// filtros e, por fim, os painéis (que recebem o foco quando abrem).
import { Suspense, lazy, useEffect, useState } from 'react';
import { COUNTRIES } from '../js/countries.dataset.js';
import { app, useApp } from './state/store.js';
import { globe } from './state/services.js';
import { closeCountry, closeTopLayer, openHub, openFromHash, setHelpOpen } from './state/actions.js';
import { Announcer } from './components/Announcer.jsx';
import { Header } from './components/Header.jsx';
import { Globe } from './components/Globe.jsx';
import { Dock } from './components/Dock.jsx';
import { HubPanel } from './components/HubPanel.jsx';
import { Saved } from './components/Saved.jsx';
import { Places } from './components/Places.jsx';
import { CountryPanel } from './country/CountryPanel.jsx';
import { RoutePreview } from './components/RoutePreview.jsx';
import { A11yPanel } from './components/A11yPanel.jsx';
import { HelpDialog } from './components/HelpDialog.jsx';
import { Tour } from './components/Tour.jsx';
import { Tooltip } from './components/Tooltip.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { useT } from './state/i18n.js';

const MilesHub = lazy(() => import('./components/MilesHub.jsx'));
const Planner = lazy(() => import('./planner/Planner.jsx'));
const Discovery = lazy(() => import('./components/Discovery.jsx'));

// Painéis sob demanda: montam na primeira abertura e ficam (guardam o estado).
function useOnce(open) {
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true);
  return seen || open;
}

function Lazy({ children }) {
  const t = useT();
  return <ErrorBoundary><Suspense fallback={<p className="planner-empty" role="status">{t('app.loading')}</p>}>{children}</Suspense></ErrorBoundary>;
}

export function App({ onReady }) {
  const t = useT();
  const lang = useApp(state => state.lang);
  const hub = useApp(state => state.hub);
  const discoveryOpen = useApp(state => state.discoveryOpen);
  const routeActive = useApp(state => Boolean(state.route));
  const countryKey = useApp(state => (state.countryOpen ? state.countryKey : null));
  const milesReady = useOnce(hub === 'miles');
  const plannerReady = useOnce(hub === 'planner');
  const discoveryReady = useOnce(discoveryOpen);

  useEffect(() => { onReady(); }, [onReady]);

  // O título da aba acompanha o país: é a primeira coisa que o leitor de tela diz.
  useEffect(() => {
    document.title = countryKey ? `${COUNTRIES[countryKey].namePt} — Vacationing` : 'Planeje sua viagem barata e organizada, grátis | Vacationing';
  }, [countryKey]);

  useGlobalKeys();

  useEffect(() => {
    const onHash = () => openFromHash();
    const query = window.matchMedia('(max-width: 1199px)');
    const onNarrow = event => { if (event.matches && app.get().hub && app.get().countryOpen) closeCountry(); };
    // Link direto (/#/FR): o guia abre já, sem esperar o globo 3D.
    openFromHash();
    window.addEventListener('hashchange', onHash);
    query.addEventListener('change', onNarrow);
    return () => {
      window.removeEventListener('hashchange', onHash);
      query.removeEventListener('change', onNarrow);
    };
  }, []);

  return (
    <>
      <SkipLinks />
      <h1 className="sr-only">{t('app.h1')}</h1>
      {lang !== 'pt' && <p className="lang-notice" role="note" aria-label={t('notice.aria')}>{t('notice.text')}</p>}
      <Header inert={routeActive} />
      <Globe />
      <Dock inert={routeActive} />

      <HubPanel hub="miles" open={hub === 'miles'} inert={routeActive} label={t('hub.miles.label')} eyebrow={t('hub.miles.eyebrow')} title={t('hub.miles.title')} subtitle={t('hub.miles.subtitle')} closeLabel={t('hub.miles.close')}>
        {milesReady && <Lazy><MilesHub /></Lazy>}
      </HubPanel>
      <HubPanel hub="planner" open={hub === 'planner'} inert={routeActive} id="planner-panel" className="planner-panel" label={t('hub.planner.label')} eyebrow={t('hub.planner.eyebrow')} title={t('hub.planner.title')} closeLabel={t('hub.planner.close')} reset>
        <div className="planner" id="planner-content">
          {plannerReady && <Lazy><Planner /></Lazy>}
        </div>
      </HubPanel>
      <HubPanel hub="saved" open={hub === 'saved'} inert={routeActive} id="saved-panel" className="saved-panel" label={t('hub.saved.label')} eyebrow={t('hub.saved.eyebrow')} title={t('hub.saved.title')} subtitle={t('hub.saved.subtitle')} closeLabel={t('hub.saved.close')} reset>
        {hub === 'saved' && <ErrorBoundary><Saved /></ErrorBoundary>}
      </HubPanel>
      <HubPanel hub="places" open={hub === 'places'} inert={routeActive} id="places-panel" className="places-panel" label={t('hub.places.label')} eyebrow={t('hub.places.eyebrow')} title={t('hub.places.title')} subtitle={t('hub.places.subtitle')} closeLabel={t('hub.places.close')}>
        {hub === 'places' && <Places />}
      </HubPanel>

      <ErrorBoundary><CountryPanel inert={routeActive} /></ErrorBoundary>
      <Tooltip />
      <aside className="discovery-panel" id="discovery-panel" aria-labelledby="discovery-title" hidden={!discoveryOpen} inert={routeActive}>
        {discoveryReady && <Lazy><Discovery open={discoveryOpen} /></Lazy>}
      </aside>
      <RoutePreview />
      <A11yPanel />
      <HelpDialog />
      <Tour />
      <Announcer />
    </>
  );
}

// Primeiros itens do Tab: levam direto ao que interessa sem passar pelo cabeçalho.
function SkipLinks() {
  const t = useT();
  const go = id => event => {
    event.preventDefault();
    document.getElementById(id)?.focus();
  };
  return (
    <nav className="skip-links" aria-label={t('skip.aria')}>
      <a className="skip-link" href="#country-search-input" onClick={go('country-search-input')}>{t('skip.search')}</a>
      <button className="skip-link" type="button" onClick={() => openHub('places')}>{t('skip.list')}</button>
      <a className="skip-link" href="#globe-stage" onClick={go('globe-stage')}>{t('skip.globe')}</a>
      <button className="skip-link" type="button" onClick={() => setHelpOpen(true)}>{t('skip.help')}</button>
    </nav>
  );
}

function useGlobalKeys() {
  useEffect(() => {
    const onKey = event => {
      const typing = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
      const { route, a11y, helpOpen } = app.get();
      // Com a ajuda aberta (diálogo modal), o teclado é dela.
      if (helpOpen) return;
      if (event.key === 'Escape') {
        if (!event.defaultPrevented) closeTopLayer();
        return;
      }
      const plain = !typing && !event.ctrlKey && !event.metaKey && !event.altKey && a11y.shortcuts;
      const searchKey = (event.key === '/' && plain) || (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey));
      if (searchKey && !route) {
        event.preventDefault();
        app.set({ searchOpen: true });
        const input = document.getElementById('country-search-input');
        input?.focus();
        input?.select();
        return;
      }
      if (event.key === '?' && plain) {
        event.preventDefault();
        setHelpOpen(true);
        return;
      }
      // Sem nada em foco, as setas e + − movem o globo (Enter solto não escolhe nada).
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement) return;
      if (event.key === 'Enter' || event.key === ' ') return;
      globe.map?.handleKey(event);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}
