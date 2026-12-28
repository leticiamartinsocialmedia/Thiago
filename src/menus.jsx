// Criar menus e espaços a partir de modelos e gerenciar todos em um lugar só.
import { useState } from 'react'
import { ArrowUp, ArrowDown, Copy, Pencil, Plus, Trash2, ChevronLeft, X } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { Overlay, ICON } from './ui.jsx'

// [nome pt, nome en, prazo padrão em dias ou null, visualização, campos pt|en, extras]
const M = {
  demandas: ['Demandas', 'Requests', 7, 'list', ['Quem pediu|Requested by', 'Assunto|Subject']],
  processos: ['Processos', 'Cases', 30, 'board', ['Nº do processo|Case number', 'Interessado|Party', 'Setor|Department']],
  reunioes: ['Reuniões', 'Meetings', null, 'cal', ['Participantes|Attendees', 'Local ou link|Place or link', 'Pauta|Agenda']],
  projetos: ['Projetos', 'Projects', 30, 'board', ['Responsável|Owner', 'Objetivo|Goal']],
  contratos: ['Contratos e prazos', 'Contracts and deadlines', 30, 'list', ['Empresa|Company', 'Vigência|Term', 'Valor|Amount']],
  disciplina: ['Disciplina', 'Course', null, 'list', ['Professor(a)|Teacher', 'Nota|Grade', 'Faltas|Absences']],
  leituras: ['Leituras', 'Readings', 14, 'board', ['Autor(a)|Author', 'Páginas|Pages', 'Link|Link']],
  provas: ['Provas e simulados', 'Exams and mock tests', null, 'cal', ['Matéria|Subject', 'Acertos (%)|Correct (%)'], { reviews: true }],
  pesquisa: ['Pesquisa e artigos', 'Research and papers', 30, 'board', ['Tema|Topic', 'Revista ou evento|Journal or event']],
  escala: ['Escala', 'Schedule', null, 'cal', ['Celebração|Celebration', 'Função|Role', 'Pessoas|People']],
  musicas: ['Músicas', 'Songs', null, 'list', ['Momento|Moment', 'Tom|Key', 'Link da cifra|Chords link']],
  eventos: ['Eventos', 'Events', null, 'cal', ['Local|Place', 'Responsável|Owner', 'Orçamento|Budget']],
  contas: ['Contas a pagar', 'Bills', null, 'cal', ['Valor|Amount', 'Forma de pagamento|Payment method']],
  metas: ['Metas', 'Goals', 30, 'board', ['Resultado esperado|Expected result', 'Progresso|Progress']],
  saude: ['Consultas e exames', 'Medical appointments', null, 'cal', ['Profissional|Professional', 'Local|Place']],
  treinos: ['Treinos', 'Workouts', null, 'cal', ['Tipo|Type', 'Duração|Duration']],
  compras: ['Compras', 'Shopping', null, 'list', ['Loja|Store', 'Valor|Amount']],
  viagem: ['Viagens', 'Trips', null, 'cal', ['Destino|Destination', 'Reservas|Bookings']],
}
const GROUPS = [
  ['Trabalho', 'Work', ['demandas', 'processos', 'reunioes', 'projetos', 'contratos']],
  ['Estudos', 'Studies', ['disciplina', 'leituras', 'provas', 'pesquisa']],
  ['Igreja e eventos', 'Church and events', ['escala', 'musicas', 'eventos']],
  ['Vida pessoal', 'Personal', ['contas', 'metas', 'saude', 'treinos', 'compras', 'viagem']],
]
const SPACES = [
  ['Finanças', 'Finances', 'wallet', ['contas', 'metas', 'compras']], ['Saúde', 'Health', 'heart', ['saude', 'treinos', 'metas']],
  ['Casa', 'Home', 'house', ['demandas', 'compras', 'contas']], ['Viagens', 'Travel', 'plane', ['viagem', 'compras']],
  ['Projetos', 'Projects', 'star', ['projetos', 'reunioes']], ['Família', 'Family', 'users', ['eventos', 'saude', 'demandas']],
]
const build = (key, space, i) => {
  const [pt, en, days, view, fields, more] = M[key]
  return { id: 'x' + uid(), space, name: [pt, en][i], days, view, fields: fields.map(f => ({ id: uid(), name: f.split('|')[i] })), ...more }
}

export function NewMenu({ space: s0 }) {
  const { live, up, t, modal, go, db } = useApp(), i = db.lang === 'en' ? 1 : 0
  const [m, set] = useState(null), [field, setField] = useState('')
  const start = key => set(key ? build(key, s0 || live.spaces[0]?.id, i) : { id: 'x' + uid(), space: s0 || live.spaces[0]?.id, name: '', days: null, view: 'list', fields: [] })
  const addField = () => { if (field.trim()) { set({ ...m, fields: [...m.fields, { id: uid(), name: field.trim() }] }); setField('') } }
  if (!m) return <Overlay onClose={() => modal(null)} label={t('newMenu')}><div className="form"><h2>{t('newMenu')}</h2><p className="hint">{t('pickModel')}</p>
    <button className="ink wide" onClick={() => start()}><Plus size={18} />{t('blank')}</button>
    {GROUPS.map(g => <section key={g[0]}><h3>{g[i]}</h3><div className="models">{g[2].map(k => <button key={k} onClick={() => start(k)}><strong>{M[k][i]}</strong><small>{M[k][4].map(f => f.split('|')[i]).join(', ')}</small></button>)}</div></section>)}</div></Overlay>
  return <Overlay onClose={() => modal(null)} label={t('newMenu')}><form className="form" onSubmit={e => { e.preventDefault(); if (!m.name.trim() || !m.space) return; const extra = field.trim() ? [{ id: uid(), name: field.trim() }] : []; up(d => { d.menus.push({ ...m, name: m.name.trim(), fields: [...m.fields, ...extra].filter(f => f.name.trim()) }) }); modal(null); go(m.id) }}>
    <button type="button" className="link back" onClick={() => set(null)}><ChevronLeft size={18} />{t('models')}</button>
    <label>{t('name')}<input id="nm-name" autoFocus value={m.name} onChange={e => set({ ...m, name: e.target.value })} /></label>
    <div className="two even"><label>{t('space')}<select id="nm-space" value={m.space} onChange={e => set({ ...m, space: e.target.value })}>{live.spaces.map(s => <option key={s.id} value={s.id}>{t.L(s.name)}</option>)}</select></label>
      <label>{t('view')}<select id="nm-view" value={m.view} onChange={e => set({ ...m, view: e.target.value })}>{['list', 'board', 'cal'].map(v => <option key={v} value={v}>{t(v)}</option>)}</select></label></div>
    <label>{t('defDays')}<input id="nm-days" type="number" min="0" max="999" value={m.days ?? ''} onChange={e => set({ ...m, days: e.target.value === '' ? null : Math.max(0, +e.target.value) })} /><small>{t('defDaysHint')}</small></label>
    <section><h3>{t('fields')}</h3>{m.fields.map(f => <div className="step" key={f.id}><input value={f.name} aria-label={t('fields')} onChange={e => set({ ...m, fields: m.fields.map(x => x.id === f.id ? { ...x, name: e.target.value } : x) })} />
      <button type="button" className="ghost" aria-label={`${t('remove')}: ${f.name}`} onClick={() => set({ ...m, fields: m.fields.filter(x => x.id !== f.id) })}><X size={17} /></button></div>)}
      <div className="addline"><input id="nm-field" value={field} placeholder={t('addField')} aria-label={t('addField')} onChange={e => setField(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addField() } }} /><button type="button" className="round soft" aria-label={t('addField')} onClick={addField}><Plus size={18} /></button></div></section>
    <button className="ink wide" disabled={!m.name.trim()}>{t('createMenu')}</button></form></Overlay>
}

export function NewSpace() {
  const { up, t, modal, go, db } = useApp(), i = db.lang === 'en' ? 1 : 0, [v, set] = useState('')
  const make = (name, icon, keys) => { const id = 'x' + uid(); up(d => { d.spaces.push({ id, name, sub: '', icon }); keys.forEach(k => d.menus.push(build(k, id, i))) }); modal(null); go(id) }
  return <Overlay onClose={() => modal(null)} label={t('newSpace')}><div className="form"><h2>{t('newSpace')}</h2>
    <form className="addline" onSubmit={e => { e.preventDefault(); v.trim() && make(v.trim(), 'folder', []) }}><input id="ask-name" value={v} placeholder={t('blankName')} aria-label={t('blankName')} onChange={e => set(e.target.value)} /><button className="ink" disabled={!v.trim()}>{t('create')}</button></form>
    <section><h3>{t('models')}</h3><div className="models">{SPACES.map(s => { const I = ICON[s[2]]; return <button key={s[0]} onClick={() => make(s[i], s[2], s[3])}><I size={22} /><strong>{s[i]}</strong><small>{s[3].map(k => M[k][i]).join(', ')}</small></button> })}</div></section></div></Overlay>
}

export function ManageMenus() {
  const { live, up, t, modal, trash } = useApp()
  const swap = (col, list, k, n) => up(d => { const o = list[k + n]; if (!o) return; const a = d[col].findIndex(x => x.id === list[k].id), b = d[col].findIndex(x => x.id === o.id);[d[col][a], d[col][b]] = [d[col][b], d[col][a]] })
  const copy = m => up(d => { const x = d.menus.find(y => y.id === m.id), n = d.menus.indexOf(x); d.menus.splice(n + 1, 0, { ...structuredClone(x), id: 'x' + uid(), name: `${t.L(x.name)} (${t('copy')})` }) })
  const B = ({ I, l, ...p }) => <button className="ghost" aria-label={l} title={l} {...p}><I size={17} /></button>
  return <Overlay kind="side" onClose={() => modal(null)} label={t('manage')}><div className="form"><h2>{t('manage')}</h2>
    {live.spaces.map((s, k) => { const list = live.menus.filter(m => m.space === s.id), I = ICON[s.icon] || ICON.folder, nm = t.L(s.name)
      return <section className="mg" key={s.id}><header><I size={20} /><h3>{nm}</h3>
        <B I={ArrowUp} l={`${t('up')}: ${nm}`} disabled={!k} onClick={() => swap('spaces', live.spaces, k, -1)} /><B I={ArrowDown} l={`${t('down')}: ${nm}`} disabled={k === live.spaces.length - 1} onClick={() => swap('spaces', live.spaces, k, 1)} /><B I={Pencil} l={`${t('edit')}: ${nm}`} onClick={() => modal({ k: 'space', id: s.id, back: true })} /></header>
        {list.map((m, j) => { const n = t.L(m.name); return <div className="mrow" key={m.id}><input value={n} aria-label={`${t('name')}: ${n}`} onChange={e => up(d => { d.menus.find(x => x.id === m.id).name = e.target.value })} /><span>
          <B I={ArrowUp} l={`${t('up')}: ${n}`} disabled={!j} onClick={() => swap('menus', list, j, -1)} /><B I={ArrowDown} l={`${t('down')}: ${n}`} disabled={j === list.length - 1} onClick={() => swap('menus', list, j, 1)} />
          <B I={Pencil} l={`${t('edit')}: ${n}`} onClick={() => modal({ k: 'menu', id: m.id, back: true })} /><B I={Copy} l={`${t('duplicate')}: ${n}`} onClick={() => copy(m)} /><B I={Trash2} l={`${t('del')}: ${n}`} onClick={() => trash('menus', m.id, n)} /></span></div> })}
        <button className="chip" onClick={() => modal({ k: 'newMenu', space: s.id })}><Plus size={17} />{t('newMenu')}</button></section> })}
    <button className="ink wide" onClick={() => modal({ k: 'newSpace' })}><Plus size={18} />{t('newSpace')}</button></div></Overlay>
}
