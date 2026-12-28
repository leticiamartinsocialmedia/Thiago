import { useEffect, useState, useRef } from 'react'
import { Trash2, Plus, FileText, UploadCloud } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { Tick } from './ui.jsx'
import { putFile, getFile } from './files.js'
import { today, isDue } from './dates.js'

export function Notes({ owner }) {
  const { live, up, t, trash } = useApp(), [text, set] = useState('')
  const list = live.notes.filter(n => n.owner === owner).sort((a, b) => b.at - a.at)
  const save = () => { if (!text.trim()) return; up(d => { d.notes.push({ id: uid(), owner, text: text.trim(), at: Date.now() }) }); set('') }
  return <div className="stack">
    <form className="note new" onSubmit={e => { e.preventDefault(); save() }}>
      <textarea id={'note-' + owner} rows={2} value={text} placeholder={t('addNote')} aria-label={t('addNote')} onChange={e => set(e.target.value)} />
      <button className="ink" disabled={!text.trim()}>{t('save')}</button>
    </form>
    {list.map(n => <div className="note" key={n.id}>
      <textarea rows={Math.min(8, Math.ceil(t.L(n.text).length / 46) + t.L(n.text).split('\n').length - 1) || 1} value={t.L(n.text)} aria-label={t('notes')} onChange={e => up(d => { d.notes.find(x => x.id === n.id).text = e.target.value })} />
      <footer><small>{t.fmt(n.at, { dateStyle: 'medium', timeStyle: 'short' })}</small>
        <button className="ghost" aria-label={t('del')} onClick={() => trash('notes', n.id, t('notes'))}><Trash2 size={17} /></button></footer>
    </div>)}
  </div>
}

export function Reminders({ owner }) {
  const { live, up, t, trash } = useApp()
  const [f, set] = useState({ text: '', date: today(), time: '09:00' })
  const list = live.reminders.filter(r => r.owner === owner).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const edit = (id, k, v) => up(d => { const r = d.reminders.find(x => x.id === id); r[k] = v; if (k !== 'text') r.fired = false })
  return <div className="stack">
    <form className="rem new" onSubmit={e => { e.preventDefault(); if (!f.text.trim() || !f.date) return; up(d => { d.reminders.push({ id: uid(), owner, ...f, text: f.text.trim(), done: false }) }); set({ ...f, text: '' }) }}>
      <input id={'rem-' + owner} value={f.text} placeholder={t('addReminder')} aria-label={t('addReminder')} onChange={e => set({ ...f, text: e.target.value })} />
      <input type="date" value={f.date} aria-label={t('due')} onChange={e => set({ ...f, date: e.target.value })} />
      <input type="time" value={f.time} aria-label={t('time')} onChange={e => set({ ...f, time: e.target.value })} />
      <button className="ink sq" aria-label={t('add')} disabled={!f.text.trim()}><Plus size={20} /></button>
    </form>
    {list.map(r => <div className={'rem' + (isDue(r) ? ' hot' : '') + (r.done ? ' is-done' : '')} key={r.id}>
      <Tick on={r.done} label={t.L(r.text)} onClick={() => edit(r.id, 'done', !r.done)} />
      <input value={t.L(r.text)} aria-label={t('reminders')} onChange={e => edit(r.id, 'text', e.target.value)} />
      <input type="date" value={r.date} aria-label={t('due')} onChange={e => e.target.value && edit(r.id, 'date', e.target.value)} />
      <input type="time" value={r.time} aria-label={t('time')} onChange={e => edit(r.id, 'time', e.target.value)} />
      <button className="ghost" aria-label={t('del')} onClick={() => trash('reminders', r.id, t.L(r.text))}><Trash2 size={17} /></button>
    </div>)}
  </div>
}

function FileRow({ f }) {
  const { t, trash } = useApp(), [url, set] = useState('')
  useEffect(() => {
    let u, gone; getFile(f.id).then(b => { if (b && !gone) set(u = URL.createObjectURL(b)) }).catch(() => {})
    return () => { gone = true; u && URL.revokeObjectURL(u) }
  }, [f.id, f.up])
  const img = f.type.startsWith('image/') && f.type !== 'image/svg+xml'
  return <li>
    <div className="thumb">{img && url ? <img src={url} alt="" /> : <FileText size={26} />}</div>
    <div><strong>{f.name}</strong><small>{f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.ceil(f.size / 1024) + ' KB'}</small>
      {f.type.startsWith('audio/') && url && <audio controls src={url} />}</div>
    {url && <a className="ghost" href={url} download={f.name}>{t('open')}</a>}
    <button className="ghost" aria-label={`${t('del')} ${f.name}`} onClick={() => trash('files', f.id, f.name)}><Trash2 size={17} /></button>
  </li>
}

export function Files({ owner }) {
  const { live, up, t, say } = useApp(), [over, setOver] = useState(false), ref = useRef()
  const take = async fs => {
    for (const f of [...fs]) {
      if (f.size > 25 * 1048576) { say(`${t('tooBig')}: ${f.name}`); continue }
      const id = uid()
      try { await putFile(id, f); up(d => { d.files.push({ id, owner, name: f.name, type: f.type || '', size: f.size, at: Date.now(), up: false }) }) }
      catch { say(t('fileErr')) }
    }
  }
  return <div className="stack">
    <button className={'drop' + (over ? ' over' : '')} onClick={() => ref.current.click()} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}>
      <UploadCloud size={24} /><span>{t('dropFiles')}<small>{t('fileLimit')}</small></span></button>
    <input ref={ref} type="file" multiple hidden onChange={e => { take(e.target.files); e.target.value = '' }} />
    <ul className="files">{live.files.filter(f => f.owner === owner).map(f => <FileRow key={f.id} f={f} />)}</ul>
  </div>
}
