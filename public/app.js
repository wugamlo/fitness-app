import { available, exercises, gear, plans, routine } from './plans.js';
import { demos, guides } from './guides.js';

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayOrder = [1, 2, 3, 4, 5, 6, 0];
const measurements = { weight: 'Weight (kg)', bodyFat: 'Body fat (%)' };
let state;
let revision;
let minutes = 30;
let busy = false;
let progressExercise = '';
let progressStat = 'weight';
let libraryFilter = 'available';
let openExercise = 0;
let editor;

const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const localDate = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
const dateLabel = date => new Date(date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const clock = seconds => [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
const sessionSeconds = draft => Math.floor((draft.elapsed + (draft.runningSince ? Date.now() - draft.runningSince : 0)) / 1000);
const route = () => ['workouts', 'progress', 'library'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'train';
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
  notice.textContent = message;
  notice.hidden = !message;
}
async function save(change) {
  if (busy) return;
  busy = true;
  showNotice();
  const next = structuredClone(state);
  try {
    change(next);
    const response = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: next, revision })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    state = next;
    revision = data.revision;
    render();
    return true;
  } catch (error) {
    showNotice(error.message === 'Failed to fetch' ? 'Connection lost. Reconnect and try saving again.' : error.message);
  } finally {
    busy = false;
  }
}
function formatSet(id, set) {
  const [, , equipment, , mode] = exercises[id];
  const unit = mode === 'seconds' ? 's / side' : mode === 'each' ? ' reps / side' : ' reps';
  return set.amount + unit + (equipment === 'dumbbells' ? ' at ' + set.load + ' kg each' : '');
}
function previous(id) {
  return state.workouts.flatMap(workout => workout.items)
    .find(item => item.exercise === id && item.sets.some(Boolean))?.sets.filter(Boolean);
}
function extraExercise(draft, equipment) {
  const used = draft.items.map(item => item.exercise);
  return ['curl', 'lateral', 'trxCurl', 'scap'].find(id => !used.includes(id) && available(id, equipment));
}
function weekView() {
  const monday = new Date();
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const days = dayOrder.map((day, offset) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + offset);
    const done = state.workouts.some(workout => workout.date === localDate(date));
    const planned = state.days.includes(day);
    return `<div class="day ${done ? 'done' : planned ? 'planned' : ''} ${localDate(date) === localDate() ? 'today' : ''}">
      ${weekdays[day]}<small>${done ? 'Done' : planned ? 'Plan' : 'Open'}</small></div>`;
  }).join('');
  return `<section class="card"><h2>This week</h2><div class="week">${days}</div>
    <details><summary>Set target days</summary><form data-form="schedule">
    <div class="form-grid">${dayOrder.map(day => `<label class="check"><input name="days" type="checkbox" value="${day}" ${state.days.includes(day) ? 'checked' : ''}>${weekdays[day]}</label>`).join('')}</div>
    <button>Save days</button></form></details><small>Target days are reminders on this calendar. Start the next workout any day.</small></section>`;
}
function trainView() {
  if (state.draft) return activeView(state.draft);
  const lastBuiltIn = state.workouts.find(workout => Number.isInteger(workout.plan));
  const index = lastBuiltIn ? (lastBuiltIn.plan + 1) % plans.length : 0;
  const items = builtInItems(state, index, minutes);
  const sets = items.reduce((total, item) => total + item.sets.length, 0);
  return `<section class="hero"><p class="label">Next workout · Session ${'ABC'[index]}</p>
    <h1>${escape(planTitle(index))}</h1><p>${items.length} ${items.length === 1 ? 'exercise' : 'exercises'} · ${setLabel(sets)}</p>
    <div class="actions duration-group" role="group" aria-label="Workout length">${[15, 30].map(time => `<button data-action="duration" data-value="${time}" aria-pressed="${minutes === time}">${time} min</button>`).join('')}</div>
    <div class="actions"><button data-action="start" data-value="${index}">Start workout →</button></div></section>
    ${weekView()}
    <section class="card"><h2>Workout preview</h2><p class="muted">${minutes}-minute target including warm-up and rest.</p>
    <ul class="clean">${items.map(item => `<li class="row"><strong>${exercises[item.exercise][0]}</strong><span>${setLabel(item.sets.length)}</span></li>`).join('')}</ul></section>`;
}
function guideView(id) {
  const demo = demos[id];
  return `<details class="guide"><summary>How to do it</summary>
    <ol>${guides[id].map(step => `<li>${step}</li>`).join('')}</ol>
    ${demo ? `<a href="${demo[1]}" target="_blank" rel="noopener noreferrer">${demo[0]} ↗</a>` : ''}</details>`;
}

function poseView(id) {
  const finish = { dive: 'Forward position', trxRow: 'Handles at ribs', trxCurl: 'Hands near temples',
    classic: 'Lowered', handles: 'Lowered', close: 'Lowered', incline: 'Lowered',
    side: 'Hold position', bug: 'Reach', bridge: 'Lifted', crunch: 'Pelvis curled' }[id] || 'End';
  return `<div class="poses">${['Start', finish].map((label, index) => `<figure>
    <img src="/poses/${id}-${index}.webp" width="464" height="260" loading="lazy"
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

function workoutsView(openPlans) {
  const templates = state.templates || [];
  return `<h1>My Workouts</h1>
    ${editor ? workoutEditor() : '<div class="actions"><button data-action="new-template">Create workout</button></div>'}
    ${state.draft ? '<p class="actions">A workout is in progress. <a href="#train">Go to workout</a></p>' : ''}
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
  const amountLabel = mode === 'seconds' ? 'Seconds / side' : mode === 'each' ? 'Reps / side' : 'Reps';
  const alternatives = Object.entries(exercises).filter(([id, exercise]) =>
    id !== item.exercise && exercise[1] === group && available(id, state.equipment));
  return `<details class="card" data-exercise="${index}" ${openExercise === index ? 'open' : ''}>
    <summary>${name} <small> · ${item.sets.filter(Boolean).length}/${item.sets.length} sets</small></summary>
    ${poseView(item.exercise)}<p class="muted">${cue}</p>${guideView(item.exercise)}${last ? `<p><small>Last time: ${last.map(set => formatSet(item.exercise, set)).join(' · ')}</small></p>` : ''}
    ${item.sets.map((set, setIndex) => `<form class="set ${equipment === 'dumbbells' ? '' : 'single'}" data-form="set" data-index="${index}" data-set="${setIndex}">
      <label>Set ${setIndex + 1} · ${amountLabel}<input name="amount" type="number" inputmode="numeric" min="1" max="3600" required value="${set?.amount ?? ''}" placeholder="${last?.[setIndex]?.amount ?? (mode === 'seconds' ? '20–40' : '8–12')}"></label>
      ${equipment === 'dumbbells' ? `<label>kg each<input name="load" type="number" inputmode="decimal" min="0.1" max="200" step="0.1" required value="${set?.load ?? ''}" placeholder="${last?.[setIndex]?.load ?? ''}"></label>` : ''}
      <button class="${set ? 'secondary' : ''}">${set ? 'Update' : 'Log set'}</button></form>`).join('')}
    ${alternatives.length && !item.sets.some(Boolean) ? `<form class="set single" data-form="swap" data-index="${index}">
      <label>Swap exercise<select name="exercise" required><option value="">Choose a variation</option>${alternatives.map(([id, exercise]) => `<option value="${id}">${exercise[0]}</option>`).join('')}</select></label><button class="secondary">Swap</button></form>` : ''}</details>`;
}

function progressView() {
  const used = [...new Set(state.workouts.flatMap(workout => workout.items.filter(item => item.sets.some(Boolean)).map(item => item.exercise)))];
  const selected = used.includes(progressExercise) ? progressExercise : used[0];
  const trend = state.workouts.flatMap(workout => workout.items.filter(item => item.exercise === selected && item.sets.some(Boolean))
    .map(item => `<li><strong>${dateLabel(workout.date)}</strong> · ${item.sets.filter(Boolean).map(set => formatSet(item.exercise, set)).join(' · ')}</li>`));
  const stats = state.stats.filter(stat => Object.keys(measurements).some(key => stat[key]))
    .sort((a, b) => b.date.localeCompare(a.date));
  const monday = new Date();
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const weeklyWeights = stats.filter(stat => stat.weight && stat.date >= localDate(monday));
  const weeklyAverage = weeklyWeights.length >= 2
    ? (weeklyWeights.reduce((sum, stat) => sum + stat.weight, 0) / weeklyWeights.length).toFixed(1)
    : null;
  const points = stats.filter(stat => stat[progressStat]).slice(0, 7).reverse();
  const values = points.map(stat => stat[progressStat]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return `<h1>Progress</h1>
    <section class="card"><h2>Body measurements</h2>
      <form data-form="stats"><div class="form-grid"><label>Date<input type="date" name="date" value="${localDate()}" max="${localDate()}" required></label>
      ${Object.entries(measurements).map(([id, label]) => `<label>${label}<input type="number" inputmode="decimal" min="0.1" max="${id === 'bodyFat' ? '100' : '999'}" step="0.1" name="${id}"></label>`).join('')}</div>
      <div class="actions"><button>Save measurements</button><small>Enter any measurements you want to log. Saving on the same date updates the fields you enter.</small></div></form>
      ${weeklyAverage ? `<p>This week's average weight <strong>${weeklyAverage} kg</strong> · ${weeklyWeights.length} entries</p>` : ''}
      ${stats.length ? `<div class="actions"><label for="stat-filter">Measurement</label><select id="stat-filter">${Object.entries(measurements).map(([id, label]) =>
        `<option value="${id}" ${id === progressStat ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <div class="chart">${points.map(stat => `<div><strong>${stat[progressStat]}</strong><meter aria-label="${dateLabel(stat.date)}" min="${min - 1}" max="${max}" value="${stat[progressStat]}"></meter><small>${dateLabel(stat.date)}</small></div>`).join('') || '<p>No entries for this measurement.</p>'}</div>
      <details><summary>Measurement history</summary><ul class="clean">${stats.map(stat => `<li><strong>${dateLabel(stat.date)}, ${escape(stat.date.slice(0, 4))}</strong> · ${Object.entries(measurements).filter(([id]) => stat[id]).map(([id, label]) => escape(label) + ' ' + stat[id]).join(' · ')}</li>`).join('')}</ul></details>` : ''}</section>
    <section class="card"><h2>Exercise history</h2>${selected ? `<select id="exercise-filter" aria-label="Exercise">${used.map(id => `<option value="${id}" ${id === selected ? 'selected' : ''}>${exercises[id][0]}</option>`).join('')}</select>
      <ul class="clean">${trend.join('')}</ul>` : '<p>Log a workout to see your sets here.</p>'}</section>
    <section class="card"><h2>Workouts · ${state.workouts.length}</h2>
      ${state.workouts.map(workout => `<details><summary>${dateLabel(workout.date)} · ${escape(workoutTitle(workout))} · ${clock(workout.duration)} · ${setLabel(setCount(workout))}</summary>
      <ul class="clean">${workout.items.filter(item => item.sets.some(Boolean)).map(item => `<li><strong>${exercises[item.exercise][0]}</strong> · ${item.sets.filter(Boolean).map(set => formatSet(item.exercise, set)).join(' · ')}</li>`).join('')}</ul></details>`).join('') || '<p>Your completed workouts will appear here.</p>'}</section>`;
}
function libraryView() {
  return `<h1>Exercise library</h1><section class="card"><h2>Your equipment</h2><form data-form="equipment">
    <div class="form-grid">${Object.entries(gear).map(([id, name]) => `<label class="check"><input type="checkbox" name="equipment" value="${id}" ${state.equipment.includes(id) ? 'checked' : ''}>${name}</label>`).join('')}</div>
    <button>Save equipment</button></form></section>
    <section><label>Show exercises<select id="library-filter">${[['available', 'With my equipment'], ['all', 'All exercises'], ['Push', 'Push'], ['Pull', 'Pull'], ['Legs', 'Legs'], ['Abs', 'Abs'], ['Extra', 'Upper-body extras']].map(([value, name]) =>
      `<option value="${value}" ${libraryFilter === value ? 'selected' : ''}>${name}</option>`).join('')}</select></label></section>
    <section class="grid">${Object.entries(exercises).filter(([id, entry]) =>
      libraryFilter === 'all' || (available(id, state.equipment) && (libraryFilter === 'available' || entry[1] === libraryFilter)))
      .map(([id, [name, group, equipment, cue]]) => `<article class="card"><small>${group} · ${gear[equipment] || 'Bodyweight'}</small><h2>${name}</h2>${poseView(id)}<p class="muted">${cue}</p>${guideView(id)}</article>`).join('') || '<p>No exercises match this filter.</p>'}</section>`;
}

function updateTimers() {
  const elapsed = document.querySelector('#elapsed');
  if (!elapsed || !state.draft) return;
  const { restUntil, restRemaining } = state.draft;
  elapsed.textContent = clock(sessionSeconds(state.draft));
  document.querySelector('#rest').textContent = restUntil
    ? (restUntil > Date.now() ? clock(Math.ceil((restUntil - Date.now()) / 1000)) : 'Ready')
    : (restRemaining ? clock(Math.ceil(restRemaining / 1000)) : '—');
}
function render() {
  const page = route();
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const openPlans = new Set([...app.querySelectorAll('.built-in[open]')].map(details => Number(details.dataset.plan)));
  app.innerHTML = { train: trainView, workouts: workoutsView, progress: progressView, library: libraryView }[page](openPlans);
  updateTimers();
}
window.addEventListener('hashchange', () => { if (state) render(); });
app.addEventListener('change', event => {
  const { id, value, checked } = event.target;
  if (id === 'auto-rest') return save(next => { next.draft.autoRest = checked; });
  if (id === 'exercise-filter') progressExercise = value;
  else if (id === 'stat-filter') progressStat = value;
  else if (id === 'library-filter') libraryFilter = value;
  else return;
  render();
});
app.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  const data = new FormData(form);
  const index = Number(form.dataset.index);
  switch (form.dataset.form) {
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
    case 'schedule': return save(next => { next.days = data.getAll('days').map(Number); });
    case 'stats': {
      const values = Object.keys(measurements).filter(key => data.get(key)).map(key => [key, Number(data.get(key))]);
      if (!values.length) return showNotice('Enter at least one measurement.');
      return save(next => {
        const date = data.get('date');
        const index = next.stats.findIndex(stat => stat.date === date);
        const updated = { ...next.stats[index], date, ...Object.fromEntries(values) };
        if (index < 0) next.stats.push(updated);
        else next.stats[index] = updated;
      });
    }
    case 'swap':
      openExercise = index;
      return save(next => { next.draft.items[index].exercise = data.get('exercise'); });
    case 'set': {
      openExercise = index;
      return save(next => {
        const draft = next.draft;
        const sets = draft.items[index].sets;
        const slot = Number(form.dataset.set);
        if (!sets[slot] && draft.autoRest) {
          if (draft.runningSince) draft.restUntil = Date.now() + 60000;
          else draft.restRemaining = 60000;
        }
        sets[slot] = { amount: Number(data.get('amount')), load: Number(data.get('load')) };
      });
    }
  }
});
app.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || busy) return;
  const value = Number(button.dataset.value);
  const action = button.dataset.action;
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
    }).then(saved => { if (saved) location.hash = 'train'; });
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
          duration: sessionSeconds(draft), items: draft.items });
        next.draft = null;
        break;
      case 'discard':
        next.draft = null;
        break;
    }
  }).then(saved => {
    if (saved && action === 'start') location.hash = 'train';
  });
});

function newDraft(workout) {
  return { ...workout, date: localDate(), elapsed: 0, runningSince: Date.now(),
    restUntil: 0, restRemaining: 0, autoRest: false };
}

try {
  const response = await fetch('/api/state');
  if (!response.ok) throw new Error('Could not load your data.');
  ({ state, revision } = await response.json());
  render();
  setInterval(updateTimers, 250);
} catch {
  app.textContent = 'Could not load your data. Check that the local server is running and reload.';
}
