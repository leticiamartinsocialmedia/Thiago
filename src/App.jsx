import { useEffect, useMemo, useRef, useState } from 'react'
import { Home, CalendarDays, Search, Bell, Plus, Settings as Gear, ChevronLeft, ChevronRight, ArrowUpRight, List, Columns3, SlidersHorizontal, X, ImagePlus } from 'lucide-react'
import { useApp } from './store.jsx'
import { Seg, FolderCard, ICON, Tick, useToggle, dueText } from './ui.jsx'
import { Notes, Reminders, Files } from './extras.jsx'
import { Ed, TextModal, Profile, useImage, useCover, CoverArt, HomeBlocks, homeOf, EditBtn, EditBar, useStatuses, useSituation, Legend } from './custom.jsx'
import { NewMenu, NewSpace, ManageMenus } from './menus.jsx'
import { BlockPage, hasTasks, blockText } from './blocks.jsx'
import { NewItem, ItemSheet, EditMenu, EditSpace, Settings } from './sheets.jsx'
import { today, add, parse, iso, occursOn, isDone, isLate, isDue, nextDate, diff } from './dates.js'
import { liturgy } from './liturgy.js'

const useHash = () => {
  const [h, set] = useState(location.hash.slice(1))
  useEffect(() => { const f = () => set(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return h
}
const isOpen = i => !!i.repeat || i.status !== 'done'
const byDate = (a, b) => (nextDate(a) || '9').localeCompare(nextDate(b) || '9') || (a.time || '99').localeCompare(b.time || '99')
const cap = s => s[0].toUpperCase() + s.slice(1)

export const Waves = () => <svg className="waves" viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M-20 ${190 + i * 5} C 140 ${230 - i * 9}, 250 ${30 + i * 11}, 420 ${130 + i * 3} S 640 ${-30 + i * 13}, 830 ${60 + i * 8}`} />)}</svg>

function Strip({ day, set }) {
  const { t, live } = useApp(), start = add(day, -3)
  return <div className="strip"><button className="round soft" aria-label={t('prev')} onClick={() => set(add(day, -7))}><ChevronLeft size={18} /></button>
    {Array.from({ length: 7 }, (_, i) => add(start, i)).map(d => <button key={d} className={'d' + (d === day ? ' on' : '')} aria-pressed={d === day} aria-label={t.fmt(parse(d), { dateStyle: 'full' })} onClick={() => set(d)}>
      <b>{+d.slice(8)}</b><span>{t.fmt(parse(d), { weekday: 'short' }).replace('.', '')}</span><i className={live.items.some(x => occursOn(x, d)) ? 'has' : ''} /></button>)}
    <button className="round soft" aria-label={t('next')} onClick={() => set(add(day, 7))}><ChevronRight size={18} /></button></div>
}

function Timeline({ day, filter = () => true }) {
  const { t, live, openItem, up, modal } = useApp(), toggle = useToggle(), sit = useSituation()
  const find = o => live.items.find(i => i.id === o)
  const rows = [
    ...live.items.filter(i => filter(i.menu) && occursOn(i, day)).map(i => ({ k: i.id, time: i.time, title: i.title, menu: i.menu, dark: i.priority, s: sit(i, day), done: isDone(i, day), tick: () => toggle(i, day), open: () => openItem(i.id) })),
    ...live.reminders.filter(r => r.date === day && filter(find(r.owner)?.menu || r.owner)).map(r => { const i = find(r.owner); return { k: r.id, bell: true, time: r.time, title: r.text, menu: i?.menu || r.owner, done: r.done, tick: () => up(d => { const x = d.reminders.find(y => y.id === r.id); x.done = !x.done }), open: () => i ? openItem(i.id) : (location.hash = r.owner) } }),
  ].sort((a, b) => (a.time || '').localeCompare(b.time || ''))
  if (!rows.length) return <div className="void"><p>{t('freeDay')}</p><button className="chip" onClick={() => modal({ k: 'item', day })}><Plus size={17} />{t('add')}</button></div>
  return <ol className="line">{rows.map(r => <li key={r.k} style={r.s?.style} className={(r.dark ? 'dark' : '') + (r.done ? ' is-done' : '')}>
    <button className="open" onClick={r.open}><span className="h"><strong>{t.L(r.title)}</strong>{r.time && <time>{r.time}</time>}</span>
      <small>{r.bell && <Bell size={13} />}{t.L(live.menus.find(m => m.id === r.menu)?.name)}{r.s && r.s.id !== 'todo' && <span className="stt"><i className="cdot" />{r.s.label}</span>}</small></button>
    <Tick on={r.done} onClick={r.tick} label={`${t('markDone')}: ${t.L(r.title)}`} /></li>)}</ol>
}

function Month({ day, set, filter = () => true, church }) {
  const { t, live } = useApp(), sit = useSituation(), d0 = parse(day)
  const first = new Date(d0.getFullYear(), d0.getMonth(), 1), start = add(iso(first), -first.getDay())
  const weeks = Math.ceil((first.getDay() + new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate()) / 7)
  const shift = n => { const last = new Date(d0.getFullYear(), d0.getMonth() + n + 1, 0).getDate(); set(iso(new Date(d0.getFullYear(), d0.getMonth() + n, Math.min(d0.getDate(), last)))) }
  const items = live.items.filter(i => filter(i.menu))
  return <div className="month"><header><h2>{cap(t.fmt(d0, { month: 'long', year: 'numeric' }))}</h2>
    <div className="row"><button className="round soft" aria-label={t('prev')} onClick={() => shift(-1)}><ChevronLeft size={18} /></button><button className="chip" onClick={() => set(today())}>{t('today')}</button><button className="round soft" aria-label={t('next')} onClick={() => shift(1)}><ChevronRight size={18} /></button></div></header>
    <div className="grid7 dow">{Array.from({ length: 7 }, (_, i) => <span key={i}>{t.fmt(parse(add(start, i)), { weekday: 'short' }).replace('.', '')}</span>)}</div>
    <div className="grid7">{Array.from({ length: weeks * 7 }, (_, i) => add(start, i)).map(d => {
      const list = items.filter(x => occursOn(x, d)).sort((a, b) => (a.time || '').localeCompare(b.time || '')), lit = church && liturgy(d)
      return <button key={d} className={'cell' + (d.slice(0, 7) !== day.slice(0, 7) ? ' out' : '') + (d === day ? ' on' : '') + (d === today() ? ' now' : '')} aria-pressed={d === day} aria-label={`${t.fmt(parse(d), { dateStyle: 'long' })}, ${list.length} ${t('tasks')}${lit?.feast ? ', ' + t.L(lit.feast) : ''}`} onClick={() => set(d)}>
        <b>{+d.slice(8)}{lit && <i className="lit" style={{ background: lit.color }} />}</b>
        {lit?.feast && <em>{t.L(lit.feast)}</em>}
        {list.slice(0, 2).map(x => <span key={x.id} style={sit(x, d).style} className={isDone(x, d) ? 'is-done' : ''}>{t.L(x.title)}</span>)}
        {list.length > 2 && <small>+{list.length - 2}</small>}{list.length > 0 && <u>{list.slice(0, 3).map(x => <i key={x.id} style={sit(x, d).style} />)}</u>}</button>
    })}</div><Legend /></div>
}

const Lit = ({ day }) => { const { t } = useApp(), l = liturgy(day); return <span className="season"><i className="lit" style={{ background: l.color }} />{t.L(l.season)}{l.feast && `: ${t.L(l.feast)}`}</span> }

function SpaceCard({ s, n }) {
  const { t, go } = useApp(), I = ICON[s.icon] || ICON.folder, img = useImage('space:' + s.id)
  return <button className="space" onClick={() => go(s.id)}><span className="ic">{img ? <img src={img.url} alt="" /> : <I size={22} />}</span><strong><Ed col="spaces" id={s.id}>{t.L(s.name)}</Ed></strong><small><Ed col="spaces" id={s.id} f="sub">{t.L(s.sub)}</Ed></small><span className="foot"><span>{n} <Ed k="openN" /></span><span className="go"><ArrowUpRight size={18} /></span></span></button>
}

function HomePage() {
  const { t, live, go, db, up, say, modal, editing } = useApp(), [day, set] = useState(today()), sit = useSituation(), cover = useCover(), blk = homeOf(db), on = b => !blk.off.includes(b)
  const open = live.items.filter(isOpen).sort(byDate), late = open.filter(isLate)
  const td = live.items.filter(i => occursOn(i, today()) && !isDone(i, today()))
  const wk = open.filter(i => { const d = nextDate(i); return d && diff(d, today()) > 0 && diff(d, today()) <= 7 })
  return <main className={'home' + (on('panel') ? '' : ' solo')}>
    <div className="left">
      <section className={'hero' + (cover ? ' pic' : '')}>{cover ? <CoverArt img={cover} /> : <Waves />}
        <div className="top"><div><p>{cap(t.fmt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
        <h1><Ed k="hello" />{(db.person || editing) && <>, <b><Ed col="me">{db.person}</Ed></b></>}!</h1></div></div>
        {on('stats') && <div className="stats">{[[td, 'today'], [late, 'late'], [wk, 'week']].map(([a, k]) => <button key={k} onClick={() => go('agenda')}><b>{a.length}</b><Ed k={k} />{k === 'late' && a.length > 0 && <i className="cdot" style={sit(a[0]).style} />}</button>)}</div>}
        <div className="row wrap tools"><button className="chip editbtn" aria-label={t(cover ? 'changeBg' : 'addBg')} onClick={() => modal({ k: 'profile' })}><ImagePlus size={17} /><span className="lg">{t(cover ? 'changeBg' : 'addBg')}</span><span className="sm">{t('bgShort')}</span></button><EditBtn /></div></section>
      {editing && <HomeBlocks />}
      {on('spaces') && <section style={{ order: blk.flip ? 2 : 1 }}><header className="hd"><h2><Ed k="spaces" /></h2><button className="link" onClick={() => modal({ k: 'manage' })}>{t('manage')}</button></header><div className="spaces">{live.spaces.map(s => { const ids = live.menus.filter(m => m.space === s.id).map(m => m.id); return <SpaceCard key={s.id} s={s} n={open.filter(i => ids.includes(i.menu)).length} /> })}
        <button className="space plus" onClick={() => modal({ k: 'newSpace' })}><Plus size={22} /><Ed k="newSpace" /></button></div></section>}
      {on('upcoming') && <section style={{ order: blk.flip ? 1 : 2 }}><header className="hd"><h2><Ed k="upcoming" /></h2><button className="link" onClick={() => go('agenda')}><Ed k="seeAll" /></button></header>
        <div className="folds">{open.filter(i => i.due).slice(0, 6).map(i => <FolderCard key={i.id} it={i} showMenu />)}</div></section>}
      {db.items.some(i => i.example) && <div className="exbar"><span>{t('exampleBar')}</span><button className="chip" onClick={() => { const old = structuredClone(db); up(d => { for (const c of ['items', 'notes', 'reminders']) d[c] = d[c].filter(x => !x.example) }); say(t('cleared'), () => up(d => { for (const c of ['items', 'notes', 'reminders']) d[c].push(...old[c].filter(x => x.example)) })) }}>{t('clearEx')}</button></div>}
    </div>
    {on('panel') && <aside className="panel"><header><h2>{day === today() ? <Ed k="today" /> : cap(t.fmt(parse(day), { weekday: 'long' }))}</h2><Lit day={day} /></header><Strip day={day} set={set} /><Timeline day={day} /></aside>}
  </main>
}

function Agenda() {
  const { t, live } = useApp(), [day, set] = useState(today()), [sp, setSp] = useState('all')
  const ok = m => sp === 'all' || live.menus.find(x => x.id === m)?.space === sp
  return <main><div className="hd top"><h1><Ed k="agenda" /></h1><Seg small label={t('spaces')} value={sp} onChange={setSp} options={[{ id: 'all', label: t('all') }, ...live.spaces.map(s => ({ id: s.id, label: t.L(s.name) }))]} /></div>
    <div className="cal"><Month day={day} set={set} filter={ok} church /><aside className="panel"><header><h2>{cap(t.fmt(parse(day), { weekday: 'long', day: 'numeric' }))}</h2><Lit day={day} /></header><Timeline day={day} filter={ok} /></aside></div></main>
}

function MenuPage({ space, menu }) {
  const { t, live, up, go, modal } = useApp(), [tab, setTab] = useState('tasks'), [day, set] = useState(today())
  const menus = live.menus.filter(m => m.space === space.id), church = space.id === 'igreja', statuses = useStatuses()
  const items = menu ? live.items.filter(i => i.menu === menu.id).sort((a, b) => isOpen(b) - isOpen(a) || byDate(a, b)) : []
  const n = c => live[c].filter(x => x.owner === menu?.id).length
  const drop = (e, s) => { e.preventDefault(); const id = e.dataTransfer.getData('text'); up(d => { const x = d.items.find(i => i.id === id); if (x) x.status = s }) }
  const active = useRef(); useEffect(() => { active.current?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [menu?.id])
  const viewSeg = menu && <Seg small label={t('cal')} value={menu.view} onChange={v => up(d => { d.menus.find(m => m.id === menu.id).view = v })} options={[{ id: 'list', label: t('list'), icon: List, hint: t('list') }, { id: 'board', label: t('board'), icon: Columns3, hint: t('board') }, { id: 'cal', label: t('cal'), icon: CalendarDays, hint: t('cal') }]} />
  const views = menu && <>
        {menu.view === 'list' && (items.length ? <div className="folds">{items.map(i => <FolderCard key={i.id} it={i} />)}</div> : <div className="void"><p>{t('empty')}</p></div>)}
        {menu.view === 'board' && <div className="board">{statuses.map(({ id: s, label, color }, n) => { const l = items.filter(i => i.status === s || (!n && !statuses.some(x => x.id === i.status))); return <div key={s} className="col" onDragOver={e => e.preventDefault()} onDrop={e => drop(e, s)}><h3 style={{ '--c': color }}><i className="cdot" /><Ed col="statuses" id={s}>{label}</Ed><i>{l.length}</i></h3>{l.map(i => <div key={i.id} draggable onDragStart={e => e.dataTransfer.setData('text', i.id)}><FolderCard it={i} /></div>)}</div> })}</div>}
        {menu.view === 'cal' && <><Month day={day} set={set} filter={m => m === menu.id} church={church} /><h3 className="dayh">{cap(t.fmt(parse(day), { weekday: 'long', day: 'numeric', month: 'long' }))}{church && <Lit day={day} />}</h3><Timeline day={day} filter={m => m === menu.id} />{items.some(i => !i.due && isOpen(i)) && <><h3 className="dayh">{t('noDue')}</h3><div className="folds">{items.filter(i => !i.due && isOpen(i)).map(i => <FolderCard key={i.id} it={i} />)}</div></>}</>}
  </>
  return <main><div className="hd top sp"><div><h1><Ed col="spaces" id={space.id}>{t.L(space.name)}</Ed></h1><p className="sub"><Ed col="spaces" id={space.id} f="sub">{t.L(space.sub)}</Ed></p>{church && <Lit day={today()} />}</div><div className="row wrap"><EditBtn /><button className="chip" aria-label={t('editSpace')} onClick={() => modal({ k: 'space', id: space.id })}><SlidersHorizontal size={17} /><span>{t('editSpace')}</span></button></div></div>
    <div className="work"><nav className="menus" aria-label={t.L(space.name)}>{menus.map(m => <button key={m.id} ref={m.id === menu?.id ? active : null} className={m.id === menu?.id ? 'on' : ''} aria-current={m.id === menu?.id ? 'page' : undefined} onClick={() => { setTab('tasks'); go(m.id) }}><span><Ed col="menus" id={m.id}>{t.L(m.name)}</Ed></span>{hasTasks(m) && <i>{live.items.filter(i => i.menu === m.id && isOpen(i)).length}</i>}</button>)}
      <button className="plus" onClick={() => modal({ k: 'newMenu', space: space.id })}><Plus size={18} /><Ed k="newMenu" /></button><button className="plus" onClick={() => modal({ k: 'manage' })}><SlidersHorizontal size={18} />{t('manage')}</button></nav>
      {menu ? <section className="sheetlet"><header className="hd"><div><h2><Ed col="menus" id={menu.id}>{t.L(menu.name)}</Ed></h2><p className="sub"><Ed col="menus" id={menu.id} f="hint">{t.L(menu.hint) || (!hasTasks(menu) ? '' : menu.days == null ? t('manual') : t('defaultIn', menu.days))}</Ed></p></div>
        <div className="row"><button className="round soft" aria-label={t('editMenu')} onClick={() => modal({ k: 'menu', id: menu.id })}><SlidersHorizontal size={18} /></button>{hasTasks(menu) && <button className="ink" onClick={() => modal({ k: 'item', menu: menu.id })}><Plus size={18} /><Ed k="newItem" /></button>}</div></header>
        {menu.layout === 'blocks' ? <BlockPage key={menu.id} menu={menu} tasks={<><div className="bar2">{viewSeg}</div>{views}</>} /> : <><div className="hd bar2"><Seg small label={t.L(menu.name)} value={tab} onChange={setTab} options={[{ id: 'tasks', k: 'tasks', label: t('tasks') }, { id: 'notes', k: 'notes', label: t('notes'), n: n('notes') }, { id: 'reminders', k: 'reminders', label: t('reminders'), n: n('reminders') }, { id: 'files', k: 'files', label: t('files'), n: n('files') }]} />
          {tab === 'tasks' && viewSeg}</div>
        {tab === 'notes' && <Notes key={menu.id} owner={menu.id} />}{tab === 'reminders' && <Reminders key={menu.id} owner={menu.id} />}{tab === 'files' && <Files owner={menu.id} />}
        {tab === 'tasks' && views}</>}
      </section> : <div className="void"><p>{t('emptyX')}</p><button className="ink" onClick={() => modal({ k: 'newMenu', space: space.id })}><Plus size={18} />{t('newMenu')}</button></div>}</div></main>
}

function BellBox() {
  const { t, live, openItem, go } = useApp(), [open, set] = useState(false), [tab, setTab] = useState('all'), box = useRef()
  const late = live.items.filter(isLate).map(i => ({ id: i.id, kind: 'late', title: i.title, sub: live.menus.find(m => m.id === i.menu).name, when: dueText(t, i), act: () => openItem(i.id) }))
  const rem = live.reminders.filter(isDue).map(r => { const i = live.items.find(x => x.id === r.owner); return { id: r.id, kind: 'reminders', title: r.text, sub: i?.title || live.menus.find(m => m.id === r.owner)?.name, when: r.time || t('today'), act: () => i ? openItem(i.id) : go(r.owner) } })
  const all = [...rem, ...late], list = all.filter(x => tab === 'all' || x.kind === tab)
  useEffect(() => { if (!open) return; const f = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current.contains(e.target)) set(false) }; addEventListener('mousedown', f); addEventListener('keydown', f); return () => { removeEventListener('mousedown', f); removeEventListener('keydown', f) } }, [open])
  return <div className="bell" ref={box}><button className="round" aria-label={`${t('notif')}: ${all.length}`} aria-expanded={open} onClick={() => set(!open)}><Bell size={21} fill="currentColor" />{all.length > 0 && <i>{all.length}</i>}</button>
    {open && <div className="pop"><div className="tabs">{['all', 'late', 'reminders'].map(k => <button key={k} className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}><span>{t(k)}</span></button>)}</div>
      <div className="list">{list.map(x => <button key={x.id} onClick={() => { set(false); x.act() }}><span className={'dot ' + x.kind}>{x.kind === 'late' ? <CalendarDays size={18} /> : <Bell size={18} />}</span><span><strong>{t.L(x.title)}</strong><small>{t.L(x.sub)}</small></span><time>{x.when}</time></button>)}{!list.length && <p>{t('noNotif')}</p>}</div></div>}</div>
}

function Find() {
  const { t, live, openItem, go } = useApp(), [q, set] = useState('')
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const res = useMemo(() => {
    const k = norm(q.trim()); if (!k) return []
    const hit = s => norm(t.L(s)).includes(k), own = id => { const i = live.items.find(x => x.id === id); return () => i ? openItem(id) : go(id) }
    return [...live.menus.filter(m => hit(m.name) || blockText(m).some(hit)).map(m => ({ id: m.id, a: m.name, b: t('menu'), f: () => go(m.id) })),
      ...live.items.filter(i => hit(i.title) || hit(i.text) || Object.values(i.values).some(hit)).map(i => ({ id: i.id, a: i.title, b: live.menus.find(m => m.id === i.menu).name, f: () => openItem(i.id) })),
      ...live.notes.filter(n => hit(n.text)).map(n => ({ id: n.id, a: n.text, b: t('notes'), f: own(n.owner) })),
      ...live.files.filter(f => hit(f.name)).map(f => ({ id: f.id, a: f.name, b: t('files'), f: own(f.owner) }))].slice(0, 8)
  }, [q, live, t])
  return <div className="find" onKeyDown={e => e.key === 'Escape' && set('')}><Search size={19} /><input id="search" value={q} placeholder={t('search')} aria-label={t('search')} onChange={e => set(e.target.value)} />{q && <button className="ghost" aria-label={t('close')} onClick={() => set('')}><X size={17} /></button>}
    {q.trim() && <div className="pop"><div className="list">{res.map(r => <button key={r.id} onClick={() => { set(''); r.f() }}><span><strong>{t.L(r.a)}</strong><small>{t.L(r.b)}</small></span></button>)}{!res.length && <p>{t('noResults')}</p>}</div></div>}</div>
}

export default function App() {
  const { t, live, db, up, go, ui, modal, openItem, toast, setToast, say } = useApp(), h = useHash(), [, tick] = useState(0)
  useEffect(() => { const f = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(f) }, [])
  // Enquanto a página está aberta, avisa uma vez quando chega a hora de cada lembrete.
  useEffect(() => {
    const due = live.reminders.filter(r => isDue(r) && !r.fired && r.date === today()); if (!due.length) return
    up(d => due.forEach(r => { d.reminders.find(x => x.id === r.id).fired = true }))
    due.forEach(r => { say(t.L(r.text)); try { if (window.Notification?.permission === 'granted') new Notification(t.L(r.text)) } catch { /* Android exige service worker */ } })
  })
  const menu = live.menus.find(m => m.id === h), space = live.spaces.find(s => s.id === (menu?.space || h))
  const cur = space?.id || (h === 'agenda' ? 'agenda' : 'inicio')
  const nav = [{ id: 'inicio', n: t('home'), I: Home }, ...live.spaces.map(s => ({ id: s.id, n: t.L(s.name), I: ICON[s.icon] || ICON.folder })), { id: 'agenda', n: t('agenda'), I: CalendarDays }]
  const m = ui.modal, bar = useRef()
  // Ao trocar de página: volta ao topo e deixa o item aberto à vista na barra.
  useEffect(() => { scrollTo(0, 0); const n = bar.current, b = n?.querySelector('.on'); if (b) n.scrollLeft = b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2 }, [cur])
  return <>
    <header className="bar"><Find /><nav className="nav" ref={bar} aria-label={t('menu')}>{nav.map(({ id, n, I }) => <button key={id} className={cur === id ? 'on' : ''} aria-current={cur === id ? 'page' : undefined} onClick={() => go(id)} aria-label={n}><I size={20} /><span>{live.spaces.some(s => s.id === id) ? <Ed col="spaces" id={id}>{n}</Ed> : <Ed k={id === 'agenda' ? 'agenda' : 'home'} />}</span></button>)}</nav>
      <div className="row end"><button className="round lang" aria-label={db.lang === 'pt' ? 'Switch to English' : 'Mudar para português'} onClick={() => up(d => { d.lang = d.lang === 'pt' ? 'en' : 'pt' })}>{db.lang === 'pt' ? 'EN' : 'PT'}</button><BellBox /><button className="round" aria-label={t('settings')} onClick={() => modal({ k: 'settings' })}><Gear size={20} /></button></div></header>
    {space ? <MenuPage space={space} menu={menu || live.menus.find(x => x.space === space.id)} /> : cur === 'agenda' ? <Agenda /> : <HomePage />}
    {live.menus.some(hasTasks) && <button className={'fab' + (space ? ' dup' : '')} aria-label={t('newItem')} onClick={() => modal({ k: 'item', menu: [menu, ...live.menus.filter(x => x.space === space?.id)].find(x => x && hasTasks(x))?.id })}><Plus size={26} /></button>}
    {ui.item && <ItemSheet key={ui.item} id={ui.item} />}
    {m?.k === 'item' && <NewItem menu={m.menu} day={m.day} />}{m?.k === 'menu' && <EditMenu id={m.id} back={m.back} />}{m?.k === 'space' && <EditSpace id={m.id} back={m.back} />}{m?.k === 'newMenu' && <NewMenu space={m.space} />}{m?.k === 'newSpace' && <NewSpace />}{m?.k === 'manage' && <ManageMenus />}{m?.k === 'settings' && <Settings />}{m?.k === 'profile' && <Profile />}{m?.k === 'text' && <TextModal w={m.w} now={m.now} />}
    <EditBar />
    <div className="toast" role="status">{toast && <div><span>{toast.text}</span>{toast.undo && <button onClick={() => { toast.undo(); setToast(null) }}>{t('undo')}</button>}<button aria-label={t('close')} onClick={() => setToast(null)}><X size={17} /></button></div>}</div>
  </>
}
