import { exercises, available } from './plans.js';

export const sports = { run: 'Running', swim: 'Swimming', dancing: 'Dancing' };
export const groups = {
  Chest: ['staggered', 'handles', 'classic', 'incline', 'close', 'expChest'],
  Back: ['trxRow', 'dbRow', 'prone', 'scap', 'pullUp', 'chinUp', 'scapPull', 'expPull', 'expSeated', 'expRow'],
  Legs: ['squat', 'split', 'hinge', 'bridge', 'lunge'],
  Core: ['plank', 'abdominalCrunch', 'bug', 'side', 'crunch', 'kneeRaise'],
  Arms: ['chairDip', 'curl', 'trxCurl', 'expCurl', 'expPress', 'expFootCurl'],
  Shoulders: ['lateral', 'dive', 'expDiagonal']
};

export function day(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(value => String(value).padStart(2, '0')).join('-');
}

export function totals(logs) {
  let reps = 0;

  let sets = 0;
  const counts = {};
  for (const log of logs) {
    for (const item of log.items) {
      for (const set of item.sets) {
        if (!set) continue;
        if (item.exercise === 'dancing') continue;
        sets++;
        counts[item.exercise] = (counts[item.exercise] || 0) + 1;
        const mode = exercises[item.exercise][4];
        if (mode !== 'seconds') reps += set.amount;
      }
    }
  }
  return { reps, sets, counts };
}

// Read dance sets from older workouts without rewriting their editable snapshots.
export function cardioEntries(state) {
  const entries = [...(state.cardio || [])];
  for (const { date, time, items } of state.workouts) {
    const minutes = items.filter(item => item.exercise === 'dancing')
      .reduce((sum, item) => sum + item.sets.reduce((n, set) => n + (set?.amount || 0), 0), 0);
    if (minutes) entries.push({ sport: 'dancing', date, time, duration: minutes * 60, distance: 0 });
  }
  return entries;
}

export function weekly(state) {
  const monday = day(-((new Date().getDay() + 6) % 7));
  const recent = entry => entry.date >= monday && entry.date <= day();
  const strength = totals(state.workouts.filter(recent));
  const cardio = cardioEntries(state).filter(recent);
  const balance = Object.entries(groups).map(([name, ids]) => {
    const count = ids.reduce((n, id) => n + (strength.counts[id] || 0), 0);
    const goal = state.goals?.[name] ?? 4;
    const exercise = ids.filter(id => available(id, state.equipment))
      .sort((a, b) => (strength.counts[a] || 0) - (strength.counts[b] || 0))[0];
    return { name, count, goal, exercise };
  });
  const picks = balance.filter(row => row.exercise && row.goal)
    .sort((a, b) => a.count / a.goal - b.count / b.goal);
  return { strength, cardio, balance, picks };
}

export function cardioTotals(entries) {
  return entries.reduce((sum, entry) => ({
    distance: sum.distance + entry.distance,
    duration: sum.duration + entry.duration
  }), { distance: 0, duration: 0 });
}
