// Páginas montadas com blocos: cada menu com layout 'blocks' guarda os blocos (e o conteúdo) no próprio registro.
import { useLayoutEffect, useRef, useState } from 'react'
import { AlignLeft, ListChecks, FileText, Table2, Link2, ClipboardList, StickyNote, Bell, Paperclip, ArrowUp, ArrowDown, Trash2, Plus, X, ExternalLink, LayoutGrid, Columns2, Square, ArrowLeftRight, ChartPie, Target, TrendingUp, Church } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { Tick, Overlay } from './ui.jsx'
import { Notes, Reminders, Files } from './extras.jsx'
import { Finance, FIN } from './finance.jsx'
import { ChurchCal } from './church.jsx'

export const BLOCKS = { text: AlignLeft, checks: ListChecks, report: FileText, table: Table2, links: Link2, tasks: ClipboardList, notes: StickyNote, reminders: Bell, files: Paperclip, cash: ArrowLeftRight, budget: ChartPie, goals: Target, invest: TrendingUp, church: Church }
// Estes usam os dados do próprio menu, então só cabe um de cada por página.
const ONE = new Set(['tasks', 'notes', 'reminders', 'files', 'church'])
export const hasTasks = m => m.layout !== 'blocks' || m.blocks.some(b => b.type === 'tasks')
export const blockText = m => m.layout !== 'blocks' ? [] : m.blocks.flatMap(b => [b.title, b.text, ...(b.items || []).map(x => x.text), ...(b.sections || []).flatMap(x => [x.h, x.text]), ...(b.rows || []).flatMap(r => Object.values(r.c)), ...(b.links || []).flatMap(x => [x.name, x.url]), ...[...(b.moves || []), ...(b.cats || []), ...(b.goals || []), ...(b.assets || []), ...(b.dates || [])].flatMap(x => [x.name, x.desc, x.cat, x.place])]).filter(Boolean)

// `seed`: itens iniciais do modelo (itens, seções, colunas, categorias ou metas).
export function newBlock(type, t, title = '', seed = null) {
  const b = { id: uid(), type, title }
  if (type === 'text') b.text = ''
  if (type === 'checks') b.items = (seed || []).map(text => ({ id: uid(), text, done: false }))
  if (type === 'cash') b.moves = []
  if (type === 'budget') b.cats = (seed || []).map(name => ({ id: uid(), name, limit: 0 }))
  if (type === 'goals') b.goals = (seed || []).map(name => ({ id: uid(), name, target: 0, saved: 0, due: '' }))
  if (type === 'invest') b.assets = []
  if (type === 'church') b.dates = []
  if (type === 'report') b.sections = (seed || ['secA', 'secB', 'secC'].map(k => t(k))).map(h => ({ id: uid(), h, text: '' }))
  if (type === 'table') { b.cols = (seed || [1, 2, 3].map(n => `${t('column')} ${n}`)).map(name => ({ id: uid(), name })); b.rows = [1, 2].map(() => ({ id: uid(), c: {} })) }
  if (type === 'links') b.links = []
  return b
}
// Modelo: fica a estrutura (títulos, seções, itens, colunas), sai o conteúdo escrito.
const emptied = b => ({ ...structuredClone(b), ...(b.type === 'text' && { text: '' }), ...(b.items && { items: b.items.map(x => ({ ...x, done: false })) }), ...(b.sections && { sections: b.sections.map(x => ({ ...x, text: '' })) }), ...(b.rows && { rows: b.rows.map(r => ({ id: r.id, c: {} })) }), ...(b.links && { links: [] }), ...(b.moves && { moves: [] }), ...(b.goals && { goals: b.goals.map(g => ({ ...g, saved: 0 })) }), ...(b.assets && { assets: [] }) })
export const asModel = (m, name) => ({ id: uid(), name, days: m.days ?? null, view: m.view || 'list', fields: structuredClone(m.fields || []), hide: m.hide, layout: m.layout, blocks: m.blocks?.map(emptied) })
export const fromModel = (k, space) => ({ ...structuredClone(k), id: 'x' + uid(), space, ...(k.blocks && { blocks: k.blocks.map(b => ({ ...structuredClone(b), id: uid() })) }) })

export function Auto({ value, onChange, min = 1, ...p }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const el = ref.current, fit = () => { const y = scrollY; el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; if (scrollY !== y) scrollTo(0, y) }
    fit(); let w = el.clientWidth
    const o = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; fit() } }); o.observe(el)
    return () => o.disconnect()
  }, [value])
  return <textarea ref={ref} rows={min} value={value} onChange={e => onChange(e.target.value)} {...p} />
}
const Add = ({ label, onAdd }) => {
  const [v, set] = useState('')
  return <form className="addline" onSubmit={e => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); set('') } }}><input value={v} placeholder={label} aria-label={label} onChange={e => set(e.target.value)} /><button className="round soft" aria-label={label}><Plus size={18} /></button></form>
}
const Del = ({ label, ...p }) => <button type="button" className="ghost" aria-label={label} {...p}><X size={17} /></button>
const safe = u => { const s = /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : 'https://' + u; try { return ['http:', 'https:', 'mailto:'].includes(new URL(s).protocol) ? s : null } catch { return null } }

function Body({ b, E, menu, tasks }) {
  const { t, say } = useApp()
  const rm = (key, x) => { const old = b[key]; E(y => { y[key] = y[key].filter(z => z.id !== x.id) }); say(t('removed'), () => E(y => { y[key] = old })) }
  if (b.type === 'text') return <Auto className="free" min={4} value={b.text} placeholder={t('writeHere')} aria-label={b.title || t('b_text')} onChange={v => E(x => { x.text = v })} />
  if (b.type === 'checks') { const n = b.items.filter(x => x.done).length; return <div className="stack">
    {b.items.length > 0 && <div className="prog"><span><i style={{ width: `${n / b.items.length * 100}%` }} /></span><small>{n}/{b.items.length}</small></div>}
    <div>{b.items.map(c => <div key={c.id} className={'ck' + (c.done ? ' is-done' : '')}><Tick on={c.done} label={c.text} onClick={() => E(x => { const y = x.items.find(z => z.id === c.id); y.done = !y.done })} /><Auto value={c.text} aria-label={t('b_checks')} onChange={v => E(x => { x.items.find(z => z.id === c.id).text = v })} /><Del label={`${t('remove')}: ${c.text}`} onClick={() => rm('items', c)} /></div>)}</div>
    <Add label={t('addItem')} onAdd={v => E(x => { x.items.push({ id: uid(), text: v, done: false }) })} /></div> }
  if (b.type === 'report') return <div className="report">{b.sections.map(s => <section key={s.id}><div className="ck"><input className="sech" value={s.h} aria-label={t('section')} onChange={e => E(x => { x.sections.find(z => z.id === s.id).h = e.target.value })} /><Del label={`${t('remove')}: ${s.h}`} onClick={() => rm('sections', s)} /></div>
      <Auto className="free" min={3} value={s.text} placeholder={t('writeHere')} aria-label={s.h || t('section')} onChange={v => E(x => { x.sections.find(z => z.id === s.id).text = v })} /></section>)}
    <Add label={t('addSection')} onAdd={v => E(x => { x.sections.push({ id: uid(), h: v, text: '' }) })} /></div>
  if (b.type === 'table') return <div className="stack"><div className="tbl"><table><thead><tr>{b.cols.map(c => <th key={c.id}><div><input value={c.name} aria-label={t('column')} onChange={e => E(x => { x.cols.find(z => z.id === c.id).name = e.target.value })} />{b.cols.length > 1 && <Del label={`${t('remove')}: ${c.name}`} onClick={() => rm('cols', c)} />}</div></th>)}<td /></tr></thead>
      <tbody>{b.rows.map((r, i) => <tr key={r.id}>{b.cols.map(c => <td key={c.id}><Auto value={r.c[c.id] || ''} aria-label={`${c.name}, ${i + 1}`} onChange={v => E(x => { x.rows.find(z => z.id === r.id).c[c.id] = v })} /></td>)}<td><Del label={`${t('remove')}: ${t('row')} ${i + 1}`} onClick={() => rm('rows', r)} /></td></tr>)}</tbody></table></div>
    <div className="row wrap"><button className="chip" onClick={() => E(x => { x.rows.push({ id: uid(), c: {} }) })}><Plus size={16} />{t('row')}</button><button className="chip" onClick={() => E(x => { x.cols.push({ id: uid(), name: `${t('column')} ${x.cols.length + 1}` }) })}><Plus size={16} />{t('column')}</button></div></div>
  if (b.type === 'links') return <div className="stack">{b.links.map(l => <div key={l.id} className="ck lk"><input value={l.name} aria-label={t('name')} onChange={e => E(x => { x.links.find(z => z.id === l.id).name = e.target.value })} /><input value={l.url} aria-label="Link" inputMode="url" onChange={e => E(x => { x.links.find(z => z.id === l.id).url = e.target.value })} />
      {safe(l.url) && <a className="ghost" href={safe(l.url)} target="_blank" rel="noopener noreferrer" aria-label={`${t('open')}: ${l.name}`}><ExternalLink size={17} /></a>}<Del label={`${t('remove')}: ${l.name}`} onClick={() => rm('links', l)} /></div>)}
    <Add label={t('addLink')} onAdd={v => E(x => { x.links.push({ id: uid(), name: v.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], url: v }) })} /></div>
  if (FIN.has(b.type)) return <Finance b={b} E={E} menu={menu} />
  if (b.type === 'church') return <ChurchCal b={b} E={E} />
  if (b.type === 'tasks') return tasks
  if (b.type === 'notes') return <Notes owner={menu.id} />
  if (b.type === 'reminders') return <Reminders owner={menu.id} />
  return <Files owner={menu.id} />
}

export const Palette = ({ blocks, onAdd }) => {
  const { t } = useApp()
  return <div className="models pal">{Object.entries(BLOCKS).map(([k, I]) => <button type="button" key={k} disabled={ONE.has(k) && blocks.some(b => b.type === k)} onClick={() => onAdd(k)}><I size={20} /><strong>{t('b_' + k)}</strong><small>{t('bd_' + k)}</small></button>)}</div>
}

export function BlockPage({ menu, tasks }) {
  const { t, up, say } = useApp(), [org, setOrg] = useState(false), [pick, setPick] = useState(false)
  const M = fn => up(d => fn(d.menus.find(x => x.id === menu.id)))
  const move = (i, n) => M(m => { [m.blocks[i], m.blocks[i + n]] = [m.blocks[i + n], m.blocks[i]] })
  return <><div className="blks">{menu.blocks.map((b, i) => { const I = BLOCKS[b.type] || Square, nm = b.title || t('b_' + b.type)
    return <section key={b.id} className={'blk' + (b.half ? ' half' : '')} aria-label={nm}><header><I size={18} /><input value={b.title} placeholder={t('b_' + b.type)} aria-label={t('blockTitle')} onChange={e => M(m => { m.blocks[i].title = e.target.value })} /></header>
      {org && <div className="row wrap orgbar"><button className="ghost" aria-label={`${t('up')}: ${nm}`} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={18} /></button><button className="ghost" aria-label={`${t('down')}: ${nm}`} disabled={i === menu.blocks.length - 1} onClick={() => move(i, 1)}><ArrowDown size={18} /></button>
        <button className="ghost half-btn" onClick={() => M(m => { m.blocks[i].half = !b.half })}>{b.half ? <Square size={16} /> : <Columns2 size={16} />}{t(b.half ? 'full' : 'half')}</button>
        <button className="ghost" aria-label={`${t('del')}: ${nm}`} onClick={() => { M(m => { m.blocks = m.blocks.filter(x => x.id !== b.id) }); say(`${t('removed')}: ${nm}`, () => M(m => { m.blocks.splice(i, 0, b) })) }}><Trash2 size={17} /></button></div>}
      <Body b={b} menu={menu} tasks={tasks} E={fn => M(m => { const x = m.blocks.find(y => y.id === b.id); if (x) fn(x) })} /></section> })}</div>
    {!menu.blocks.length && <div className="void"><p>{t('noBlocks')}</p></div>}
    <div className="row wrap blkadd"><button className="chip" onClick={() => setPick(true)}><Plus size={17} />{t('addBlock')}</button>{menu.blocks.length > 0 && <button className={'chip' + (org ? ' on' : '')} aria-pressed={org} onClick={() => setOrg(!org)}><LayoutGrid size={16} />{t(org ? 'finish' : 'organize')}</button>}</div>
    {pick && <Overlay onClose={() => setPick(false)} label={t('addBlock')}><div className="form"><h2>{t('addBlock')}</h2><Palette blocks={menu.blocks} onAdd={k => { M(m => { m.blocks.push(newBlock(k, t)) }); setPick(false) }} /></div></Overlay>}</>
}
