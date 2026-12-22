// Correções 59-67 (2026-12): busca de cidades (#60) e demais verificações.
import assert from 'node:assert/strict';
import { COUNTRIES, searchPlaces } from '../js/countries.dataset.js';

// #60: a busca principal acha capitais e cidades com pontos turísticos, sem acento e sem maiúsculas.
const santiago = searchPlaces('Santiago');
assert.deepEqual(santiago[0], { key: 'Chile', city: 'Santiago' }, 'Santiago → Chile');
assert.deepEqual(searchPlaces('SANTIAGO')[0], santiago[0], 'maiúsculas não importam');
assert.deepEqual(searchPlaces('sao paulo')[0], { key: 'Brazil', city: 'São Paulo' }, 'sem acento');
assert.deepEqual(searchPlaces('lisb')[0], { key: 'Portugal', city: 'Lisboa' }, 'prefixo');
assert.deepEqual(searchPlaces('Chile')[0], { key: 'Chile', city: null }, 'país continua vindo primeiro');
assert.deepEqual(searchPlaces('zzzzqq'), [], 'sem resultado');
for (const item of searchPlaces('san', 8)) assert.ok(COUNTRIES[item.key], 'resultado aponta para país existente');

// #65: a data da passagem vista sempre aparece, com ano.
import { fareDate, fareSeen } from '../js/fare.date.js';
assert.equal(fareDate('2026-11-13'), '13/11/2026');
assert.equal(fareDate('2026-11-13T10:00:00Z'), '13/11/2026');
assert.equal(fareDate(null), null);
assert.deepEqual(fareSeen('2026-11-13'), { date: '13/11/2026', observed: true });
assert.deepEqual(fareSeen(undefined, new Date(2026, 11, 6)), { date: '06/12/2026', observed: false }, 'sem foundOn: data da consulta');
const { default: fs } = await import('node:fs');
const pagesScript = fs.readFileSync(new URL('./build-country-pages.js', import.meta.url), 'utf8');
assert.ok(!/'recentemente '/.test(pagesScript), 'guia estático nunca mostra "visto recentemente" sem data');

// #67: preposição + artigo corretos para os 196 países.
import { COUNTRY_ARTICLES, inCountry, ofCountry, toCountry } from '../js/country.grammar.js';
import { DICTIONARIES, loadAllLangs } from '../js/i18n/index.js';
await loadAllLangs();
import { t } from '../js/i18n/index.js';
const names = Object.values(COUNTRIES).map(country => country.namePt);
assert.equal(names.length, 196);
for (const name of names) assert.ok(Object.hasOwn(COUNTRY_ARTICLES, name), `sem artigo para ${name}`);
assert.equal(Object.keys(COUNTRY_ARTICLES).length, names.length, 'mapa sem nomes sobrando');
const expectedIn = {
  Chile: 'no Chile', Argentina: 'na Argentina', Portugal: 'em Portugal', 'Estados Unidos': 'nos Estados Unidos', Bahamas: 'nas Bahamas',
  Cuba: 'em Cuba', Brasil: 'no Brasil', França: 'na França', 'Reino Unido': 'no Reino Unido', 'Países Baixos': 'nos Países Baixos',
  Israel: 'em Israel', Angola: 'em Angola', Japão: 'no Japão', México: 'no México', Peru: 'no Peru', Filipinas: 'nas Filipinas',
  'Emirados Árabes Unidos': 'nos Emirados Árabes Unidos', 'Costa Rica': 'na Costa Rica', 'África do Sul': 'na África do Sul', Maldivas: 'nas Maldivas',
  Uruguai: 'no Uruguai', Paraguai: 'no Paraguai', Espanha: 'na Espanha', Itália: 'na Itália', Alemanha: 'na Alemanha', Canadá: 'no Canadá'
};
for (const [name, text] of Object.entries(expectedIn)) assert.equal(inCountry(name), text);
assert.equal(ofCountry('Chile'), 'do Chile');
assert.equal(ofCountry('Estados Unidos'), 'dos Estados Unidos');
assert.equal(ofCountry('Portugal'), 'de Portugal');
assert.equal(toCountry('Argentina'), 'para a Argentina');
assert.equal(toCountry('Cuba'), 'para Cuba');
assert.equal(inCountry('Santiago'), 'em Santiago', 'cidade: sempre "em"');
// Textos da interface: o que o dono reportou.
assert.equal(t('dest.city.q', { name: 'Chile' }, 'pt'), 'Qual cidade no Chile?');
assert.equal(t('dest.city.q', { name: 'Argentina' }, 'pt'), 'Qual cidade na Argentina?');
assert.equal(t('ov.partners.tours', { name: 'Chile' }, 'pt'), 'Passeios no Chile no Klook ↗');
assert.equal(t('partner.tours.in', { place: 'Estados Unidos' }, 'pt'), 'Passeios nos Estados Unidos no Klook');
assert.equal(t('city.guide', { name: 'Chile' }, 'pt'), 'Guia do Chile');
assert.equal(t('city.plan', { name: 'Chile' }, 'pt'), 'Planejar viagem para o Chile');
assert.equal(t('city.plan', { name: 'São Paulo' }, 'pt'), 'Planejar viagem para São Paulo');
assert.equal(t('dest.city.q', { name: 'Chile' }, 'en'), 'Which city in Chile?');
// Nenhum texto em português usa "em/de/para {name}" cru (seria "em Chile").
for (const [key, text] of Object.entries(DICTIONARIES.pt)) {
  assert.ok(!/\b(em|de|para|no|na|do|da) \{(name|place|city)\}/.test(text) || /\{name\} em \{city\}|resumo de \{name\}|Guia de \{name\}: o que ver|imagem de \{name\}/.test(text), `pt.${key}: use {in}/{of}/{to}`);
}

// Páginas geradas: nenhuma forma errada do tipo "em Chile".
const TEMPLATE_WORDS = ['Passeios em', 'Quanto custa uma semana em', 'Quanto custa comer em', 'Quanto custa o transporte em', 'Uma semana em', 'Gastos de 7 dias em',
  'O que fazer em', 'O que ver em', 'Planejar viagem para', 'minha viagem para', 'Quanto custa viajar para', 'Comparar passagens para', 'Visto para', 'roteiro para',
  'Guia de', 'Perto de', 'centro de', 'Onde deixar a mala em'];
export function wrongCountryForms(html) {
  const problems = [];
  for (const [name, article] of Object.entries(COUNTRY_ARTICLES)) {
    if (!article) continue; // sem artigo: "em Portugal" está certo
    for (const phrase of TEMPLATE_WORDS) if (html.includes(`${phrase} ${name}`)) problems.push(`"${phrase} ${name}"`);
  }
  return problems;
}
assert.deepEqual(wrongCountryForms('<h1>Passeios em Chile</h1>'), ['"Passeios em Chile"']);
assert.deepEqual(wrongCountryForms('<h1>Passeios no Chile e em Portugal</h1>'), []);
const generated = ['paises', 'quanto-custa', 'vistos', 'cidades'].flatMap(dir => {
  const root = new URL(`../${dir}/`, import.meta.url);
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { recursive: true }).filter(file => String(file).endsWith('.html')).map(file => [`${dir}/${file}`, fs.readFileSync(new URL(file, root), 'utf8')]);
});
for (const [file, html] of generated) assert.deepEqual(wrongCountryForms(html), [], `${file}: forma errada de preposição+artigo`);

console.log(`Fixes 59-67: busca de cidades, datas de passagem e gramática dos países verificadas (${generated.length} páginas geradas conferidas).`);
