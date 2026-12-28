// Personalização: textos, imagens, situações e blocos da tela inicial.
import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2, ArrowUp, ArrowDown, Plus, Check, Pencil } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { Overlay, Seg } from './ui.jsx'
import { putFile, getFile } from './files.js'
import { TEXT_KEYS } from './i18n.js'
import { isLate, isDone } from './dates.js'

const BASE = ['todo', 'doing', 'waiting', 'done']
export function useStatuses() {
  const { db, t } = useApp()
  return (db.statuses || BASE.map(id => ({ id }))).map(s => ({ id: s.id, label: s.name || t(s.id), color: colorOf(db, s.id) }))
}
const COLORS = { late: '#e02f3c', todo: '#8b8b92', doing: '#f2bd2b', waiting: '#4a86d9', done: '#2b9a58' }
const colorOf = (db, id) => db.colors?.[id] || COLORS[id] || '#8a63c9'
// Texto preto ou branco, o que tiver mais contraste com a cor escolhida.
const inkOn = c => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b > .19 ? '#19191a' : '#fff' }
// Situação que aparece na tela: atraso vem antes do andamento.
export function useSituation() {
  const { db, t } = useApp(), list = useStatuses()
  return (it, day) => {
    const id = it.repeat ? (day && isDone(it, day) ? 'done' : 'todo') : isLate(it) ? 'late' : it.status, s = list.find(x => x.id === id) || list[0]
    const color = id === 'late' ? colorOf(db, 'late') : s.color
    return { id, color, label: id === 'late' ? t('lateOne') : s.label, style: { '--c': color, '--ci': inkOn(color) } }
  }
}
export const Legend = () => {
  const { db, t } = useApp(), list = useStatuses()
  return <ul className="legend">{[{ id: 'late', label: t('lateOne'), color: colorOf(db, 'late') }, ...list].map(s => <li key={s.id} style={{ '--c': s.color }}><i className="cdot" />{s.label}</li>)}</ul>
}
const ColorPick = ({ id, label }) => { const { db, up, t } = useApp(); return <input type="color" value={colorOf(db, id)} aria-label={`${t('color')}: ${label}`} onChange={e => up(d => { (d.colors ||= {})[id] = e.target.value })} /> }
const own = d => d.statuses ||= BASE.map(id => ({ id }))

// Onde cada texto editável é lido e gravado.
function access(d, w, lang) {
  if (w.key) return { get: () => d.texts?.[lang]?.[w.key], set: v => { ((d.texts ||= {})[lang] ||= {})[w.key] = v } }
  if (w.col === 'me') return { get: () => d.person, set: v => { d.person = v } }
  if (w.col === 'statuses') return { get: () => d.statuses?.find(s => s.id === w.id)?.name, set: v => { own(d).find(s => s.id === w.id).name = v } }
  let o = d[w.col].find(x => x.id === w.id), f = w.f || 'name'
  if (w.field) { o = o.fields.find(x => x.id === w.field); f = 'name' }
  return { get: () => o[f], set: v => { o[f] = v } }
}

// Texto que vira editável, com um toque, quando o modo de edição está ligado.
export function Ed({ k, children, ...w }) {
  const { t, editing, modal } = useApp()
  const value = k ? t(k) : children
  if (!editing) return value
  const go = e => { e.preventDefault(); e.stopPropagation(); modal({ k: 'text', w: { key: k, ...w }, now: k ? t(k) : String(children ?? '') }) }
  return <span className="ed" role="button" tabIndex={0} onClick={go} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && go(e)}>{value || '+'}</span>
}

export function TextModal({ w, now }) {
  const { up, t, db, modal } = useApp(), [v, set] = useState(now)
  const custom = w.key && db.texts?.[db.lang]?.[w.key] != null
  return <Overlay onClose={() => modal(null)} label={t('editText')}><form className="form" onSubmit={e => { e.preventDefault(); if (!v.trim() && w.f !== 'sub' && w.f !== 'hint' && w.col !== 'me') return; up(d => access(d, w, d.lang).set(v.trim())); modal(null) }}>
    <h2>{t('editText')}</h2><label>{t('text')}<input id="edit-text" autoFocus value={v} onChange={e => set(e.target.value)} onFocus={e => e.target.select()} /></label>
    <button className="ink wide">{t('save')}</button>
    {custom && <button type="button" className="link" onClick={() => { up(d => { delete d.texts[d.lang][w.key] }); modal(null) }}>{t('original')}</button>}
  </form></Overlay>
}

export const useImageFile = owner => useApp().db.files.filter(f => f.owner === owner && !f.deleted).sort((a, b) => b.at - a.at)[0]
export function useImage(owner) {
  const f = useImageFile(owner), [img, set] = useState({ id: '', url: '' })
  useEffect(() => {
    if (!f) return
    let u, gone; getFile(f.id).then(b => { if (b && !gone) set({ id: f.id, url: u = URL.createObjectURL(b) }) }).catch(() => {})
    return () => { gone = true; u && URL.revokeObjectURL(u) }
  }, [f?.id, f?.up])
  return f && img.id === f.id ? { url: img.url, pos: f.pos ?? 50, x: f.x ?? 85, fill: !!f.fill } : null
}

// Capa da tela atual: no celular vale a própria, se houver; senão, a do computador.
const phone = matchMedia('(max-width:760px)')
export function useCover() {
  const [small, set] = useState(phone.matches), own = useImageFile('cover-m')
  useEffect(() => { const f = () => set(phone.matches); phone.addEventListener('change', f); return () => phone.removeEventListener('change', f) }, [])
  return useImage(small && own ? 'cover-m' : 'cover')
}

// Capa que aceita qualquer formato: a foto inteira por cima dela mesma desfocada, ou preenchendo com corte.
export function CoverArt({ img }) {
  const [r, set] = useState(0)
  // No celular a foto fica acima do texto; o bloco usa a proporção dela para reservar a altura.
  const ratio = el => { const v = el.naturalWidth / el.naturalHeight; set(v); el.closest('.hero')?.style.setProperty('--r', v) }
  if (img.fill) return <div className="cover"><img className="full" src={img.url} alt="" onLoad={e => ratio(e.target)} style={{ objectPosition: `50% ${img.pos}%` }} /></div>
  return <div className="cover"><img className="blur" src={img.url} alt="" />
    <img className="whole" src={img.url} alt="" onLoad={e => ratio(e.target)} style={{ '--r': r || 1, '--x': img.x / 100, opacity: r ? 1 : 0 }} /></div>
}

// Reduz a foto antes de guardar: abre rápido no celular e ocupa pouco espaço.
async function shrink(file, max) {
  const b = await createImageBitmap(file), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas')
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k)
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height)
  const out = await new Promise(ok => c.toBlob(ok, 'image/webp', .86))
  if (!out) throw new Error('image')
  return out
}

export function ImageField({ owner, label, max = 1600, wide, tall, hint }) {
  const { up, t, say, trash } = useApp(), ref = useRef(), f = useImageFile(owner), img = useImage(owner), [busy, setBusy] = useState(false)
  const take = async file => {
    if (!file) return
    setBusy(true)
    try {
      const blob = await shrink(file, max), id = uid(); await putFile(id, blob)
      up(d => { // a anterior vai para a lixeira
        d.files.forEach(x => { if (x.owner === owner && !x.deleted) x.deleted = Date.now() })
        d.files.push({ id, owner, name: label, type: blob.type, size: blob.size, at: Date.now(), up: false, pos: 50 })
      })
    } catch { say(t('imgErr')) }
    setBusy(false)
  }
  return <div className="imgf"><h3>{label}</h3>{hint && <p className="hint small">{hint}</p>}
    <button type="button" className={'pick' + (wide ? ' wide' : '') + (tall ? ' tall' : '')} disabled={busy} aria-label={`${t(f ? 'changeImg' : 'addImg')}: ${label}`} onClick={() => ref.current.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files[0]) }}>
      {img ? wide ? <CoverArt img={img} /> : <img src={img.url} alt="" /> : <ImagePlus size={26} />}</button>
    <div className="row"><button type="button" className="chip" disabled={busy} onClick={() => ref.current.click()}>{t(f ? 'changeImg' : 'addImg')}</button>
      {f && <button type="button" className="ghost" aria-label={`${t('remove')}: ${label}`} onClick={() => trash('files', f.id, label)}><Trash2 size={17} /></button>}</div>
    {wide && f && <Seg small label={t('imgFit')} value={f.fill ? 'fill' : 'fit'} onChange={v => up(d => { d.files.find(x => x.id === f.id).fill = v === 'fill' })} options={[{ id: 'fit', label: t('fitWhole') }, { id: 'fill', label: t('fitFill') }]} />}
    {wide && f && (f.fill || !tall) && <label>{t('imgPos')}<input id={'pos-' + owner} type="range" min="0" max="100" value={f.fill ? f.pos ?? 50 : f.x ?? 85} onChange={e => up(d => { const x = d.files.find(y => y.id === f.id); x[x.fill ? 'pos' : 'x'] = +e.target.value })} /></label>}
    <input ref={ref} type="file" accept="image/*" hidden onChange={e => { take(e.target.files[0]); e.target.value = '' }} /></div>
}

export function Profile() {
  const { db, up, t, modal } = useApp()
  return <Overlay onClose={() => modal(null)} label={t('profile')}><div className="form"><h2>{t('profile')}</h2>
    <ImageField owner="cover" label={t('coverPc')} max={2000} wide />
    <section><ImageField owner="cover-m" label={t('coverPhone')} hint={t('coverPhoneHint')} max={1400} wide tall /></section>
    <div className="two even"><label>{t('greeting')}<input id="p-hello" value={t('hello')} onChange={e => up(d => { ((d.texts ||= {})[d.lang] ||= {}).hello = e.target.value })} /></label>
      <label>{t('yourName')}<input id="p-name" value={db.person} onChange={e => up(d => { d.person = e.target.value })} /></label></div></div></Overlay>
}

export const BLOCKS = ['stats', 'spaces', 'upcoming', 'panel']
export const homeOf = db => ({ off: db.home?.off || [], flip: !!db.home?.flip })
export function HomeBlocks() {
  const { db, up, t } = useApp(), h = homeOf(db)
  return <section className="blocks"><h2>{t('blocks')}</h2><div className="row wrap">{BLOCKS.map(b => { const on = !h.off.includes(b)
    return <button key={b} className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => up(d => { const x = homeOf(d); d.home = { ...x, off: on ? [...x.off, b] : x.off.filter(y => y !== b) } })}>{on && <Check size={16} />}{t('b_' + b)}</button> })}
    <button className="chip" onClick={() => up(d => { const x = homeOf(d); d.home = { ...x, flip: !x.flip } })}><ArrowUp size={16} /><ArrowDown size={16} />{t('swap')}</button></div></section>
}

export function StatusEditor() {
  const { db, up, t, say } = useApp(), list = useStatuses(), [v, set] = useState('')
  const drop = s => {
    const old = db.statuses, ids = db.items.filter(i => i.status === s.id).map(i => i.id)
    up(d => { d.statuses = own(d).filter(x => x.id !== s.id); d.items.forEach(i => { if (i.status === s.id) i.status = 'todo' }) })
    say(`${t('remove')}: ${s.label}`, () => up(d => { if (old) d.statuses = old; else delete d.statuses; d.items.forEach(i => { if (ids.includes(i.id)) i.status = s.id }) }))
  }
  return <section><h3>{t('statuses')}</h3>
    <div className="step"><ColorPick id="late" label={t('lateOne')} /><input value={t('lateOne')} aria-label={t('lateOne')} onChange={e => up(d => { ((d.texts ||= {})[d.lang] ||= {}).lateOne = e.target.value })} /></div>
    {list.map(s => <div className="step" key={s.id}><ColorPick id={s.id} label={s.label} /><input value={s.label} aria-label={t('status')} onChange={e => up(d => { own(d).find(x => x.id === s.id).name = e.target.value })} />
      {s.id !== 'todo' && s.id !== 'done' && <button className="ghost" aria-label={`${t('remove')}: ${s.label}`} onClick={() => drop(s)}><Trash2 size={17} /></button>}</div>)}
    <form className="addline" onSubmit={e => { e.preventDefault(); if (!v.trim()) return; up(d => { const l = own(d); l.splice(l.findIndex(x => x.id === 'done'), 0, { id: 's' + uid(), name: v.trim() }) }); set('') }}>
      <input value={v} placeholder={t('newStatus')} aria-label={t('newStatus')} onChange={e => set(e.target.value)} /><button className="round soft" aria-label={t('newStatus')}><Plus size={18} /></button></form>
    {db.colors && <button type="button" className="link" onClick={() => up(d => { delete d.colors })}>{t('colorsBack')}</button>}
    <p className="hint small">{t('statusHint')}</p></section>
}

export function AllTexts() {
  const { db, up, t } = useApp(), mine = db.texts?.[db.lang] || {}
  return <details className="texts"><summary>{t('allTexts')}</summary><div className="form">{TEXT_KEYS.map(k => <label key={k}>{t.base(k)}<input id={'t-' + k} value={mine[k] ?? t.base(k)} onChange={e => up(d => { const x = (d.texts ||= {})[d.lang] ||= {}; if (e.target.value === t.base(k)) delete x[k]; else x[k] = e.target.value })} /></label>)}</div></details>
}

export const EditBtn = () => { const { t, editing, setEditing } = useApp(); return <button className="chip editbtn" aria-label={t(editing ? 'finish' : 'customize')} aria-pressed={editing} onClick={() => setEditing(!editing)}><Pencil size={16} /><span>{t(editing ? 'finish' : 'customize')}</span></button> }
export const EditBar = () => { const { t, editing, setEditing } = useApp(); return editing ? <div className="editbar" role="status"><span>{t('editTip')}</span><button onClick={() => setEditing(false)}>{t('finish')}</button></div> : null }
