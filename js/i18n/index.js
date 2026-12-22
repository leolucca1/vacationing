// Tradução só da INTERFACE (botões, menus, rótulos). O conteúdo (vistos, preços,
// descrições, páginas geradas) fica em português: é escrito para brasileiros.
// Padrão sempre pt-BR; sem detecção automática do navegador. Chave ausente cai no português.
// Só o português vem com a página; inglês e espanhol baixam quando escolhidos (loadLang).
import { pt } from './pt.js';
import { placeGrammar } from '../country.grammar.js';

export const LANGUAGES = Object.freeze({ pt: 'Português', en: 'English', es: 'Español' });
export const DICTIONARIES = { pt };
const LOADERS = { en: () => import('./en.js').then(module => module.en), es: () => import('./es.js').then(module => module.es) };

/** Baixa o dicionário do idioma (uma vez). Falha de rede: fica em português. */
export async function loadLang(lang) {
  const code = normalizeLang(lang);
  if (!DICTIONARIES[code]) DICTIONARIES[code] = await LOADERS[code]();
  return code;
}

/** Todos os dicionários (validadores). */
export const loadAllLangs = () => Promise.all(Object.keys(LOADERS).map(loadLang)).then(() => DICTIONARIES);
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
