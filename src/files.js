// Conteúdo dos anexos no IndexedDB do navegador (provisório, até ligar o banco online).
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
export const getFile = id => run('readonly', s => s.get(id))
export const delFile = id => run('readwrite', s => s.delete(id))
