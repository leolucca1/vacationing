// Atalhos de teclado (tecla ?). Diálogo modal nativo: o navegador prende o foco.
import { useEffect, useRef } from 'react';
import { useApp } from '../state/store.js';
import { setHelpOpen } from '../state/actions.js';
import { useT } from '../state/i18n.js';
import { CloseButton } from './ui.jsx';

// [teclas, chave do texto]; teclas traduzíveis usam { key }.
const GROUPS = [
  ['help.g1', [
    ['Tab / Shift + Tab', 'help.g1.1'],
    [{ key: 'help.g1.keys2' }, 'help.g1.2'],
    ['Esc', 'help.g1.3'],
    ['Ctrl + K', 'help.g1.4'],
    ['/', 'help.g1.5'],
    ['?', 'help.g1.6']
  ]],
  ['help.g2', [
    ['← ↑ → ↓', 'help.g2.1'],
    ['+ / −', 'help.g2.2'],
    ['Enter', 'help.g2.3']
  ]],
  ['help.g3', [
    ['↓ / ↑', 'help.g3.1'],
    ['Enter', 'help.g3.2']
  ]],
  ['help.g4', [
    ['← / →', 'help.g4.1'],
    ['Home / End', 'help.g4.2'],
    ['↓ / ↑', 'help.g4.3']
  ]]
];

export function HelpDialog() {
  const t = useT();
  const open = useApp(state => state.helpOpen);
  const dialog = useRef(null);
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    else if (!open && dialog.current.open) dialog.current.close();
  }, [open]);
  return (
    <dialog className="help-dialog" aria-labelledby="help-title" ref={dialog} onClose={() => setHelpOpen(false)}>
      {open && (
        <>
          <div className="a11y-panel__head">
            <h2 id="help-title">{t('help.title')}</h2>
            <CloseButton label={t('help.close')} onClick={() => setHelpOpen(false)} />
          </div>
          {GROUPS.map(([title, items]) => (
            <section key={title}>
              <h3>{t(title)}</h3>
              <dl className="help-dialog__keys">
                {items.map(([keys, text]) => <div key={text}><dt><kbd>{typeof keys === 'string' ? keys : t(keys.key)}</kbd></dt><dd>{t(text)}</dd></div>)}
              </dl>
            </section>
          ))}
          <p className="a11y-panel__note">{t('help.note.a')}<strong>{t('help.note.b')}</strong>{t('help.note.c')}</p>
        </>
      )}
    </dialog>
  );
}
