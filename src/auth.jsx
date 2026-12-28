import { useEffect, useState } from 'react'
import { cloud, setUser, pull } from './cloud.js'
import { Provider, keys, readJson } from './store.jsx'
import { baseOf, fromRows } from './sync.js'
import { seed } from './seed.js'
import { make } from './i18n.js'
import App, { Waves } from './App.jsx'

// Links de convite e de nova senha chegam com o tipo no endereço; lido antes de o cliente limpá-lo.
const viaLink = /type=(recovery|invite)/.test(location.hash)

function Shell({ children, t, flip }) {
  return <main className="login"><section className="hero"><Waves /><h1>{t('welcome')}</h1>
    <button className="round lang" aria-label={t.loc === 'pt-BR' ? 'Switch to English' : 'Mudar para português'} onClick={flip}>{t.loc === 'pt-BR' ? 'EN' : 'PT'}</button></section>{children}</main>
}

function Login({ t }) {
  const [f, set] = useState({ email: '', password: '' }), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const enter = async e => {
    e.preventDefault(); setBusy(true); setMsg('')
    const { error } = await cloud.auth.signInWithPassword(f)
    if (error) { setMsg(t(error.status >= 400 && error.status < 500 ? 'badLogin' : 'netErr')); setBusy(false) }
  }
  const forgot = async () => {
    if (!f.email) return setMsg(t('typeEmail'))
    const { error } = await cloud.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin })
    setMsg(t(error ? 'netErr' : 'sent'))
  }
  return <form className="form" onSubmit={enter}>
    <label>{t('email')}<input id="email" type="email" autoComplete="username" required value={f.email} onChange={e => set({ ...f, email: e.target.value.trim() })} /></label>
    <label>{t('password')}<input id="password" type="password" autoComplete="current-password" required value={f.password} onChange={e => set({ ...f, password: e.target.value })} /></label>
    <p role="status">{msg}</p><button className="ink wide" disabled={busy}>{t('enter')}</button><button type="button" className="link" onClick={forgot}>{t('forgot')}</button></form>
}

function NewPassword({ t, done }) {
  const [p, set] = useState(''), [msg, setMsg] = useState('')
  return <form className="form" onSubmit={async e => { e.preventDefault(); const { error } = await cloud.auth.updateUser({ password: p }); error ? setMsg(t('passErr')) : done() }}>
    <h2>{t('newPass')}</h2><label>{t('password')}<input id="new-password" type="password" autoComplete="new-password" minLength={10} required value={p} onChange={e => set(e.target.value)} /><small>{t('passRule')}</small></label>
    <p role="status">{msg}</p><button className="ink wide">{t('save')}</button></form>
}

function Account({ user, t }) {
  const [start, set] = useState(null), [err, setErr] = useState(false)
  const load = async () => {
    setErr(false); const [k, kb] = keys(user), db = readJson(k)
    if (db?.v === 1) return set({ db, base: readJson(kb) || {} })
    // Primeira vez neste aparelho: lê a conta antes, para nunca pôr exemplos por cima de dados reais.
    try { const rows = await pull(); set(rows.length ? { db: fromRows(rows), base: baseOf(rows) } : { db: seed(), base: {} }) } catch { setErr(true) }
  }
  useEffect(() => { load() }, [])
  if (start) return <Provider user={user} initial={start.db} initialBase={start.base}><App /></Provider>
  return <div className="void" role="status"><p>{t(err ? 'netErr' : 'loading')}</p>{err && <button className="chip" onClick={load}>{t('retry')}</button>}</div>
}

export default function Gate() {
  const [user, set] = useState(undefined), [reset, setReset] = useState(viaLink)
  const [lang, setLang] = useState(() => navigator.language.startsWith('pt') ? 'pt' : 'en'), t = make(lang)
  useEffect(() => {
    if (!cloud) return
    const { data } = cloud.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setReset(true)
      const id = session?.user?.id || null; setUser(id); set(id)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  if (!cloud) return <Provider><App /></Provider>
  if (user === undefined) return null
  const flip = () => setLang(lang === 'pt' ? 'en' : 'pt')
  if (!user) return <Shell t={t} flip={flip}><Login t={t} /></Shell>
  if (reset) return <Shell t={t} flip={flip}><NewPassword t={t} done={() => setReset(false)} /></Shell>
  return <Account key={user} user={user} t={t} />
}
