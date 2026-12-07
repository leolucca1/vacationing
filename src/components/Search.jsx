// Busca de países do cabeçalho.
import { useEffect, useRef, useState } from 'react';
import { CONTINENT_LABELS, COUNTRIES, searchPlaces } from '../../js/countries.dataset.js';
import { app, useApp } from '../state/store.js';
import { selectCity, selectCountry } from '../state/actions.js';
import { loadCities } from '../../js/geo/cities.js';
import { normalize } from '../../js/accessibility.js';
import { Icon } from './ui.jsx';
import { Combobox } from './Combobox.jsx';
import { useT } from '../state/i18n.js';

export function Search() {
  const t = useT();
  const [query, setQuery] = useState('');
  const root = useRef(null);
  const open = useApp(state => state.searchOpen);
  const shortcuts = useApp(state => state.a11y.shortcuts);
  const matches = query.trim().length >= 2 ? searchPlaces(query, 8).map(item => ({ countryKey: item.key, city: item.city, key: `${item.key}|${item.city ?? ''}` })) : [];

  // Celular: a busca fica recolhida num ícone e abre sobre o cabeçalho.
  useEffect(() => { document.body.classList.toggle('search-open', open); }, [open]);

  const collapse = () => app.set({ searchOpen: false });

  const pick = ({ countryKey, city }) => {
    setQuery('');
    collapse();
    // Quem busca vai direto para o guia: o foco acompanha.
    selectCountry(countryKey, { focus: true });
    // Cidade: abre o cartão da cidade quando ela existe na base de cidades; senão fica o guia do país.
    if (!city) return;
    const wanted = normalize(city);
    loadCities(COUNTRIES[countryKey].alpha2).then(cities => {
      const found = cities.find(item => normalize(item.name) === wanted);
      if (found && app.get().countryKey === countryKey) selectCity(found, { fly: true });
    }).catch(() => {});
  };

  return (
    <div className="search" id="country-search" role="search" ref={root}
      onBlur={() => setTimeout(() => { if (!root.current?.contains(document.activeElement)) collapse(); }, 120)}>
      <label className="sr-only" htmlFor="country-search-input">{t('search.label')}</label>
      <Icon name="search" className="search__icon" />
      <Combobox
        id="country-search-input"
        query={query}
        onQuery={setQuery}
        options={matches}
        onPick={pick}
        listLabel={t('search.list')}
        emptyText={t('search.empty')}
        inputClassName="search__input"
        listClassName="search__results"
        openClassName="search__results--open"
        optionClassName="search__option"
        inputProps={{ placeholder: t('search.placeholder'), 'aria-keyshortcuts': shortcuts ? '/ Control+K' : 'Control+K' }}
        onEscape={() => {
          if (!query && !app.get().searchOpen) return false;
          setQuery('');
          collapse();
          return true;
        }}
        renderOption={({ countryKey, city }) => {
          const country = COUNTRIES[countryKey];
          return (
            <>
              <span className="search__option-flag" aria-hidden="true">{country.flag}</span>
              <span>{city ? `${city} — ${country.namePt}` : country.namePt}</span>
              <span className="search__option-region">{CONTINENT_LABELS[country.continent] || country.region}</span>
            </>
          );
        }}
      >
        <kbd className="search__kbd" aria-hidden="true">/</kbd>
      </Combobox>
    </div>
  );
}
