type CacheEnvelope<T> = {
  expiresAt: number
  value: T
}

const DB_NAME = 'world-globe-dash-cache'
const STORE_NAME = 'entries'
const memoryCache = new Map<string, CacheEnvelope<unknown>>()

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb() {
  if (dbPromise) {
    return dbPromise
  }

  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    dbPromise = Promise.resolve(null)
    return dbPromise
  }

  dbPromise = new Promise((resolve) => {
    const request = window.indexedDB.open(DB_NAME, 1)

    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME)
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
  })

  return dbPromise
}

export async function readCache<T>(key: string): Promise<T | null> {
  const memoryEntry = memoryCache.get(key) as CacheEnvelope<T> | undefined
  if (memoryEntry && memoryEntry.expiresAt > Date.now()) {
    return memoryEntry.value
  }

  const db = await openDb()
  if (!db) {
    return null
  }

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const request = tx.objectStore(STORE_NAME).get(key)

    request.onsuccess = () => {
      const result = request.result as CacheEnvelope<T> | undefined
      if (!result || result.expiresAt <= Date.now()) {
        resolve(null)
        return
      }

      memoryCache.set(key, result)
      resolve(result.value)
    }

    request.onerror = () => resolve(null)
  })
}

export async function writeCache<T>(key: string, value: T, ttlMs: number) {
  const envelope: CacheEnvelope<T> = {
    expiresAt: Date.now() + ttlMs,
    value,
  }

  memoryCache.set(key, envelope)

  const db = await openDb()
  if (!db) {
    return
  }

  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(envelope, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
  })
}
