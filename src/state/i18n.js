// Tradução na interface: useT() redesenha o componente quando o idioma muda.
import { t } from '../../js/i18n/index.js';
import { useApp } from './store.js';

export function useT() {
  useApp(state => state.lang);
  return t;
}

export { t };
