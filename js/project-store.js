/* DAL Education Studio - shared IndexedDB project store (v1) */
const DB_NAME = "dal-education-studio";
const DB_VERSION = 1;
const PROJECTS = "projects";
const ASSETS = "assets";
let dbPromise;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECTS)) {
        const store = db.createObjectStore(PROJECTS, { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt");
      }
      if (!db.objectStoreNames.contains(ASSETS)) {
        const store = db.createObjectStore(ASSETS, { keyPath: "id" });
        store.createIndex("projectId", "projectId");
        store.createIndex("kind", "kind");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { dbPromise = null; reject(request.error); };
    request.onblocked = () => reject(new Error("Proje veritabanı başka bir sekmede güncelleniyor."));
  });
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function withStore(name, mode, callback) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    let result;
    try { result = callback(tx.objectStore(name)); } catch (error) { reject(error); return; }
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Veritabanı işlemi iptal edildi."));
  });
}
const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : "dal-" + Date.now() + "-" + Math.random().toString(16).slice(2));

async function saveProject(project) {
  if (!project || !project.id) throw new Error("Proje kimliği gerekli.");
  const now = new Date().toISOString();
  const current = await getProject(project.id);
  const record = {
    id: project.id,
    name: String(project.name || current?.name || "Yeni Eğitim Projesi").trim(),
    description: String(project.description ?? current?.description ?? ""),
    createdAt: project.createdAt || current?.createdAt || now,
    updatedAt: now,
    status: project.status || current?.status || "draft",
    data: project.data ?? current?.data ?? {},
    schemaVersion: 1
  };
  await withStore(PROJECTS, "readwrite", store => store.put(record));
  return record;
}
async function getProject(id) {
  const db = await openDB();
  return requestResult(db.transaction(PROJECTS, "readonly").objectStore(PROJECTS).get(id));
}
async function listProjects() {
  const db = await openDB();
  const rows = await requestResult(db.transaction(PROJECTS, "readonly").objectStore(PROJECTS).getAll());
  return rows.sort((a,b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
async function deleteProject(id) {
  const db = await openDB();
  return new Promise((resolve,reject) => {
    const tx = db.transaction([PROJECTS, ASSETS], "readwrite");
    tx.objectStore(PROJECTS).delete(id);
    const assetStore = tx.objectStore(ASSETS);
    const index = assetStore.index("projectId");
    const cursor = index.openCursor(IDBKeyRange.only(id));
    cursor.onsuccess = () => { const c = cursor.result; if (c) { c.delete(); c.continue(); } };
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
async function saveAsset(asset) {
  if (!asset?.projectId || !asset?.blob) throw new Error("Proje kimliği ve dosya verisi gerekli.");
  const record = { id: asset.id || makeId(), projectId: asset.projectId, kind: asset.kind || "file",
    name: asset.name || "dosya", mimeType: asset.mimeType || asset.blob.type || "application/octet-stream",
    size: asset.blob.size, createdAt: asset.createdAt || new Date().toISOString(), blob: asset.blob,
    metadata: asset.metadata || {} };
  await withStore(ASSETS, "readwrite", store => store.put(record));
  return record;
}
async function listAssets(projectId) {
  const db = await openDB();
  return requestResult(db.transaction(ASSETS, "readonly").objectStore(ASSETS).index("projectId").getAll(IDBKeyRange.only(projectId)));
}
async function deleteAsset(id) { return withStore(ASSETS, "readwrite", store => store.delete(id)); }
async function exportProject(id) {
  const project = await getProject(id);
  if (!project) throw new Error("Proje bulunamadı.");
  const assets = await listAssets(id);
  return new Blob([JSON.stringify({ format:"DAL-EDU-PROJECT", version:1, project,
    assets: await Promise.all(assets.map(async a => ({...a, blobData: await blobToDataURL(a.blob), blob:undefined}))) }, null, 2)], {type:"application/json"});
}
function blobToDataURL(blob) {
  return new Promise((resolve,reject) => { const reader=new FileReader(); reader.onload=()=>resolve(reader.result); reader.onerror=()=>reject(reader.error); reader.readAsDataURL(blob); });
}
function dataURLToBlob(dataURL) {
  const [meta,data] = dataURL.split(",");
  const mime = (meta.match(/data:([^;]+)/)||[])[1] || "application/octet-stream";
  const binary = atob(data); const bytes = new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  return new Blob([bytes],{type:mime});
}
async function importProject(file) {
  const payload = JSON.parse(await file.text());
  if (payload.format !== "DAL-EDU-PROJECT" || !payload.project) throw new Error("Geçerli DAL proje yedeği değil.");
  const oldId = payload.project.id;
  const id = makeId();
  await saveProject({...payload.project,id,name:payload.project.name+" (İçe aktarıldı)",createdAt:new Date().toISOString(),data:payload.project.data||{}});
  for (const asset of payload.assets || []) await saveAsset({...asset,id:undefined,projectId:id,blob:dataURLToBlob(asset.blobData)});
  return await getProject(id);
}
async function storageEstimate() {
  if (navigator.storage?.estimate) return navigator.storage.estimate();
  return {usage:null,quota:null};
}
window.DALProjectStore = { openDB, makeId, saveProject, getProject, listProjects, deleteProject,
  saveAsset, listAssets, deleteAsset, exportProject, importProject, storageEstimate };
