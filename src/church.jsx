// Bloco "Calendário católico": mês com as celebrações, detalhe do dia, busca e datas próprias da paróquia.
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { Seg } from './ui.jsx'
import { iso, parse, add, today } from './dates.js'
import { liturgy, keyDates, RANKS, COLORS } from './liturgy.js'

const DEVOTION = [['Santíssimo Nome de Jesus', 'Holy Name of Jesus'], ['Sagrada Família', 'Holy Family'], ['São José', 'Saint Joseph'], ['Eucaristia', 'Eucharist'], ['Nossa Senhora', 'Mary'], ['Sagrado Coração de Jesus', 'Sacred Heart of Jesus'], ['Preciosíssimo Sangue', 'Precious Blood'], ['Vocações', 'Vocations'], ['Bíblia', 'Bible'], ['Missões e Rosário', 'Missions and Rosary'], ['Fiéis defuntos', 'Holy souls'], ['Imaculada Conceição', 'Immaculate Conception']]
const cap = s => s[0].toUpperCase() + s.slice(1), plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const monthDays = d => { const x = parse(d), n = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return Array.from({ length: n }, (_, i) => `${d.slice(0, 8)}${String(i + 1).padStart(2, '0')}`) }
const Dot = ({ c }) => <i className="lit" style={{ background: c }} />

export function ChurchCal({ b, E }) {
  const { t, modal, say } = useApp(), [day, set] = useState(today()), [all, setAll] = useState('all'), [q, setQ] = useState(''), [f, setF] = useState({ name: '', date: '' })
  const l = liturgy(day), y = +day.slice(0, 4), x0 = parse(day), first = day.slice(0, 8) + '01', start = add(first, -parse(first).getDay()), days = monthDays(day)
  const own = d => (b.dates || []).filter(x => x.md === d.slice(5)), n = Math.ceil((parse(first).getDay() + days.length) / 7) * 7
  const shift = k => { const last = new Date(y, x0.getMonth() + k + 1, 0).getDate(); set(iso(new Date(y, x0.getMonth() + k, Math.min(x0.getDate(), last)))) }
  const under = (o, a) => `${t.L(RANKS[o.rank])}, ${t('prevails')} ${t.L(a.main.name)}`
  // o que entra na lista: tudo que tem nome próprio, ou só as celebrações maiores
  const rows = d => { const a = liturgy(d), big = 'SFDH'.includes(a.main.rank); return [...own(d).map(o => ({ d, name: o.name, rank: t('parish'), c: 'var(--ink)' })), ...(a.main.rank !== 'W' && (all === 'all' || big) ? [{ d, name: a.main.name, rank: RANKS[a.main.rank], c: a.color }] : []), ...a.hidden.filter(o => all === 'all' || 'SF'.includes(o.rank)).map(o => ({ d, name: o.name, rank: under(o, a), c: COLORS[o.c].c })), ...(all === 'all' ? a.others.map(o => ({ d, name: o.name, rank: RANKS.O, c: COLORS[o.c].c })) : [])] }
  const found = useMemo(() => { const s = plain(q.trim()); if (s.length < 3) return null
    const out = []; for (let d = `${y}-01-01`; d <= `${y}-12-31`; d = add(d, 1)) { const a = liturgy(d); for (const z of [a.main, ...a.others, ...a.hidden]) if (z.rank !== 'W' && (plain(z.name.pt).includes(s) || plain(z.name.en).includes(s))) out.push({ d, name: z.name, rank: a.hidden.includes(z) ? under(z, a) : RANKS[z.rank], c: COLORS[z.c].c }); own(d).forEach(o => plain(o.name).includes(s) && out.push({ d, name: o.name, rank: t('parish'), c: 'var(--ink)' })) } return out }, [q, y, b.dates, t])
  const Row = ({ r }) => <button className="lrow" onClick={() => { set(r.d); setQ('') }}><b>{t.fmt(parse(r.d), { day: '2-digit', month: 'short' }).replace('.', '').replace(' de ', ' ')}</b><Dot c={r.c} /><span>{t.L(r.name)}<small>{t.L(r.rank)}</small></span></button>
  const list = found || days.flatMap(rows)
  return <div className="church">
    <div className="addline lsearch"><Search size={17} /><input id="lit-q" value={q} placeholder={t('findSaint')} aria-label={t('findSaint')} onChange={e => setQ(e.target.value)} />{q && <button className="ghost" aria-label={t('remove')} onClick={() => setQ('')}><X size={17} /></button>}</div>
    {!found && <div className="lgrid"><div className="month"><header><h2>{cap(t.fmt(x0, { month: 'long', year: 'numeric' }))}</h2><div className="row"><button className="round soft" aria-label={t('prev')} onClick={() => shift(-1)}><ChevronLeft size={18} /></button><button className="chip" onClick={() => set(today())}>{t('today')}</button><button className="round soft" aria-label={t('next')} onClick={() => shift(1)}><ChevronRight size={18} /></button></div></header>
        <div className="grid7 dow">{Array.from({ length: 7 }, (_, i) => <span key={i}>{t.fmt(parse(add(start, i)), { weekday: 'short' }).replace('.', '')}</span>)}</div>
        <div className="grid7">{Array.from({ length: n }, (_, i) => add(start, i)).map(d => { const a = liturgy(d), nms = [...own(d).map(o => o.name), ...a.names.map(t.L), ...a.others.map(o => t.L(o.name))]; return <button key={d} className={'cell' + (d.slice(0, 7) !== day.slice(0, 7) ? ' out' : '') + (d === day ? ' on' : '') + (d === today() ? ' now' : '')} aria-pressed={d === day} aria-label={[t.fmt(parse(d), { dateStyle: 'long' }), t.L(a.main.name), ...[...a.hidden, ...a.others].map(o => t.L(o.name)), ...own(d).map(o => o.name)].join(', ')} onClick={() => set(d)}><b>{+d.slice(8)}<Dot c={a.color} /></b>{nms.slice(0, 3).map(x => <em key={x}>{x}</em>)}</button> })}</div>
        <p className="lkey">{Object.values(COLORS).map(c => <span key={c.c}><Dot c={c.c} />{t.L(c)}</span>)}</p></div>
      <aside className="lday" aria-live="polite"><small>{cap(t.fmt(x0, { weekday: 'long', day: 'numeric', month: 'long' }))}</small><h3>{t.L(l.main.name)}</h3>
        {own(day).map(o => <p key={o.id} className="lown">{o.name}</p>)}
        <dl><div><dt>{t('degree')}</dt><dd>{t.L(RANKS[l.main.rank])}</dd></div><div><dt>{t('litColor')}</dt><dd><Dot c={l.color} />{t.L(l.tint)}</dd></div><div><dt>{t('litSeason')}</dt><dd>{t.L(l.week || l.season)}</dd></div><div><dt>{t('litYear')}</dt><dd>{t('sundays')} {l.year} · {t('weekdays')} {l.cycle}</dd></div></dl>
        {l.hidden.length + l.others.length > 0 && <div><h4>{t('alsoToday')}</h4>{[...l.hidden, ...l.others].map(o => <p key={o.name.pt} className="lopt"><Dot c={COLORS[o.c].c} />{t.L(o.name)}<small>{t.L(RANKS[o.rank])}</small></p>)}</div>}
        {l.hidden.length > 0 && <p className="hint small">{t('massOf')} {t.L(l.main.name)}.</p>}
        {l.duty && <p className="hint small">{t('duty')}</p>}<p className="hint small">{t('devotion')}: {t.L({ pt: DEVOTION[x0.getMonth()][0], en: DEVOTION[x0.getMonth()][1] })}</p>
        <button className="chip" onClick={() => modal({ k: 'item', day })}><Plus size={16} />{t('taskOnDay')}</button></aside></div>}
    <section><header className="lhead"><h3>{found ? `${found.length} ${t('results')} ${y}` : t('celebrations')}</h3>{!found && <Seg small label={t('celebrations')} value={all} onChange={setAll} options={[{ id: 'all', label: t('allOf') }, { id: 'big', label: t('mainOnes') }]} />}</header>
      <div className="llist">{list.map((r, i) => <Row key={r.d + i} r={r} />)}{!list.length && <p className="hint">{t('nothing')}</p>}</div></section>
    {!found && <><section><header className="lhead"><h3>{t('keyDates')} {y}</h3><div className="row"><button className="round soft" aria-label={`${t('prev')}: ${y - 1}`} onClick={() => set(`${y - 1}-${day.slice(5) === '02-29' ? '02-28' : day.slice(5)}`)}><ChevronLeft size={18} /></button><button className="round soft" aria-label={`${t('next')}: ${y + 1}`} onClick={() => set(`${y + 1}-${day.slice(5) === '02-29' ? '02-28' : day.slice(5)}`)}><ChevronRight size={18} /></button></div></header>
      <div className="llist">{keyDates(y).map(k => <Row key={k.d} r={{ ...k, c: liturgy(k.d).color, rank: cap(t.fmt(parse(k.d), { weekday: 'long' })) }} />)}</div></section>
    <section><h3>{t('parishDates')}</h3><p className="hint small">{t('parishHint')}</p>
      {(b.dates || []).map(o => <div className="ck" key={o.id}><input type="date" className="pdate" aria-label={`${t('date')}: ${o.name}`} value={`${y}-${o.md}`} onChange={e => e.target.value && E(z => { z.dates.find(k => k.id === o.id).md = e.target.value.slice(5) })} /><input value={o.name} aria-label={t('name')} onChange={e => E(z => { z.dates.find(k => k.id === o.id).name = e.target.value })} /><button className="ghost" aria-label={`${t('remove')}: ${o.name}`} onClick={() => { const old = b.dates; E(z => { z.dates = z.dates.filter(k => k.id !== o.id) }); say(t('removed'), () => E(z => { z.dates = old })) }}><X size={17} /></button></div>)}
      <form className="addline padd" onSubmit={e => { e.preventDefault(); if (!f.name.trim() || !f.date) return; E(z => { (z.dates ||= []).push({ id: uid(), md: f.date.slice(5), name: f.name.trim() }) }); setF({ name: '', date: '' }) }}><input id="pd-date" type="date" aria-label={t('date')} value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /><input id="pd-name" value={f.name} placeholder={t('parishEx')} aria-label={t('parishEx')} onChange={e => setF({ ...f, name: e.target.value })} /><button className="round soft" aria-label={t('addDate')}><Plus size={18} /></button></form></section>
    <p className="hint small">{t('litNote')}</p></>}
  </div>
}
