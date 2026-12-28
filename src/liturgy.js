import { iso, parse, add } from './dates.js'

// Páscoa pelo algoritmo de Meeus/Butcher (calendário gregoriano).
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30
  const i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114
  return iso(new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1))
}
const S = {
  advent: { pt: 'Advento', en: 'Advent', c: '#6b3fa0' },
  christmas: { pt: 'Tempo do Natal', en: 'Christmas season', c: '#d9b44a' },
  ordinary: { pt: 'Tempo Comum', en: 'Ordinary Time', c: '#2f8f57' },
  lent: { pt: 'Quaresma', en: 'Lent', c: '#6b3fa0' },
  triduum: { pt: 'Tríduo Pascal', en: 'Paschal Triduum', c: '#c62f3b' },
  easter: { pt: 'Tempo Pascal', en: 'Easter season', c: '#d9b44a' },
}
const RED = '#c62f3b', ROSE = '#d9799b', GOLD = '#d9b44a'

// Calendário usado no Brasil: Epifania no domingo entre 2 e 8 de janeiro.
export function liturgy(day) {
  const y = parse(day).getFullYear(), E = easter(y), md = day.slice(5)
  const xmas = parse(`${y}-12-25`).getDay()
  const advent = add(`${y}-12-25`, -(xmas === 0 ? 7 : xmas) - 21)
  const j2 = `${y}-01-02`, epiphany = add(j2, (7 - parse(j2).getDay()) % 7)
  const baptism = add(epiphany, epiphany.slice(8) >= '07' ? 1 : 7)
  const ash = add(E, -46), pentecost = add(E, 49)
  let s = S.ordinary
  if (day <= baptism || md >= '12-25') s = S.christmas
  else if (day >= advent) s = S.advent
  else if (day >= ash && day < add(E, -3)) s = S.lent
  else if (day >= add(E, -3) && day < E) s = S.triduum
  else if (day >= E && day <= pentecost) s = S.easter
  const f = (pt, en, c = s.c) => ({ season: s, feast: { pt, en }, color: c })
  const movable = {
    [epiphany]: ['Epifania do Senhor', 'Epiphany'], [baptism]: ['Batismo do Senhor', 'Baptism of the Lord'],
    [ash]: ['Quarta-feira de Cinzas', 'Ash Wednesday'], [add(E, -21)]: ['4º Domingo da Quaresma', '4th Sunday of Lent', ROSE],
    [add(E, -7)]: ['Domingo de Ramos', 'Palm Sunday', RED], [add(E, -3)]: ['Quinta-feira Santa', 'Holy Thursday', GOLD],
    [add(E, -2)]: ['Sexta-feira Santa', 'Good Friday', RED], [add(E, -1)]: ['Vigília Pascal', 'Easter Vigil', GOLD],
    [E]: ['Páscoa', 'Easter Sunday'], [add(E, 42)]: ['Ascensão do Senhor', 'Ascension'],
    [pentecost]: ['Pentecostes', 'Pentecost', RED], [add(E, 56)]: ['Santíssima Trindade', 'Holy Trinity', GOLD],
    [add(E, 60)]: ['Corpus Christi', 'Corpus Christi', GOLD], [add(advent, -7)]: ['Cristo Rei', 'Christ the King', GOLD],
    [advent]: ['1º Domingo do Advento', '1st Sunday of Advent'], [add(advent, 14)]: ['3º Domingo do Advento', '3rd Sunday of Advent', ROSE],
  }
  const fixed = {
    '01-01': ['Santa Maria, Mãe de Deus', 'Mary, Mother of God'], '10-12': ['Nossa Senhora Aparecida', 'Our Lady of Aparecida', GOLD],
    '11-02': ['Finados', 'All Souls', S.lent.c], '12-08': ['Imaculada Conceição', 'Immaculate Conception', GOLD], '12-25': ['Natal do Senhor', 'Christmas Day'],
  }
  const x = fixed[md] || movable[day]
  return x ? f(...x) : { season: s, feast: null, color: s.c }
}
