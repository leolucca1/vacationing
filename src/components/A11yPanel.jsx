// Painel "Acessibilidade": comandos de voz, leitura em voz alta, texto maior,
// alto contraste, sem animações e atalhos. Só recursos do navegador; as escolhas
// ficam no navegador de quem usa. Regras das frases: js/accessibility.js.
import { useEffect, useRef, useState } from 'react';
import { TEXT_SIZES, VOICE_EXAMPLES, VOICE_MORE, rankVoices } from '../../js/accessibility.js';
import { reducedMotion } from '../../js/core/motion.js';
import { useApp } from '../state/store.js';
import { setA11yOpen, setHelpOpen, setLang, toggleTheme, updateA11y } from '../state/actions.js';
import { runCommand, speak, speechSupported, startListening, stopListening, useVoice } from '../state/voice.js';
import { CloseButton } from './ui.jsx';
import { LANGUAGES } from '../../js/i18n/index.js';
import { useT } from '../state/i18n.js';

export function A11yPanel() {
  const open = useApp(state => state.a11yOpen);
  return (
    <div className="a11y-panel" id="a11y-panel" role="dialog" aria-labelledby="a11y-title" hidden={!open}>
      {open && <Content />}
    </div>
  );
}

// As vozes podem chegar depois do carregamento da página.
function useVoices() {
  const [list, setList] = useState(() => rankVoices(speechSupported() ? speechSynthesis.getVoices() : []));
  useEffect(() => {
    if (!speechSupported()) return undefined;
    const update = () => setList(rankVoices(speechSynthesis.getVoices()));
    speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => speechSynthesis.removeEventListener?.('voiceschanged', update);
  }, []);
  return list;
}

function Toggle({ on, label, icon, note, pressed = on, onClick, className = '' }) {
  return (
    <button className={`a11y-toggle${on ? ' a11y-toggle--on' : ''} ${className}`} type="button" aria-pressed={pressed} onClick={onClick}>
      <span><span aria-hidden="true">{icon} </span>{label}</span>{note && <small>{note}</small>}
    </button>
  );
}

function Content() {
  const t = useT();
  const lang = useApp(state => state.lang);
  const settings = useApp(state => state.a11y);
  const theme = useApp(state => state.theme);
  const voice = useVoice();
  const voices = useVoices();
  const current = voices.find(item => item.voiceURI === settings.voice) ?? voices[0] ?? null;
  const status = useRef(null);
  return (
    <>
      <div className="a11y-panel__head">
        <h2 id="a11y-title" tabIndex={-1}>{t('a11y.title')}</h2>
        <CloseButton label={t('a11y.close')} onClick={() => setA11yOpen(false)} />
      </div>

      <section className="a11y-panel__group" aria-labelledby="a11y-lang-title">
        <h3 id="a11y-lang-title">{t('lang.group')}</h3>
        <div className="a11y-voice">
          <label htmlFor="a11y-lang-select">{t('lang.label')}</label>
          <select id="a11y-lang-select" value={lang} aria-describedby="a11y-lang-note" onChange={event => setLang(event.target.value)}>
            {Object.entries(LANGUAGES).map(([code, name]) => <option value={code} lang={code === 'pt' ? 'pt-BR' : code} key={code}>{name}</option>)}
          </select>
        </div>
        <p className="a11y-panel__note" id="a11y-lang-note">{t('lang.note')}</p>
      </section>

      <section className="a11y-panel__group" aria-labelledby="a11y-voice">
        <h3 id="a11y-voice">{t('a11y.voice')}</h3>
        {voice.supported ? (
          <>
            <Toggle on={voice.listening} icon="🎙️" label={t(voice.listening ? 'a11y.mic.on' : 'a11y.mic.off')} note={t(voice.listening ? 'a11y.mic.noteOn' : 'a11y.mic.noteOff')} onClick={voice.listening ? stopListening : startListening} />
            {voice.heard && <p className="a11y-panel__heard">{t('a11y.heard', { text: voice.heard })}</p>}
            <div className="a11y-panel__examples">
              <span>{t('a11y.try')}</span>
              <ul>{VOICE_EXAMPLES.map(item => <li key={item}>“{item}”</li>)}</ul>
            </div>
            <details className="a11y-panel__help"><summary>{t('a11y.more')}</summary><ul>{VOICE_MORE.map(item => <li key={item}>{item}</li>)}</ul></details>
          </>
        ) : <p className="a11y-panel__note">{t('a11y.noVoice')}</p>}
      </section>

      <section className="a11y-panel__group" aria-labelledby="a11y-listen">
        <h3 id="a11y-listen">{t('a11y.listen')}</h3>
        {speechSupported() ? (
          <>
            <div className="a11y-row">
              <button className="secondary-button" type="button" onClick={() => runCommand({ action: 'read' })}><span aria-hidden="true">🔊 </span>{t('a11y.read')}</button>
              <button className="secondary-button" type="button" onClick={() => runCommand({ action: 'stop-speaking' })}>{t('a11y.stop')}</button>
            </div>
            {voices.length > 0 && (
              <>
                <div className="a11y-voice">
                  <label htmlFor="a11y-voice-select">{t('a11y.voiceSelect')}</label>
                  <select id="a11y-voice-select" value={current?.voiceURI} onChange={event => { updateA11y({ voice: event.target.value }); speak('Olá! Esta é a voz escolhida.'); }}>
                    {voices.map(item => <option value={item.voiceURI} key={item.voiceURI}>{item.name.replace(/^Microsoft |^Google /, '')}</option>)}
                  </select>
                  <button className="secondary-button" type="button" onClick={() => speak('Olá! Eu leio para você os guias de viagem do Vacationing.')}>{t('a11y.test')}<span className="sr-only">{t('a11y.testSr')}</span></button>
                </div>
                <p className="a11y-panel__note">As vozes vêm do seu aparelho. As mais naturais: no Edge, as "Natural" (como Francisca); no iPhone, baixe a "Luciana (Aprimorada)" em Ajustes › Acessibilidade › Conteúdo Falado › Vozes.</p>
              </>
            )}
          </>
        ) : <p className="a11y-panel__note">{t('a11y.noSpeech')}</p>}
      </section>

      <section className="a11y-panel__group" aria-labelledby="a11y-view">
        <h3 id="a11y-view">{t('a11y.view')}</h3>
        <div className="a11y-row" role="group" aria-label={t('a11y.textSize')}>
          {TEXT_SIZES.map(size => <button className="a11y-chip" type="button" key={size} aria-pressed={settings.text === size} onClick={() => updateA11y({ text: size })}>{t(`a11y.size.${size}`)}</button>)}
        </div>
        <button className="a11y-toggle a11y-theme" type="button" onClick={toggleTheme}><span>{theme === 'light' ? `🌙 ${t('a11y.theme.dark')}` : `☀️ ${t('a11y.theme.light')}`}</span></button>
        <Toggle on={settings.contrast} icon="◐" label={t('a11y.contrast')} onClick={() => updateA11y({ contrast: !settings.contrast })} />
        <Toggle on={settings.motion || reducedMotion.matches} pressed={settings.motion} icon="⏸" label={t('a11y.motion')} note={!settings.motion && reducedMotion.matches ? t('a11y.motion.system') : ''} onClick={() => updateA11y({ motion: !settings.motion })} />
      </section>

      <section className="a11y-panel__group" aria-labelledby="a11y-keys">
        <h3 id="a11y-keys">{t('a11y.keys')}</h3>
        <Toggle on={settings.shortcuts} icon="⌨" label={t('a11y.shortcuts')} note="/ e ?" onClick={() => updateA11y({ shortcuts: !settings.shortcuts })} />
        <button className="secondary-button" type="button" onClick={() => setHelpOpen(true)}>{t('a11y.allShortcuts')}</button>
      </section>

      <p className="a11y-panel__status" role="status" ref={status}>{voice.feedback}</p>
      <p className="a11y-panel__note">{t('a11y.privacy')}<a href="privacidade.html" target="_blank" rel="noopener">{t('a11y.privacyLink')}<span className="sr-only">{t('a11y.newTab')}</span></a></p>
    </>
  );
}
