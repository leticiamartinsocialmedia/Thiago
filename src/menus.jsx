// Criar menus e espaços a partir de modelos e gerenciar todos em um lugar só.
import { useState } from 'react'
import { ArrowUp, ArrowDown, Copy, Pencil, Plus, Trash2, ChevronLeft, X } from 'lucide-react'
import { useApp, uid } from './store.jsx'
import { Overlay, ICON, Seg, Tick } from './ui.jsx'
import { BLOCKS, Palette, newBlock, asModel, fromModel } from './blocks.jsx'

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
  cartoes: ['Cartões e parcelas', 'Cards and installments', null, 'cal', ['Cartão|Card', 'Parcela|Installment', 'Valor|Amount']],
  assinaturas: ['Assinaturas', 'Subscriptions', null, 'cal', ['Valor|Amount', 'Forma de pagamento|Payment method']],
  dividas: ['Dívidas e financiamentos', 'Debts and loans', null, 'list', ['Credor|Lender', 'Valor total|Total', 'Parcelas pagas|Paid installments', 'Juros|Interest']],
  vencimentos: ['Vencimentos e aportes', 'Maturities and deposits', null, 'cal', ['Ativo|Asset', 'Instituição|Institution', 'Valor|Amount']],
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
  ['Vida pessoal', 'Personal', ['metas', 'saude', 'treinos', 'compras', 'viagem']],
]
const FINTABS = ['contas', 'cartoes', 'assinaturas', 'dividas', 'vencimentos']
const SPACES = [
  ['Finanças e investimentos', 'Finances and investments', 'wallet', ['pg:Controle mensal', 'contas', 'cartoes', 'pg:Metas financeiras', 'pg:Carteira de investimentos', 'pg:Imposto de renda']], ['Saúde', 'Health', 'heart', ['saude', 'treinos', 'metas']],
  ['Casa', 'Home', 'house', ['demandas', 'compras', 'contas']], ['Viagens', 'Travel', 'plane', ['viagem', 'compras']],
  ['Projetos', 'Projects', 'star', ['projetos', 'reunioes']], ['Família', 'Family', 'users', ['eventos', 'saude', 'demandas']],
]
const build = (key, space, i) => {
  const [pt, en, days, view, fields, more] = M[key]
  return { id: 'x' + uid(), space, name: [pt, en][i], days, view, fields: fields.map(f => ({ id: uid(), name: f.split('|')[i] })), ...more }
}

// Páginas prontas: [pt, en, blocos com título opcional pt|en]
const PAGES = [
  ['Só texto', 'Text only', ['text']], ['Só checklist', 'Checklist only', ['checks']], ['Relatório completo', 'Full report', ['report', 'table:Dados|Data', 'files']],
  ['Ata de reunião', 'Meeting minutes', ['text:Participantes e pauta|Attendees and agenda', 'report:Discussão|Discussion', 'checks:Encaminhamentos|Next steps']],
  ['Projeto completo', 'Full project', ['text:Objetivo|Goal', 'tasks', 'checks:Etapas|Steps', 'links', 'files']], ['Diário', 'Journal', ['notes', 'reminders']],
]
// Terceira parte (depois do segundo ":"): itens iniciais separados por ";", cada um pt|en
const L = (s, i) => { const [pt, en] = s.split('|'); return i ? en ?? pt : pt }
const CATS = 'Moradia|Housing;Alimentação|Food;Transporte|Transport;Saúde|Health;Educação|Education;Lazer|Leisure;Dízimo e ofertas|Tithes and offerings;Outros|Other'
const FINPAGES = [
  ['Controle mensal', 'Monthly tracking', ['cash', 'budget::' + CATS]], ['Orçamento', 'Budget', ['budget::' + CATS, 'text:Combinados do mês|Plan for the month']],
  ['Metas financeiras', 'Financial goals', ['goals::Reserva de emergência|Emergency fund;Viagem|Trip', 'notes']],
  ['Carteira de investimentos', 'Investment portfolio', ['invest', 'text:Estratégia|Strategy', 'links', 'files']],
  ['Aportes e proventos', 'Deposits and dividends', ['cash:Aportes e proventos|Deposits and dividends', 'goals:Meta do ano|Goal for the year:Total investido|Total invested', 'reminders']],
  ['Análise de investimento', 'Investment analysis', ['report:Análise|Analysis:O que é|What it is;Riscos|Risks;Taxas e impostos|Fees and taxes;Conclusão|Conclusion', 'table:Comparativo|Comparison:Opção|Option;Rendimento|Return;Prazo|Term;Risco|Risk', 'links', 'files']],
  ['Imposto de renda', 'Income tax', ['checks:Documentos|Documents:Informe de rendimentos|Income statement;Informes dos bancos e corretoras|Bank and broker statements;Recibos de saúde|Health receipts;Recibos de educação|Education receipts;Bens e dívidas|Assets and debts;Última declaração|Last return', 'files', 'reminders']],
  ['Planejar uma compra', 'Plan a purchase', ['goals::Quanto preciso juntar|How much to save', 'table:Orçamentos|Quotes:Loja|Store;Valor|Price;Condições|Terms', 'checks:Antes de comprar|Before buying']],
]
const CHURCH = ['Calendário católico', 'Catholic calendar', ['church']]
const EVERY = [...PAGES, CHURCH, ...FINPAGES]
const page = (p, t, i) => p[2].map(x => { const [k, n, seed] = x.split(':'); return newBlock(k, t, n ? L(n, i) : '', seed ? seed.split(';').map(s => L(s, i)) : null) })
// Uma entrada de espaço pode ser um menu em abas (chave de M) ou uma página pronta ("pg:Nome").
const nameOf = (k, i) => k.startsWith('pg:') ? EVERY.find(p => p[0] === k.slice(3))[i] : M[k][i]
const pageMenu = (p, t, i, space) => ({ id: 'x' + uid(), space, name: p[i], days: null, view: 'list', fields: [], layout: 'blocks', blocks: page(p, t, i) })
const make1 = (k, space, t, i) => k.startsWith('pg:') ? pageMenu(EVERY.find(p => p[0] === k.slice(3)), t, i, space) : build(k, space, i)
const Tabs = ({ v, set }) => { const { t } = useApp(); return <Seg label={t('models')} value={v} onChange={set} options={[{ id: 'models', label: t('models') }, { id: 'own', label: t('own') }]} /> }

export function NewMenu({ space: s0 }) {
  const { live, up, t, modal, go, db, say } = useApp(), i = db.lang === 'en' ? 1 : 0, sp = s0 || live.spaces[0]?.id
  const [tab, setTab] = useState('models'), [m, set] = useState(null), [field, setField] = useState('')
  const [own, setOwn] = useState({ name: '', space: sp, blocks: [], keep: false, base: null })
  const start = key => set(build(key, sp, i))
  const Pg = ({ p }) => <button onClick={() => compose(p[i], page(p, t, i))}><strong>{p[i]}</strong><small>{p[2].map(x => { const [k, n] = x.split(':'); return n ? L(n, i) : t('b_' + k) }).join(', ')}</small></button>
  const Tb = ({ k }) => <button onClick={() => start(k)}><strong>{M[k][i]}</strong><small>{M[k][4].map(f => f.split('|')[i]).join(', ')}</small></button>
  const addField = () => { if (field.trim()) { set({ ...m, fields: [...m.fields, { id: uid(), name: field.trim() }] }); setField('') } }
  const compose = (name, blocks, base = null) => { setOwn({ ...own, name, blocks, base }); setTab('own') }
  // modelo próprio em abas (sem blocos) abre no formulário comum; com blocos, no montador
  const mine = k => k.layout === 'blocks' ? compose(k.name, fromModel(k, sp).blocks, k) : set(fromModel(k, sp))
  const make = e => { e.preventDefault(); if (!own.name.trim() || !own.blocks.length || !own.space) return
    const x = { id: 'x' + uid(), space: own.space, name: own.name.trim(), days: own.base?.days ?? null, view: own.base?.view || 'list', fields: structuredClone(own.base?.fields || []), hide: own.base?.hide, layout: 'blocks', blocks: own.blocks }
    up(d => { d.menus.push(x); if (own.keep) (d.models ||= []).push(asModel(x, x.name)) }); modal(null); go(x.id) }
  const B = fn => setOwn({ ...own, blocks: fn([...own.blocks]) }), swap = (a, k, n) => { [a[k], a[k + n]] = [a[k + n], a[k]]; return a }
  if (!m && tab === 'own') return <Overlay onClose={() => modal(null)} label={t('newMenu')}><form className="form" onSubmit={make}><h2>{t('newMenu')}</h2><Tabs v={tab} set={setTab} />
    <div className="two even"><label>{t('name')}<input id="own-name" value={own.name} onChange={e => setOwn({ ...own, name: e.target.value })} /></label>
      <label>{t('space')}<select id="own-space" value={own.space} onChange={e => setOwn({ ...own, space: e.target.value })}>{live.spaces.map(s => <option key={s.id} value={s.id}>{t.L(s.name)}</option>)}</select></label></div>
    {own.blocks.length > 0 && <section><h3>{t('yourPage')}</h3>{own.blocks.map((b, k) => { const I = BLOCKS[b.type], n = b.title || t('b_' + b.type); return <div className="step ownb" key={b.id}><I size={18} /><input value={b.title} placeholder={t('b_' + b.type)} aria-label={`${t('blockTitle')} ${k + 1}`} onChange={e => B(a => { a[k] = { ...b, title: e.target.value }; return a })} />
      <button type="button" className="ghost" aria-label={`${t('up')}: ${n}`} disabled={!k} onClick={() => B(a => swap(a, k, -1))}><ArrowUp size={17} /></button><button type="button" className="ghost" aria-label={`${t('down')}: ${n}`} disabled={k === own.blocks.length - 1} onClick={() => B(a => swap(a, k, 1))}><ArrowDown size={17} /></button>
      <button type="button" className="ghost" aria-label={`${t('remove')}: ${n}`} onClick={() => B(a => a.filter(x => x.id !== b.id))}><X size={17} /></button></div> })}</section>}
    <section><h3>{t('addBlock')}</h3><p className="hint small">{t('ownHint')}</p><Palette blocks={own.blocks} onAdd={k => B(a => [...a, newBlock(k, t)])} /></section>
    <div className="dock"><div className="keep"><Tick on={own.keep} label={t('saveModel')} onClick={() => setOwn({ ...own, keep: !own.keep })} /><span onClick={() => setOwn({ ...own, keep: !own.keep })}>{t('saveModel')}</span></div><button className="ink" disabled={!own.name.trim() || !own.blocks.length}>{t('createMenu')}</button></div></form></Overlay>
  if (!m) return <Overlay onClose={() => modal(null)} label={t('newMenu')}><div className="form"><h2>{t('newMenu')}</h2><Tabs v={tab} set={setTab} />
    {db.models?.length > 0 && <section><h3>{t('myModels')}</h3><div className="models">{db.models.map(k => <div className="mine" key={k.id}><button onClick={() => mine(k)}><strong>{k.name}</strong><small>{k.layout === 'blocks' ? k.blocks.map(b => b.title || t('b_' + b.type)).join(', ') : k.fields.map(f => t.L(f.name)).join(', ') || t('layTabs')}</small></button>
      <button className="ghost" aria-label={`${t('del')}: ${k.name}`} onClick={() => { const old = db.models; up(d => { d.models = d.models.filter(x => x.id !== k.id) }); say(`${t('removed')}: ${k.name}`, () => up(d => { d.models = old })) }}><Trash2 size={16} /></button></div>)}</div></section>}
    <section><h3>{t('readyPages')}</h3><div className="models">{PAGES.map(p => <Pg key={p[0]} p={p} />)}</div></section>
    <section><h3>{t('finance')}</h3><div className="models">{FINPAGES.map(p => <Pg key={p[0]} p={p} />)}{FINTABS.map(k => <Tb key={k} k={k} />)}</div></section>
    {GROUPS.map(g => <section key={g[0]}><h3>{g[i]}</h3><div className="models">{g[0].startsWith('Igreja') && <Pg p={CHURCH} />}{g[2].map(k => <Tb key={k} k={k} />)}</div></section>)}</div></Overlay>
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
  const { up, t, modal, go, db } = useApp(), i = db.lang === 'en' ? 1 : 0, [tab, setTab] = useState('models'), [v, set] = useState({ name: '', icon: 'folder', menus: [] })
  const make = (name, icon, fns) => { const id = 'x' + uid(); up(d => { d.spaces.push({ id, name, sub: '', icon }); fns.forEach(f => d.menus.push(f(id))) }); modal(null); go(id) }
  const opts = [...(db.models || []).map(k => ({ id: 'my:' + k.id, n: k.name, f: s => fromModel(k, s) })),
    ...EVERY.map(p => ({ id: 'pg:' + p[0], n: p[i], f: s => pageMenu(p, t, i, s) })),
    ...Object.keys(M).map(k => ({ id: k, n: M[k][i], f: s => build(k, s, i) }))]
  if (tab === 'own') return <Overlay onClose={() => modal(null)} label={t('newSpace')}><form className="form" onSubmit={e => { e.preventDefault(); v.name.trim() && make(v.name.trim(), v.icon, v.menus.map(id => opts.find(o => o.id === id).f)) }}><h2>{t('newSpace')}</h2><Tabs v={tab} set={setTab} />
    <label>{t('name')}<input id="ask-name" value={v.name} onChange={e => set({ ...v, name: e.target.value })} /></label>
    <section><h3>{t('icon')}</h3><div className="row wrap">{Object.entries(ICON).map(([k, I]) => <button type="button" key={k} className={'round soft' + (v.icon === k ? ' sel' : '')} aria-label={`${t('icon')} ${k}`} aria-pressed={v.icon === k} onClick={() => set({ ...v, icon: k })}><I size={20} /></button>)}</div></section>
    <section><h3>{t('whichMenus')}</h3><div className="row wrap">{opts.map(o => { const on = v.menus.includes(o.id); return <button type="button" key={o.id} className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => set({ ...v, menus: on ? v.menus.filter(x => x !== o.id) : [...v.menus, o.id] })}>{o.n}</button> })}</div></section>
    <div className="dock"><button className="ink" disabled={!v.name.trim()}>{t('createSpace')}</button></div></form></Overlay>
  return <Overlay onClose={() => modal(null)} label={t('newSpace')}><div className="form"><h2>{t('newSpace')}</h2><Tabs v={tab} set={setTab} />
    <section><div className="models">{SPACES.map(s => { const I = ICON[s[2]]; return <button key={s[0]} onClick={() => make(s[i], s[2], s[3].map(k => x => make1(k, x, t, i)))}><I size={22} /><strong>{s[i]}</strong><small>{s[3].map(k => nameOf(k, i)).join(', ')}</small></button> })}</div></section></div></Overlay>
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
