import { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { seed } from './seed.js'
import { make } from './i18n.js'

const KEY = 'organizador-v1'
const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.v === 1) return d } catch { /* sem armazenamento */ }
  return seed()
}

export function Provider({ children }) {
  const [db, set] = useState(load)
  const [toast, setToast] = useState(null)
  const [ui, setUi] = useState({ item: null, modal: null })
  const timer = useRef()
  const t = useMemo(() => make(db.lang), [db.lang])
  const say = useCallback((text, undo) => {
    clearTimeout(timer.current); setToast({ text, undo })
    timer.current = setTimeout(() => setToast(null), 6000)
  }, [])
  const up = useCallback(fn => set(old => { const d = structuredClone(old); fn(d); return d }), [])
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { say(t('saveErr')) }
    document.documentElement.lang = db.lang === 'en' ? 'en' : 'pt-BR'
  }, [db])

  const live = useMemo(() => {
    const spaces = db.spaces.filter(s => !s.deleted), sid = new Set(spaces.map(s => s.id))
    const menus = db.menus.filter(m => !m.deleted && sid.has(m.space)), mid = new Set(menus.map(m => m.id))
    const items = db.items.filter(i => !i.deleted && mid.has(i.menu)), owner = new Set([...mid, ...items.map(i => i.id)])
    const own = a => a.filter(x => !x.deleted && owner.has(x.owner))
    return { spaces, menus, items, notes: own(db.notes), reminders: own(db.reminders), files: own(db.files) }
  }, [db])

  // Toda exclusão passa pela lixeira e pode ser desfeita.
  const trash = useCallback((col, id, label) => {
    up(d => { d[col].find(x => x.id === id).deleted = Date.now() })
    say(`${label} ${t('deleted')}`, () => up(d => { const x = d[col].find(x => x.id === id); if (x) delete x.deleted }))
  }, [t])
  const go = id => { location.hash = id; scrollTo(0, 0) }
  const openItem = id => setUi(u => ({ ...u, item: id }))
  const modal = m => setUi(u => ({ ...u, modal: m }))
  const v = { db, live, up, t, say, trash, go, ui, openItem, modal, toast, setToast }
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
