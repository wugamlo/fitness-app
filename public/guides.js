function expanderGuide(start, move, finish) {
  return [
    'Check the cords and handle locks before use. Start with one cord, keep it clear of your face and respect the stretch limit on your model.',
    start, move, finish
  ];
}

function barGuide(grip, movement, release) {
  return [
    'Check the fit, mounting and load limit against your bar’s instructions. Leave room for your head and feet.',
    grip, movement, release
  ];
}

export const guides = {
  dancing: [
    'Clear space to move. Start with your feet close together and knees soft.',
    'Step to one side on the beat and swing your arms. Tap the other foot beside it.',
    'Repeat in the opposite direction or switch to your own moves.'
  ],
  squat: [
    'Stand with feet about shoulder-width apart and toes turned slightly out.',
    'Bend your knees and hips together. Sit back and down as far as you comfortably can with both heels planted.',
    'Press through both feet to stand tall.'
  ],
  chairDip: [
    'Brace a sturdy, non-rolling chair against a wall. Sit on the edge with hands beside your hips and feet flat.',
    'Slide just off the seat. Bend your elbows back, lowering a short distance with shoulders down.',
    'Press through your palms to rise. Stop if your shoulders hurt.'
  ],
  plank: [
    'Rest on your forearms with elbows under your shoulders and knees on the floor.',
    'Brace your middle, tuck your toes and lift your knees. Keep your hips in line with your shoulders and heels.',
    'Breathe steadily. End the hold when you can no longer keep your position.'
  ],
  abdominalCrunch: [
    'Lie on your back with knees bent, feet flat and arms reaching toward your knees.',
    'Exhale and curl your ribs toward your pelvis until your shoulder blades lift. Keep your lower back on the floor.',
    'Pause, then lower your shoulders slowly.'
  ],
  staggered: [
    'Start in a high plank with one hand slightly ahead of its shoulder and the other slightly behind.',
    'Keep your hips level and bend your elbows to lower your chest. Press back up as one unit.',
    'Swap hand positions and repeat for the same number of reps. Count each push-up once.'
  ],
  expSeated: expanderGuide(
    'Sit upright with legs extended, feet together and toes up. Centre the cords across the middle of both shoe soles. Hold one handle in each hand with palms facing inward.',
    'Start with arms extended. Pull both handles toward your waist, keeping elbows close and your torso steady. Stop if the cords shift toward your toes or heels.',
    'Extend both arms slowly. Count one pull and controlled return as one rep.'
  ),
  expRow: expanderGuide(
    'Sit tall with legs extended and knees soft. Slip one shoe through a handle so the grip sits securely across the midsole. Hold the other handle in the same-side hand.',
    'Keep your toes up and torso still. Draw your elbow close to your side, pulling toward your lower ribs. Stop if the handle shifts or the cords reach their stretch limit.',
    'Slowly extend your arm. Release all tension before switching sides. Record reps per side.'
  ),
  expPull: expanderGuide(
    'Stand tall with both handles in front of your chest, arms extended and elbows slightly bent.',
    'Spread your hands apart, keeping your shoulders down and your ribs still. Stop within a comfortable range.',
    'Bring the handles together slowly without letting the cords snap back.'
  ),
  expDiagonal: expanderGuide(
    'Hold the handles in front of your torso, one slightly higher than the other.',
    'Reach the higher hand out toward shoulder height and the lower hand toward the opposite hip. Keep your torso facing forward.',
    'Return slowly. Repeat with the other hand higher. Record the number per direction.'
  ),
  expFootCurl: expanderGuide(
    'Slip one shoe through the lower handle. Plant the foot flat with the grip securely under your midfoot. Hold the other handle on that side, palm forward.',
    'Keep your upper arm still and bend your elbow to curl the handle upward. Stop if the lower grip shifts or you reach the stretch limit.',
    'Lower slowly. Release all tension before changing sides. Log reps per arm.'
  ),
  expChest: expanderGuide(
    'With one handle in each hand, place the cords across your upper back below the shoulders, away from your neck. Start with your hands beside your chest.',
    'Stand in a staggered stance. Press both handles forward at chest height, keeping your elbows slightly below your shoulders. Only use the range the cords allow.',
    'Bring both hands back slowly. Stop if the cords ride upward. Count each two-handed press as one rep.'
  ),
  expCurl: expanderGuide(
    'Hold one handle low beside your thigh. With your opposite palm up, grip the other handle and tuck your elbow against your side.',
    'Keep the low hand still. Bend your working elbow and curl the handle toward your shoulder without leaning back.',
    'Lower slowly, then switch arms. Log reps per arm.'
  ),
  expPress: expanderGuide(
    'Hold one handle at the opposite shoulder, below your chin. Grip the other near your waist with your working elbow tucked in.',
    'Keep the upper handle steady. Straighten the working arm toward your thigh without moving your upper arm.',
    'Bend your elbow slowly to return. Switch arms and log reps per arm.'
  ),
  pullUp: barGuide(
    'Grip the bar just outside shoulder width, palms away. Start still with arms extended.',
    'Draw your elbows down toward your ribs. Bring your chin above the bar if you can without craning your neck.',
    'Lower slowly to straight arms. Pause before the next rep.'
  ),
  chinUp: barGuide(
    'Grip the bar about shoulder width apart, palms toward you. Start still with arms extended.',
    'Pull your elbows toward your sides and lift your chest toward the bar. Keep your neck neutral.',
    'Lower under control until your arms straighten. Let any swing settle.'
  ),
  scapPull: barGuide(
    'Take an overhand grip and hang with straight arms. Keep your feet lightly supported if needed.',
    'Draw your shoulders down away from your ears. Your body rises only slightly. Keep your elbows straight.',
    'Slowly let your shoulders rise again. Count one controlled lift and return as one rep.'
  ),
  kneeRaise: barGuide(
    'Take an overhand grip. Settle into a still hang with your shoulders engaged.',
    'Bend your knees and bring them toward your chest, gently curling your pelvis upward.',
    'Lower your legs slowly and pause until still. Avoid kicking for momentum.'
  ),
  handles: [
    'Set two stable handles slightly wider than your shoulders. Grip them firmly and step back into a plank.',
    'Bend your elbows back at a slight angle and lower your chest between the handles. Stop at a depth you can control.',
    'Press both handles down to return to the start. Keep your ribs and hips moving together.'
  ],
  classic: [
    'Place your palms slightly wider than shoulder width and step back onto your toes.',
    'Brace as you lower your chest toward the floor. Let your elbows angle back from your torso.',
    'Push the floor away until your arms straighten. Use a sturdy raised surface for an easier variation.'
  ],
  incline: [
    'Put your palms on a sturdy counter or other stable raised surface. Step back until your body is in a straight line.',
    'Lower your chest toward the edge, with your elbows angled back and your hips in line with your shoulders.',
    'Press back to straight arms. A higher surface makes the movement easier.'
  ],
  dive: [
    'Start with hands about shoulder-width apart, feet slightly apart, and hips high in an inverted V.',
    'Bend your elbows and sweep your chest forward close to the floor. Lift your chest as your arms straighten within a comfortable range.',
    'Bend your elbows again and retrace the same path, then push your hips back up. Use a smaller sweep or switch to a classic push-up if needed.'
  ],
  close: [
    'Set your hands just inside shoulder width and start in a high plank.',
    'Lower your chest between your hands, keeping your elbows close to your ribs and your hips level.',
    'Press to straight arms. Use an incline if the narrower hand position makes the floor version too demanding.'
  ],
  trxRow: [
    'Set up the straps according to your door anchor instructions. Face the anchor, grasp both handles with palms facing in, and lean back with arms straight.',
    'Keep your body in one line and pull your elbows back until the handles reach your ribs.',
    'Straighten your arms slowly. Stand more upright to make the row easier.'
  ],
  dbRow: [
    'Take a staggered stance, hinge at the hips, and support your free hand on a stable surface. Let the dumbbell hang below your shoulder.',
    'Draw your elbow toward your hip while keeping your hips and chest facing down.',
    'Lower until your arm is straight, then repeat. Switch sides and log reps per side.'
  ],
  prone: [
    'Lie face down with your elbows bent and your upper arms angled out to form a W.',
    'Lift your hands and elbows a little as you draw your shoulder blades together. Keep your neck in line with your back.',
    'Pause, then lower slowly. Keep the movement small enough to avoid arching your lower back.'
  ],
  split: [
    'Take a staggered stance with enough side-to-side space for balance. Keep your front foot flat and rear heel raised.',
    'Bend both knees and lower straight down. Let the front knee follow the direction of your toes.',
    'Press through the front foot to stand. Keep your feet in place until you switch sides.'
  ],
  hinge: [
    'Stand with feet about hip-width apart and a dumbbell in each hand in front of your thighs.',
    'Soften your knees and send your hips back. Lower the weights close to your legs until you feel your hamstrings stretch while your back stays steady.',
    'Drive your hips forward to stand tall. Start each rep by moving your hips back.'
  ],
  bridge: [
    'Lie on your back with knees bent and feet flat, about hip-width apart.',
    'Press through your feet and squeeze your glutes to lift your hips until your shoulders, hips, and knees line up.',
    'Pause briefly, then lower with control. Keep your ribs relaxed and avoid overextending your lower back.'
  ],
  lunge: [
    'Stand tall with feet hip-width apart, then step one foot back and land on the ball of that foot.',
    'Bend both knees to lower, keeping your front foot planted and your front knee tracking over your toes.',
    'Push through your front foot to return to standing. Repeat on the other side.'
  ],
  bug: [
    'Lie on your back with arms pointing up and hips and knees bent about 90 degrees.',
    'Exhale and slowly reach one arm back and the opposite leg forward. Stop before your lower back lifts or your ribs flare.',
    'Return to the start and switch sides. Shorten the reach or tap one heel down to make it easier.'
  ],
  side: [
    'Lie on one side with your elbow directly below your shoulder. Stack your feet or place the top foot slightly forward.',
    'Press into your forearm and lift your hips so your head, hips, and ankles line up.',
    'Breathe steadily and keep your chest facing forward. Rest your bottom knee on the floor for an easier version.'
  ],
  crunch: [
    'Lie on your back with arms on the floor and knees bent above your hips.',
    'Exhale and curl your pelvis toward your ribs until your tailbone lifts slightly.',
    'Lower slowly to the starting position. Keep your knees bent and avoid swinging your legs.'
  ],
  curl: [
    'Stand tall with a dumbbell in each hand and elbows close to your sides.',
    'Bend your elbows and curl the weights up without leaning back or lifting your shoulders.',
    'Lower under control until your arms are straight. Log the weight of one dumbbell.'
  ],
  lateral: [
    'Hold the dumbbells at your sides with a slight bend in each elbow.',
    'Raise your arms out and slightly in front of you, stopping around shoulder height or earlier if needed.',
    'Lower slowly without shrugging or swinging. Use a lighter load if you need momentum to raise the weights.'
  ],
  trxCurl: [
    'Face the anchor, hold the handles palms up, and lean back with arms straight and straps taut.',
    'Keep your elbows lifted and bend them to bring your knuckles toward your temples.',
    'Extend your arms slowly while keeping your hips and ribs aligned. Stand more upright to make the curl easier.'
  ],
  scap: [
    'Start in a high plank with hands below your shoulders and elbows straight.',
    'Allow your chest to sink slightly as your shoulder blades move toward each other.',
    'Push the floor away to spread your shoulder blades. Keep your elbows straight and hips still throughout.'
  ]
};

const trx = 'https://www.trxtraining.com/blogs/news/upper-body-workout-15-minute-fitness-with-jay-cardiello';
const core = 'https://www.cooperhealth.org/sites/default/files/blog-posts/2025-04/4-15-25%20Core%20Exercise%20Examples%20v2.pdf#page=2';
const dumbbell = 'https://www.ivytech.edu/media/ppeju0er/exercise-equipment-check-out-list.pdf#page=5';
export const demos = {
  handles: ['Push-up handle photos', 'https://www.thinksport.co.uk/user/categories/thumbnails/workoutHarbingerPushUpPro.pdf#page=3'],
  dive: ['Illustration and video', 'https://illustratedworkout.com/exercises/dive-bomber-push-ups/video/'],
  trxRow: ['TRX row photos', 'https://www.tbs.marines.mil/Portals/230/Force%20Fitness%20Exercise%20Guidebook.pdf?ver=eGNb828lVw2cF1Ji_XVUsg%3D%3D#page=37'],
  dbRow: ['One-arm row photos', 'https://ergo-plus.com/wp-content/uploads/WA-Handout-Total-Body-Strength.pdf#page=2'],
  split: ['Split squat photos with dumbbells', dumbbell],
  bug: ['Dead bug photo guide', core],
  side: ['Side plank photo guide', core],
  curl: ['Dumbbell curl photos', dumbbell],
  lateral: ['Lateral raise photos', dumbbell],
  trxCurl: ['TRX curl demonstration', trx]
};
