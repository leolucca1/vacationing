// Aba "Visão geral" do guia do país.
import { useEffect, useRef, useState } from 'react';
import { getCountryMedia } from '../../js/media.service.js';
import { brasiliaTimezoneNote } from '../../js/timezone.br.js';
import { localPerBrl } from '../../js/fx.service.js';
import { loadCities, searchCities, topCities } from '../../js/geo/cities.js';
import { summaryFor } from '../../js/summaries.js';
import { fareSeen } from '../../js/fare.date.js';
import { PARTNERS, klookUrl, tagPartnerUrl } from '../../js/planner/partners.js';
import { cheapestFlight } from '../../js/api/prices.client.js';
import { useApp, useExternal } from '../state/store.js';
import { savedStore } from '../state/services.js';
import { selectCity } from '../state/actions.js';
import { announce } from '../state/focus.js';
import { ExternalLink, Provenance, SaveButton, Summary } from '../components/ui.jsx';
import { PartnerNote } from '../components/PartnerNote.jsx';
import { useAsync, useSummaries } from '../hooks/useAsync.js';
import { Regions } from './Regions.jsx';
import { t, useT } from '../state/i18n.js';
import { locale, monthName } from '../planner/labels.js';

const monthLabel = index => { const name = monthName(index); return name[0].toUpperCase() + name.slice(1); };
const season = score => t(`ov.season.${[0, 1, 2].includes(score) ? score : 1}`);

export function Overview({ countryKey, country }) {
  useT();
  const summaries = useSummaries();
  return (
    <>
      <div id="country-intro">{summaries && <Summary entry={summaryFor('countries', country.alpha2)} className="country-intro" />}</div>
      <Media countryKey={countryKey} country={country} />
      <Basics country={country} />
      <Regions countryKey={countryKey} country={country} />
      <Cities country={country} />
      <CurrencyConverter country={country} />
      <Season country={country} />
      <Partners country={country} />
    </>
  );
}

// ---------- Lugares em destaque ----------

function Media({ countryKey, country }) {
  useT();
  const summaries = useSummaries();
  const { value: media } = useAsync(() => getCountryMedia(countryKey, country), [countryKey]);
  if (!media) return <div className="media-strip" id="country-media"><div className="media-empty">{t('ov.media.loading')}</div></div>;
  if (!media.length) return <div className="media-strip" id="country-media"><div className="media-empty">{t('ov.media.none')}</div></div>;
  return (
    <div className="media-strip" id="country-media" role="group" aria-label={t('ov.media.aria')}>
      {media.map((item, index) => <Landmark countryKey={countryKey} country={country} item={item} primary={index === 0} summary={summaries ? summaryFor('landmarks', item.wikidataId) : null} key={item.url} />)}
    </div>
  );
}

function Landmark({ countryKey, country, item, primary, summary }) {
  useT();
  const [state, setState] = useState('loading');
  const id = `place:${item.wikidataId}`;
  const saved = useExternal(savedStore, () => savedStore.has(id));
  const toggle = () => {
    const now = savedStore.toggle({
      id, type: 'place', countryKey, name: item.name, context: `${item.city} · ${country.namePt}`, placeId: item.wikidataId,
      ...(Array.isArray(item.coordinates) ? { lat: item.coordinates[0], lng: item.coordinates[1] } : {}),
      ...(item.url ? { image: item.url } : {})
    });
    announce(t(now ? 'ov.place.saved' : 'ov.place.removed', { name: item.name }));
  };
  return (
    <figure className={`media-card${primary ? ' media-card--primary' : ''}${state === 'loaded' ? ' media-card--loaded' : state === 'failed' ? ' media-card--failed' : ''}`} aria-busy={state === 'loading'}>
      <div className="media-card__visual">
        {state !== 'failed' && <img className="media-card__image" src={item.url} loading={primary ? 'eager' : 'lazy'} alt={t('ov.photo.alt', { name: item.name, city: item.city })} decoding="async" onLoad={() => setState('loaded')} onError={() => setState('failed')} />}
      </div>
      <figcaption className="media-card__city">
        <span className="media-card__title"><strong>{item.name}</strong>{item.wikidataId && <SaveButton className="save-toggle save-toggle--small" saved={saved} name={item.name} onToggle={toggle} />}</span>
        <span>{item.city}</span>
        <Summary entry={summary} className="media-card__about" />
        <ExternalLink href={item.sourcePage}>{t('ov.photo.credit', { author: item.author, license: item.license })}<span className="sr-only">{t('ov.photo.sr', { name: item.name })}</span></ExternalLink>
      </figcaption>
    </figure>
  );
}

// ---------- Dados básicos ----------

function Basics({ country }) {
  useT();
  // Só dados que ajudam a decidir a viagem; o fuso, com nota, ocupa a linha toda.
  const cards = [
    ['capital', t('ov.capital'), country.capital || '—'],
    ['currency', t('ov.currency'), country.currency || '—'],
    ['lang', t('ov.language'), country.lang || '—'],
    ['voltage', t('ov.voltage'), country.voltage || t('ov.confirm')],
    ['tz', t('ov.timezone'), country.timezoneLabel || '—', brasiliaTimezoneNote(country)]
  ];
  return (
    <dl className="info-grid" id="country-basics">
      {cards.map(([id, label, value, note]) => (
        <div className={`info-card${id === 'tz' ? ' info-card--wide' : ''}`} key={id}>
          <dt className="info-card__label">{label}</dt>
          <dd className="info-card__value">{value}</dd>
          {note && <dd className="info-card__note">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

// ---------- Cidades (a alternativa em lista às cidades do globo) ----------

function Cities({ country }) {
  useT();
  const [query, setQuery] = useState('');
  const { value: cities, error } = useAsync(() => loadCities(country.alpha2), [country.alpha2]);
  if (error || !cities?.length) return null;
  const list = query.trim().length >= 2 ? searchCities(cities, query, 12) : topCities(cities, 8);
  return (
    <section className="content-section geo-nav" id="country-cities" aria-labelledby="country-cities-title">
      <h3 className="section-heading" id="country-cities-title">{t('ov.cities.title')}</h3>
      <label className="sr-only" htmlFor="country-city-search">{t('ov.cities.search', { name: country.namePt })}</label>
      <input className="form-field__control" id="country-city-search" type="search" placeholder={t('dest.city.search.ph')} autoComplete="off" spellCheck={false} value={query} onChange={event => setQuery(event.target.value)} />
      <p className="sr-only" role="status">{query.trim().length >= 2 ? t('ov.cities.found', { n: list.length }) : ''}</p>
      <div className="geo-nav__chips">
        {list.map(city => (
          <button className="geo-nav__chip" type="button" key={city.id} onClick={() => selectCity(city, { fly: true })}>{city.name}{city.rank === 0 && <span>{t('ov.capital')}</span>}</button>
        ))}
      </div>
      {!list.length && <p className="geo-nav__note">{t('ov.cities.none')}</p>}
    </section>
  );
}

// ---------- Conversor ----------

function formatAmount(amount, code, symbol) {
  const value = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: code || 'USD', maximumFractionDigits: value >= 100 ? 0 : 2 }).format(value);
  } catch {
    return `${symbol || ''} ${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`.trim();
  }
}

function parseAmount(value) {
  const source = String(value ?? '').trim();
  const amount = Number(source.includes(',') && source.includes('.') ? source.replace(/\./g, '').replace(',', '.') : source.replace(',', '.'));
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
}

function CurrencyConverter({ country }) {
  useT();
  const [amount, setAmount] = useState('100');
  const snapshot = useApp(state => state.fxSnapshot);
  const converter = country.currencyConverter;
  // Preferência: boletim de fechamento do BCB; a taxa editorial do dataset só
  // aparece se o boletim ainda não carregou ou não tem a moeda.
  const official = localPerBrl(snapshot, converter?.targetCode);
  if (!converter || !(official || Number.isFinite(converter.brlExchangeRate))) return null;
  const rate = official ?? converter.brlExchangeRate;
  const { targetCode: code, targetSymbol: symbol } = converter;
  const source = official
    ? { label: t('ov.conv.close'), date: snapshot.date, detail: t('ov.conv.closedetail'), source: snapshot.sourceUrl }
    : { label: t('ov.conv.ref'), date: converter.rateAsOf, detail: t('ov.conv.refdetail'), source: converter.source };
  return (
    <div id="currency-converter">
      <section className="currency-converter-card" aria-labelledby="currency-title">
        <header className="currency-converter-card__header">
          <div>
            <h3 className="currency-converter-card__title" id="currency-title">{t('ov.conv.title')}</h3>
            <p className="currency-converter-card__rate">1 BRL = {formatAmount(rate, code, symbol)}</p>
          </div>
          <span className="currency-converter-card__badge">BRL ↔ {code || t('ov.conv.local')}</span>
        </header>
        <div className="currency-converter-card__fields">
          <label className="currency-converter-card__field" htmlFor="currency-input">
            <span>{t('ov.conv.amount')}</span>
            <input className="currency-converter-card__input" id="currency-input" type="text" inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} />
          </label>
          <span className="currency-converter-card__arrow" aria-hidden="true">→</span>
          <div className="currency-converter-card__field">
            <span>{t('ov.conv.estimate')}</span>
            <output className="currency-converter-card__output" htmlFor="currency-input">{formatAmount(parseAmount(amount) * rate, code, symbol)}</output>
          </div>
        </div>
        <Provenance kind="verified" sourceText={t('ov.conv.source')} className="currency-converter-card__note" {...source} />
      </section>
    </div>
  );
}

// ---------- Melhor época ----------

function Season({ country }) {
  useT();
  const values = country.months?.length === 12 ? country.months : Array(12).fill(1);
  return (
    <section className="content-section" aria-labelledby="season-title">
      <h3 className="section-heading" id="season-title">{t('ov.season.title')}</h3>
      <ul className="month-chart" id="month-chart">
        {values.map((score, index) => (
          <li className="month-chart__month" key={index} title={`${monthLabel(index)}: ${season(score)}`}>
            <div className={`month-chart__bar${score === 2 ? ' month-chart__bar--great' : score === 1 ? ' month-chart__bar--good' : ''}`} aria-hidden="true" />
            <span aria-hidden="true">{monthLabel(index)[0]}</span>
            <span className="sr-only">{monthLabel(index)}: {season(score)}</span>
          </li>
        ))}
      </ul>
      <p className="body-copy" id="best-time-copy">{country.bestTime || t('ov.season.default')}</p>
    </section>
  );
}

// ---------- Parceiros ----------

/** Próximo mês, no formato AAAA-MM. */
export function nextMonth(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

export const wholeReais = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);

/** Passagem São Paulo → país vista recentemente, ida e volta no próximo mês. */
export function recentFare(country) {
  if (!country.airport || country.airport === 'GRU') return Promise.resolve(null);
  return cheapestFlight({ origin: 'GRU', destination: country.airport, departure: nextMonth(), return: nextMonth() });
}

function Partners({ country }) {
  useT();
  const { value: offer } = useAsync(() => recentFare(country), [country.key]);
  const root = useRef(null);
  const seen = fareSeen(offer?.foundOn);
  return (
    <section className="content-section country-partners" id="country-partners" aria-labelledby="partners-title" ref={root}>
      <h3 className="section-heading" id="partners-title">{t('ov.partners.title')}</h3>
      {offer && (
        <p className="partner-price">
          {t('ov.partners.price', { name: country.namePt, price: wholeReais(Number(offer.price.amount)), month: new Intl.DateTimeFormat(locale(), { month: 'long' }).format(new Date(offer.departureAt ?? Date.now())) }).split(/<\/?b>/).map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part))}{' '}
          <Provenance kind="cached" tag="span" detail={t(seen.observed ? 'ov.partners.seen.on' : 'fare.queried.others', { date: seen.date })} />{' '}
          <ExternalLink href={tagPartnerUrl(offer.url, 'globo_pais_preco')} sponsored>{t('ov.partners.seeaviasales')}</ExternalLink>
        </p>
      )}
      <div className="partner-links">
        <ExternalLink className="partner-link" href={tagPartnerUrl(PARTNERS.aviasales.home, 'globo_pais')} sponsored>{t('ov.partners.compare')}</ExternalLink>
        <ExternalLink className="partner-link" href={klookUrl(country.namePt)} sponsored>{t('ov.partners.tours', { name: country.namePt })}</ExternalLink>
        <ExternalLink className="partner-link" href={tagPartnerUrl(PARTNERS.yesim.home, 'globo_pais')} sponsored>{t('ov.partners.esim')}</ExternalLink>
      </div>
      <PartnerNote />
    </section>
  );
}
