// Tour de boas-vindas: três passos na primeira visita, sem bloquear o globo. Some
// com "Pular", no último passo, com Esc ou ao abrir um país. Uma vez por navegador.
import { useEffect, useRef, useState } from 'react';
import { app, useApp } from '../state/store.js';

const KEY = 'traveling.tour';
const STEPS = [
  { target: '#globe-stage', title: 'Explore o mundo', text: 'Gire o globo e toque num país para ver o guia: visto para brasileiros, melhor época, preços e o que fazer. Prefere uma lista? Use o botão "Lista de países".' },
  { target: '#discover-button', title: 'Não sabe para onde ir?', text: 'Em Descobrir, diga o que você quer (praia, cultura, frio...) e o mês, e o Vacationing sugere destinos.' },
  { target: '#trips-launcher', title: 'Planeje a viagem', text: 'Em Viagens, monte o roteiro passo a passo: voo, hospedagem, custo total e documentos.' }
];

/** O tour já foi visto (ou não há como guardar que foi). */
export function tourSeen() {
  try { return localStorage.getItem(KEY) === 'done'; } catch { return true; }
}

function remember() {
  try { localStorage.setItem(KEY, 'done'); } catch { /* sem armazenamento */ }
}

export function Tour() {
  const open = useApp(state => state.tourOpen);
  const [available, setAvailable] = useState(() => !tourSeen());
  const started = useRef(false);
  if (open) started.current = true;
  // Fechou por qualquer caminho: não volta.
  useEffect(() => {
    if (!open && started.current) {
      remember();
      setAvailable(false);
    }
  }, [open]);
  return open && available ? <TourCard /> : null;
}

// Recorte iluminado em volta do alvo; o resto da tela escurece sem bloquear cliques.
function spotlight(step) {
  const element = document.querySelector(step.target);
  const rect = element?.getBoundingClientRect();
  if (!rect || !rect.width) return null;
  if (step.target === '#globe-stage') {
    // O globo é um círculo no meio do palco.
    const size = Math.min(rect.width, rect.height) * 0.74;
    return { left: rect.left + (rect.width - size) / 2, top: rect.top + (rect.height - size) / 2, width: size, height: size, round: true };
  }
  const pad = 6;
  return { left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, round: false };
}

function TourCard() {
  const [index, setIndex] = useState(0);
  const [hole, setHole] = useState(null);
  const title = useRef(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const close = () => app.set({ tourOpen: false });
  const go = next => { setIndex(next); requestAnimationFrame(() => title.current?.focus({ preventScroll: true })); };

  useEffect(() => {
    const element = step.target === '#globe-stage' ? null : document.querySelector(step.target);
    element?.classList.add('tour-target');
    const place = () => setHole(spotlight(step));
    place();
    window.addEventListener('resize', place);
    return () => { element?.classList.remove('tour-target'); window.removeEventListener('resize', place); };
  }, [step]);

  // Alvo no topo (botões do cabeçalho): o cartão aparece logo abaixo, apontando para ele.
  const below = hole && !hole.round && hole.top < window.innerHeight / 2 && window.innerWidth > 600;
  let cardStyle;
  if (below) {
    const width = Math.min(400, window.innerWidth - 24);
    const center = hole.left + hole.width / 2;
    const left = Math.max(12, Math.min(center - width / 2, window.innerWidth - width - 12));
    cardStyle = { top: hole.top + hole.height + 16, left, '--tour-arrow': `${Math.round(center - left)}px` };
  }

  return (
    <>
      <div className={`tour-shade${hole ? '' : ' tour-shade--plain'}`} aria-hidden="true">
        {hole && <span className={`tour-shade__hole${hole.round ? ' tour-shade__hole--round' : ''}`} style={{ left: hole.left, top: hole.top, width: hole.width, height: hole.height }} />}
      </div>
      <section className={`tour${below ? ' tour--below' : ''}`} style={cardStyle} role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text">
        <div className="tour__head">
          <span className="tour__count">Passo {index + 1} de {STEPS.length}</span>
          <ol className="tour__dots" aria-hidden="true">{STEPS.map((item, i) => <li key={item.target} className={i === index ? 'is-current' : i < index ? 'is-done' : ''} />)}</ol>
        </div>
        <h2 id="tour-title" tabIndex={-1} ref={title}>{step.title}</h2>
        <p id="tour-text">{step.text}</p>
        <div className="tour__actions">
          {!last && <button className="tour__skip" type="button" data-tour="skip" onClick={close}>Pular tutorial</button>}
          {index > 0 && <button className="secondary-button" type="button" data-tour="back" onClick={() => go(index - 1)}>Voltar</button>}
          {last
            ? <button className="primary-button" type="button" data-tour="done" onClick={close}>Começar</button>
            : <button className="primary-button" type="button" data-tour="next" onClick={() => go(index + 1)}>Próximo</button>}
        </div>
      </section>
    </>
  );
}
