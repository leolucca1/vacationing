// Moldura dos painéis da esquerda. Fechado, sai do Tab e do leitor de tela (inert).
import { useEffect, useRef } from 'react';
import { COUNTRIES } from '../../js/countries.dataset.js';
import { closeHub, resetToGlobe, showCountryFromPlanner } from '../state/actions.js';
import { useApp } from '../state/store.js';
import { CloseButton } from './ui.jsx';
import { useT } from '../state/i18n.js';

export function HubPanel({ hub, id = `${hub}-hub`, open, inert = false, className = '', label, eyebrow, title, subtitle, closeLabel, reset = false, children }) {
  const t = useT();
  const panel = useRef(null);
  // Guia do país recolhido para este painel abrir: um toque volta a ele.
  const guide = useApp(state => (state.guideReturn && state.countryKey === state.guideReturn ? state.guideReturn : null));
  useEffect(() => { if (open) panel.current?.scrollTo({ top: 0 }); }, [open]);
  return (
    <aside className={`miles-hub ${className}${open ? ' miles-hub--open' : ''}`} id={id} data-hub={hub} aria-label={label} inert={!open || inert} ref={panel}>
      <header className="miles-hub__header">
        {guide && COUNTRIES[guide] && (
          <button className="hub-guide-back" id={`${hub}-guide-back`} type="button" onClick={() => showCountryFromPlanner(guide)}>
            <span aria-hidden="true">←</span> {t('hub.guideBack', { name: COUNTRIES[guide].namePt })}
          </button>
        )}
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2 className="miles-hub__title" tabIndex={-1}>{title}</h2>
          {subtitle && <p className="miles-hub__subtitle">{subtitle}</p>}
        </div>
        <CloseButton id={`${hub}-close-button`} label={closeLabel} onClick={() => (reset ? resetToGlobe() : closeHub({ restore: true }))} />
      </header>
      {children}
    </aside>
  );
}
