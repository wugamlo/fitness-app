import { exercises, gear } from './plans.js';

const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('home-strength:' + new URL('.', import.meta.url).pathname, 1);
  request.onupgradeneeded = () => request.result.createObjectStore('profiles');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

// Read and compare inside the same transaction so concurrent tabs cannot overwrite one another.
export async function profile(state, revision) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction('profiles', state ? 'readwrite' : 'readonly');
    const store = tx.objectStore('profiles');
    const request = store.get('local');
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('Could not save your profile.'));
    request.onsuccess = () => {
      result = request.result ?? { revision: 0, state: {
        workouts: [], stats: [], draft: null, equipment: ['dumbbells', 'trx', 'handles'], days: []
      } };
      if (!state) return;
      if (revision !== result.revision) {
        reject(new Error('This profile changed in another tab. Reload and try again.'));
        return tx.abort();
      }
      result = { state, revision: revision + 1 };
      store.put(result, 'local');
    };
  });
}

const exercise = id => typeof id === 'string' && Object.hasOwn(exercises, id);
const dated = item => /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(Date.parse(item.date));
const positive = n => Number.isFinite(n) && n > 0;
const items = (list, test) => Array.isArray(list) && list.length > 0 &&
  list.every(item => exercise(item.exercise) && test(item));
const routine = list => items(list, item => Number.isInteger(item.count) && item.count >= 1 && item.count <= 12);
const workout = log => dated(log) && items(log.items, item => Array.isArray(item.sets) &&
  item.sets.every(set => set === null || (positive(set.amount) && Number.isFinite(set.load)))) &&
  (!log.quick || log.items[0].sets[0]);

function validPersonal(personal) {
  if (personal === undefined) return true;
  return personal && typeof personal === 'object' && !Array.isArray(personal) &&
    (personal.name === undefined || (typeof personal.name === 'string' && personal.name.length <= 40)) &&
    (personal.goal === undefined || typeof personal.goal === 'string') &&
    (personal.sex === undefined || ['Male', 'Female'].includes(personal.sex)) &&
    (personal.height === undefined || (positive(personal.height) && personal.height <= 300)) &&
    (personal.birthday === undefined || (typeof personal.birthday === 'string' && dated({ date: personal.birthday })));
}

export function parseBackup(text) {
  try {
    const { format, state: s } = JSON.parse(text);
    if (format === 'home-strength-v1' && validPersonal(s.personal) && s.workouts.every(log => workout(log) && Number.isFinite(log.duration)) &&
        s.stats.every(stat => dated(stat) && ['weight', 'bodyFat'].every(key => stat[key] === undefined || positive(stat[key]))) &&
        s.equipment.every(id => Object.hasOwn(gear, id)) && (s.favourites ?? []).every(exercise) &&
        (s.cardio ?? []).every(e => dated(e) && positive(e.duration) &&
          (e.sport === 'dancing' ? e.distance === 0 : ['swim', 'run'].includes(e.sport) && positive(e.distance)) && Number.isFinite(e.pool) && Number.isFinite(e.bpm)) &&
        (s.templates ?? []).every(t => typeof t.id === 'string' && typeof t.title === 'string' &&
          positive(t.minutes) && routine(t.items)) &&
        Object.values(s.planVariants ?? {}).every(lengths => Object.values(lengths).every(routine)) &&
        Object.values(s.goals ?? {}).every(n => Number.isInteger(n) && n >= 0) &&
        (s.draft === null || (workout(s.draft) && positive(s.draft.minutes) &&
          ['elapsed', 'runningSince', 'restUntil', 'restRemaining'].every(key => Number.isFinite(s.draft[key]))))) return s;
  } catch {
    // All malformed files use the same user-facing error.
  }
  throw new Error('Invalid Home Fitness backup. Your data is unchanged.');
}
