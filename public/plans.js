export const gear = { chair: 'Chair', dumbbells: 'Dumbbells', trx: 'Door-mounted TRX', handles: 'Push-up handles', bar: 'Doorway pull-up bar', expander: 'Upper body expander' };

export const exercises = {
  dancing: ['Dancing', 'Cardio', '', 'Move to the beat in any style. Log your dancing time in minutes.', 'minutes'],
  squat: ['Squat', 'Legs', '', 'Keep your heels down and knees tracking over your toes.'],
  chairDip: ['Chair triceps dip', 'Extra', 'chair', 'Use a sturdy chair braced against a wall. Keep your hips close to the seat.'],
  plank: ['Plank', 'Abs', '', 'Hold a straight line from head to heels. Log total seconds.', 'seconds'],
  abdominalCrunch: ['Abdominal crunch', 'Abs', '', 'Curl your shoulders off the floor without pulling on your neck.'],
  staggered: ['Staggered-arm push-up', 'Push', '', 'Switch the forward hand halfway through. Log total reps.'],
  handles: ['Handle push-up', 'Push', 'handles', 'Brace your trunk and lower under control.'],
  classic: ['Classic push-up', 'Push', '', 'Keep shoulders, hips, and heels in line.'],
  incline: ['Incline push-up', 'Push', '', 'Use a stable raised surface and keep your hips in line.'],
  dive: ['Dive-bomber push-up', 'Push', '', 'Start with hips high and sweep forward slowly through a comfortable range.'],
  close: ['Close-grip push-up', 'Push', '', 'Place hands slightly inside shoulder width and keep elbows close.'],
  expSeated: ['Seated expander row', 'Pull', 'expander', 'Loop the cords around both soles and pull both handles toward your waist.'],
  expRow: ['One-arm seated expander row', 'Pull', 'expander', 'Sit tall and draw one elbow back toward your hip. Log reps per side.', 'each'],
  expPull: ['Expander pull-apart', 'Pull', 'expander', 'Pull the handles apart at chest height with soft elbows.'],
  expDiagonal: ['Diagonal pull-apart', 'Pull', 'expander', 'Pull one hand up and the other down. Log reps per direction.', 'each'],
  expFootCurl: ['Foot-anchored expander curl', 'Extra', 'expander', 'Keep the anchoring foot flat and the working elbow close to your side.', 'each'],
  expChest: ['Expander chest press', 'Push', 'expander', 'Keep the cords across your upper back below your shoulders and press forward.'],
  expCurl: ['Expander curl', 'Extra', 'expander', 'Hold one handle low and curl the other toward your shoulder.', 'each'],
  expPress: ['Expander triceps pressdown', 'Extra', 'expander', 'Keep the upper handle still and straighten the working arm.', 'each'],
  pullUp: ['Pull-up', 'Pull', 'bar', 'Palms away. Pull your elbows down without swinging.'],
  chinUp: ['Chin-up', 'Pull', 'bar', 'Palms facing you. Keep your elbows near your sides.'],
  scapPull: ['Scapular pull-up', 'Pull', 'bar', 'Keep your elbows straight and move only through your shoulders.'],
  kneeRaise: ['Hanging knee raise', 'Abs', 'bar', 'Curl your pelvis toward your ribs without swinging.'],
  trxRow: ['TRX row', 'Pull', 'trx', 'Keep your body straight and pull the handles toward your ribs.'],
  dbRow: ['One-arm dumbbell row', 'Pull', 'dumbbells', 'Pull toward your hip. Log reps per side and load per dumbbell.', 'each'],
  prone: ['Prone W raise', 'Pull', '', 'Lie face down and lift bent arms slightly while drawing your shoulder blades together.'],
  split: ['Split squat', 'Legs', '', 'Keep your feet planted and bend both knees. Log reps per side.', 'each'],
  hinge: ['Dumbbell Romanian deadlift', 'Legs', 'dumbbells', 'Push your hips back with soft knees. Keep the weights close.'],
  bridge: ['Glute bridge', 'Legs', '', 'Drive through your feet and squeeze your glutes at the top.'],
  lunge: ['Reverse lunge', 'Legs', '', 'Step back and lower with control. Log reps per side.', 'each'],
  bug: ['Dead bug', 'Abs', '', 'Lower opposite arm and leg while keeping your lower back steady.', 'each'],
  side: ['Side plank', 'Abs', '', 'Keep your elbow under your shoulder. Log seconds per side.', 'seconds'],
  crunch: ['Reverse crunch', 'Abs', '', 'Curl your pelvis up slowly and lower without swinging.'],
  curl: ['Dumbbell curl', 'Extra', 'dumbbells', 'Keep elbows near your sides. Log load per dumbbell.'],
  lateral: ['Dumbbell lateral raise', 'Extra', 'dumbbells', 'Lift with soft elbows and lower slowly.'],
  trxCurl: ['TRX curl', 'Extra', 'trx', 'Keep elbows raised as you curl the handles toward your forehead.'],
  scap: ['Scapular push-up', 'Extra', '', 'Keep elbows straight as your shoulder blades move.']
};

export const plans = [
  { title: 'Push & pull', slots: ['handles', 'trxRow', 'split', 'bug', 'curl'] },
  { title: 'Shoulders & back', slots: ['dive', 'dbRow', 'hinge', 'side', 'lateral'] },
  { title: 'Chest & arms', slots: ['close', 'trxRow', 'lunge', 'crunch', 'trxCurl'] }
];

export function available(id, equipment) {
  return !exercises[id][2] || equipment.includes(exercises[id][2]);
}

export function routine(index, minutes, equipment) {
  const picked = plans[index].slots.flatMap((id, slot) => {
    if (minutes === 15 && (slot === 2 || slot === 4)) return [];
    const fallback = ['classic', 'prone', 'bridge', 'bug', 'scap'][slot];
    const exercise = available(id, equipment) ? id : fallback;
    const count = minutes === 15 ? (slot < 2 ? 2 : 1) : (slot < 2 ? 3 : 2);
    return [{ exercise, sets: Array(count).fill(null) }];
  });
  return picked;
}
