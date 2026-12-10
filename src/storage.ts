import { Save, upgrade, valid } from "./game";
let db: IDBDatabase | undefined;
export async function load() {
  try {
    db = await new Promise<IDBDatabase>((resolve, reject) => {
      let req = indexedDB.open("forsaken-valley", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("saves");
      req.onerror = req.onblocked = () => reject();
      req.onsuccess = () => resolve(req.result);
    });
    let value = await new Promise<unknown>((resolve, reject) => {
      let r = db!.transaction("saves").objectStore("saves").get("chapter1");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject();
    });
    if (!value) return;
    const lifted = upgrade(value);
    if (valid(lifted)) return lifted;
    throw Error("Simpanan rusak. Pilih Permainan Baru.");
  } catch (e) {
    if (db) throw e;
    throw Error(
      "Penyimpanan lokal tidak tersedia. Progres hanya berlaku selama sesi ini.",
    );
  }
}
export async function persist(s: Save) {
  if (!db || !valid(s)) throw Error("Tidak dapat menyimpan checkpoint.");
  return new Promise<void>((resolve, reject) => {
    let t = db!.transaction("saves", "readwrite");
    t.oncomplete = () => resolve();
    t.onabort = t.onerror = () => reject();
    t.objectStore("saves").put(s, "chapter1");
  });
}
