import { profile, parseBackup } from './storage.js';
import { day, groups, sports, totals, weekly, cardioTotals } from './activity.js';
import { available, exercises, gear, plans, routine } from './plans.js';
import { demos, guides } from './guides.js';

const build = 'local';
const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const measurements = { weight: 'Weight (kg)', bodyFat: 'Body fat (%)' };
let state;
let revision;
let minutes = 30;
let busy = false;
let progressExercise = '';

let libraryFilter = 'available';
let targetFilter = 'all';
let openExercise = 0;
let editor;

const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const dateLabel = date => new Date(date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const clock = seconds => [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
const sessionSeconds = draft => Math.floor((draft.elapsed + (draft.runningSince ? Date.now() - draft.runningSince : 0)) / 1000);
const route = () => ['settings', 'workouts', 'progress', 'library', 'active'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'train';
const planTitle = index => state.planNames?.[index] ?? plans[index]?.title;
const workoutTitle = workout => workout.title ?? planTitle(workout.plan);
const setCount = log => log.items.reduce((total, item) => total + item.sets.filter(Boolean).length, 0);
const setLabel = count => `${count} ${count === 1 ? 'set' : 'sets'}`;

function emptySets(items) {
  return items.map(({ exercise, count }) => ({ exercise, sets: Array(count).fill(null) }));
}

function builtInItems(profile, index, length) {
  const saved = profile.planVariants?.[index]?.[length];
  return saved ? emptySets(saved) : routine(index, length, profile.equipment);
}

function showNotice(message = '') {
  const alert = app.querySelector('dialog[open] [role="alert"]');
  if (alert) {
    alert.hidden = !message;
    alert.textContent = message;
  }
  if (alert && message) return;
  notice.textContent = message;
  notice.hidden = !message;
  if (message) setTimeout(() => {
    if (notice.textContent === message && !notice.childElementCount) showNotice();
  }, 6000);
}
async function save(change) {
  if (busy) return;
  busy = true;
  showNotice();
  const next = structuredClone(state);
  try {
    change(next);
    const data = await profile(next, revision);
    state = next;
    revision = data.revision;
    render();
    return true;
  } catch (error) {
    showNotice(error.message);
  } finally {
    busy = false;
  }
}
function cordField(value = 1, name = 'load') {
  return `<label>Cords<select name="${name}">${[1, 2, 3, 4, 5].map(n =>
    `<option ${n === value ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
}

function timeUnit(id, unit) {
  return id === 'side' ? unit + ' / side' : unit;
}

function formatSet(id, set) {
  const [, , equipment, , mode] = exercises[id];
  const unit = mode === 'seconds' ? timeUnit(id, 's') : mode === 'each' ? ' reps / side' : ' reps';
  return set.amount + (set.amount === 1 ? unit.replace('reps', 'rep') : unit) + (equipment === 'expander' ? ' · ' + set.load + (set.load === 1 ? ' cord' : ' cords') : equipment === 'dumbbells' ? ' at ' + set.load + ' kg each' : '');
}
function previous(id) {
  return state.workouts.flatMap(workout => workout.items)
    .find(item => item.exercise === id && item.sets.some(Boolean))?.sets.filter(Boolean);
}
function extraExercise(draft, equipment) {
  const used = draft.items.map(item => item.exercise);
  return ['curl', 'lateral', 'trxCurl', 'scap'].find(id => !used.includes(id) && available(id, equipment));
}
const timeNow = () => new Date().toTimeString().slice(0, 5);
const distanceLabel = (sport, metres) => sport === 'run' ? metres / 1000 + ' km' : metres + ' m';
const byTime = (a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || ''));
const eligible = () => Object.keys(exercises).filter(id => available(id, state.equipment));
const favourites = () => (state.favourites ?? ['handles', 'trxRow', 'split', 'curl', 'side', 'classic', 'bridge', 'bug']
  .filter(id => available(id, state.equipment)).slice(0, 5)).filter(id => eligible().includes(id));
const quickButton = (id, label = exercises[id][0]) => `<button class="secondary" data-action="quick" data-id="${id}">${label}</button>`;
let suggestion = 0;
let undo;
let renderedDay;
let quickRestUntil = 0;

function exerciseLabel(id) {
  const [name, , equipment] = exercises[id];
  return `<span>${name}<small class="equipment">${gear[equipment] || 'Bodyweight'}</small></span>`;
}

function dailyButton(id, logs) {
  const sets = logs.flatMap(log => log.items.filter(item => item.exercise === id)
    .flatMap(item => item.sets.filter(Boolean)));
  if (!sets.length) return quickButton(id, exerciseLabel(id));
  const total = sets.reduce((sum, set) => sum + set.amount, 0);
  const mode = exercises[id][4];
  const unit = mode === 'seconds' ? timeUnit(id, 'sec') : mode === 'each' ? 'reps / side' : total === 1 ? 'rep' : 'reps';
  return `<button class="logged" data-action="quick" data-id="${id}">${exerciseLabel(id)}
    <small>${setLabel(sets.length)} · ${total} ${unit}</small></button>`;
}

function weekStrip() {
  const offset = (new Date().getDay() + 6) % 7;
  const active = new Set([...state.workouts, ...(state.cardio || [])].map(log => log.date));
  return `<div class="week-strip">${['M','T','W','T','F','S','S'].map((letter, i) => {
    const date = day(i - offset);
    return `<button data-action="day" data-id="${date}" aria-label="${date} ${active.has(date) ? 'active' : ''}"
      class="${active.has(date) ? 'filled' : ''}" ${i === offset ? 'aria-current="date"' : ''}>${letter}</button>`;
  }).join('')}</div>`;
}

function compareSets(a, b) {
  return a.load - b.load || a.amount - b.amount;
}

function personalBest(exercise, candidate, extra = []) {
  const sets = state.workouts.flatMap(log => log.items.filter(item => item.exercise === exercise)
    .flatMap(item => item.sets.filter(Boolean))).concat(extra);
  const best = sets.reduce((top, set) => !top || compareSets(set, top) > 0 ? set : top, null);
  return best && compareSets(candidate, best) > 0
    ? `Personal best! ${exercises[exercise][0]} · ${formatSet(exercise, candidate)} (was ${formatSet(exercise, best)})`
    : '';
}

function logQuick(exercise, set) {
  return record('workouts', { quick: true, title: exercises[exercise][0], date: day(), time: timeNow(),
    duration: 0, items: [{ exercise, sets: [set] }] }, personalBest(exercise, set) || formatSet(exercise, set) + ' saved');
}

// Export dates belong to this device, independent of the profile in a restored file.
const backupKey = 'home-fitness-backup:' + location.pathname;
function backupInfo() {
  try {
    return { interval: 30, ...JSON.parse(localStorage.getItem(backupKey)) };
  } catch {
    return { interval: 30 };
  }
}

function updateBackup(fields) {
  try {
    localStorage.setItem(backupKey, JSON.stringify({ ...backupInfo(), ...fields }));
  } catch {
    showNotice('Could not store the reminder on this device.');
  }
}

function backupReminder() {
  const { interval, last, later } = backupInfo();
  if (!interval || later > day()) return '';
  const dates = [...state.workouts, ...state.stats, ...(state.cardio || [])].map(entry => entry.date);
  if (!dates.length || (last || dates.sort()[0]) > day(-interval)) return '';
  return `<section class="card"><h2>Time for a backup?</h2>
    <p>${last ? 'Last export started on ' + escape(last) + '.' : 'Save a copy of your activity somewhere safe.'}</p>
    <div class="actions"><button data-action="export">Export backup</button>
    <button class="secondary" data-action="later">Later</button></div></section>`;
}

function trainView() {
  const logs = state.workouts.filter(log => log.date === day());
  const cardio = (state.cardio || []).filter(log => log.date === day());
  const { sets, reps } = totals(logs);
  const { picks } = weekly(state);
  const pending = picks.filter(row => row.count < row.goal);
  const pick = pending.length ? pending[suggestion % pending.length] : null;
  const activity = [...logs, ...cardio].sort(byTime).map(log => {
    const item = log.items?.[0];
    const title = log.sport ? sports[log.sport] : workoutTitle(log);
    const detail = log.sport ? distanceLabel(log.sport, log.distance) + ' · ' + clock(log.duration)
      : log.quick ? formatSet(item.exercise, item.sets[0]) : setLabel(setCount(log)) + ' · ' + clock(log.duration);
    return `<li><small>${escape(log.time)}</small> <strong>${escape(title)}</strong><br>${detail} ${log.quick ? `<button class="link" data-action="repeat" data-value="${state.workouts.indexOf(log)}">Repeat set</button> · ` : ''}${editButton(log.sport ? 'cardio' : 'workouts', (log.sport ? state.cardio : state.workouts).indexOf(log))}</li>`;
  });
  renderedDay = day();
  return `<section class="hero daily"><div class="row"><h1 id="greeting">${escape(greeting())}</h1><span class="label">${dateLabel(day())}</span></div>
    <div class="summary"><span><b>${sets}</b> sets</span><span><b>${reps}</b> reps</span><span><b>${Math.round(cardioTotals(cardio).duration / 60)}</b> min cardio</span></div>${weekStrip()}</section>
    ${state.draft ? '<p class="actions"><a class="button" href="#active">Resume workout →</a></p>' : ''}
    <section class="card quick"><div class="row"><h2>Quick log</h2><button class="link" data-action="favourites">Edit favourites</button></div>
    <div class="tiles">${favourites().map(id => dailyButton(id, logs)).join('')}<button data-action="more">+ More</button></div>
    <div class="tiles sports">${Object.entries(sports).map(([id, name]) => `<button data-action="cardio" data-id="${id}">${name}</button>`).join('')}</div>
    <div class="row"><button class="link" data-action="weigh">+ Log weight or body fat</button>
    <button class="link" data-action="quick-rest">Rest 60s</button></div></section>
    ${pick ? `<section class="card"><small>Weekly balance · ${pick.name} · ${pick.count}/${pick.goal} sets</small>
      <h2>Got a minute?</h2><div class="actions">${quickButton(pick.exercise)}${pending.length > 1 ? '<button class="link" data-action="another">Another idea</button>' : ''}</div></section>` : ''}
    ${backupReminder()}
    <section class="card"><h2>Today’s activity</h2><ul class="clean">${activity.join('') || '<li>Log your first set, run or swim above.</li>'}</ul></section>
    `;
}

function openSheet(title, content) {
  app.querySelector('dialog')?.remove();
  app.insertAdjacentHTML('beforeend', `<dialog aria-labelledby="sheet-title"><div class="row"><h2 id="sheet-title">${title}</h2>
    <button class="secondary" data-action="close" aria-label="Close">×</button></div>
    <p role="alert" hidden></p>${content}</dialog>`);
  app.querySelector('dialog').showModal();
}

function quickForm(id) {
  const [name, , gear, , mode] = exercises[id];
  const last = previous(id)?.at(-1);
  const unit = mode === 'seconds' ? timeUnit(id, 'seconds') : mode === 'each' ? 'reps / side' : 'reps';
  const amount = last?.amount ?? (mode === 'seconds' ? 30 : gear === 'bar' ? 1 : 10);
  openSheet(name, `<form data-form="quick" data-id="${id}">
    <small>${last ? 'Last set · ' + formatSet(id, last) : 'Adjust your first set'}</small>
    <div class="stepper"><button type="button" data-action="minus" aria-label="Decrease">−</button>
    <input name="amount" aria-label="${unit}" type="number" inputmode="numeric" min="1" max="3600" required value="${amount}">
    <button type="button" data-action="plus" aria-label="Increase">+</button></div>
    ${gear === 'expander' ? cordField(last?.load) : gear === 'dumbbells' ? `<label>kg per dumbbell<input name="load" type="number" inputmode="decimal" min="0.1" max="200" step="0.1" required value="${last?.load ?? ''}"></label>` : ''}
    <button data-unit="${unit}">Log <span>${amount}</span> ${amount === 1 ? unit.replace('reps', 'rep') : unit}</button></form>`);
}

function cardioForm(id) {
  const swim = id === 'swim';
  const last = state.cardio?.find(entry => entry.sport === id);
  openSheet(sports[id], `<form data-form="cardio" data-id="${id}">
    <label>Distance (${swim ? 'm' : 'km'})<input name="distance" type="number" inputmode="decimal" step="${swim ? 1 : .001}" min="${swim ? 1 : .001}" max="${swim ? 500000 : 500}" required value="${last ? last.distance / (swim ? 1 : 1000) : ''}"></label>
    ${swim ? `<details><summary>Calculate from pool lengths</summary><div class="tiles">
    <label>Pool (m)<input name="pool" type="number" inputmode="decimal" min="1" step="any" value="${last?.pool || 25}"></label>
    <label>Lengths<input name="lengths" type="number" min="1" inputmode="numeric"></label></div></details>` : ''}
    <div class="tiles"><label>Minutes<input name="minutes" type="number" inputmode="numeric" min="0" max="1440" required></label>
    <label>Seconds<input name="seconds" type="number" inputmode="numeric" min="0" max="59" value="0"></label></div>
    <div class="form-grid"><label>Date<input type="date" name="date" value="${day()}" max="${day()}" required></label>
    <label>Time<input type="time" name="time" value="${timeNow()}" required></label></div>
    <details><summary>Heart rate &amp; notes</summary><label>Average bpm<input type="number" inputmode="numeric" min="1" max="300" name="bpm"></label>
    <label>Notes<input name="notes" maxlength="300"></label></details>
    <button>Log ${swim ? 'swim' : 'run'}</button></form>`);
}

function cardioSummary(sport, entry) {
  const pace = Math.round(entry.duration * (sport === 'run' ? 1000 : 100) / entry.distance);
  return `${distanceLabel(sport, entry.distance)} · ${clock(entry.duration)} · ${clock(pace)} /${sport === 'run' ? 'km' : '100 m'}`;
}

let panel = 'Overview';
let period = '4 weeks';
let sportFilter = 'swim';

function selector(action, choices, selected) {
  return `<div class="switches">${choices.map(choice =>
    `<button data-action="${action}" data-id="${choice}" aria-pressed="${choice === selected}">${choice}</button>`).join('')}</div>`;
}

function targets({ cardio, balance }) {
  return [...balance, ...Object.entries(sports).map(([sport, name]) => ({
    name, count: cardio.filter(entry => entry.sport === sport).length, goal: state.goals?.[name] ?? 1
  }))];
}

function bars(rows) {
  return rows.map(({ name, goal, count }) => `<div class="balance"><span>${name}</span>
    ${goal ? `<progress aria-label="${name}" max="${goal}" value="${count}"></progress>` : '<span></span>'}
    <strong>${count}${goal ? '/' + goal : ''}</strong></div>`).join('');
}

function readings(key, from = '') {
  return state.stats.filter(entry => entry[key] && entry.date >= from).sort((a, b) => a.date.localeCompare(b.date));
}

function measurement(key, points) {
  const name = key === 'weight' ? 'Weight' : 'Body fat';
  const unit = key === 'weight' ? ' kg' : '%';
  const latest = points.at(-1);
  if (!latest) return `<p>${name} · No readings</p>`;
  const delta = Number((latest[key] - points[0][key]).toFixed(1));
  return `<div class="row"><div><strong>${name} · ${latest[key]}${unit}</strong><br><small>${latest.date}</small></div>
    ${points.length > 1 ? `<span>${delta > 0 ? '+' : ''}${delta}${key === 'weight' ? unit : ' pp'}</span>` : ''}</div>`;
}

function overview(week) {
  const all = [...state.workouts, ...(state.cardio || [])];
  const days = new Set(all.map(entry => entry.date));
  const monday = day(-((new Date().getDay() + 6) % 7));
  const dates = Array.from({ length: 84 }, (_, i) => day(i - 83));
  const enabled = week.balance.filter(row => row.goal);
  const goals = targets(week).slice(week.balance.length).filter(row => row.goal);
  if (enabled.length) goals.unshift({ name: 'Strength', count: enabled.reduce((n, r) => n + Math.min(r.count, r.goal), 0),
    goal: enabled.reduce((n, r) => n + r.goal, 0) });
  return `<section class="hero daily"><h2>This week</h2><div class="summary">
    <span><b>${[...days].filter(d => d >= monday && d <= day()).length}</b>Active days</span>
    <span><b>${week.strength.sets}</b>Sets</span><span><b>${Math.round(cardioTotals(week.cardio).duration / 60)}</b>Cardio min</span></div></section>
    <section class="card"><h2>Last 12 weeks</h2>
    <div class="calendar">${dates.map(date => `<button data-action="day" data-id="${date}" class="${days.has(date) ? 'done' : ''}"
      aria-label="${date} ${days.has(date) ? 'active' : 'rest'}" title="${date}"></button>`).join('')}</div>
    <div class="row"><small>${dateLabel(dates[0])}</small><small>Today</small></div>
    <small>Tap a day to see its entries.</small></section>
    ${goals.length ? `<section class="card"><h2>Weekly goals</h2>${bars(goals)}<small>Strength counts sets up to each muscle group’s target.</small></section>` : ''}
    <section class="card"><h2>Latest measurements</h2>${Object.keys(measurements).map(key => measurement(key, readings(key).slice(-2))).join('')}
    <small>Change since previous reading · pp = percentage points</small></section>`;
}

function strengthView({ strength, balance }) {
  const used = Object.keys(totals(state.workouts).counts);
  const id = used.includes(progressExercise) ? progressExercise : used[0];
  const logs = state.workouts.flatMap(log => log.items.filter(item => item.exercise === id && item.sets.some(Boolean))
    .map(item => ({ date: log.date, sets: item.sets.filter(Boolean) })));
  const best = logs.flatMap(log => log.sets).sort((a, b) => compareSets(b, a))[0];
  return `<section class="card"><h2>This week</h2><p>${setLabel(strength.sets)} · ${strength.reps} reps</p>
    ${bars(balance)}<small>Sets by primary muscle group</small></section>
    <section class="card"><h2>Exercise performance</h2>${best ? `<select id="exercise-filter" aria-label="Exercise">
    ${used.map(key => `<option value="${key}" ${key === id ? 'selected' : ''}>${exercises[key][0]}</option>`).join('')}</select>
    <p>Best set · ${formatSet(id, best)}</p><h3>Recent sets</h3><ul class="clean">${logs.slice(0, 5).map(log =>
      `<li>${dateLabel(log.date)} · ${log.sets.map(set => formatSet(id, set)).join(' · ')}</li>`).join('')}</ul>` : 'Log a set to see your personal records.'}</section>`;
}

function cardioView({ cardio }) {
  const id = sportFilter;
  const entries = (state.cardio || []).filter(entry => entry.sport === id);
  const recent = cardio.filter(entry => entry.sport === id);
  const week = cardioTotals(recent);
  const fastest = entries.slice().sort((a, b) => a.duration / a.distance - b.duration / b.distance)[0];
  return `<section class="card">${selector('sport', Object.values(sports), sports[id])}
    <h2>This week</h2><p>${recent.length ? cardioSummary(id, week) + ' · ' + recent.length + ' sessions' : 'No sessions yet this week.'}</p>
    ${fastest ? `<h2>Personal records</h2><p>Longest · ${distanceLabel(id, Math.max(...entries.map(e => e.distance)))}</p>
    <p>Fastest average pace<br>${cardioSummary(id, fastest)}</p><h3>Recent sessions</h3>
    <ul class="clean">${entries.slice(0, 5).map(e => `<li>${dateLabel(e.date)} · ${cardioSummary(id, e)}</li>`).join('')}</ul>` : ''}</section>`;
}

const fitnessGoals = ['Build muscle', 'Increase strength', 'Reduce body fat', 'Improve endurance',
  'General fitness', 'Maintain an active lifestyle'];

function greeting() {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  return state.personal?.name ? `Good ${part}, ${state.personal.name}` : 'Today';
}

function personalSettings() {
  const { name, birthday, height, sex, goal } = state.personal || {};
  const today = day();
  const age = birthday && Number(today.slice(0, 4)) - Number(birthday.slice(0, 4)) -
    Number(today.slice(5) < birthday.slice(5));
  const options = (values, selected) => values.map(value =>
    `<option ${value === selected ? 'selected' : ''}>${value}</option>`).join('');
  return `<details class="card" id="personal"><summary>Personal profile${birthday ? ' · Age ' + age : ''}</summary>
    <form data-form="personal">
      <small>All fields are optional. Your profile stays on this device and is included in exported backups.</small>
      <label>First name<input name="name" autocomplete="given-name" maxlength="40" value="${escape(name)}"></label>
      <label>Biological sex<select name="sex"><option value="">—</option>${options(['Male', 'Female'], sex)}</select></label>
      <label>Date of birth<input type="date" name="birthday" min="1900-01-01" max="${today}" value="${escape(birthday)}"></label>
      <label>Height (cm)<input type="number" inputmode="decimal" name="height" min="1" max="300" step="0.1" value="${escape(height)}"></label>
      <label>Primary fitness goal<select name="goal"><option value="">—</option>${options(fitnessGoals, goal)}</select></label>
      <button>Save profile</button>
    </form></details>`;
}

function composition(from) {
  const weights = readings('weight', from);
  const latest = weights.at(-1);
  const pair = weights.filter(point => point.bodyFat).at(-1);
  const square = (state.personal?.height / 100) ** 2;
  if (!latest || (!square && !pair)) return '';
  const row = (label, value, unit) => `<div class="row"><span>${label}</span><strong>${value.toFixed(1)} ${unit}</strong></div>`;
  const fat = pair && pair.weight * pair.bodyFat / 100;
  const lean = pair && pair.weight - fat;
  return `<section class="card"><h2>Body composition</h2>
    ${square ? `<small>Latest weight · ${latest.date}</small>${row('BMI', latest.weight / square, 'kg/m²')}` : ''}
    ${pair ? `<p class="muted">Weight and body fat · ${pair.date}</p>
      ${row('Estimated fat mass', fat, 'kg')}${row('Estimated lean mass', lean, 'kg')}
      ${square ? row('Fat-free mass index (FFMI)', lean / square, 'kg/m²') : '<small>Add height in Settings for BMI and FFMI.</small>'}
      <small>Estimates depend on the accuracy of your body fat reading.</small>`
    : '<small>Record weight and body fat on the same day to see mass estimates.</small>'}</section>`;
}

function bodyView() {
  const ranges = { '4 weeks': day(-27), '3 months': day(-89), '1 year': day(-364), All: '' };
  return `<section>${selector('period', Object.keys(ranges), period)}</section>
    ${composition(ranges[period])}
    ${Object.keys(measurements).map(key => {
      const points = readings(key, ranges[period]);
      const summary = measurement(key, points);
      if (points.length < 2) return `<section class="card">${summary}<small>Two readings in this period will show a trend.</small></section>`;
      const values = points.map(p => p[key]);
      const min = Math.min(...values);
      const max = Math.max(...values);
      const start = Date.parse(points[0].date);
      const span = Date.parse(points.at(-1).date) - start;
      const coords = points.map(p => [46 + 264 * (Date.parse(p.date) - start) / span,
        max === min ? 60 : 108 - 96 * (p[key] - min) / (max - min)]);
      return `<section class="card">${summary}
        <svg class="trend" viewBox="0 0 320 120" aria-label="${measurements[key]} trend">
        ${[...new Set([max, min])].map(value => {
          const y = max === min ? 60 : value === max ? 12 : 108;
          return `<text x="0" y="${y + 4}">${value}</text><path d="M46 ${y}H310"/>`;
        }).join('')}
        <polyline points="${coords.join(' ')}"/>
        ${coords.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" data-point="${points[i].date} · ${values[i]}${key === 'weight' ? ' kg' : '%'}"><title>${points[i].date} · ${values[i]}</title></circle>`).join('')}</svg>
        <div class="row"><small>${points[0].date}</small><small>${points.at(-1).date}</small></div>
        <output></output><details><summary>${points.length} readings</summary>${points.reverse().map(p => `<p>${p.date} · ${p[key]}${key === 'weight' ? ' kg' : '%'}</p>`).join('')}</details></section>`;
    }).join('')}<p class="muted">Change from first to last reading · pp = percentage points</p>`;
}

function progressView() {
  const views = { Overview: overview, Strength: strengthView, Cardio: cardioView, Body: bodyView };
  return `<h1>Progress</h1>${selector('panel', Object.keys(views), panel)}${views[panel](weekly(state))}`;
}


function guideView(id) {
  const demo = demos[id];
  return `<details class="guide"><summary>How to do it</summary>
    <ol>${guides[id].map(step => `<li>${step}</li>`).join('')}</ol>
    ${demo ? `<a href="${demo[1]}" target="_blank" rel="noopener noreferrer">${demo[0]} ↗</a>` : ''}</details>`;
}

function barPose(id, end) {
  const pulling = end && ['pullUp', 'chinUp'].includes(id);
  const knees = end && id === 'kneeRaise';
  const height = pulling ? 54 : end && id === 'scapPull' ? 100 : 111;
  const grip = id === 'chinUp' ? 34 : 51;
  const elbow = pulling ? 49 : 42;
  const label = !end ? (id === 'chinUp' ? 'Palms toward you' : 'Palms away')
    : knees ? 'Knees raised' : id === 'scapPull' ? 'Shoulders down' : 'Chin above bar';
  return `<figure><svg viewBox="-110 0 220 310" aria-label="${label}" role="img">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-94 300V10H94V300" stroke="#39483d" stroke-width="5"/>
      <path d="M-94 39H94" stroke="#aab8ad" stroke-width="8"/>
      <g transform="translate(0 ${height})">
        <path d="M0 -14V58" stroke="#aab8ad" stroke-width="18"/>
        <circle cy="-34" r="16" fill="#e1eade"/>
        <path d="M-25 0Q0 -10 25 0L16 62H-16Z" fill="#829a88"/>
        ${[-1, 1].map(side => `<g transform="scale(${side} 1)">
          <path d="M10 62L${knees ? '29 45L17 91' : '13 119L12 169'}h10" stroke="${knees ? '#cefa6d' : '#aab8ad'}" stroke-width="15"/>
          <path d="M24 2L${elbow} ${pulling ? 24 : -32}L${grip} ${39 - height}" stroke="${knees ? '#aab8ad' : '#cefa6d'}" stroke-width="12"/>
          <circle cx="${grip}" cy="${39 - height}" r="8" fill="#e1eade"/>
        </g>`).join('')}
      </g>
    </g></svg><figcaption>${label}</figcaption></figure>`;
}

function sideExpanderPose(curl, end) {
  const hand = curl ? (end ? '95 56' : '104 114') : (end ? '153 68' : '88 68');
  const elbow = curl ? '64 88' : end ? '108 70' : '42 93';
  const label = !end ? 'Start' : curl ? 'Curl' : 'Press forward';
  return `<figure><svg viewBox="0 0 180 214" role="img" aria-label="${label}, side view">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M60 106L${curl ? '45 153L40 195' : '35 153L17 195'}h17" stroke="#526454" stroke-width="14"/>
      <path d="M65 106L${curl ? '69 153L68 195' : '101 153L111 195'}h21" stroke="#aab8ad" stroke-width="15"/>
      <path d="M63 50V109" stroke="#829a88" stroke-width="32"/>
      <circle cx="64" cy="24" r="15" fill="#e1eade"/><path d="M79 21l5 7h-6" fill="#e1eade"/>
      <path d="M64 54L${elbow}L${hand}" stroke="#c5d3c9" stroke-width="13"/>
      <path d="${curl ? 'M73 202H84L81 185' : 'M53 59Q36 61 48 69'}L${hand}" stroke="#cefa6d" stroke-width="4"/>
      <path d="M${hand} m0 -7v14" stroke="#cefa6d" stroke-width="8"/>
    </g></svg><figcaption>${label}</figcaption></figure>`;
}

function seatedRowPose(end, both = false) {
  const hand = end ? '68 93' : '131 82';
  const label = both ? (end ? 'Handles at waist' : 'Arms extended') : (end ? 'Elbow back' : 'Arm extended');
  const farHand = end ? '94 79' : '148 66';
  return `<figure><svg viewBox="0 0 220 166" role="img" aria-label="Seated row · ${label}">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 151H207" stroke="#526454" stroke-width="3"/>
      ${both ? `<path d="M58 123L135 111L177 122L180 93" stroke="#718378" stroke-width="18"/>
      <path d="M62 50L${end ? '54 78' : '107 58'}L${farHand}" stroke="#98aca0" stroke-width="13"/>
      <path d="M181 108L${farHand}" stroke="#cefa6d" stroke-width="3"/>
      <path d="M${farHand}m0 -9v18" stroke="#cefa6d" stroke-width="8"/>` : ''}
      <path d="M51 135L121 124L190 138L193 108" stroke="#aab8ad" stroke-width="19"/>
      <path d="M51 132L48 56" stroke="#829a88" stroke-width="33"/>
      <circle cx="49" cy="27" r="17" fill="#e1eade"/>
      <path d="M65 23l5 8h-7" fill="#e1eade"/>
      <path d="M49 57L${end ? '24 95' : '90 70'}L${hand}" stroke="#c5d3c9" stroke-width="14"/>
      <path d="${both ? 'M180 108L201 122' : 'M201 114V130L181 122'}L${hand}" stroke="#cefa6d" stroke-width="4"/>
      <path d="M${hand}m0 -9v18" stroke="#cefa6d" stroke-width="8"/>
    </g></svg><figcaption>${label}</figcaption></figure>`;
}

function expanderPose(id, end) {
  if (id === 'expSeated') return seatedRowPose(end, true);
  if (id === 'expRow') return seatedRowPose(end);
  if (id === 'expFootCurl' || id === 'expChest') return sideExpanderPose(id === 'expFootCurl', end);
  // Handle coordinates and elbow positions in a front view.
  const [left, right, elbowL, elbowR] = {
    expPull: [end ? [-95, 78] : [-45, 80], end ? [95, 78] : [45, 80], [-57, 86], [57, 86]],
    expDiagonal: [end ? [-90, 60] : [-45, 75], end ? [72, 143] : [40, 110], [-55, 75], [49, 108]],
    expCurl: [[-37, 159], end ? [40, 68] : [49, 143], [-36, 110], [36, 111]],
    expPress: [[-25, 68], end ? [40, 159] : [54, 100], [-50, 105], [36, 111]]
  }[id];
  return `<figure><svg viewBox="-110 0 220 205" role="img" aria-label="${end ? 'Extended cords' : 'Starting grip'}">
    <circle cy="31" r="20" fill="#e1eade"/>
    <path d="M-31 63Q0 49 31 63L24 144H-24Z" fill="#829a88"/>
    <path d="M-24 144H24L31 205H6L0 167L-6 205H-31Z" fill="#526454"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-27 69L${elbowL}L${left}M27 69L${elbowR}L${right}" stroke="#c5d3c9" stroke-width="14"/>
      <path d="M${left}L${right}" stroke="#cefa6d" stroke-width="5"/>
      ${[left,right].map(([x,y]) => `<path d="M${x} ${y-10}v20" stroke="#cefa6d" stroke-width="9"/>`).join('')}
    </g></svg><figcaption>${end ? 'Extended' : 'Start'}</figcaption></figure>`;
}

// Each frame gives the caption, head centre, torso, legs and arms.
const floorPoses = {
  squat: [
    ['Stand', 86, 15, 'M86 29L86 65', 'M86 65L86 111H103', 'M86 32L105 52L125 36'],
    ['Squat', 99, 38, 'M92 51L66 82', 'M66 82L105 82L96 111H113', 'M92 51H143']
  ],
  chairDip: [
    ['Support', 73, 23, 'M72 37L74 76', 'M74 76L116 76L125 111H143', 'M72 37L54 75'],
    ['Lower', 72, 39, 'M72 53L74 92', 'M74 92L113 79L125 111H143', 'M72 53L45 56L54 75']
  ],
  plank: [
    ['Set up', 143, 66, 'M125 71L79 73', 'M79 73L77 111H32', 'M125 71V111H155'],
    ['Hold', 143, 61, 'M125 67L79 82', 'M79 82L23 100V111', 'M125 67V111H155']
  ],
  abdominalCrunch: [
    ['Lie back', 25, 100, 'M43 107H90', 'M90 107L122 67L143 111H160', 'M43 101L92 87'],
    ['Curl up', 37, 72, 'M48 87L69 103L90 107', 'M90 107L122 67L143 111H160', 'M48 87L100 77']
  ],
  staggered: [
    ['Offset hands', 141, 45, 'M124 52L81 72', 'M81 72L22 100V111', 'M124 52L103 111M124 52L149 111'],
    ['Lower', 144, 84, 'M126 85L81 91', 'M81 91L22 100V111', 'M126 85L96 82L103 111M126 85L120 105L149 111']
  ]
};

function floorPose(id, [label, x, y, torso, legs, arms]) {
  return `<figure><svg viewBox="0 0 180 125" role="img" aria-label="${exercises[id][0]} — ${label}">
    <path d="M8 116H172" stroke="var(--muted)" stroke-width="2"/>
    ${id === 'chairDip' ? '<path d="M16 38V114M16 79H59V114" fill="none" stroke="var(--muted)" stroke-width="6"/>' : ''}
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${legs}" stroke="var(--ink)" stroke-width="9"/>
      <path d="${torso}" stroke="var(--accent)" stroke-width="14"/>
      <path d="${arms}" stroke="var(--ink)" stroke-width="7"/>
    </g>
    <circle cx="${x}" cy="${y}" r="11" fill="var(--ink)"/>
  </svg><figcaption>${label}</figcaption></figure>`;
}

function poseView(id) {
  if (floorPoses[id]) return `<div class="poses bar-poses">${floorPoses[id].map(frame => floorPose(id, frame)).join('')}</div>`;
  if (exercises[id][2] === 'expander') return `<div class="poses bar-poses">${expanderPose(id, false)}${expanderPose(id, true)}</div>`;
  if (exercises[id][2] === 'bar') return `<div class="poses bar-poses">${barPose(id, false)}${barPose(id, true)}</div>`;
  const finish = { dive: 'Forward position', trxRow: 'Handles at ribs', trxCurl: 'Hands near temples',
    classic: 'Lowered', handles: 'Lowered', close: 'Lowered', incline: 'Lowered',
    side: 'Hold position', bug: 'Reach', bridge: 'Lifted', crunch: 'Pelvis curled' }[id] || 'End';
  return `<div class="poses">${['Start', finish].map((label, index) => `<figure>
    <img src="./poses/${id}-${index}.webp" width="464" height="260" loading="lazy"
      alt="${exercises[id][0]} · ${label.toLowerCase()} position">
    <figcaption>${label}</figcaption></figure>`).join('')}</div>`;
}

function builtInWorkouts(openPlans) {
  return `<section class="card"><h2>Built-in sessions</h2>
    <div class="actions duration-group" role="group" aria-label="Built-in workout length">
    ${[15, 30].map(time => `<button data-action="duration" data-value="${time}" aria-pressed="${minutes === time}">${time} min</button>`).join('')}</div>
    ${plans.map((_, index) => `<details class="built-in" data-plan="${index}" ${openPlans.has(index) ? 'open' : ''}>
      <summary>Session ${'ABC'[index]} · ${escape(planTitle(index))}</summary>
      <ul class="clean">${builtInItems(state, index, minutes).map(item =>
        `<li class="row"><strong>${exercises[item.exercise][0]}</strong><span>${setLabel(item.sets.length)}</span></li>`).join('')}</ul>
      <div class="actions">
        <button data-action="start" data-value="${index}" ${state.draft ? 'disabled' : ''}>Start ${minutes}-minute session</button>
        <button class="secondary" data-action="edit-plan" data-value="${index}">Edit ${minutes}-minute version</button>
      </div>
      <form class="set single" data-form="plan-name" data-index="${index}">
        <label>Session name<input name="title" value="${escape(planTitle(index))}" maxlength="80" required></label>
        <button class="secondary">Save name</button>
      </form></details>`).join('')}</section>`;
}

function miniExercises() {
  const { picks, balance } = weekly(state);
  return [...new Set([...picks, ...balance].map(row => row.exercise).filter(Boolean))].slice(0, 3);
}

function workoutsView(openPlans) {
  const last = state.workouts.find(log => Number.isInteger(log.plan));
  const index = last ? (last.plan + 1) % plans.length : 0;
  if (!app.querySelector('.built-in')) openPlans.add(index);
  const templates = state.templates || [];
  return `<h1>My Workouts</h1>
    ${editor ? workoutEditor() : '<div class="actions"><button data-action="new-template">Create workout</button></div>'}
    ${state.draft ? '<p class="actions">A workout is in progress. <a href="#active">Go to workout</a></p>' : ''}
    <section class="card"><h2>Mini workout · 5 min</h2><p>One set each · ${miniExercises().map(id => exercises[id][0]).join(' · ')}</p>
      <button data-action="mini" ${state.draft ? 'disabled' : ''}>Start mini workout</button></section>
    <p class="actions">Next in rotation · ${escape(planTitle(index))}</p>
    ${builtInWorkouts(openPlans)}
    ${templates.map(template => `<section class="card">
      <h2>${escape(template.title)}</h2><p class="muted">${template.minutes} min target · ${template.items.length} exercises</p>
      <ul class="clean">${template.items.map(item => `<li class="row"><strong>${exercises[item.exercise][0]}</strong><span>${setLabel(item.count)}</span></li>`).join('')}</ul>
      <div class="actions">
        <button data-action="start-template" data-id="${escape(template.id)}" ${state.draft ? 'disabled' : ''}>Start workout</button>
        <button class="secondary" data-action="edit-template" data-id="${escape(template.id)}">Edit</button>
      </div></section>`).join('') || '<p class="actions">Save your own routine with exercises from the library.</p>'}`;
}

function workoutEditor() {
  const options = Object.entries(exercises).sort(([, first], [, second]) => first[0].localeCompare(second[0]));
  const isPlan = Number.isInteger(editor.plan);
  const heading = isPlan ? `Edit ${editor.minutes}-minute version` : editor.id ? 'Edit workout' : 'New workout';
  return `<section class="card workout-editor" aria-labelledby="editor-heading"><h2 id="editor-heading" tabindex="-1">${heading}</h2><form data-form="template">
    ${isPlan ? `<p class="muted">Session ${'ABC'[editor.plan]} · ${escape(planTitle(editor.plan))}</p>` : `<div class="form-grid">
      <label>Name<input name="title" value="${escape(editor.title)}" maxlength="80" required></label>
      <label>Target minutes<input name="minutes" type="number" min="1" max="180" required value="${escape(editor.minutes)}"></label>
    </div>`}
    ${editor.items.map((item, index) => `<fieldset class="template-item">
      <legend>Exercise ${index + 1}</legend>
      <div class="template-fields"><label>Movement<select name="exercise" required>
        <option value="">Choose an exercise</option>
        ${options.map(([id, [name]]) => `<option value="${id}" ${item.exercise === id ? 'selected' : ''}>${name}${available(id, state.equipment) ? '' : ' · other equipment'}</option>`).join('')}
      </select></label>
      <label>Sets<input name="count" type="number" inputmode="numeric" min="1" max="12" value="${escape(item.count)}" required></label></div>
      <div class="actions">
        <button type="button" class="secondary" data-action="move-up" data-value="${index}" ${index === 0 ? 'disabled' : ''}>Move up</button>
        <button type="button" class="secondary" data-action="remove-item" data-value="${index}" ${editor.items.length === 1 ? 'disabled' : ''}>Remove</button>
      </div></fieldset>`).join('')}
    <div class="actions">
      <button type="button" class="secondary" data-action="add-item" ${editor.items.length >= 20 ? 'disabled' : ''}>Add exercise</button>
      <button>${isPlan ? `Save ${editor.minutes}-minute version` : 'Save workout'}</button>
      <button type="button" class="secondary" data-action="close-editor">Cancel</button>
    </div></form></section>`;
}

function updateEditor(form) {
  const data = new FormData(form);
  const counts = data.getAll('count');
  editor = {
    ...editor,
    ...(!Number.isInteger(editor.plan) && { title: data.get('title'), minutes: data.get('minutes') }),
    items: data.getAll('exercise').map((exercise, index) => ({ exercise, count: counts[index] }))
  };
}

function activeView(draft) {
  const logged = setCount(draft);
  return `<section class="hero"><p class="label">${draft.minutes} minute workout · ${setLabel(logged)} logged</p>
    <h1>${escape(workoutTitle(draft))}</h1>
    <div class="metrics"><div><p>Elapsed</p><strong id="elapsed">00:00</strong></div><div><p>Rest</p><strong id="rest">—</strong></div></div>
    <div class="actions">
      <button data-action="pause">${draft.runningSince ? 'Pause' : 'Resume'}</button>
      <button data-action="rest">Set 60s rest</button>
      ${draft.restUntil || draft.restRemaining ? '<button data-action="clear-rest">Clear rest</button>' : ''}
    </div><label class="check"><input id="auto-rest" type="checkbox" ${draft.autoRest ? 'checked' : ''}> Start 60s rest after logging a set</label></section>
    <section><p class="muted">Warm up with easy practice reps and rest as needed.</p>
    ${draft.items.map((item, index) => exerciseCard(item, index)).join('')}</section>
    <section class="card">${Number.isInteger(draft.plan) && !draft.customized && draft.items.length === 5 && extraExercise(draft, state.equipment) ? '<button class="secondary" data-action="extra">Add optional exercise</button>' : ''}
    <div class="actions"><button data-action="finish" ${setCount(draft) ? '' : 'disabled'}>Finish & save</button>
    <button class="secondary" data-action="discard">Discard workout</button></div></section>`;
}
function exerciseCard(item, index) {
  const [name, group, equipment, cue, mode] = exercises[item.exercise];
  const last = previous(item.exercise);
  const amountLabel = mode === 'seconds' ? timeUnit(item.exercise, 'Seconds') : mode === 'each' ? 'Reps / side' : 'Reps';
  const alternatives = Object.entries(exercises).filter(([id, exercise]) =>
    id !== item.exercise && exercise[1] === group && available(id, state.equipment));
  return `<details class="card" data-exercise="${index}" ${openExercise === index ? 'open' : ''}>
    <summary>${name} <small> · ${item.sets.filter(Boolean).length}/${item.sets.length} sets</small></summary>
    ${poseView(item.exercise)}<p class="muted">${cue}</p>${guideView(item.exercise)}${last ? `<p><small>Last time: ${last.map(set => formatSet(item.exercise, set)).join(' · ')}</small></p>` : ''}
    ${item.sets.map((set, setIndex) => `<form class="set ${['expander', 'dumbbells'].includes(equipment) ? '' : 'single'}" data-form="set" data-index="${index}" data-set="${setIndex}">
      <label>Set ${setIndex + 1} · ${amountLabel}<input name="amount" type="number" inputmode="numeric" min="1" max="3600" required value="${set?.amount ?? ''}" placeholder="${last?.[setIndex]?.amount ?? (mode === 'seconds' ? '20–40' : equipment === 'bar' ? 'Reps' : '8–12')}"></label>
      ${equipment === 'expander' ? cordField(set?.load ?? last?.[setIndex]?.load ?? last?.at(-1)?.load) : equipment === 'dumbbells' ? `<label>kg each<input name="load" type="number" inputmode="decimal" min="0.1" max="200" step="0.1" required value="${set?.load ?? ''}" placeholder="${last?.[setIndex]?.load ?? ''}"></label>` : ''}
      <button class="${set ? 'secondary' : ''}">${set ? 'Update' : 'Log set'}</button></form>`).join('')}
    ${alternatives.length && !item.sets.some(Boolean) ? `<form class="set single" data-form="swap" data-index="${index}">
      <label>Swap exercise<select name="exercise" required><option value="">Choose a variation</option>${alternatives.map(([id, exercise]) => `<option value="${id}">${exercise[0]}</option>`).join('')}</select></label><button class="secondary">Swap</button></form>` : ''}</details>`;
}

function statsForm() {
  return `<form data-form="stats"><div class="form-grid"><label>Date<input type="date" name="date" value="${day()}" max="${day()}" required></label>
      ${Object.entries(measurements).map(([id, label]) => `<label>${label}<input type="number" inputmode="decimal" min="0.1" max="${id === 'bodyFat' ? '100' : '999'}" step="0.1" name="${id}"></label>`).join('')}</div>
      <div class="actions"><button>Save measurements</button><small>Enter any measurements you want to log. Saving on the same date updates the fields you enter.</small></div></form>`;
}

function editButton(key, index) {
  return `<button class="link" data-action="edit-log" data-key="${key}" data-value="${index}">Edit</button>`;
}

function historyView(id, date) {
  const keys = date ? ['workouts', 'stats', 'cardio'] : id === 'history' ? ['workouts', 'cardio'] : ['stats'];
  const rows = keys.flatMap(key =>
    (state[key] || []).map((entry, index) => ({ key, index, entry })));
  rows.sort((a, b) => byTime(a.entry, b.entry));
  const list = `<ul class="clean">${rows.filter(row => !date || row.entry.date === date).map(({ key, index, entry }) => {
      const title = key === 'stats' ? 'Measurements' : entry.sport ? sports[entry.sport] : workoutTitle(entry);
      const item = entry.items?.[0];
      const detail = key === 'stats' ? [entry.weight && entry.weight + ' kg', entry.bodyFat && entry.bodyFat + '% fat'].filter(Boolean).join(' · ')
        : entry.sport ? cardioSummary(entry.sport, entry) : entry.quick ? formatSet(item.exercise, item.sets[0])
        : setLabel(setCount(entry)) + ' · ' + clock(entry.duration);
      const sets = date && entry.items && !entry.quick ? entry.items.filter(item => item.sets.some(Boolean))
        .map(item => `<p>${exercises[item.exercise][0]} · ${item.sets.filter(Boolean).map(set => formatSet(item.exercise, set)).join(' · ')}</p>`).join('') : '';
      const notes = entry.sport ? `<br>${entry.bpm ? entry.bpm + ' bpm ' : ''}${escape(entry.notes)}` : '';
      return `<li class="row"><div><small>${escape(entry.date)} ${escape(entry.time)}</small><br>
        <strong>${escape(title)}</strong><br>${detail}${sets}${notes}</div>${date ? '' : editButton(key, index)}</li>`;
    }).join('') || '<li>No records yet.</li>'}</ul>`;
  if (date) return list;
  return `<details class="card" id="${id}"><summary>${id === 'history' ? 'Activity' : 'Measurement'} history</summary>${list}</details>`;
}

function editLog(key, index) {
  const entry = state[key][index];
  if (key === 'cardio') cardioForm(entry.sport);
  if (key === 'stats') {
    openSheet('Edit measurements', statsForm());
    app.querySelector('dialog small').textContent = 'Clear a field to remove that measurement.';
  }
  if (key === 'workouts') {
    openSheet(escape(workoutTitle(entry)), `<form data-form="history">
      <div class="form-grid"><label>Date<input type="date" name="date" max="${day()}" required></label>
      <label>Time<input type="time" name="time" required></label></div>
      ${entry.quick ? '' : '<div class="tiles"><label>Minutes<input type="number" inputmode="numeric" name="minutes" min="0" required></label><label>Seconds<input type="number" inputmode="numeric" name="seconds" min="0" max="59" required></label></div>'}
      ${entry.items.map(({ exercise, sets }, i) => {
        const [name, , equipment, , mode] = exercises[exercise];
        const unit = mode === 'seconds' ? timeUnit(exercise, 'Sec') : mode === 'each' ? 'Reps / side' : 'Reps';
        if (!sets.some(Boolean)) return '';
        return `<h3>${name}</h3>${sets.map((set, j) => !set ? '' : `
          <div class="set ${['expander', 'dumbbells'].includes(equipment) ? '' : 'single'}" data-slot="${i}-${j}">
          <label>${unit}<input name="amount-${i}-${j}" value="${set.amount}" type="number" inputmode="numeric" min="1" max="3600" required></label>
          ${equipment === 'expander' ? cordField(set.load, `load-${i}-${j}`) : equipment === 'dumbbells' ? `<label>kg each<input type="number" inputmode="decimal" min="0.1" max="200" step="0.1" name="load-${i}-${j}" value="${set.load}" required></label>` : ''}
          ${setCount(entry) > 1 ? '<button type="button" class="secondary" data-action="remove-set">Remove</button>' : ''}</div>`).join('')}`;
      }).join('')}<button>Save changes</button></form>`);
  }
  const form = app.querySelector('dialog form');
  form.dataset.index = index;
  form.dataset.key = key;
  const values = { ...entry, minutes: Math.floor(entry.duration / 60), seconds: entry.duration % 60 };
  if (entry.sport) {
    values.distance = entry.distance / (entry.sport === 'run' ? 1000 : 1);
    values.bpm ||= '';
    values.pool ||= 25;
    if (entry.bpm || entry.notes) form.querySelector('details:last-of-type').open = true;
  }
  for (const input of form.querySelectorAll('input')) {
    if (Object.hasOwn(values, input.name)) input.value = values[input.name];
  }
  form.querySelector('button:not([type])').textContent = 'Save changes';
  form.insertAdjacentHTML('beforeend', '<button type="button" class="danger" data-action="delete-log">Delete record</button>');
}

async function changeLog(form, replacement) {
  const { key, index } = form.dataset;
  const saved = await save(next => {
    if (replacement) next[key][index] = replacement;
    else next[key].splice(Number(index), 1);
    next[key].sort(byTime);
  });
  if (saved) showNotice(replacement ? 'Changes saved.' : 'Record deleted.');
}

function settingsView() {
  const goals = targets(weekly(state));
  return `<h1>Settings</h1>${personalSettings()}
    <section class="card"><h2>Training</h2><details><summary>Edit weekly goals</summary><form data-form="goals"><p>Use 0 to turn off a target.</p><div class="form-grid">
    ${goals.map(({ name, goal }) => `<label>${name}<input name="${name}" type="number" inputmode="numeric" min="0" max="999" required value="${goal}"></label>`).join('')}</div><button>Save goals</button></form></details>
    <details><summary>My equipment</summary><form data-form="equipment">
    <div class="form-grid">${Object.entries(gear).map(([id, name]) => `<label class="check"><input type="checkbox" name="equipment" value="${id}" ${state.equipment.includes(id) ? 'checked' : ''}>${name}</label>`).join('')}</div>
    <button>Save equipment</button></form></details>
    <button class="link" data-action="favourites">Favourite exercises</button></section>
    <section><h2>Data management</h2>${historyView('history')}${historyView('measurements')}
    <details class="card" id="backup"><summary>Backup &amp; restore</summary>
      <p>Last export started · ${escape(backupInfo().last || 'Never')}</p>
      <label>Remind me<select id="backup-interval">${[7, 14, 30, 60, 90, 0].map(n =>
        `<option value="${n}" ${backupInfo().interval === n ? 'selected' : ''}>${n ? 'Every ' + n + ' days' : 'Off'}</option>`).join('')}</select></label>
      <p>Data stays on this device. Save a backup before clearing site data or changing phones.</p>
      <button data-action="export">Export backup</button>
      <label>Restore from a backup<input type="file" id="restore" accept=".json,application/json"></label>
    </details></section>
    <section class="card"><h2>Application</h2><p>Home Fitness · v1.4 · Build ${build}</p>
    <p id="offline-status">${offlineStatus}</p><button class="secondary" data-action="check-update">Check for updates</button></section>`;
}

function libraryView() {
  const equipmentOptions = { available: 'My equipment', all: 'All equipment', bodyweight: 'Bodyweight', ...gear };
  const options = (entries, selected) => entries.map(([value, name]) =>
    `<option value="${value}" ${value === selected ? 'selected' : ''}>${name}</option>`).join('');
  const areas = Object.keys(groups);
  const matches = Object.entries(exercises).filter(([id, entry]) => {
    const equipmentMatches = libraryFilter === 'available' ? available(id, state.equipment)
      : libraryFilter === 'all' || libraryFilter === (entry[2] || 'bodyweight');
    return equipmentMatches && (targetFilter === 'all' || groups[targetFilter].includes(id));
  });
  return `<h1>Exercise library</h1>
    <section class="library-filters">
      <label>Equipment<select id="library-filter">${options(Object.entries(equipmentOptions), libraryFilter)}</select></label>
      <label>Target area<select id="target-filter">${options([['all', 'All areas'], ...areas.map(area => [area, area])], targetFilter)}</select></label>
    </section>
    <section class="grid">${matches.map(([id, [name, , equipment, cue]]) => `<article class="card"><small>${areas.find(area => groups[area].includes(id))} · ${gear[equipment] || 'Bodyweight'}</small><h2>${name}</h2>${poseView(id)}<p class="muted">${cue}</p>${guideView(id)}${quickButton(id, 'Log set')}
      <details><summary>Set history</summary>${state.workouts.flatMap(log => log.items.filter(item => item.exercise === id && item.sets.some(Boolean))
        .map(item => `<p>${dateLabel(log.date)} · ${item.sets.filter(Boolean).map(set => formatSet(id, set)).join(' · ')}</p>`)).join('') || 'No sets yet.'}</details></article>`).join('') || '<p>No exercises match both filters. Try All areas or All equipment.</p>'}</section>`;
}

function updateTimers() {
  const rest = app.querySelector('[data-action="quick-rest"]');
  if (rest) {
    const heading = document.querySelector('#greeting');
    if (heading.textContent !== greeting()) heading.textContent = greeting();
    const left = Math.ceil((quickRestUntil - Date.now()) / 1000);
    const label = left > 0 ? clock(left) + ' ×' : quickRestUntil ? 'Ready ✓' : 'Rest 60s';
    if (rest.textContent !== label) rest.textContent = label;
    if (renderedDay !== day() && !app.querySelector('dialog[open]')) return render();
  }
  const elapsed = document.querySelector('#elapsed');
  if (!elapsed || !state.draft) return;
  const { restUntil, restRemaining } = state.draft;
  elapsed.textContent = clock(sessionSeconds(state.draft));
  document.querySelector('#rest').textContent = restUntil
    ? (restUntil > Date.now() ? clock(Math.ceil((restUntil - Date.now()) / 1000)) : 'Ready')
    : (restRemaining ? clock(Math.ceil(restRemaining / 1000)) : '—');
}
function render() {
  const page = route() === 'active' && !state.draft ? 'train' : route();
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const openPlans = new Set([...app.querySelectorAll('.built-in[open]')].map(details => Number(details.dataset.plan)));
  const expanded = app.querySelectorAll('details[id][open]');
  app.innerHTML = { active: () => activeView(state.draft), train: trainView, workouts: workoutsView, progress: progressView, settings: settingsView, library: libraryView }[page](openPlans);
  if (page === 'settings') expanded.forEach(el => { document.getElementById(el.id).open = true; });
  updateTimers();
}
window.addEventListener('hashchange', () => { if (state) { showNotice(); render(); window.scrollTo(0, 0); } });
app.addEventListener('change', event => {
  const { id, value, checked } = event.target;
  if (id === 'backup-interval') {
    updateBackup({ interval: Number(value), later: null });
    return;
  }
  if (id === 'restore' && event.target.files.length) {
    const file = event.target.files[0];
    event.target.value = '';
    return restore(file);
  }
  if (id === 'auto-rest') return save(next => { next.draft.autoRest = checked; });
  if (id === 'exercise-filter') progressExercise = value;
  else if (id === 'library-filter') libraryFilter = value;
  else if (id === 'target-filter') targetFilter = value;
  else return;
  render();
});
async function record(key, entry, label) {
  const saved = await save(next => {
    next[key] ??= [];
    next[key].unshift(entry);
    if (key === 'cardio') next[key].sort(byTime);
  });
  if (!saved) return;
  const index = state[key].indexOf(entry);
  showNotice(entry.quick ? label : label + ' saved');
  const button = document.createElement('button');
  button.textContent = 'Undo';
  button.onclick = () => save(next => next[key].splice(index, 1));
  const controls = document.createElement('div');
  controls.className = 'log-controls';
  controls.append(button);
  if (entry.quick) {
    const item = entry.items[0];
    const repeat = document.createElement('button');
    repeat.textContent = 'Repeat set';
    repeat.onclick = () => logQuick(item.exercise, item.sets[0]);
    const rest = document.createElement('button');
    rest.textContent = 'Rest 60s';
    rest.onclick = () => {
      quickRestUntil = Date.now() + 60000;
      updateTimers();
      rest.textContent = 'Started';
      rest.disabled = true;
    };
    controls.append(rest, repeat);
  }
  notice.append(controls);
  clearTimeout(undo);
  undo = setTimeout(() => { if (button.isConnected) showNotice(); }, 12000);
}

app.addEventListener('input', event => {
  const input = event.target;
  const form = input.form;
  if (form?.dataset.form === 'quick' && input.name === 'amount') {
    const button = form.querySelector('[data-unit]');
    const unit = button.dataset.unit;
    button.textContent = 'Log ' + input.value + ' ' + (input.value === '1' ? unit.replace('reps', 'rep') : unit);
  }
  if (form?.dataset.form === 'cardio' && form.elements.lengths) {
    const { distance, pool, lengths } = form.elements;
    if (input === distance) lengths.value = '';
    if (input === lengths || input === pool) distance.value = lengths.value ? lengths.value * pool.value : '';
  }
});

app.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  const data = new FormData(form);
  const index = Number(form.dataset.index);
  switch (form.dataset.form) {
    case 'history': {
      const log = structuredClone(state.workouts[index]);
      log.date = data.get('date');
      log.time = data.get('time');
      if (log.date === day() && log.time > timeNow()) return showNotice('Choose a time in the past.');
      if (!log.quick) log.duration = Number(data.get('minutes')) * 60 + Number(data.get('seconds'));
      log.items.forEach((item, i) => {
        item.sets = item.sets.map((_, j) => data.has(`amount-${i}-${j}`) ? {
          amount: Number(data.get(`amount-${i}-${j}`)), load: Number(data.get(`load-${i}-${j}`))
        } : null);
      });
      return changeLog(form, log);
    }
    case 'personal': return save(next => {
      next.personal = Object.fromEntries([...data].map(([key, value]) => [key, value.trim()]).filter(([, value]) => value));
      if (next.personal.height) next.personal.height = Number(next.personal.height);
    }).then(saved => { if (saved) showNotice('Profile saved.'); });
    case 'goals': return save(next => {
      next.goals = Object.fromEntries([...data].map(([key, value]) => [key, Number(value)]));
    });
    case 'favourites': return save(next => { next.favourites = data.getAll('ids'); });
    case 'quick': {
      const exercise = form.dataset.id;
      const set = { amount: Number(data.get('amount')), load: Number(data.get('load')) };
      return logQuick(exercise, set);
    }
    case 'cardio': {
      const sport = form.dataset.id;
      const duration = Number(data.get('minutes')) * 60 + Number(data.get('seconds'));
      if (!duration) return showNotice('Enter a duration above zero.');
      const distance = Math.round(Number(data.get('distance')) * (sport === 'run' ? 1000 : 1));
      const date = data.get('date');
      const time = data.get('time');
      if (date === day() && time > timeNow()) return showNotice('Choose a time in the past.');
      const entry = { sport, date, time, duration, distance, pool: Number(data.get('pool')),
        bpm: Number(data.get('bpm')), notes: data.get('notes') };
      if (form.dataset.key) return changeLog(form, entry);
      return record('cardio', entry, sports[sport] + ' · ' + distanceLabel(sport, distance));
    }
    case 'plan-name': {
      const title = data.get('title').trim();
      if (!title) return showNotice('Enter a session name.');
      return save(next => {
        next.planNames ??= {};
        next.planNames[index] = title;
      }).then(saved => {
        if (saved) {
          const details = app.querySelectorAll('.built-in')[index];
          if (details) details.open = true;
          showNotice('Session name saved.');
        }
      });
    }
    case 'template': {
      updateEditor(form);
      const { plan, id, minutes: length } = editor;
      const isPlan = Number.isInteger(plan);
      const title = editor.title?.trim();
      if (!isPlan && !title) return showNotice('Enter a name for your workout.');
      const items = editor.items.map(item => ({ exercise: item.exercise, count: Number(item.count) }));
      return save(next => {
        if (isPlan) {
          next.planVariants ??= {};
          next.planVariants[plan] ??= {};
          next.planVariants[plan][length] = items;
          return;
        }
        const template = {
          id: id || Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-'),
          title, minutes: Number(length), items
        };
        next.templates ??= [];
        const index = next.templates.findIndex(item => item.id === template.id);
        if (index < 0) next.templates.push(template);
        else next.templates[index] = template;
      }).then(saved => {
        if (saved) {
          editor = null;
          render();
          if (isPlan) {
            app.querySelector(`.built-in[data-plan="${plan}"] [data-action="edit-plan"]`)?.focus();
          }
          showNotice(isPlan ? `${length}-minute version saved.` : 'Workout saved.');
        }
      });
    }
    case 'equipment': return save(next => { next.equipment = data.getAll('equipment'); });
    case 'stats': {
      const values = Object.keys(measurements).filter(key => data.get(key)).map(key => [key, Number(data.get(key))]);
      if (!values.length) return showNotice('Enter at least one measurement.');
      if (form.dataset.key) {
        const date = data.get('date');
        if (state.stats.some((entry, i) => i !== index && entry.date === date)) return showNotice('That date already has measurements.');
        return changeLog(form, { date, ...Object.fromEntries(values) });
      }
      return save(next => {
        const date = data.get('date');
        const index = next.stats.findIndex(stat => stat.date === date);
        const updated = { ...next.stats[index], date, ...Object.fromEntries(values) };
        if (index < 0) next.stats.push(updated);
        else next.stats[index] = updated;
      }).then(saved => { if (saved) showNotice('Measurements saved.'); });
    }
    case 'swap':
      openExercise = index;
      return save(next => { next.draft.items[index].exercise = data.get('exercise'); });
    case 'set': {
      openExercise = index;
      const exercise = state.draft.items[index].exercise;
      const set = { amount: Number(data.get('amount')), load: Number(data.get('load')) };
      const extra = state.draft.items.filter(item => item.exercise === exercise).flatMap(item => item.sets.filter(Boolean));
      const message = personalBest(exercise, set, extra);
      return save(next => {
        const draft = next.draft;
        const sets = draft.items[index].sets;
        const slot = Number(form.dataset.set);
        if (!sets[slot] && draft.autoRest) {
          if (draft.runningSince) draft.restUntil = Date.now() + 60000;
          else draft.restRemaining = 60000;
        }
        sets[slot] = set;
      }).then(saved => { if (saved && message) showNotice(message); });
    }
  }
});
app.addEventListener('click', event => {
  if (event.target.matches('.trend circle')) {
    event.target.closest('section').querySelector('output').textContent = event.target.dataset.point;
    return;
  }
  const button = event.target.closest('button[data-action]');
  if (!button || busy) return;
  const value = Number(button.dataset.value);
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'day') return openSheet(id, historyView(null, id));
  if (action === 'check-update') return checkUpdate();
  if (['panel', 'sport', 'period'].includes(action)) {
    if (action === 'panel') panel = id;
    if (action === 'sport') sportFilter = Object.keys(sports).find(key => sports[key] === id);
    if (action === 'period') period = id;
    render();
    return app.querySelector(`[data-action="${action}"][aria-pressed="true"]`).focus({ preventScroll: true });
  }
  if (action === 'edit-log') return editLog(button.dataset.key, value);
  if (action === 'delete-log') {
    if (confirm('Delete this entire record? This cannot be undone.')) return changeLog(button.form);
    return;
  }
  if (action === 'remove-set') {
    if (button.form.querySelectorAll('[data-slot]').length === 1) return showNotice('Use Delete record to remove the last set.');
    return button.closest('[data-slot]').remove();
  }
  if (action === 'close') return button.closest('dialog').close();
  if (action === 'repeat') {
    const item = state.workouts[value].items[0];
    return logQuick(item.exercise, item.sets[0]);
  }
  if (action === 'later') {
    updateBackup({ later: day(7) });
    return render();
  }
  if (action === 'export') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ format: 'home-strength-v1', state })],
      { type: 'application/json' }));
    link.download = 'home-fitness-' + day() + '.json';
    link.click();
    updateBackup({ last: day(), later: null });
    render();
    return setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  if (action === 'quick-rest') {
    quickRestUntil = quickRestUntil ? 0 : Date.now() + 60000;
    return updateTimers();
  }
  if (action === 'quick') return quickForm(id);
  if (action === 'cardio') return cardioForm(id);
  if (action === 'another') { suggestion++; return render(); }
  if (action === 'weigh') return openSheet('Body measurements', statsForm());
  if (action === 'more') return openSheet('Log a set', `<div class="tiles">${eligible().map(id => quickButton(id, exerciseLabel(id))).join('')}</div>`);
  if (action === 'favourites') return openSheet('Favourites', `<form data-form="favourites">
    ${eligible().map(id => `<label class="check"><input type="checkbox" name="ids" value="${id}" ${favourites().includes(id) ? 'checked' : ''}>${exerciseLabel(id)}</label>`).join('')}
    <button>Save favourites</button></form>`);
  if (action === 'plus' || action === 'minus') {
    const input = button.form.elements.amount;
    if (action === 'plus') input.stepUp();
    else input.stepDown();
    return input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (action === 'mini' && !state.draft) {
    openExercise = 0;
    return save(next => {
      const items = miniExercises().map(exercise => ({ exercise, sets: [null] }));
      next.draft = newDraft({ title: 'Mini workout', minutes: 5, items });
    }).then(saved => { if (saved) location.hash = 'active'; });
  }
  if (action === 'duration') {
    const form = app.querySelector('[data-form="template"]');
    if (form) updateEditor(form);
    minutes = value;
    render();
    return app.querySelector(`[data-action="duration"][data-value="${value}"]`)?.focus();
  }
  if (action === 'new-template') {
    editor = { title: '', minutes: 30, items: [{ exercise: '', count: 3 }] };
    render();
    return app.querySelector('[name="title"]').focus();
  }
  if (action === 'edit-plan') {
    editor = { plan: value, minutes, items: builtInItems(state, value, minutes)
      .map(item => ({ exercise: item.exercise, count: item.sets.length })) };
    render();
    return document.querySelector('#editor-heading').focus();
  }
  const template = state.templates?.find(item => item.id === button.dataset.id);
  if (action === 'edit-template' && template) {
    editor = structuredClone(template);
    render();
    return app.querySelector('[name="title"]').focus();
  }
  if (action === 'close-editor') { editor = null; return render(); }
  if (['add-item', 'remove-item', 'move-up'].includes(action)) {
    updateEditor(button.form);
    if (action === 'add-item') editor.items.push({ exercise: '', count: 3 });
    else if (action === 'remove-item') editor.items.splice(value, 1);
    else {
      const [item] = editor.items.splice(value, 1);
      editor.items.splice(value - 1, 0, item);
    }
    render();
    const index = action === 'add-item' ? editor.items.length - 1
      : Math.min(action === 'move-up' ? value - 1 : value, editor.items.length - 1);
    return app.querySelectorAll('select[name="exercise"]')[index]?.focus();
  }
  if (action === 'start-template' && !state.draft && template) {
    openExercise = 0;
    return save(next => {
      const items = emptySets(template.items);
      next.draft = newDraft({ title: template.title, minutes: template.minutes, items });
    }).then(saved => { if (saved) location.hash = 'active'; });
  }
  if (action === 'discard' && !confirm('Discard this workout and its logged sets?')) return;
  if (action === 'start') openExercise = 0;
  return save(next => {
    const draft = next.draft;
    const now = Date.now();
    switch (action) {
      case 'start':
        if (!draft) next.draft = newDraft({ plan: value, title: planTitle(value), minutes,
          customized: Boolean(next.planVariants?.[value]?.[minutes]), items: builtInItems(next, value, minutes) });
        break;
      case 'pause':
        if (draft.runningSince) {
          draft.elapsed += now - draft.runningSince;
          draft.runningSince = 0;
          draft.restRemaining = Math.max(0, draft.restUntil - now);
          draft.restUntil = 0;
        } else {
          draft.runningSince = now;
          if (draft.restRemaining) draft.restUntil = now + draft.restRemaining;
          draft.restRemaining = 0;
        }
        break;
      case 'rest':
        if (draft.runningSince) draft.restUntil = now + 60000;
        else draft.restRemaining = 60000;
        break;
      case 'clear-rest':
        draft.restUntil = 0;
        draft.restRemaining = 0;
        break;
      case 'extra': {
        const exercise = extraExercise(draft, next.equipment);
        if (exercise) draft.items.push({ exercise, sets: [null, null] });
        break;
      }
      case 'finish':
        next.workouts.unshift({ plan: draft.plan, title: draft.title, date: draft.date, minutes: draft.minutes,
          time: timeNow(), duration: sessionSeconds(draft), items: draft.items });
        next.draft = null;
        break;
      case 'discard':
        next.draft = null;
        break;
    }
  }).then(saved => {
    if (saved && ['finish', 'discard'].includes(action)) location.hash = 'train';
    if (saved && action === 'start') location.hash = 'active';
  });
});

function newDraft(workout) {
  return { ...workout, date: day(), elapsed: 0, runningSince: Date.now(),
    restUntil: 0, restRemaining: 0, autoRest: false };
}

async function restore(file) {
  try {
    const restored = parseBackup(await file.text());
    if (!confirm('Replace all data on this device with this backup? This cannot be undone.')) return;
    const saved = await save(next => {
      for (const key of Object.keys(next)) delete next[key];
      Object.assign(next, restored);
    });
    if (saved) {
      editor = null;
      openExercise = 0;
      showNotice('Backup restored.');
    }
  } catch (error) {
    showNotice(error.message);
  }
}

let offlineStatus = 'Preparing offline access…';
function updateStatus(message) {
  offlineStatus = message;
  const status = document.querySelector('#offline-status');
  if (status) status.textContent = message;
}

async function checkUpdate() {
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.waiting) await registration.update();
    if (registration.waiting) document.querySelector('#update').hidden = false;
    else showNotice(registration.installing ? 'Downloading update…' : 'You’re up to date.');
  } catch {
    showNotice('Could not check for updates. Try again online.');
  }
}

function watchUpdates(registration) {
  const banner = document.querySelector('#update');
  const offer = () => {
    if (registration.waiting && navigator.serviceWorker.controller) banner.hidden = false;
  };
  const observe = worker => worker?.addEventListener('statechange', offer);
  observe(registration.installing);
  registration.addEventListener('updatefound', () => observe(registration.installing));
  offer();
  banner.querySelector('.secondary').onclick = () => { banner.hidden = true; };
  banner.querySelector('#apply-update').onclick = () => {
    if (busy) return showNotice('Wait for your save to finish.');
    if (!registration.waiting) return location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    registration.waiting.postMessage('activate');
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && navigator.onLine) registration.update().catch(() => {});
  });
}

async function setupOffline() {
  try {
    const registration = await navigator.serviceWorker.register('./sw.js');
    watchUpdates(registration);
    if (!registration.active && registration.installing) {
      const worker = registration.installing;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant') updateStatus('Offline setup failed. Reload while online.');
      });
    }
    await navigator.serviceWorker.ready;
    updateStatus('Ready for offline use.');
  } catch {
    updateStatus('Offline access unavailable. Open the HTTPS site and reload.');
  }
}

try {
  ({ state, revision } = await profile());
  render();
  setInterval(updateTimers, 250);
  setupOffline();
} catch {
  app.textContent = 'Could not open your profile. Allow browser storage and reload.';
}
