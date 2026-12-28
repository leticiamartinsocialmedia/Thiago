// Regras de sincronização, sem rede: comparar, enviar e juntar registros.
export const COLS = ['spaces', 'menus', 'items', 'notes', 'reminders', 'files']
const ORDERED = new Set(['spaces', 'menus'])

// JSON com chaves ordenadas: o banco pode devolver as chaves em outra ordem.
export const stable = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x)
const print = r => stable({ col: r.col, pos: r.pos, data: r.data })

export function toRows(db) {
  const rows = [{ id: 'settings', col: 'settings', pos: 0, data: { lang: db.lang, person: db.person, texts: db.texts, statuses: db.statuses, home: db.home, colors: db.colors, models: db.models } }]
  for (const col of COLS) db[col].forEach((data, i) => rows.push({ id: data.id, col, pos: ORDERED.has(col) ? i : 0, data }))
  return rows
}
export function fromRows(rows) {
  const db = { v: 1, lang: 'pt', person: '' }
  for (const c of COLS) db[c] = rows.filter(r => r.col === c).sort((a, b) => a.pos - b.pos).map(r => r.data)
  return Object.assign(db, rows.find(r => r.col === 'settings')?.data)
}
// base = última versão que se sabe estar no servidor: { id: impressão }
export function diff(db, base) {
  const rows = toRows(db), ids = new Set(rows.map(r => r.id))
  return { upsert: rows.filter(r => base[r.id] !== print(r)), remove: Object.keys(base).filter(id => !ids.has(id)) }
}
export const baseOf = rows => Object.fromEntries(rows.map(r => [r.id, print(r)]))

// O servidor vence, exceto no que mudou aqui e ainda não foi enviado.
export function merge(db, base, server) {
  const local = new Map(toRows(db).map(r => [r.id, r])), out = []
  for (const s of server) {
    const l = local.get(s.id)
    if (!l) { if (!(s.id in base)) out.push(s) } // excluído aqui e ainda não enviado: não volta
    else out.push(base[s.id] === print(l) ? s : l)
    local.delete(s.id)
  }
  for (const l of local.values()) if (base[l.id] !== print(l)) out.push(l) // novo ou editado aqui
  return { db: fromRows(out), base: baseOf(server) }
}
