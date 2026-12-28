import { cloud, download, removeFile } from './cloud.js'

// Conteúdo dos anexos: cópia no IndexedDB do navegador e, com login, também na conta.
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('organizador', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('files')
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error)
})
const run = async (mode, fn) => {
  const db = await open()
  return new Promise((ok, no) => {
    const t = db.transaction('files', mode), q = fn(t.objectStore('files'))
    t.oncomplete = () => { ok(q.result); db.close() }
    t.onerror = t.onabort = () => { no(t.error); db.close() }
  })
}
export const putFile = (id, blob) => run('readwrite', s => s.put(blob, id))
export const localFile = id => run('readonly', s => s.get(id))
export const clearFiles = () => run('readwrite', s => s.clear())
export async function getFile(id) {
  const here = await localFile(id).catch(() => null)
  if (here || !cloud) return here
  const blob = await download(id); putFile(id, blob).catch(() => {}); return blob
}
export async function delFile(id) {
  await run('readwrite', s => s.delete(id)).catch(() => {})
  if (cloud) await removeFile(id)
}
