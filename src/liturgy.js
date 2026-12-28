// Calendário litúrgico romano com as regras do Brasil (Epifania, Ascensão, Assunção, São Pedro e São Paulo e Todos os Santos no domingo).
import { iso, parse, add, diff } from './dates.js'
import SAINTS from './saints.js'

// Páscoa pelo algoritmo de Meeus/Butcher (calendário gregoriano).
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30
  const i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114
  return iso(new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1))
}
export const COLORS = {
  w: { c: '#d9b44a', pt: 'Branco', en: 'White' }, r: { c: '#c62f3b', pt: 'Vermelho', en: 'Red' }, p: { c: '#6b3fa0', pt: 'Roxo', en: 'Purple' },
  g: { c: '#2f8f57', pt: 'Verde', en: 'Green' }, k: { c: '#d9799b', pt: 'Rosa', en: 'Rose' },
}
const S = {
  advent: { pt: 'Advento', en: 'Advent', k: 'p' }, christmas: { pt: 'Tempo do Natal', en: 'Christmas season', k: 'w' }, ordinary: { pt: 'Tempo Comum', en: 'Ordinary Time', k: 'g' },
  lent: { pt: 'Quaresma', en: 'Lent', k: 'p' }, triduum: { pt: 'Tríduo Pascal', en: 'Paschal Triduum', k: 'r' }, easter: { pt: 'Tempo Pascal', en: 'Easter season', k: 'w' },
}
export const RANKS = {
  S: { pt: 'Solenidade', en: 'Solemnity' }, F: { pt: 'Festa', en: 'Feast' }, D: { pt: 'Domingo', en: 'Sunday' }, M: { pt: 'Memória', en: 'Memorial' },
  O: { pt: 'Memória facultativa', en: 'Optional memorial' }, H: { pt: 'Dia especial', en: 'Special day' }, W: { pt: 'Dia de semana', en: 'Weekday' },
}
const WEEK = [['Domingo', 'Sunday'], ['Segunda-feira', 'Monday'], ['Terça-feira', 'Tuesday'], ['Quarta-feira', 'Wednesday'], ['Quinta-feira', 'Thursday'], ['Sexta-feira', 'Friday'], ['Sábado', 'Saturday']]
const en = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th')
const dow = d => parse(d).getDay(), sunday = d => add(d, -dow(d)), next = d => add(d, (7 - dow(d)) % 7)
const adventOf = y => add(sunday(add(`${y}-12-25`, -1)), -21)

const years = {}
// Datas móveis do ano e as celebrações de cada dia. `lv` é a precedência: o menor número prevalece.
function year(y) {
  if (years[y]) return years[y]
  const E = easter(y), at = {}, put = (d, lv, r, c, pt, e) => (at[d] ||= []).push({ lv, rank: r, c, name: { pt, en: e } })
  const epiphany = next(`${y}-01-02`), baptism = add(epiphany, epiphany.slice(8) >= '07' ? 1 : 7), ash = add(E, -46), pentecost = add(E, 49), advent = adventOf(y), king = add(advent, -7)
  const xmas = `${y}-12-25`, family = dow(xmas) === 0 ? `${y}-12-30` : next(add(xmas, 1))
  put(`${y}-01-01`, 3, 'S', 'w', 'Santa Maria, Mãe de Deus', 'Mary, Mother of God')
  put(epiphany, 2, 'S', 'w', 'Epifania do Senhor', 'Epiphany of the Lord'); put(baptism, 5, 'F', 'w', 'Batismo do Senhor', 'Baptism of the Lord')
  put(ash, 2, 'H', 'p', 'Quarta-feira de Cinzas', 'Ash Wednesday'); put(add(E, -7), 2, 'D', 'r', 'Domingo de Ramos da Paixão do Senhor', 'Palm Sunday')
  WEEK.slice(1, 4).forEach((w, i) => put(add(E, i - 6), 2, 'H', 'p', `${w[0]} da Semana Santa`, `${w[1]} of Holy Week`))
  put(add(E, -3), 1, 'H', 'w', 'Quinta-feira Santa: Ceia do Senhor', 'Holy Thursday'); put(add(E, -2), 1, 'H', 'r', 'Sexta-feira Santa: Paixão do Senhor', 'Good Friday'); put(add(E, -1), 1, 'H', 'w', 'Sábado Santo e Vigília Pascal', 'Holy Saturday and Easter Vigil')
  put(E, 1, 'S', 'w', 'Páscoa da Ressurreição do Senhor', 'Easter Sunday')
  WEEK.slice(1).forEach((w, i) => put(add(E, i + 1), 2, 'H', 'w', `${w[0]} da Oitava da Páscoa`, `${w[1]} of the Octave of Easter`))
  put(add(E, 7), 2, 'D', 'w', '2º Domingo da Páscoa, da Divina Misericórdia', 'Divine Mercy Sunday')
  put(add(E, 42), 2, 'S', 'w', 'Ascensão do Senhor', 'Ascension of the Lord'); put(pentecost, 2, 'S', 'r', 'Pentecostes', 'Pentecost')
  put(add(E, 50), 9.5, 'M', 'w', 'Bem-aventurada Virgem Maria, Mãe da Igreja', 'Mary, Mother of the Church'); put(add(E, 56), 3, 'S', 'w', 'Santíssima Trindade', 'Most Holy Trinity')
  put(add(E, 60), 3, 'S', 'w', 'Santíssimo Corpo e Sangue de Cristo (Corpus Christi)', 'Corpus Christi'); put(add(E, 68), 3, 'S', 'w', 'Sagrado Coração de Jesus', 'Most Sacred Heart of Jesus')
  put(add(E, 69), 10, 'M', 'w', 'Imaculado Coração de Maria', 'Immaculate Heart of Mary')
  put(king, 3, 'S', 'w', 'Nosso Senhor Jesus Cristo, Rei do Universo', 'Christ the King'); put(xmas, 2, 'S', 'w', 'Natal do Senhor', 'Christmas Day'); put(family, 5, 'F', 'w', 'Sagrada Família de Jesus, Maria e José', 'The Holy Family')
  put(next(`${y}-06-28`), 3, 'S', 'r', 'São Pedro e São Paulo, apóstolos', 'Saints Peter and Paul, Apostles'); put(next(`${y}-08-15`), 3, 'S', 'w', 'Assunção de Nossa Senhora', 'Assumption of Mary')
  // Finados no domingo mantém Todos os Santos no próprio dia 1º.
  put(dow(`${y}-11-02`) === 0 ? `${y}-11-01` : next(`${y}-11-01`), 3, 'S', 'w', 'Todos os Santos', 'All Saints')
  const LORD = new Set(['02-02', '08-06', '09-14', '11-09']), LV = { S: 3, F: 7, M: 10, O: 12 }, palm = add(E, -7)
  for (const [md, [r, c], pt, e] of SAINTS) {
    let d = `${y}-${md}`
    if (md === '03-19') d = d >= palm && d <= add(E, 7) ? add(palm, -1) : dow(d) === 0 && d >= ash ? add(d, 1) : d
    if (md === '03-25') d = d >= palm && d <= add(E, 7) ? add(E, 8) : dow(d) === 0 ? add(d, 1) : d
    // Natividade de João Batista no mesmo dia do Sagrado Coração passa para a véspera.
    if (md === '06-24' && d === add(E, 68)) d = add(d, -1)
    put(d, LORD.has(md) ? 5 : md === '12-08' ? 1.5 : LV[r], r, c, pt, e)
  }
  return years[y] = { at, E, epiphany, baptism, ash, pentecost, advent, king }
}

const cache = {}
export function liturgy(day) {
  if (cache[day]) return cache[day]
  const y = +day.slice(0, 4), Y = year(y), md = day.slice(5), w = dow(day), sun = sunday(day)
  const key = day <= Y.baptism || md >= '12-25' ? 'christmas' : day >= Y.advent ? 'advent' : day >= Y.ash && day < add(Y.E, -3) ? 'lent' : day >= add(Y.E, -3) && day < Y.E ? 'triduum' : day >= Y.E && day <= Y.pentecost ? 'easter' : 'ordinary'
  const s = S[key]
  let n = 0
  if (key === 'ordinary') n = day < Y.ash ? Math.floor(diff(day, sunday(Y.baptism)) / 7) + 1 : 34 - diff(Y.king, sun) / 7
  if (key === 'advent') n = diff(sun, Y.advent) / 7 + 1
  if (key === 'lent') n = day < add(Y.E, -42) ? 0 : diff(sun, add(Y.E, -42)) / 7 + 1
  if (key === 'easter') n = diff(sun, Y.E) / 7 + 1
  const de = { ordinary: 'do', advent: 'do', lent: 'da', easter: 'do' }[key], week = n ? { pt: `${n}ª semana ${de} ${s.pt}`, en: `${en(n)} week of ${s.en}` } : null
  const strong = md >= '12-17' && md <= '12-24' || key === 'lent'
  const base = w === 0 ? { lv: key === 'ordinary' || key === 'christmas' ? 6 : 2, rank: 'D', c: (key === 'advent' && n === 3) || (key === 'lent' && n === 4) ? 'k' : s.k, name: week ? { pt: `${n}º Domingo ${de} ${s.pt}`, en: `${en(n)} Sunday of ${s.en}` } : { pt: 'Domingo do Tempo do Natal', en: 'Sunday of Christmas' } }
    : { lv: strong || md >= '12-26' ? 9 : 13, rank: 'W', c: s.k, name: week ? { pt: `${WEEK[w][0]} da ${week.pt}`, en: `${WEEK[w][1]}, ${week.en}` } : { pt: `${WEEK[w][0]}${key === 'lent' ? ' depois das Cinzas' : ' do Tempo do Natal'}`, en: `${WEEK[w][1]}${key === 'lent' ? ' after Ash Wednesday' : ' of Christmas'}` } }
  let list = [...(Y.at[day] || []), base].sort((a, b) => a.lv - b.lv), main = list[0], others = []
  if (main.lv >= 9) { // só em dias comuns entram as memórias facultativas; na Quaresma e perto do Natal toda memória é facultativa
    const mem = list.filter(x => x.lv > 9 && x.rank !== 'W'), must = mem.filter(x => x.rank === 'M')
    if (main.lv === 9) others = mem
    else if (must.length === 1 || must[0]?.lv < 10) main = must[0]
    else { main = base; others = mem }
    others = others.map(x => ({ ...x, rank: 'O' }))
  }
  // celebrações que caem no mesmo dia de outra maior: também aparecem, com aviso de qual prevalece
  const hidden = list.filter(x => x !== main && x !== base && !others.some(o => o.name === x.name))
  const ly = day >= Y.advent ? y + 1 : y
  const duty = w === 0 || ['01-01', '12-08', '12-25'].includes(md) || day === add(Y.E, 60)
  const tint = COLORS[main.c], names = [...('WO'.includes(main.rank) ? [] : [main.name]), ...hidden.map(x => x.name)]
  return cache[day] = { season: { pt: s.pt, en: s.en, c: COLORS[s.k].c }, feast: names.length ? { pt: names.map(n => n.pt).join(' · '), en: names.map(n => n.en).join(' · ') } : null, names, color: tint.c, tint, main, others, hidden, week, year: 'CAB'[ly % 3], cycle: ly % 2 ? 'I' : 'II', duty }
}
// Datas-chave do ano, para a lista de destaques.
export function keyDates(y) {
  const Y = year(y), L = (d, pt, e) => ({ d, name: { pt, en: e } })
  return [L(Y.epiphany, 'Epifania', 'Epiphany'), L(Y.ash, 'Quarta-feira de Cinzas', 'Ash Wednesday'), L(add(Y.E, -7), 'Domingo de Ramos', 'Palm Sunday'), L(Y.E, 'Páscoa', 'Easter'), L(add(Y.E, 42), 'Ascensão', 'Ascension'), L(Y.pentecost, 'Pentecostes', 'Pentecost'), L(add(Y.E, 60), 'Corpus Christi', 'Corpus Christi'), L(`${y}-10-12`, 'Nossa Senhora Aparecida', 'Our Lady of Aparecida'), L(Y.king, 'Cristo Rei', 'Christ the King'), L(Y.advent, '1º Domingo do Advento', '1st Sunday of Advent'), L(`${y}-12-25`, 'Natal', 'Christmas')]
}
