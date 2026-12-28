// Blocos de finanças: lançamentos do mês, orçamento por categoria, metas e carteira de investimentos.
import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, Plus, X } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { parse, today } from './dates.js'

export const FIN = new Set(['cash', 'budget', 'goals', 'invest'])
const cap = s => s[0].toUpperCase() + s.slice(1), sum = (a, f) => a.reduce((n, x) => n + (f(x) || 0), 0), same = s => (s || '').trim().toLowerCase()
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }), num = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const money = n => brl.format(n || 0).replace(/\u00a0/g, ' ')
const pct = n => new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 }).format(n)
// Aceita 1.234,56, 1234,56, 1234.56 e 1.234
export function amount(s) {
  s = String(s).replace(/[^\d.,-]/g, '')
  s = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^-?\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s
  const n = Math.round(parseFloat(s) * 100) / 100
  return Number.isFinite(n) ? n : 0
}
function Money({ value, onChange, ...p }) {
  const [v, set] = useState(null), ref = useRef(), on = v !== null
  // seleciona o valor logo ao entrar no campo, nunca depois de já ter começado a digitar
  useLayoutEffect(() => { if (on) ref.current.select() }, [on])
  return <input ref={ref} inputMode="decimal" className="money" placeholder="0,00" value={v ?? (value ? num.format(value) : '')} onFocus={() => set(value ? num.format(value) : '')} onChange={e => { set(e.target.value); onChange(amount(e.target.value)) }} onBlur={() => set(null)} {...p} />
}
const shiftM = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
const MonthNav = ({ m, set, children }) => { const { t } = useApp(); return <div className="mnav"><button className="round soft" aria-label={t('prev')} onClick={() => set(shiftM(m, -1))}><ChevronLeft size={18} /></button><strong aria-live="polite">{cap(t.fmt(parse(m + '-01'), { month: 'long', year: 'numeric' }))}</strong><button className="round soft" aria-label={t('next')} onClick={() => set(shiftM(m, 1))}><ChevronRight size={18} /></button>{children}</div> }
const Tiles = ({ of }) => <div className="tiles">{of.map(([k, v, tone]) => <div key={k} className={tone || ''}><small>{k}</small><b>{v}</b></div>)}</div>
const Meter = ({ v, over, label }) => <div className={'meter' + (over ? ' over' : '')} role="img" aria-label={label}><i style={{ width: `${Math.max(0, Math.min(1, v || 0)) * 100}%` }} /></div>
const Field = ({ l, children, c = '' }) => <label className={'ff ' + c}><small>{l}</small>{children}</label>
export const KINDS = ['fixed', 'treasury', 'stocks', 'reit', 'funds', 'pension', 'abroad', 'crypto', 'other']

export function Finance({ b, E, menu }) {
  const { t, say, live } = useApp(), [m, setM] = useState(today().slice(0, 7)), [f, setF] = useState({ kind: 'out', value: 0, desc: '', cat: '', date: today() }), [nw, setNw] = useState(''), [plus, setPlus] = useState({})
  const key = { cash: 'moves', budget: 'cats', goals: 'goals', invest: 'assets' }[b.type], list = b[key] || []
  const set = (id, k, v) => E(x => { x[key].find(z => z.id === id)[k] = v })
  const Del = ({ x, n }) => <button type="button" className="ghost" aria-label={`${t('remove')}: ${n || ''}`} onClick={() => { const at = list.indexOf(x); E(y => { y[key] = y[key].filter(z => z.id !== x.id) }); say(t('removed'), () => E(y => { y[key].splice(at, 0, x) })) }}><X size={17} /></button>
  const adder = (label, make) => <form className="addline" onSubmit={e => { e.preventDefault(); if (nw.trim()) { E(x => { (x[key] ||= []).push({ id: uid(), ...make(nw.trim()) }) }); setNw('') } }}><input value={nw} placeholder={label} aria-label={label} onChange={e => setNw(e.target.value)} /><button className="round soft" aria-label={label}><Plus size={18} /></button></form>
  // o orçamento conversa com os lançamentos de qualquer menu do mesmo espaço
  const blocks = live.menus.filter(x => x.space === menu.space && x.layout === 'blocks').flatMap(x => x.blocks), cats = [...new Set([...blocks.flatMap(x => x.type === 'budget' ? x.cats.map(c => c.name) : []), ...blocks.flatMap(x => x.type === 'cash' ? x.moves.map(c => c.cat) : [])].filter(Boolean))]

  if (b.type === 'cash') {
    const mine = list.filter(x => x.date.startsWith(m)).sort((a, c) => c.date.localeCompare(a.date)), inn = sum(mine, x => x.kind === 'in' && x.value), out = sum(mine, x => x.kind === 'out' && x.value), prev = list.filter(x => x.date.startsWith(shiftM(m, -1)))
    const total = sum(list.filter(x => x.date.slice(0, 7) <= m), x => x.kind === 'in' ? x.value : -x.value), last = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()
    const copy = () => { const add = prev.map(x => ({ ...x, id: uid(), date: `${m}-${String(Math.min(+x.date.slice(8), last)).padStart(2, '0')}` })), ids = new Set(add.map(x => x.id)); E(x => { x.moves.push(...add) }); say(t('copied'), () => E(x => { x.moves = x.moves.filter(z => !ids.has(z.id)) })) }
    return <div className="stack fin"><MonthNav m={m} set={v => { setM(v); setF({ ...f, date: v === today().slice(0, 7) ? today() : v + '-01' }) }} />
      <Tiles of={[[t('income'), money(inn)], [t('spent'), money(out)], [t('balance'), money(inn - out), inn - out < 0 ? 'neg' : ''], [t('accrued'), money(total), total < 0 ? 'neg' : '']]} />
      <form className="fadd" onSubmit={e => { e.preventDefault(); if (!f.value || !f.date) return; E(x => { x.moves.push({ id: uid(), ...f, desc: f.desc.trim(), cat: f.cat.trim() }) }); setM(f.date.slice(0, 7)); setF({ ...f, value: 0, desc: '' }) }}>
        <div className="seg small" role="group" aria-label={t('kind')}>{['out', 'in'].map(k => <button type="button" key={k} className={f.kind === k ? 'on' : ''} aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{t(k === 'in' ? 'moneyIn' : 'moneyOut')}</button>)}</div>
        <Field l={t('amount')}><Money value={f.value} onChange={v => setF({ ...f, value: v })} aria-label={t('amount')} /></Field><Field l={t('desc')} c="grow"><input value={f.desc} onChange={e => setF({ ...f, desc: e.target.value })} /></Field>
        <Field l={t('category')}><input list={'cats-' + b.id} value={f.cat} onChange={e => setF({ ...f, cat: e.target.value })} /></Field><Field l={t('date')}><input type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></Field>
        <button className="ink" disabled={!f.value || !f.date}><Plus size={17} />{t('launch')}</button></form>
      <datalist id={'cats-' + b.id}>{cats.map(c => <option key={c} value={c} />)}</datalist>
      <div>{mine.map(x => <div className="frow cash" key={x.id}><input type="date" value={x.date} aria-label={t('date')} onChange={e => e.target.value && set(x.id, 'date', e.target.value)} /><input className="nm" value={x.desc} placeholder={t('desc')} aria-label={t('desc')} onChange={e => set(x.id, 'desc', e.target.value)} /><input className="ct" list={'cats-' + b.id} value={x.cat} placeholder={t('category')} aria-label={t('category')} onChange={e => set(x.id, 'cat', e.target.value)} />
        <button type="button" className={'sign ' + x.kind} aria-label={`${t('kind')}: ${t(x.kind === 'in' ? 'moneyIn' : 'moneyOut')}`} title={t(x.kind === 'in' ? 'moneyIn' : 'moneyOut')} onClick={() => set(x.id, 'kind', x.kind === 'in' ? 'out' : 'in')}>{x.kind === 'in' ? '+' : '−'}</button><Money value={x.value} onChange={v => set(x.id, 'value', v)} aria-label={`${t('amount')}: ${x.desc}`} /><Del x={x} n={x.desc} /></div>)}</div>
      {!mine.length && <p className="hint">{t('noMoves')}</p>}{!mine.length && prev.length > 0 && <button className="chip fit" onClick={copy}><Copy size={16} />{t('copyPrev')}</button>}</div>
  }
  if (b.type === 'budget') {
    const moves = blocks.filter(x => x.type === 'cash').flatMap(x => x.moves).filter(x => x.kind === 'out' && x.date.startsWith(m)), used = c => sum(moves.filter(x => same(x.cat) === same(c.name)), x => x.value), names = new Set(list.map(c => same(c.name)))
    const lim = sum(list, c => c.limit), all = sum(list, used), rest = sum(moves.filter(x => !names.has(same(x.cat))), x => x.value)
    return <div className="stack fin"><MonthNav m={m} set={setM} /><Tiles of={[[t('planned'), money(lim)], [t('spent'), money(all)], [t('left'), money(lim - all), lim - all < 0 ? 'neg' : '']]} />
      <div>{list.map(c => { const u = used(c), over = u > c.limit && u > 0; return <div className="fcard" key={c.id}><div className="frow bud"><input className="nm" value={c.name} aria-label={t('category')} onChange={e => set(c.id, 'name', e.target.value)} /><Money value={c.limit} onChange={v => set(c.id, 'limit', v)} aria-label={`${t('limit')}: ${c.name}`} /><Del x={c} n={c.name} /></div>
        <Meter v={c.limit ? u / c.limit : u ? 1 : 0} over={over} label={`${c.name}: ${money(u)} / ${money(c.limit)}`} /><p className={'fnote' + (over ? ' neg' : '')}><span>{t('spent')} {money(u)}</span><span>{over ? `${t('overBy')} ${money(u - c.limit)}` : `${t('left')} ${money(c.limit - u)}`}</span></p></div> })}</div>
      {adder(t('addCat'), name => ({ name, limit: 0 }))}<p className="hint small">{t('budgetHint')}{rest > 0 && ` ${t('noCat')}: ${money(rest)}.`}</p></div>
  }
  if (b.type === 'goals') return <div className="stack fin"><div>{list.map(g => { const gap = Math.max(0, g.target - g.saved), now = today(), k = g.due ? (+g.due.slice(0, 4) - +now.slice(0, 4)) * 12 + +g.due.slice(5, 7) - +now.slice(5, 7) : 0, done = g.target > 0 && !gap
      return <div className="fcard" key={g.id}><div className="frow bud"><input className="nm" value={g.name} aria-label={t('name')} onChange={e => set(g.id, 'name', e.target.value)} /><b>{pct(g.target ? g.saved / g.target : 0)}</b><Del x={g} n={g.name} /></div><Meter v={g.target ? g.saved / g.target : 0} label={`${g.name}: ${money(g.saved)} / ${money(g.target)}`} />
        <div className="fgrid"><Field l={t('saved')}><Money value={g.saved} onChange={v => set(g.id, 'saved', v)} /></Field><Field l={t('target')}><Money value={g.target} onChange={v => set(g.id, 'target', v)} /></Field><Field l={t('until')}><input type="date" value={g.due || ''} onChange={e => set(g.id, 'due', e.target.value)} /></Field>
          <form className="ff" onSubmit={e => { e.preventDefault(); const v = plus[g.id]; if (v) { const old = g.saved; set(g.id, 'saved', Math.round((g.saved + v) * 100) / 100); setPlus({ ...plus, [g.id]: 0 }); document.activeElement?.blur(); say(`${t('stored')} ${money(v)}`, () => set(g.id, 'saved', old)) } }}><small>{t('storeNow')}</small><span className="row"><Money value={plus[g.id] || 0} onChange={v => setPlus({ ...plus, [g.id]: v })} aria-label={`${t('storeNow')}: ${g.name}`} /><button className="round soft" aria-label={`${t('storeNow')}: ${g.name}`}><Plus size={17} /></button></span></form></div>
        <p className="fnote"><span>{done ? t('goalDone') : g.target ? `${t('missing')} ${money(gap)}` : t('setTarget')}</span>{!done && gap > 0 && k > 0 && <span>{money(gap / k)} {t('perMonth')}</span>}{!done && g.due && g.due < now && <span className="neg">{t('pastDue')}</span>}</p></div> })}</div>{adder(t('addGoal'), name => ({ name, target: 0, saved: 0, due: '' }))}</div>
  const inv = sum(list, a => a.invested), cur = sum(list, a => a.current), gain = cur - inv, kinds = KINDS.map(k => [k, sum(list.filter(a => a.type === k), a => a.current)]).filter(k => k[1] > 0).sort((a, c) => c[1] - a[1])
  return <div className="stack fin"><Tiles of={[[t('invested'), money(inv)], [t('worth'), money(cur)], [t('result'), `${gain > 0 ? '+' : ''}${money(gain)}`, gain < 0 ? 'neg' : ''], [t('yield'), inv ? pct(gain / inv) : '–', gain < 0 ? 'neg' : '']]} />
    {kinds.length > 0 && <section className="alloc"><h4>{t('alloc')}</h4>{kinds.map(([k, v]) => <div key={k}><span>{t('k_' + k)}</span><Meter v={v / cur} label={`${t('k_' + k)}: ${pct(v / cur)}`} /><b>{pct(v / cur)}</b></div>)}</section>}
    <div>{list.map(a => { const g = a.current - a.invested; return <div className="fcard" key={a.id}><div className="frow bud"><input className="nm" value={a.name} aria-label={t('name')} onChange={e => set(a.id, 'name', e.target.value)} /><span className={'gain' + (g < 0 ? ' neg' : '')}>{a.invested ? `${g > 0 ? '+' : ''}${pct(g / a.invested)}` : ''}</span><Del x={a} n={a.name} /></div>
      <div className="fgrid"><Field l={t('kind')}><select value={a.type} onChange={e => set(a.id, 'type', e.target.value)}>{KINDS.map(k => <option key={k} value={k}>{t('k_' + k)}</option>)}</select></Field><Field l={t('broker')}><input value={a.place} onChange={e => set(a.id, 'place', e.target.value)} /></Field><Field l={t('invested')}><Money value={a.invested} onChange={v => set(a.id, 'invested', v)} /></Field><Field l={t('worth')}><Money value={a.current} onChange={v => set(a.id, 'current', v)} /></Field></div></div> })}</div>
    {adder(t('addAsset'), name => ({ name, type: 'fixed', place: '', invested: 0, current: 0 }))}<p className="hint small">{t('investHint')}</p></div>
}
