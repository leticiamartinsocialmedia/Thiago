import { useEffect, useRef } from 'react'
import { X, Check, Briefcase, GraduationCap, Church, Folder, Bell, Repeat, Paperclip, StickyNote, Heart, Music, House, Wallet, Dumbbell, Plane, BookOpen, Users, Star, Landmark } from 'lucide-react'
import { useApp } from './store.jsx'
import { useSituation, Ed } from './custom.jsx'
import { nextDate, isDone, diff, today, parse } from './dates.js'

export const ICON = { work: Briefcase, study: GraduationCap, church: Church, folder: Folder, landmark: Landmark, book: BookOpen, music: Music, heart: Heart, house: House, wallet: Wallet, sport: Dumbbell, plane: Plane, users: Users, star: Star }

export function Overlay({ onClose, label, kind = 'modal', children }) {
  const ref = useRef(), { t } = useApp()
  useEffect(() => {
    const before = document.activeElement, box = ref.current
    box.focus()
    const key = e => {
      if ([...document.querySelectorAll('[role=dialog]')].at(-1) !== box) return
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const f = [...box.querySelectorAll('button,input,select,textarea,a[href]')].filter(x => !x.disabled && x.offsetParent)
      if (!f.length) return
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box)) { e.preventDefault(); f.at(-1).focus() }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus() }
    }
    addEventListener('keydown', key); document.body.classList.add('locked')
    return () => {
      removeEventListener('keydown', key); before?.focus?.()
      if (!document.querySelector('[role=dialog]')) document.body.classList.remove('locked')
    }
  }, [])
  return <div className={'veil ' + kind} onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className="sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>
      <button className="round x" onClick={onClose} aria-label={t('close')}><X size={20} /></button>
      {children}
    </div>
  </div>
}

export const Seg = ({ options, value, onChange, label, small }) =>
  <div className={'seg' + (small ? ' small' : '')} role="group" aria-label={label}>
    {options.map(o => <button key={o.id} className={value === o.id ? 'on' : ''} aria-pressed={value === o.id} style={o.color && { '--c': o.color }} aria-label={o.icon && !o.text ? o.label : undefined} onClick={() => onChange(o.id)}>
      {o.color && <i className="cdot" />}{o.icon && <o.icon size={18} />}{o.text !== false && (o.text || (!o.icon && (o.k ? <Ed k={o.k} /> : o.label)))}{o.hint && <span className="sm">{o.hint}</span>}{o.n > 0 && <i>{o.n}</i>}
    </button>)}
  </div>

export const Tick = ({ on, onClick, label }) =>
  <button type="button" className={'tick' + (on ? ' on' : '')} role="checkbox" aria-checked={!!on} aria-label={label} onClick={e => { e.stopPropagation(); onClick() }}><span>{on && <Check size={15} strokeWidth={3} />}</span></button>

export function useToggle() {
  const { up } = useApp()
  return (it, day) => up(d => {
    const x = d.items.find(i => i.id === it.id)
    if (x.repeat) {
      const s = new Set(x.doneDates || []), k = day || nextDate(x)
      s.has(k) ? s.delete(k) : s.add(k); x.doneDates = [...s]
    } else x.status = x.status === 'done' ? 'todo' : 'done'
  })
}

export function dueText(t, it) {
  const d = nextDate(it)
  if (!d) return t('noDue')
  const n = diff(d, today()), hour = it.time ? `, ${it.time}` : ''
  if (n === 0) return t('today') + hour
  if (n === 1) return t('tomorrow') + hour
  if (n === -1) return t('yesterday') + hour
  if (n < 0 && it.status !== 'done') return t('lateBy', -n)
  if (n > 0 && n <= 14) return t('dDays', n) + hour
  return t.fmt(parse(d), { day: 'numeric', month: 'short', year: d.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' }).replace(/ de /g, ' ')
}

// Cartão em formato de pasta.
export function FolderCard({ it, showMenu }) {
  const { t, live, openItem } = useApp(), toggle = useToggle(), sit = useSituation()(it)
  const menu = live.menus.find(m => m.id === it.menu)
  const done = !it.repeat && it.status === 'done'
  const tot = it.checks.length, ok = it.checks.filter(c => c.done).length
  const n = c => live[c].filter(x => x.owner === it.id).length
  return <article className={'fold' + (it.priority && !done ? ' dark' : '') + (done ? ' is-done' : '')}>
    <div className="fold-top">
      <span className="tab"><span className={'due' + (sit.id === 'todo' ? '' : ' tint')} style={sit.style}>{dueText(t, it)}</span></span>
      <svg viewBox="0 0 48 48" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0C24 0 22 48 48 48H0Z" /></svg>
      <span className="where">{showMenu ? <><b>{t.L(menu.name)}</b>{!it.repeat && <em>{sit.label}</em>}</> : it.repeat ? t('r_' + it.repeat) : <span className="stt" style={sit.style}><i className="cdot" />{sit.label}</span>}</span>
    </div>
    <div className="fold-body">
      <Tick on={it.repeat ? false : done} onClick={() => toggle(it)} label={`${t('markDone')}: ${t.L(it.title)}`} />
      <button className="open" onClick={() => openItem(it.id)}>
        <strong>{t.L(it.title)}</strong>
        <span className="bits">
          {tot > 0 && <span>{ok}/{tot}</span>}
          {it.repeat && <Repeat size={14} />}
          {n('notes') > 0 && <span><StickyNote size={14} />{n('notes')}</span>}
          {n('reminders') > 0 && <span><Bell size={14} />{n('reminders')}</span>}
          {n('files') > 0 && <span><Paperclip size={14} />{n('files')}</span>}
        </span>
        {tot > 0 && <span className="bar"><i style={{ width: `${ok / tot * 100}%` }} /></span>}
      </button>
    </div>
  </article>
}

export { isDone }
