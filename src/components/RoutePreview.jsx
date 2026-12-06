// Cartão da rota em destaque no globo.
import { app, useApp } from '../state/store.js';
import { openHub } from '../state/actions.js';
import { closeRoute } from '../state/route.js';
import { useT } from '../state/i18n.js';
import { CloseButton, Provenance } from './ui.jsx';

export function RoutePreview() {
  const t = useT();
  const route = useApp(state => state.route);
  const openLounges = () => {
    const code = route.airportCode;
    closeRoute();
    app.set({ milesRequest: { code } });
    openHub('miles');
  };
  return (
    <section className="flight-preview-panel" id="flight-preview-panel" aria-label={t('route.aria')} hidden={!route}>
      <div className="flight-preview-panel__header">
        <span className="eyebrow">{t('route.eyebrow')}</span>
        <CloseButton id="flight-preview-close" label={t('route.close')} onClick={() => closeRoute({ restore: true })} />
      </div>
      {route && (
        <>
          <strong id="flight-preview-title">{route.title}</strong>
          <span id="flight-preview-codes">{route.codes}</span>
          <small aria-hidden="true">{t('route.legend')}</small>
          <p id="flight-preview-details">{route.details}</p>
          <Provenance kind="estimate" detail={t('route.estimate.detail')} />
          {route.airportCode && <button className="route-preview-airports" id="flight-preview-airports" type="button" onClick={openLounges}>{t('route.lounges', { code: route.airportCode })}</button>}
        </>
      )}
    </section>
  );
}
