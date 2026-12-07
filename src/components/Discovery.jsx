// Descobrir: preferências no topo, em botões, e a lista de destinos que combinam
// se atualiza a cada toque. Escolher um destino destaca o país no globo.
import { useEffect, useMemo, useState } from 'react';
import { COUNTRIES } from '../../js/countries.dataset.js';
import { BUDGETS, CLIMATES, DISCOVERY_MONTHS, INTERESTS, TRIP_REFERENCE } from '../../js/destination.profiles.js';
import { formatTripRange, noMatchAdvice, rankDestinations, rankWithoutInterests } from '../../js/destination.discovery.js';
import { haversineKm } from '../../js/geospatial.js';
import { loadCities, topCities } from '../../js/geo/cities.js';
import { app } from '../state/store.js';
import { airports, globe } from '../state/services.js';
import { closeDiscovery, highlightCountry, planTrip, selectCountry } from '../state/actions.js';
import { openRoute } from '../state/route.js';
import { useAsync } from '../hooks/useAsync.js';
import { t, useT } from '../state/i18n.js';
import { CloseButton, Flag, Provenance } from './ui.jsx';

const MAX_RESULTS = 12;
const MAX_INTERESTS = 2;
const season = value => t(`disc.season.${value}`);
const monthName = index => t(`month.short.${index}`);
const budgetShort = id => t(`disc.budget.${id}`);
const budgetOptions = () => BUDGETS.filter(band => band.id !== 'above').map(band => [band.id, budgetShort(band.id)]);
const plain = value => String(value ?? '').replace(/^[^\p{L}\d]+/u, '').trim();

export default function Discovery({ open }) {
  useT();
  const [prefs, setPrefs] = useState({ interests: [], climate: 'any', budget: 'any', month: new Date().getMonth(), visaFree: false });
  const [selected, setSelected] = useState(null);
  const [city, setCity] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const matches = useMemo(
    () => (prefs.interests.length ? rankDestinations(COUNTRIES, prefs) : rankWithoutInterests(COUNTRIES, prefs)).slice(0, MAX_RESULTS),
    [prefs]
  );
  const current = matches.find(match => match.profile.id === selected) ?? null;

  // Reabrir o painel destaca de novo o destino que estava escolhido.
  useEffect(() => { if (open && current) highlightCountry(current.countryKey); }, [open]);

  const change = patch => setPrefs(value => ({ ...value, ...patch }));
  const toggleInterest = id => change({ interests: prefs.interests.includes(id) ? prefs.interests.filter(item => item !== id) : [...prefs.interests, id].slice(0, MAX_INTERESTS) });

  const select = match => {
    setCity(null);
    if (match.profile.id === selected) return setSelected(null);
    setSelected(match.profile.id);
    highlightCountry(match.countryKey);
    requestAnimationFrame(() => document.querySelector('.discovery-card--open')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    return undefined;
  };

  const surprise = () => {
    const options = matches.filter(match => match.profile.id !== selected);
    const match = options[Math.floor(Math.random() * options.length)] ?? matches[0];
    if (!match) return;
    select(match);
    requestAnimationFrame(() => document.querySelector(`[data-pick="${CSS.escape(match.profile.id)}"]`)?.focus({ preventScroll: true }));
  };

  const month = monthName(prefs.month);
  const summary = [
    prefs.interests.length ? prefs.interests.map(id => plain(t(`disc.interest.${id}`))).join(' + ') : t('disc.any'),
    month,
    prefs.climate !== 'any' ? plain(t(`disc.climate.${prefs.climate}`)) : null,
    prefs.budget !== 'any' ? budgetShort(prefs.budget) : null,
    prefs.visaFree ? t('disc.visafree') : null
  ].filter(Boolean).join(' · ');
  const count = t(matches.length === 1 ? 'disc.count.one' : 'disc.count.many', { n: matches.length, month });

  return (
    <>
      <div className="discovery-header">
        <div><span className="eyebrow">{t('disc.eyebrow')}</span><h2 id="discovery-title" tabIndex={-1}>{t('disc.title')}</h2></div>
        <CloseButton label={t('disc.close')} onClick={() => closeDiscovery({ restore: true })} />
      </div>

      <button type="button" className="discovery-filters-toggle" aria-expanded={filtersOpen} aria-controls="discovery-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
        <span><small>{t('disc.filters')}</small>{summary}</span>
        <strong>{t(filtersOpen ? 'disc.filters.close' : 'disc.filters.edit')}</strong>
      </button>
      <div className={`discovery-filters${filtersOpen ? '' : ' discovery-filters--collapsed'}`} id="discovery-filters">
        <Filter label={t('disc.f.interests')} hint={t('disc.f.upto', { n: MAX_INTERESTS })} name={t('disc.f.interests.name')} entries={Object.keys(INTERESTS).map(id => [id, t(`disc.interest.${id}`)])} isOn={id => prefs.interests.includes(id)} onPick={toggleInterest}
          isDisabled={id => prefs.interests.length >= MAX_INTERESTS && !prefs.interests.includes(id)} />
        <Filter label={t('disc.f.when')} name={t('disc.f.month')} className="discovery-chips--months" entries={DISCOVERY_MONTHS.map((label, index) => [index, monthName(index)])} isOn={index => prefs.month === index} onPick={index => change({ month: index })} />
        <Filter label={t('disc.f.climate')} name={t('disc.f.climate')} entries={Object.keys(CLIMATES).map(id => [id, t(`disc.climate.${id}`)])} isOn={id => prefs.climate === id} onPick={id => change({ climate: id })} />
        <Filter label={t('disc.f.budget')} hint={t('disc.f.budget.hint2')} name={t('disc.f.budget')} entries={budgetOptions()} isOn={id => prefs.budget === id} onPick={id => change({ budget: id })} />
        <button type="button" className="discovery-chip discovery-chip--toggle" aria-pressed={prefs.visaFree} onClick={() => change({ visaFree: !prefs.visaFree })}><span aria-hidden="true">🛂 </span>{t('disc.f.visafree')}</button>
      </div>

      {/* Só a contagem é anunciada; a lista inteira seria lida a cada filtro. */}
      <p className="sr-only" role="status">{matches.length ? count : t('disc.none')}</p>
      <section className="discovery-results" aria-label={t('disc.results.aria')}>
        {!matches.length ? (
          <div className="discovery-empty">
            <strong>{t('disc.none')}</strong>
            <p>{noMatchAdvice(COUNTRIES, { ...prefs, interests: prefs.interests.length ? prefs.interests : ['cultura'] })}</p>
          </div>
        ) : (
          <>
            <div className="discovery-results__head">
              <strong>{count}</strong>
              <button type="button" className="discovery-text-button" onClick={surprise}><span aria-hidden="true">🎲 </span>{t('disc.surprise')}</button>
            </div>
            {!matches.some(match => match.tier === 'strong') && <small>{t('disc.nostrong')}</small>}
            <ul className="discovery-list">
              {matches.map(match => (
                <Card key={match.profile.id} match={match} month={prefs.month} budget={prefs.budget} open={match.profile.id === selected} onToggle={() => select(match)} city={city} onCity={setCity} />
              ))}
            </ul>
            <Provenance kind="estimate" detail={t('disc.estimate.detail')} />
            <details className="discovery-about"><summary>{t('disc.pricewhat')}</summary><p>{TRIP_REFERENCE}</p></details>
          </>
        )}
      </section>
    </>
  );
}

function Filter({ label, hint, name, className = '', entries, isOn, onPick, isDisabled = () => false }) {
  return (
    <div className="discovery-filter">
      <span className="discovery-filter__label">{label} {hint && <small>{hint}</small>}</span>
      <div className={`discovery-chips ${className}`} role="group" aria-label={hint ? `${name} (${hint})` : name}>
        {entries.map(([value, text]) => <button type="button" className="discovery-chip" key={value} aria-pressed={isOn(value)} disabled={isDisabled(value)} onClick={() => onPick(value)}>{text}</button>)}
      </div>
    </div>
  );
}

function Card({ match, month, budget, open, onToggle, city, onCity }) {
  useT();
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const { country, countryKey, profile } = match;
  const detailId = `discovery-${profile.id}`;

  const showRoute = async event => {
    const button = event.currentTarget;
    setBusy(true);
    setFeedback(t('disc.route.preparing'));
    try {
      const opened = await openRoute({
        countryKey, airportCode: profile.airport, focusBack: button,
        isCurrent: () => app.get().discoveryOpen && app.get().countryKey === countryKey
      });
      setFeedback(opened ? '' : t('disc.route.unavailable'));
    } catch {
      setFeedback(t('disc.route.airportfail'));
    } finally {
      setBusy(false);
    }
  };

  const plan = () => {
    const ceiling = BUDGETS.find(band => band.id === budget)?.ceiling ?? Infinity;
    planTrip(countryKey, { profileId: profile.id, city, budgetBRL: Number.isFinite(ceiling) ? ceiling : null });
  };

  return (
    <li className={`discovery-card ${open ? 'discovery-card--open' : ''}`}>
      <button type="button" className="discovery-card__head" data-pick={profile.id} aria-expanded={open} aria-controls={detailId} onClick={onToggle}>
        <Flag country={country} className="discovery-card__flag" />
        <span className="discovery-card__body"><strong>{country.namePt}</strong><small>{profile.region}</small></span>
        <span className="discovery-card__side">
          <span className={`discovery-badge discovery-badge--${match.tier}`}>{t(match.tier === 'strong' ? 'disc.tier.strong' : 'disc.tier.good')}</span>
          <strong>{formatTripRange(match.range)}</strong>
        </span>
      </button>
      <div id={detailId} hidden={!open} className="discovery-card__detail">
        {open && (
          <>
            <div className="discovery-card__season">
              <span className="discovery-season" role="img" aria-label={t('disc.season.aria', { list: profile.seasonSuitability.map((value, index) => `${monthName(index)} ${season(value).toLowerCase()}`).join(', ') })}>
                {profile.seasonSuitability.map((value, index) => <i className={`discovery-season__m discovery-season__m--${value}${index === month ? ' discovery-season__m--now' : ''}`} key={DISCOVERY_MONTHS[index]} title={`${monthName(index)}: ${season(value)}`} />)}
              </span>
              <small>{t('disc.season.in', { season: season(profile.seasonSuitability[month]), month: monthName(month) })}</small>
            </div>
            <ul className="discovery-reasons">{match.reasons.slice(0, 2).map(reason => <li key={reason}>{reason}</li>)}</ul>
            <p className="discovery-note">{profile.note}</p>
            <RegionCities match={match} city={city} onCity={onCity} />
            <div className="discovery-result-actions">
              <button className="primary-button" type="button" disabled={busy} onClick={() => selectCountry(countryKey, { focus: true })}>{t('disc.explore', { name: country.namePt })}</button>
              <button className="secondary-button" type="button" disabled={busy} onClick={showRoute}><span aria-hidden="true">✈ </span>{t('disc.viewroute')}</button>
              <button className="secondary-button" type="button" disabled={busy} onClick={plan}><span aria-hidden="true">＋ </span>{city ? t('disc.plan.city', { name: city.name }) : t('disc.plan')}</button>
            </div>
            <p className="discovery-feedback" role="status">{feedback}</p>
          </>
        )}
      </div>
    </li>
  );
}

// Cidades da região do roteiro: até 250 km do aeroporto de entrada, maiores
// primeiro; sem aeroporto conhecido, as maiores do país.
async function regionCities({ country, profile }) {
  const [cities, airport] = await Promise.all([loadCities(country.alpha2), airports.resolve(profile.airport).catch(() => null)]);
  const near = airport ? cities
    .map(city => ({ city, km: haversineKm(airport.lat, airport.lng, city.lat, city.lng) }))
    .filter(item => item.km <= 250)
    .sort((a, b) => b.city.population - a.city.population)
    .map(item => item.city) : [];
  return (near.length >= 3 ? near : topCities(cities, 8)).slice(0, 8);
}

function RegionCities({ match, city, onCity }) {
  useT();
  const { value: cities, error } = useAsync(() => regionCities(match), [match.profile.id]);
  if (error) return null;
  if (!cities) return <div className="discovery-cities"><small>{t('disc.cities.loading')}</small></div>;
  if (!cities.length) return null;
  const pick = item => {
    if (item.id === city?.id) {
      onCity(null);
      highlightCountry(match.countryKey);
    } else {
      onCity(item);
      globe.map?.selectCity(item);
    }
  };
  return (
    <div className="discovery-cities">
      <span className="discovery-filter__label">{t('disc.cities')}</span>
      <div className="discovery-chips" role="group" aria-label={t('disc.cities')}>
        {cities.map(item => <button type="button" className="discovery-chip" key={item.id} aria-pressed={item.id === city?.id} onClick={() => pick(item)}>{item.name}</button>)}
      </div>
    </div>
  );
}
