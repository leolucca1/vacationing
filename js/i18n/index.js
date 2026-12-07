// Tradução só da INTERFACE (botões, menus, rótulos). O conteúdo (vistos, preços,
// descrições, páginas geradas) fica em português: é escrito para brasileiros.
// Padrão sempre pt-BR; sem detecção automática do navegador. Chave ausente cai no português.
import { pt } from './pt.js';
import { en } from './en.js';
import { es } from './es.js';
import { placeGrammar } from '../country.grammar.js';

export const LANGUAGES = Object.freeze({ pt: 'Português', en: 'English', es: 'Español' });
export const DICTIONARIES = Object.freeze({ pt, en, es });
export const LANG_STORAGE_KEY = 'traveling.lang';
const HTML_LANG = { pt: 'pt-BR', en: 'en', es: 'es' };

let current = 'pt';

/** Aceita só os códigos conhecidos; qualquer outra coisa vira português. */
export function normalizeLang(value) {
  return typeof value === 'string' && Object.hasOwn(LANGUAGES, value) ? value : 'pt';
}

export function getLang() { return current; }

/** Define o idioma da interface e o atributo lang do <html>. Não grava nada. */
export function applyLang(lang, root = typeof document === 'undefined' ? null : document.documentElement) {
  current = normalizeLang(lang);
  if (root) root.lang = HTML_LANG[current];
  return current;
}

/** t('chave', { n: 3 }): texto no idioma atual; sem a chave, português; sem nada, a própria chave. */
export function t(key, params, lang = current) {
  const text = DICTIONARIES[lang]?.[key] ?? pt[key] ?? key;
  if (!params) return text;
  // #67: {in}/{of}/{to} = preposição + artigo corretos ("no Chile", "do Chile", "para o Chile"),
  // derivados de {name}, {place} ou {city}. Só os textos em português os usam.
  let values = params;
  if (/\{(in|of|to)\}/.test(text)) {
    const base = [params.name, params.place, params.city].find(value => typeof value === 'string' && value);
    if (base) values = { ...placeGrammar(base), ...params };
  }
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
}
