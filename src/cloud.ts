import { routes, fmt } from './data/economy'
import { fresh } from './game'
import { createKslopClient, keyStorage } from './kslop/kslop.js'
import { keyFor, load, onSave, saveKey, slotKey, slots } from './save'

// The player's kslop account. All three rides go up together, with the slot in use, so none is left behind.
export function connect(pickUp: () => void) {
  const rides = keyStorage([...Array.from({ length: slots }, (_, slot) => keyFor(slot)), slotKey])
  const client = createKslopClient({
    gameId: 'fuhdev',
    schemaVersion: fresh().version,
    localStorageKey: saveKey,
    storage: rides,
    describeSave(saved) {
      const { route, total } = load(JSON.stringify(saved[keyFor(Number(saved[slotKey] ?? 0))]), Date.now()).state
      return { label: `Line ${route + 1} of ${routes.length}, ${fmt(total)} Aura`, progress: route / routes.length }
    },
    onCloudSave: pickUp,
  })
  onSave(client.changed)
  return client
}
