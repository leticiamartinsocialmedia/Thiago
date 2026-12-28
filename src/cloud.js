import { createClient } from '@supabase/supabase-js'
import { diff, merge, baseOf } from './sync.js'

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_KEY
// Sem essas duas variáveis o site funciona só no navegador (modo prévia).
export const cloud = url && key ? createClient(url, key) : null
const BUCKET = 'anexos'
let user = null
export const setUser = u => { user = u }
const must = ({ data, error }) => { if (error) throw error; return data }

export async function pull() {
  const all = []
  for (let from = 0; ; from += 1000) {
    const page = must(await cloud.from('records').select('id,col,pos,data').order('id').range(from, from + 999))
    all.push(...page)
    if (page.length < 1000) return all
  }
}
// Envia o que mudou e devolve a nova base.
export async function push(db, base) {
  const { upsert, remove } = diff(db, base), next = { ...base }
  for (let i = 0; i < upsert.length; i += 200) {
    const part = upsert.slice(i, i + 200)
    must(await cloud.from('records').upsert(part.map(r => ({ ...r, user_id: user, updated_at: new Date().toISOString() })), { onConflict: 'user_id,id' }))
    Object.assign(next, baseOf(part))
  }
  for (let i = 0; i < remove.length; i += 100) {
    const part = remove.slice(i, i + 100)
    must(await cloud.from('records').delete().in('id', part))
    part.forEach(id => delete next[id])
  }
  return next
}
export { merge }

export const listen = fn => {
  const ch = cloud.channel('records').on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, fn).subscribe()
  return () => cloud.removeChannel(ch)
}
const path = id => `${user}/${id}`
export const upload = async (id, blob) => must(await cloud.storage.from(BUCKET).upload(path(id), blob, { upsert: true, contentType: blob.type || 'application/octet-stream' }))
export const download = async id => must(await cloud.storage.from(BUCKET).download(path(id)))
export const removeFile = async id => must(await cloud.storage.from(BUCKET).remove([path(id)]))
