// Milhas: conversor (pontos → milhas → reais e "vale a pena?"), cartões e salas
// VIP. Tudo calcula enquanto a pessoa digita ou toca; nada é enviado para fora.
import { useEffect, useState } from 'react';
import { AIRPORT_GUIDES, CARD_OFFERS, LOUNGE_TYPES, MILES_TABS } from '../../js/miles.data.js';
import { cardFieldSource, isDivergent, cardMatches, convertPoints, filterLoungesByTerminal, findVerifiedLounges, impliedMilheiro, loungeNetworks, parseBrazilianNumber, milesPurchaseReference, rankAirportMatches, verifiedRecord } from '../../js/miles.tools.js';
import { app, useApp } from '../state/store.js';
import { airports } from '../state/services.js';
import { ExternalLink, Indicator, Provenance, tabKeys } from './ui.jsx';
import { t, useT } from '../state/i18n.js';

const money = (value, cents = false) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).format(value);
const number = value => Math.round(value).toLocaleString('pt-BR');
const decimal = value => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const RATIO_PRESETS = [1, 2, 3];
const BONUS_PRESETS = [0, 30, 50, 80, 100];
const priorities = () => ['points', 'lounges', 'international', 'nofee'].map(id => [id, t(`miles.prio.${id}`)]);
const KEYS = MILES_TABS.map(tab => tab.key);

// Converte "80.000", "80000" ou "80 mil" em número inteiro positivo; null se inválido.
function readWhole(value) {
  const raw = String(value ?? '').trim().toLowerCase().replace(/\s*mil$/, '000').replace(/\s/g, '');
  if (!raw) return null;
  const parsed = parseBrazilianNumber(raw, { whole: true }) ?? parseBrazilianNumber(raw);
  return parsed !== null && parsed > 0 ? Math.round(parsed) : null;
}

export default function MilesHub() {
  useT();
  const [tab, setTab] = useState(KEYS[0]);
  const request = useApp(state => state.milesRequest);

  // A rota no globo pede as salas de um aeroporto.
  useEffect(() => { if (request) setTab('lounges'); }, [request]);

  const select = key => {
    setTab(key);
    document.getElementById('miles-hub')?.scrollTo({ top: 0, behavior: 'auto' });
  };
  const panels = { convert: <Converter />, cards: <Cards />, lounges: <Lounges active={tab === 'lounges'} /> };

  return (
    <>
      <div className="miles-tabs has-indicator" id="miles-tabs" role="tablist" aria-label={t('miles.tabs.aria')} onKeyDown={tabKeys(KEYS, tab, select)}>
        <Indicator active=".miles-tab--active" mode="underline" dependency={tab} />
        {MILES_TABS.map(item => (
          <button className={`miles-tab${item.key === tab ? ' miles-tab--active' : ''}`} key={item.key} id={`miles-tab-${item.key}`} type="button" role="tab" aria-controls={`miles-panel-${item.key}`}
            aria-selected={item.key === tab} tabIndex={item.key === tab ? 0 : -1} onClick={() => select(item.key)}>{t(`miles.tab.${item.key}`)}</button>
        ))}
      </div>
      <div className="miles-hub__content" id="miles-content">
        {MILES_TABS.map(item => (
          <section className="miles-panel" key={item.key} id={`miles-panel-${item.key}`} role="tabpanel" aria-labelledby={`miles-tab-${item.key}`} tabIndex={0} hidden={item.key !== tab}>{panels[item.key]}</section>
        ))}
      </div>
    </>
  );
}

function Chips({ label, entries, value, onPick }) {
  return (
    <div className="miles-chips" role="group" aria-label={label}>
      {entries.map(([id, text]) => <button type="button" className="miles-chip" key={id} aria-pressed={id === value} onClick={() => onPick(id)}>{text}</button>)}
    </div>
  );
}

function Trust({ item }) {
  useT();
  return verifiedRecord(item)
    ? <Provenance kind="verified" tag="span" className="miles-trust" date={item.verifiedAt} dateLabel={t('prov.on')} source={item.officialSource} sourceText={t('miles.official')} />
    : <Provenance kind="unverified" tag="span" className="miles-trust" detail={t('miles.unverified')} />;
}

// ---------- Conversor ----------

function Converter() {
  useT();
  const [amountText, setAmountText] = useState('');
  const [ratioText, setRatioText] = useState('1');
  const [bonusText, setBonusText] = useState('0');
  const result = amountText.trim() ? convertPoints({ points: readWhole(amountText), ratio: ratioText, bonus: bonusText }) : null;

  return (
    <>
      <div className="miles-block">
        <h3 className="miles-block__title">{t('miles.conv.title')}</h3>
        <p className="miles-block__lead">{t('miles.conv.lead')}</p>
        <label className="miles-field-label" htmlFor="miles-amount">{t('miles.amount')}</label>
        <input className="miles-search miles-amount" id="miles-amount" inputMode="numeric" autoComplete="off" placeholder={t('miles.amount.ph')} value={amountText} onChange={event => setAmountText(event.target.value)} />
        <span className="miles-field-label">{t('miles.ratio')}</span>
        <Chips label={t('miles.ratio.aria')} entries={RATIO_PRESETS.map(value => [String(value), `${value} : 1`])} value={ratioText.trim()} onPick={setRatioText} />
        <label className="miles-field-label" htmlFor="miles-ratio">{t('miles.ratio.custom')}</label>
        <input className="miles-search" id="miles-ratio" inputMode="decimal" autoComplete="off" placeholder={t('miles.ratio.ph')} value={ratioText} onChange={event => setRatioText(event.target.value)} />
        <span className="miles-field-label">{t('miles.bonus')}</span>
        <Chips label={t('miles.bonus')} entries={BONUS_PRESETS.map(value => [String(value), value ? `+${value}%` : t('miles.nobonus')])} value={bonusText.trim() === '' ? '0' : bonusText.trim()} onPick={setBonusText} />
        <label className="miles-field-label" htmlFor="miles-bonus">{t('miles.bonus.custom')}</label>
        <input className="miles-search" id="miles-bonus" inputMode="decimal" autoComplete="off" placeholder={t('miles.bonus.ph')} value={bonusText} onChange={event => setBonusText(event.target.value)} />
        <p className="miles-footnote">{t('miles.conv.chipsnote')}</p>
        <p className="miles-footnote">{t('miles.conv.formula')}</p>
        <div className="miles-convert-result" id="miles-convert-result" aria-live="polite">
          {!result ? <p className="miles-empty">{t('miles.enter')}</p>
            : result.error ? <p className="miles-error">{t(result.error === 'range' ? 'miles.range' : 'miles.invalid')}</p> : (
              <>
                <p className="miles-convert-result__from">{t('miles.conv.calc', { points: number(result.points), ratio: decimal(result.ratio), bonus: decimal(result.bonus) })}</p>
                <strong className="miles-convert-result__big">{t('miles.result', { n: number(result.miles) })}</strong>
                <Provenance kind="calculated" detail={t('miles.conv.calcdetail')} />
              </>
            )}
        </div>
      </div>
      <Worth />
      <p className="miles-footnote">{t('miles.conv.foot')}</p>
    </>
  );
}

// Referência de compra de milhas: só aparece com fonte pública e data. Hoje não
// há fonte pública verificada no projeto, então fica null e nada é mostrado.
const PURCHASE_REFERENCE = milesPurchaseReference(null);

function Worth() {
  useT();
  const [cashText, setCash] = useState('');
  const [milesText, setMiles] = useState('');
  const [feesText, setFees] = useState('');
  const result = cashText.trim() && milesText.trim() ? impliedMilheiro({ cashFare: cashText, miles: milesText, fees: feesText }) : null;

  return (
    <div className="miles-block">
      <h3 className="miles-block__title">{t('miles.worth.title')}</h3>
      <p className="miles-block__lead">{t('miles.worth.lead')}</p>
      <div className="miles-worth-grid">
        <label className="miles-field-label" htmlFor="miles-worth-miles">{t('miles.worth.miles')}<input className="miles-search" id="miles-worth-miles" inputMode="numeric" autoComplete="off" placeholder="80.000" value={milesText} onChange={event => setMiles(event.target.value)} /></label>
        <label className="miles-field-label" htmlFor="miles-worth-fees">{t('miles.worth.fees')}<input className="miles-search" id="miles-worth-fees" inputMode="decimal" autoComplete="off" placeholder="350" value={feesText} onChange={event => setFees(event.target.value)} /></label>
        <label className="miles-field-label" htmlFor="miles-worth-cash">{t('miles.worth.cash')}<input className="miles-search" id="miles-worth-cash" inputMode="decimal" autoComplete="off" placeholder="4.200" value={cashText} onChange={event => setCash(event.target.value)} /></label>
      </div>
      <div className="miles-convert-result" id="miles-worth-result" aria-live="polite">
        {!result ? <p className="miles-empty">{t('miles.worth.fill')}</p>
          : result.error ? <p className="miles-error">{result.error}</p> : (
            <>
              <p>{t('miles.worth.result', { value: money(result.milheiro, true) })}</p>
              <p className="miles-footnote">{t('miles.worth.how', { fare: money(result.fare, true), taxes: money(result.taxes, true), used: number(result.used) })}</p>
              {PURCHASE_REFERENCE && <p>{t('miles.worth.ref', { price: money(PURCHASE_REFERENCE.brlPer1000, true) })} <ExternalLink href={PURCHASE_REFERENCE.sourceUrl}>{PURCHASE_REFERENCE.sourceName}</ExternalLink> ({PURCHASE_REFERENCE.date}).</p>}
              <Provenance kind="calculated" detail={t('miles.worth.calcdetail')} />
            </>
          )}
      </div>
    </div>
  );
}

// ---------- Cartões ----------

const CARD_ROWS = [['network', 'miles.cards.network'], ['earning', 'miles.cards.points'], ['loyaltyProgram', 'miles.cards.program'], ['loungeAccess', 'miles.cards.lounges'], ['annualFee', 'miles.cards.fee'], ['feeWaiver', 'miles.cards.waiver']];

// Todo valor mostrado leva fonte oficial e data; sem confirmação, aparece "não confirmado".
function CardField({ card, field, label }) {
  const source = cardFieldSource(card, field);
  const shown = card[field] && source && verifiedRecord(card);
  if (shown && isDivergent(card[field])) {
    const { values, sources } = card[field];
    return (
      <div className="miles-divergent">
        <dt>{label}</dt>
        <dd>
          <ul>{values.map(value => <li key={value}>{value}</li>)}</ul>
          <small className="miles-trust">
            {sources.map((url, index) => <span key={url}>{index > 0 && ' · '}<ExternalLink href={url}>{t('miles.divergent.source', { n: index + 1 })}</ExternalLink></span>)}, {t('prov.on')} {card.verifiedAt}
          </small>
          <strong className="miles-divergent__note"> {t('miles.divergent.note')}</strong>
        </dd>
      </div>
    );
  }
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {shown ? <>{card[field]} <small className="miles-trust"><ExternalLink href={source}>{t('miles.cards.source')}</ExternalLink>, {t('prov.on')} {card.verifiedAt}</small></> : t('miles.cards.unconfirmed')}
      </dd>
    </div>
  );
}

function Cards() {
  useT();
  const [priority, setPriority] = useState('points');
  const preferences = priority === 'nofee'
    ? { values: ['simple'], fee: 'avoid', lounge: 'none', trips: '1-2', abroad: 'rare' }
    : { values: [priority], fee: 'conditional', lounge: priority === 'lounges' ? 'important' : 'none', trips: '3-5', abroad: priority === 'international' ? 'often' : 'sometimes' };
  const top = cardMatches(CARD_OFFERS, preferences).matches.slice(0, 3);
  return (
    <>
      <div className="miles-block">
        <h3 className="miles-block__title">{t('miles.cards.title')}</h3>
        <p className="miles-block__lead">{t('miles.cards.lead')}</p>
        <Chips label={t('miles.cards.aria')} entries={priorities()} value={priority} onPick={setPriority} />
        <p className="sr-only" role="status">{top.length ? t('miles.cards.count', { n: top.length, list: top.map(({ card }) => card.name).join(', ') }) : ''}</p>
        <div id="miles-card-result" className="miles-card-list">
          {top.length ? top.map(({ card }) => (
            <article className="miles-card" key={card.id}>
              <div className="miles-card__head"><h4>{card.name}</h4><small>{card.issuer}</small></div>
              <dl className="miles-facts">
                {CARD_ROWS.map(([field, label]) => <CardField key={field} card={card} field={field} label={t(label)} />)}
              </dl>
              <p className="miles-trust">{t('miles.cards.indirect', { date: card.verifiedAt })}</p>
            </article>
          )) : <p className="miles-empty">{t('miles.cards.none')}</p>}
        </div>
      </div>
      <p className="miles-footnote">{t('miles.cards.foot')}</p>
    </>
  );
}

// ---------- Salas VIP ----------

const hasLounges = code => findVerifiedLounges(AIRPORT_GUIDES, code).length > 0;
const NETWORKS = loungeNetworks(AIRPORT_GUIDES);
const CARD_ONLY = AIRPORT_GUIDES.some(guide => guide.lounges?.some(lounge => verifiedRecord(lounge) && !lounge.networks?.length));
const KNOWN = AIRPORT_GUIDES.map(guide => guide.iata).filter(hasLounges);

function Lounges({ active }) {
  useT();
  const [query, setQuery] = useState('');
  const [airport, setAirport] = useState(null);
  const [network, setNetwork] = useState('all');
  const [terminal, setTerminal] = useState('all');
  const [, setCatalog] = useState(0);
  const context = useApp(state => state.routeContext);
  const request = useApp(state => state.milesRequest);

  // Catálogo mundial de aeroportos, só quando a aba abre.
  useEffect(() => { if (active) airports.loadAll().then(() => setCatalog(value => value + 1)).catch(() => {}); }, [active]);

  const find = code => [context?.origin, context?.destination, ...airports.coreAirports].find(item => item?.iata === code)
    || airports.search(code, 1).find(item => item.iata === code) || null;

  const choose = item => {
    if (!item) return;
    setAirport(item);
    setQuery(item.iata);
    setNetwork('all');
    setTerminal('all');
  };

  useEffect(() => {
    if (!request?.code) return;
    choose(find(request.code));
    app.set({ milesRequest: null });
  }, [request]);

  const onRoute = [context?.origin, context?.destination].filter(item => item?.iata && hasLounges(item.iata));
  const choices = airport || !query ? [] : rankAirportMatches([...new Map([...airports.search(query, 50), ...airports.coreAirports]
    .filter(item => item.iata).map(item => [item.iata, item])).values()], query).slice(0, 6);
  const guide = AIRPORT_GUIDES.find(item => item.iata === airport?.iata && verifiedRecord(item));
  const terminals = guide?.terminals ?? [];

  return (
    <div className="miles-block">
      <h3 className="miles-block__title">{t('miles.lounge.title')}</h3>
      <p className="miles-block__lead">{t('miles.lounge.lead')}</p>
      {onRoute.length > 0 && (
        <div id="miles-route-context" className="miles-route-context">
          <strong>{t('miles.lounge.onroute')}</strong>
          <div>{onRoute.map(item => <button type="button" key={item.iata} onClick={() => choose(item)}>{t('miles.lounge.at', { code: item.iata })}</button>)}</div>
        </div>
      )}
      <Chips label={t('miles.lounge.verified')} entries={KNOWN.map(code => [code, code])} value={airport?.iata} onPick={code => choose(find(code))} />
      <label className="miles-field-label" htmlFor="miles-lounge-search">{t('miles.lounge.search')}</label>
      <input className="miles-search" id="miles-lounge-search" type="search" placeholder={t('miles.lounge.search.ph')} autoComplete="off" value={query} onChange={event => { setQuery(event.target.value); setAirport(null); setTerminal('all'); }} />
      <p className="sr-only" role="status">{choices.length ? t('miles.lounge.found', { n: choices.length }) : ''}</p>
      <div id="miles-lounge-airports" className="miles-airport-choices">
        {choices.map(item => <button type="button" key={item.iata} onClick={() => choose(item)}>{item.iata} · {item.city} — {item.name}{hasLounges(item.iata) ? '' : ` (${t('miles.lounge.nodata')})`}</button>)}
      </div>
      <label className="miles-field-label" htmlFor="miles-lounge-network">{t('miles.lounge.access')}</label>
      <select className="miles-search" id="miles-lounge-network" value={network} onChange={event => setNetwork(event.target.value)}>
        <option value="all">{t('miles.lounge.all')}</option>
        {NETWORKS.map(name => <option value={name} key={name}>{name}</option>)}
        {CARD_ONLY && <option value="card">{t('miles.lounge.other')}</option>}
      </select>
      {terminals.length >= 2 && (
        <>
          <label className="miles-field-label" htmlFor="miles-lounge-terminal">{t('miles.lounge.terminal')}</label>
          <select className="miles-search" id="miles-lounge-terminal" value={terminal} onChange={event => setTerminal(event.target.value)}>
            <option value="all">{t('miles.lounge.allterminals')}</option>
            {terminals.map(name => <option value={name} key={name}>{name}</option>)}
          </select>
        </>
      )}
      <div id="miles-lounge-results" className="miles-airport-results" aria-live="polite">
        <LoungeResults airport={airport} network={network} terminal={terminal} onClear={() => { setNetwork('all'); setTerminal('all'); }} />
      </div>
      <LoungeTypes />
    </div>
  );
}

// Como cada rede de salas funciona, com fonte oficial, data e se a leitura foi direta ou indireta.
function LoungeTypes() {
  useT();
  return (
    <section className="miles-lounge-types" aria-labelledby="miles-lounge-types-title">
      <h4 id="miles-lounge-types-title">{t('miles.types.title')}</h4>
      {LOUNGE_TYPES.filter(verifiedRecord).map(item => (
        <article className="miles-card" key={item.id}>
          <div className="miles-card__head"><h5>{item.name}</h5></div>
          <p>{item.explanation}</p>
          <p className="miles-trust">
            <ExternalLink href={item.officialSource}>{t('miles.official')}</ExternalLink>, {t('prov.on')} {item.verifiedAt}
            {' · '}{item.verification === 'direct' ? t('miles.types.direct') : t('miles.types.indirect')}
          </p>
        </article>
      ))}
    </section>
  );
}

function LoungeResults({ airport, network, terminal, onClear }) {
  useT();
  if (!airport) return <p className="miles-empty">{t('miles.lounge.pick')}</p>;
  const all = findVerifiedLounges(AIRPORT_GUIDES, airport.iata);
  const matches = filterLoungesByTerminal(findVerifiedLounges(AIRPORT_GUIDES, airport.iata, network), terminal);
  return (
    <>
      <h4>{airport.iata} · {airport.city}</h4>
      {!all.length ? <p className="miles-empty">{t('miles.lounge.noneairport')}</p>
        : matches.length ? matches.map(lounge => (
          <article className="miles-card" key={`${lounge.name}${lounge.terminal}`}>
            <div className="miles-card__head"><h5>{lounge.name}</h5><small>{lounge.terminal}</small></div>
            <ul className="miles-tags" aria-label={t('miles.lounge.networks')}>
              {lounge.networks?.length
                ? lounge.networks.map(name => <li className="miles-tag" key={name}>{name}</li>)
                : <li className="miles-tag miles-tag--muted">{t('miles.lounge.nonetwork')}</li>}
            </ul>
            <p>{lounge.eligibility}</p>
            <Trust item={lounge} />
          </article>
        )) : (
          <>
            <p className="miles-empty">{t('miles.lounge.nonefilter')}</p>
            <button className="miles-text-button" type="button" onClick={onClear}>{t('miles.lounge.showall', { code: airport.iata })}</button>
          </>
        )}
    </>
  );
}
