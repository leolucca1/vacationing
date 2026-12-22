// Globo 3D: o React cria o palco e entrega ao motor (js/map.engine.js), que
// desenha em WebGL por conta própria. Nada dentro do palco é do React.
import { useEffect, useRef, useState } from 'react';
import { StarfieldEngine } from '../../js/starfield.engine.js';
import { STORAGE_KEYS, readStorage, writeStorage } from '../../js/core/storage.js';
import { COUNTRIES } from '../../js/countries.dataset.js';
import { app, useApp } from '../state/store.js';
import { globe } from '../state/services.js';
import { openFromHash, selectCity, selectCountry, syncFilters, toggleHub } from '../state/actions.js';
import { routeArrived } from '../state/route.js';
import { announce } from '../state/focus.js';
import { CityCard } from './CityCard.jsx';
import { tourSeen } from './Tour.jsx';
import { Icon } from './ui.jsx';
import { useT } from '../state/i18n.js';

export function Globe() {
  const t = useT();
  const stage = useRef(null);
  const stars = useRef(null);
  const theme = useApp(state => state.theme);
  const ready = useApp(state => state.mapReady);
  const failed = useApp(state => state.mapFailed);
  const status = useApp(state => state.mapStatus);
  const countryOpen = useApp(state => state.countryOpen);
  const placesOpen = useApp(state => state.hub === 'places');
  const [hint, dismissHint] = useHint();
  const [deferred, setDeferred] = useState(false);
  const loadNow = () => { setDeferred(false); startMap(stage.current, () => false); };

  useEffect(() => {
    const starfield = new StarfieldEngine(stars.current);
    stars.current.engine = starfield;
    let cancelled = false;
    if (lightGlobe()) setDeferred(true);
    else afterFirstPaint(() => { if (!cancelled) startMap(stage.current, () => cancelled); });
    return () => {
      cancelled = true;
      starfield.destroy();
    };
  }, []);

  useEffect(() => { stars.current?.engine?.setTheme(theme); }, [theme]);

  // O guia do país cobre a direita do globo: a projeção desloca para o lado visível.
  useEffect(() => {
    const sync = () => {
      const width = app.get().countryOpen ? document.getElementById('country-panel')?.getBoundingClientRect().width ?? 0 : 0;
      globe.map?.setViewInset?.({ right: width });
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [countryOpen, ready]);

  return (
    <main className={`globe${ready || failed ? ' globe--ready' : ''}`} id="globe">
      <canvas className="starfield" id="starfield-canvas" aria-hidden="true" ref={stars} />
      <div className="globe__stage" id="globe-stage" ref={stage} onPointerDown={dismissHint} onWheel={dismissHint} />
      <div className="globe__visual-overlay" aria-hidden="true" />
      <p className="globe-keys" aria-hidden="true"><kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> {t('globe.keys.rotate')} · <kbd>+</kbd><kbd>−</kbd> {t('globe.keys.zoom')} · <kbd>Enter</kbd> {t('globe.keys.choose')}</p>
      <div className={`globe__status${ready || failed ? ' globe__status--hidden' : ''}`} id="globe-status">
        {deferred
          ? <button className="secondary-button globe__load" type="button" onClick={loadNow}>{t('globe.load')}</button>
          : <><span className="globe__spinner" aria-hidden="true" /><span>{status}</span></>}
      </div>
      <CityCard />
      <div className="globe-zoom" role="group" aria-label={t('globe.controls')}>
        <button className="globe-zoom__button" id="zoom-in" type="button" aria-label={t('globe.zoomin')} title={t('globe.zoomin')} onClick={() => { dismissHint(); globe.map?.zoomStep(1); }}>+</button>
        <button className="globe-zoom__button" id="zoom-out" type="button" aria-label={t('globe.zoomout')} title={t('globe.zoomout')} onClick={() => { dismissHint(); globe.map?.zoomStep(-1); }}>−</button>
        <button className="globe-zoom__button" id="places-launcher" type="button" aria-label={t('globe.list')} title={t('globe.list')} aria-expanded={placesOpen} aria-controls="places-panel" onClick={() => toggleHub('places')}><Icon name="list" /></button>
      </div>
      <p className="globe-hint" id="globe-hint" hidden={!hint}>{t('globe.hint')}</p>
      <div className={`globe__fallback${failed ? ' globe__fallback--visible' : ''}`} id="globe-fallback" role="status">
        {failed && <><strong>{t('globe.fallback.title')}</strong><span>{t('globe.fallback')}</span></>}
      </div>
    </main>
  );
}

// Globo leve: no navegador interno do Instagram/Facebook, com economia de dados
// ou em 2G, o globo 3D (three.js + mapa) só baixa quando a pessoa pede.
function lightGlobe() {
  const connection = navigator.connection ?? {};
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS/i.test(navigator.userAgent) || connection.saveData === true || /(^|-)2g$/.test(connection.effectiveType ?? '');
}
// Primeiro a interface (busca, navegação, guia); o globo começa logo depois.
function afterFirstPaint(run) {
  requestAnimationFrame(() => (window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 1200 }) : setTimeout(run, 200)));
}

function useHint() {
  const [visible, setVisible] = useState(() => readStorage(STORAGE_KEYS.globeHint) !== 'seen');
  return [visible, () => {
    if (!visible) return;
    setVisible(false);
    writeStorage(STORAGE_KEYS.globeHint, 'seen');
  }];
}

async function startMap(stage, isCancelled) {
  try {
    const { MapEngine } = await import('../../js/map.engine.js');
    if (isCancelled()) return;
    globe.map = new MapEngine(stage, {
      onHover: (countryKey, x, y) => app.set({ tooltip: countryKey && COUNTRIES[countryKey] ? { countryKey, x, y } : null }),
      onSelect: countryKey => selectCountry(countryKey),
      onCitySelect: city => selectCity(city),
      // Teclado no globo: o leitor de tela ouve o que está no centro.
      onAnnounce: announce,
      onRouteArrived: routeArrived,
      onProgress: message => app.set({ mapStatus: message }),
      onReady: () => {
        app.set({ mapReady: true });
        // O guia pode ter aberto antes do globo (link direto): marca o país nele.
        const opened = app.get().countryKey;
        if (opened && app.get().countryOpen) globe.map.selectCountry(opened);
        openFromHash();
        // Primeira visita, sem link de país ou cidade: tour curto.
        if (!location.hash && !tourSeen()) setTimeout(() => { if (!app.get().countryKey && !app.get().hub) app.set({ tourOpen: true }); }, 900);
      }
    });
    globe.map.setVisitedCountries?.(app.get().visited);
    syncFilters();
    await globe.map.init();
  } catch (error) {
    console.error('Vacationing map initialization failed:', error);
    app.set({ mapFailed: true });
    openFromHash();
  }
}
