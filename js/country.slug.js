// Endereço da página de cada país (paises/<slug>/), usado pelo gerador das
// páginas e pelo botão Compartilhar. "Antígua e Barbuda" → "antigua-e-barbuda".
export function countrySlug(namePt) {
  return String(namePt ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const COUNTRY_PAGES_DIR = 'paises';

/** Caminho relativo à raiz do site: "paises/portugal/". */
export function countryPagePath(country) {
  const slug = countrySlug(country?.namePt);
  return slug ? `${COUNTRY_PAGES_DIR}/${slug}/` : '';
}

export const CITY_PAGES_DIR = 'cidades';
const sameName = (a, b) => countrySlug(a) !== '' && countrySlug(a) === countrySlug(b);

/** Pontos turísticos da própria capital (com foto): só capitais com eles ganham página. */
export function capitalLandmarks(country) {
  return (country?.landmarks ?? []).filter(item => sameName(item.city, country.capital) && /^https:\/\//.test(item.media?.url ?? ''));
}

/** Mínimo de pontos turísticos com foto para uma cidade não capital ganhar página. */
export const MIN_CITY_LANDMARKS = 2;

/** Cidades não capitais com pontos turísticos próprios: [{ name, landmarks }] (só com foto, ao menos `min`). */
export function otherCities(country, min = MIN_CITY_LANDMARKS) {
  const groups = new Map();
  for (const item of country?.landmarks ?? []) {
    if (!item.city || sameName(item.city, country.capital) || !/^https:\/\//.test(item.media?.url ?? '')) continue;
    const key = countrySlug(item.city);
    if (!groups.has(key)) groups.set(key, { name: item.city, landmarks: [] });
    groups.get(key).landmarks.push(item);
  }
  return [...groups.values()].filter(group => group.landmarks.length >= min);
}

/** "cidades/rio-de-janeiro-brasil/" para uma cidade (capital ou não). */
export function cityPagePath(country, cityName) {
  return `${CITY_PAGES_DIR}/${countrySlug(`${cityName} ${country.namePt}`)}/`;
}

/** "cidades/lisboa-portugal/" quando a capital tem página; senão ''. */
export function capitalPagePath(country) {
  if (!country?.capital || !capitalLandmarks(country).length) return '';
  return `${CITY_PAGES_DIR}/${countrySlug(`${country.capital} ${country.namePt}`)}/`;
}
