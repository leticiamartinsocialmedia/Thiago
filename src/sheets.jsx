import { useState } from 'react'
import { Trash2, Plus, ArrowUp, ArrowDown, Flame, RotateCw } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { Overlay, Seg, Tick, useToggle } from './ui.jsx'
import { Notes, Reminders, Files } from './extras.jsx'
import { Ed, StatusEditor, AllTexts, ImageField, useStatuses } from './custom.jsx'
import { ICON } from './ui.jsx'
import { today, add, nextDate } from './dates.js'
import { delFile } from './files.js'

const REPEAT = ['', 'daily', 'weekly', 'monthly'], PARTS = ['time', 'repeat', 'urgent', 'details', 'steps', 'notes', 'reminders', 'files']
export const newField = name => ({ id: uid(), name })
const dueFor = m => m?.days == null ? '' : add(today(), m.days)

function AddLine({ label, onAdd }) {
  const [v, set] = useState('')
  return <form className="addline" onSubmit={e => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); set('') } }}>
    <input value={v} placeholder={label} aria-label={label} onChange={e => set(e.target.value)} /><button className="round soft" aria-label={label}><Plus size={18} /></button></form>
}

const MenuPick = ({ value, onChange, id }) => {
  const { live, t } = useApp()
  return <select id={id} value={value} onChange={e => onChange(e.target.value)}>{live.spaces.map(s => <optgroup key={s.id} label={t.L(s.name)}>{live.menus.filter(m => m.space === s.id && (hasTasks(m) || m.id === value)).map(m => <option key={m.id} value={m.id}>{t.L(m.name)}</option>)}</optgroup>)}</select>
}

import { hasTasks, asModel, newBlock } from './blocks.jsx'
export function NewItem({ menu: m0, day }) {
  const { live, up, t, modal, openItem } = useApp()
  const first = live.menus.find(m => m.id === m0) || live.menus.find(hasTasks)
  const [f, set] = useState({ title: '', menu: first?.id, due: day || dueFor(first), time: '', repeat: '' })
  const menu = live.menus.find(m => m.id === f.menu)
  const save = e => {
    e.preventDefault(); if (!f.title.trim() || !menu) return
    const id = uid()
    up(d => { d.items.push({ id, ...f, title: f.title.trim(), text: '', status: 'todo', priority: false, doneDates: [], values: {}, checks: [] }) })
    modal(null); openItem(id)
  }
  return <Overlay onClose={() => modal(null)} label={t('newItem')}><form className="form" onSubmit={save}>
    <h2>{t('newItem')}</h2>
    <label>{t('title')}<input id="new-title" autoFocus value={f.title} onChange={e => set({ ...f, title: e.target.value })} /></label>
    <label>{t('menu')}<MenuPick id="new-menu" value={f.menu} onChange={v => set({ ...f, menu: v, due: day || dueFor(live.menus.find(m => m.id === v)) })} /></label>
    <p className="hint">{menu?.days == null ? t('manual') : menu.days === 0 ? t('today') : t('defaultIn', menu.days)}</p>
    <div className="three"><label>{t('due')}<input id="new-due" type="date" value={f.due} onChange={e => set({ ...f, due: e.target.value })} /></label>
      <label>{t('time')}<input id="new-time" type="time" value={f.time} onChange={e => set({ ...f, time: e.target.value })} /></label>
      <label>{t('repeat')}<select id="new-repeat" value={f.repeat} onChange={e => set({ ...f, repeat: e.target.value })}>{REPEAT.map(r => <option key={r} value={r}>{t('r_' + r)}</option>)}</select></label></div>
    <button className="ink wide" disabled={!f.title.trim()}>{t('create')}</button>
  </form></Overlay>
}

export function ItemSheet({ id }) {
  const { live, up, t, openItem, trash, say } = useApp(), toggle = useToggle(), statuses = useStatuses()
  const it = live.items.find(i => i.id === id)
  if (!it) return null
  const menu = live.menus.find(m => m.id === it.menu)
  const show = p => !(menu.hide || []).includes(p)
  const E = fn => up(d => fn(d.items.find(i => i.id === id)))
  const check = (cid, fn) => E(x => fn(x.checks.find(c => c.id === cid), x))
  const reviews = () => {
    up(d => { for (const n of [1, 7, 30]) d.reminders.push({ id: uid(), owner: id, text: `${t('review')}: ${t.L(it.title)}`, date: add(today(), n), time: '09:00', done: false }) })
    say(t('reviewsOk'))
  }
  return <Overlay kind="side" onClose={() => openItem(null)} label={t.L(it.title)}><div className="form">
    <textarea className="big" rows={2} value={t.L(it.title)} aria-label={t('title')} onChange={e => E(x => { x.title = e.target.value.replace(/\n/g, ' ') })} />
    {it.repeat ? <button className="ink" onClick={() => toggle(it)}>{t('markDone')}: {nextDate(it).split('-').reverse().slice(0, 2).join('/')}</button>
      : <Seg small label={t('status')} value={it.status} onChange={v => E(x => { x.status = v })} options={statuses} />}
    <div className="three"><label><Ed k="due" /><input id="it-due" type="date" value={it.due} onChange={e => E(x => { x.due = e.target.value })} /></label>
      {show('time') && <label><Ed k="time" /><input id="it-time" type="time" value={it.time} onChange={e => E(x => { x.time = e.target.value })} /></label>}
      {show('repeat') && <label><Ed k="repeat" /><select id="it-repeat" value={it.repeat} onChange={e => E(x => { x.repeat = e.target.value })}>{REPEAT.map(r => <option key={r} value={r}>{t('r_' + r)}</option>)}</select></label>}</div>
    <div className="two"><label><Ed k="menu" /><MenuPick id="it-menu" value={it.menu} onChange={v => E(x => { x.menu = v })} /></label>
      {show('urgent') && <button className={'chip' + (it.priority ? ' on' : '')} aria-pressed={it.priority} onClick={() => E(x => { x.priority = !x.priority })}><Flame size={17} /><Ed k="urgent" /></button>}</div>
    {menu.reviews && <button className="chip" onClick={reviews}><RotateCw size={17} />{t('reviews')}</button>}
    {menu.fields.length > 0 && <div className="two even">{menu.fields.map(f => <label key={f.id}><Ed col="menus" id={menu.id} field={f.id}>{t.L(f.name)}</Ed><input id={'f-' + f.id} value={t.L(it.values[f.id])} onChange={e => E(x => { x.values[f.id] = e.target.value })} /></label>)}</div>}
    <AddLine label={t('addField')} onAdd={v => up(d => { d.menus.find(m => m.id === menu.id).fields.push(newField(v)) })} />
    {show('details') && <label><Ed k="details" /><textarea id="it-text" rows={3} value={t.L(it.text)} placeholder={t('detailsPh')} onChange={e => E(x => { x.text = e.target.value })} /></label>}
    {show('steps') && <section><h3><Ed k="steps" /></h3>
      {it.checks.map(c => <div className={'step' + (c.done ? ' is-done' : '')} key={c.id}><Tick on={c.done} label={t.L(c.text)} onClick={() => check(c.id, y => { y.done = !y.done })} />
        <input value={t.L(c.text)} aria-label={t('steps')} onChange={e => check(c.id, y => { y.text = e.target.value })} />
        <button className="ghost" aria-label={`${t('remove')}: ${t.L(c.text)}`} onClick={() => { const old = it.checks; E(x => { x.checks = x.checks.filter(y => y.id !== c.id) }); say(`${t('remove')}: ${t.L(c.text)}`, () => E(x => { x.checks = old })) }}><Trash2 size={17} /></button></div>)}
      <AddLine label={t('addStep')} onAdd={v => E(x => { x.checks.push({ id: uid(), text: v, done: false }) })} /></section>}
    {show('notes') && <section><h3><Ed k="notes" /></h3><Notes owner={id} /></section>}
    {show('reminders') && <section><h3><Ed k="reminders" /></h3><Reminders owner={id} /></section>}
    {show('files') && <section><h3><Ed k="files" /></h3><Files owner={id} /></section>}
    <button className="danger" onClick={() => { openItem(null); trash('items', id, t.L(it.title)) }}><Trash2 size={17} />{t('del')}</button>
  </div></Overlay>
}

export function EditMenu({ id, back }) {
  const { live, up, t, modal, trash, go, say } = useApp(), m = live.menus.find(x => x.id === id)
  if (!m) return null
  const E = fn => up(d => fn(d.menus.find(x => x.id === id), d))
  const move = k => up(d => {
    const sib = d.menus.filter(x => x.space === m.space && !x.deleted), other = sib[sib.findIndex(x => x.id === id) + k]
    if (!other) return
    const a = d.menus.findIndex(x => x.id === id), b = d.menus.findIndex(x => x.id === other.id);[d.menus[a], d.menus[b]] = [d.menus[b], d.menus[a]]
  })
  return <Overlay onClose={() => modal(back ? { k: 'manage' } : null)} label={t('editMenu')}><div className="form"><h2>{t('editMenu')}</h2>
    <label>{t('name')}<input id="m-name" value={t.L(m.name)} onChange={e => E(x => { x.name = e.target.value })} /></label>
    <label>{t('subtitle')}<input id="m-hint" value={t.L(m.hint)} onChange={e => E(x => { x.hint = e.target.value })} /></label>
    <section><h3>{t('pageLayout')}</h3><Seg small label={t('pageLayout')} value={m.layout === 'blocks' ? 'blocks' : 'tabs'} onChange={v => E(x => { x.layout = v; if (v === 'blocks') x.blocks ||= ['tasks', 'notes', 'reminders', 'files'].map(k => newBlock(k, t)) })} options={[{ id: 'tabs', label: t('layTabs') }, { id: 'blocks', label: t('layBlocks') }]} /><p className="hint small">{t('layHint')}</p></section>
    {hasTasks(m) && <><label>{t('defDays')}<input id="m-days" type="number" min="0" max="999" value={m.days ?? ''} onChange={e => E(x => { x.days = e.target.value === '' ? null : Math.max(0, +e.target.value) })} /><small>{t('defDaysHint')}</small></label>
    <section><h3>{t('fields')}</h3>{m.fields.map(f => <div className="step" key={f.id}><input value={t.L(f.name)} aria-label={t('fields')} onChange={e => E(x => { x.fields.find(y => y.id === f.id).name = e.target.value })} />
      <button className="ghost" aria-label={`${t('remove')}: ${t.L(f.name)}`} onClick={() => { const old = m.fields; E(x => { x.fields = x.fields.filter(y => y.id !== f.id) }); say(`${t('remove')}: ${t.L(f.name)}`, () => E(x => { x.fields = old })) }}><Trash2 size={17} /></button></div>)}
      <AddLine label={t('addField')} onAdd={v => E(x => { x.fields.push(newField(v)) })} /></section>
    <section><h3>{t('parts')}</h3><div className="row wrap">{PARTS.map(p => { const on = !(m.hide || []).includes(p); return <button key={p} className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => E(x => { x.hide = on ? [...(x.hide || []), p] : x.hide.filter(y => y !== p) })}>{t(p)}</button> })}</div></section></>}
    <label>{t('space')}<select id="m-space" value={m.space} onChange={e => E(x => { x.space = e.target.value })}>{live.spaces.map(s => <option key={s.id} value={s.id}>{t.L(s.name)}</option>)}</select></label>
    <div className="row"><button className="chip" onClick={() => move(-1)}><ArrowUp size={17} />{t('up')}</button><button className="chip" onClick={() => move(1)}><ArrowDown size={17} />{t('down')}</button></div>
    <section><button className="chip" onClick={() => { up(d => { (d.models ||= []).push(asModel(m, t.L(m.name))) }); say(t('modelSaved')) }}>{t('asModelB')}</button><p className="hint small">{t('modelHint')}</p></section>
    <button className="danger" onClick={() => { modal(null); go(m.space); trash('menus', id, t.L(m.name)) }}><Trash2 size={17} />{t('del')}</button>
  </div></Overlay>
}

export function EditSpace({ id, back }) {
  const { live, up, t, modal, trash, go } = useApp(), s = live.spaces.find(x => x.id === id)
  if (!s) return null
  const E = fn => up(d => fn(d.spaces.find(x => x.id === id)))
  const move = k => up(d => {
    const sib = d.spaces.filter(x => !x.deleted), other = sib[sib.findIndex(x => x.id === id) + k]
    if (!other) return
    const a = d.spaces.findIndex(x => x.id === id), b = d.spaces.findIndex(x => x.id === other.id);[d.spaces[a], d.spaces[b]] = [d.spaces[b], d.spaces[a]]
  })
  return <Overlay onClose={() => modal(back ? { k: 'manage' } : null)} label={t('editSpace')}><div className="form"><h2>{t('editSpace')}</h2>
    <label>{t('name')}<input id="s-name" value={t.L(s.name)} onChange={e => E(x => { x.name = e.target.value })} /></label>
    <label>{t('subtitle')}<input id="s-sub" value={t.L(s.sub)} onChange={e => E(x => { x.sub = e.target.value })} /></label>
    <div><h3>{t('icon')}</h3><div className="row wrap">{Object.entries(ICON).map(([k, I]) => <button key={k} className={'round soft' + (s.icon === k ? ' sel' : '')} aria-label={`${t('icon')} ${k}`} aria-pressed={s.icon === k} onClick={() => E(x => { x.icon = k })}><I size={20} /></button>)}</div></div>
    <ImageField owner={'space:' + id} label={t('spaceImg')} max={900} />
    <div className="row"><button className="chip" onClick={() => move(-1)}><ArrowUp size={17} />{t('up')}</button><button className="chip" onClick={() => move(1)}><ArrowDown size={17} />{t('down')}</button></div>
    <button className="danger" onClick={() => { modal(null); go('inicio'); trash('spaces', id, t.L(s.name)) }}><Trash2 size={17} />{t('del')}</button>
  </div></Overlay>
}

export function Settings() {
  const { db, up, t, modal, user, net, logout } = useApp()
  const gone = ['spaces', 'menus', 'items', 'notes', 'reminders', 'files'].flatMap(c => db[c].filter(x => x.deleted).map(x => ({ c, x }))).sort((a, b) => b.x.deleted - a.x.deleted)
  const canAsk = 'Notification' in window && Notification.permission === 'default' && window.self === window.top
  // Excluir de vez também remove tudo o que pertence ao item.
  const purge = (c, id) => {
    const kill = { spaces: new Set(), menus: new Set(), items: new Set(), notes: new Set(), reminders: new Set(), files: new Set() }
    kill[c].add(id)
    db.menus.forEach(m => kill.spaces.has(m.space) && kill.menus.add(m.id))
    db.items.forEach(i => kill.menus.has(i.menu) && kill.items.add(i.id))
    for (const k of ['notes', 'reminders', 'files']) db[k].forEach(x => (kill.items.has(x.owner) || kill.menus.has(x.owner) || kill.spaces.has(String(x.owner).replace('space:', ''))) && kill[k].add(x.id))
    kill.files.forEach(f => delFile(f).catch(() => {}))
    up(d => { for (const k in kill) d[k] = d[k].filter(x => !kill[k].has(x.id)) })
  }
  return <Overlay onClose={() => modal(null)} label={t('settings')}><div className="form"><h2>{t('settings')}</h2>
    <label>{t('yourName')}<input id="person" value={db.person} onChange={e => up(d => { d.person = e.target.value })} /></label>
    <div><h3>{t('language')}</h3><Seg small label={t('language')} value={db.lang} onChange={v => up(d => { d.lang = v })} options={[{ id: 'pt', label: 'Português' }, { id: 'en', label: 'English' }]} /></div>
    <button className="chip" onClick={() => modal({ k: 'profile' })}>{t('profile')}</button>
    <button className="chip" onClick={() => modal({ k: 'manage' })}>{t('manage')}</button>
    <StatusEditor /><AllTexts />
    {canAsk && <button className="chip" onClick={() => Notification.requestPermission()}>{t('enable')}</button>}
    {user && <section><h3>{t('account')}</h3><div className="gone"><span>{t('net_' + net)}</span><button className="chip" onClick={logout}>{t('logout')}</button></div></section>}
    <section><h3>{t('trash')}</h3>{!gone.length && <p className="hint">{t('trashEmpty')}</p>}
      {gone.map(({ c, x }) => <div className="gone" key={x.id}><span>{t.L(x.name || x.title || x.text)}</span>
        <button className="chip" onClick={() => up(d => { delete d[c].find(y => y.id === x.id).deleted })}>{t('restore')}</button>
        <button className="ghost" onClick={() => purge(c, x.id)}>{t('forever')}</button></div>)}</section>
  </div></Overlay>
}
