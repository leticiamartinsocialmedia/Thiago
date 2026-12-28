import { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { seed } from './seed.js'
import { make } from './i18n.js'
import { cloud, push, pull, merge, listen, upload } from './cloud.js'
import { baseOf, diff, stable } from './sync.js'
import { localFile, clearFiles } from './files.js'

const KEY = 'organizador-v1'
export const keys = user => user ? [`${KEY}:${user}`, `${KEY}:${user}:base`] : [KEY]
export const readJson = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

function load() {
  const d = readJson(KEY)
  return d?.v === 1 ? d : seed()
}

// Com `user`, os dados vêm da conta e são sincronizados. Sem ele, ficam só neste navegador.
export function Provider({ children, user, initial, initialBase }) {
  const [db, set] = useState(() => initial || load())
  const [net, setNet] = useState('ok')
  const cur = useRef(db), base = useRef(initialBase || {}), busy = useRef(null), again = useRef(false), wait = useRef()
  cur.current = db
  const [editing, setEditing] = useState(false)
  const [toast, setToast] = useState(null)
  const [ui, setUi] = useState({ item: null, modal: null })
  const timer = useRef()
  const t = useMemo(() => make(db.lang, db.texts), [db.lang, db.texts])
  const say = useCallback((text, undo) => {
    clearTimeout(timer.current); setToast({ text, undo })
    timer.current = setTimeout(() => setToast(null), 6000)
  }, [])
  const up = useCallback(fn => set(old => { const d = structuredClone(old); fn(d); return d }), [])
  useEffect(() => {
    try { localStorage.setItem(keys(user)[0], JSON.stringify(db)) } catch { say(t('saveErr')) }
    document.documentElement.lang = db.lang === 'en' ? 'en' : 'pt-BR'
    if (user && dirty()) later()
  }, [db])

  const dirty = () => { const d = diff(cur.current, base.current); return d.upsert.length + d.remove.length > 0 || cur.current.files.some(f => f.up === false && !f.deleted) }
  const later = (ms = 700) => { clearTimeout(wait.current); wait.current = setTimeout(sync, ms) }
  const saveBase = b => { base.current = b; try { localStorage.setItem(keys(user)[1], JSON.stringify(b)) } catch { /* sem espaço: só reenvia mais tarde */ } }
  // Uma sincronização por vez: anexos, envio do que mudou aqui, depois leitura do servidor.
  const sync = () => {
    if (busy.current) { again.current = true; return busy.current }
    const run = async () => {
      setNet('busy')
      try {
        let fileFail = false
        for (const f of cur.current.files.filter(f => f.up === false && !f.deleted)) {
          try {
            const blob = await localFile(f.id); if (!blob) continue // o arquivo está em outro aparelho
            await upload(f.id, blob); up(d => { const x = d.files.find(y => y.id === f.id); if (x) x.up = true })
          } catch { fileFail = true }
        }
        saveBase(await push(cur.current, base.current))
        const rows = await pull(), b = base.current
        set(now => { const m = merge(now, b, rows).db; return stable(m) === stable(now) ? now : m })
        saveBase(baseOf(rows))
        setNet(fileFail ? 'off' : 'ok'); return !fileFail
      } catch { setNet('off'); return false }
      finally { busy.current = null; if (again.current) { again.current = false; later() } }
    }
    return busy.current = run()
  }
  useEffect(() => {
    if (!user) return
    sync()
    const wake = () => document.visibilityState === 'visible' && later(100), stop = listen(() => later())
    const every = setInterval(wake, 60000)
    addEventListener('online', wake); document.addEventListener('visibilitychange', wake)
    return () => { stop(); clearInterval(every); clearTimeout(wait.current); removeEventListener('online', wake); document.removeEventListener('visibilitychange', wake) }
  }, [user])
  // Só sai depois de garantir que tudo foi enviado; em seguida limpa os dados deste aparelho.
  const logout = async () => {
    await busy.current; const ok = await sync()
    if (!ok || diff(cur.current, base.current).upsert.length) return say(t('logoutErr'))
    clearTimeout(wait.current)
    keys(user).forEach(k => localStorage.removeItem(k)); await clearFiles().catch(() => {})
    await cloud.auth.signOut({ scope: 'local' })
  }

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
  const v = { editing, setEditing, user, net, logout, db, live, up, t, say, trash, go, ui, openItem, modal, toast, setToast }
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
