// Datas sempre no fuso local, no formato AAAA-MM-DD.
const p = n => String(n).padStart(2, '0')
export const iso = d => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const today = () => iso(new Date())
export const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const diff = (a, b) => Math.round((parse(a) - parse(b)) / 864e5)
export const nowTime = () => { const d = new Date(); return `${p(d.getHours())}:${p(d.getMinutes())}` }
export const nextDow = (s, dow) => add(s, (dow - parse(s).getDay() + 7) % 7)

export function occursOn(it, day) {
  if (!it.due || day < it.due) return false
  if (!it.repeat) return it.due === day
  if (it.repeat === 'daily') return true
  if (it.repeat === 'weekly') return diff(day, it.due) % 7 === 0
  // mensal: em meses curtos cai no último dia
  const d = parse(day), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return d.getDate() === Math.min(parse(it.due).getDate(), last)
}
export const isDone = (it, day) => it.repeat ? (it.doneDates || []).includes(day) : it.status === 'done'
// Próxima data relevante: o prazo, ou a próxima ocorrência ainda não concluída de algo recorrente.
export function nextDate(it) {
  if (!it.due || !it.repeat) return it.due || ''
  let day = it.due > today() ? it.due : today()
  for (let i = 0; i < 400; i++, day = add(day, 1)) if (occursOn(it, day) && !isDone(it, day)) return day
  return it.due
}
export function isLate(it) {
  if (!it.due || it.repeat || it.status === 'done') return false
  const t = today()
  return it.due < t || (it.due === t && !!it.time && it.time < nowTime())
}
export const isDue = r => !r.done && `${r.date}T${r.time || '00:00'}` <= `${today()}T${nowTime()}`
