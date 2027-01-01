import { exercises } from './plans.js';

function barPose(id, end) {
  const pulling = end && ['pullUp', 'chinUp'].includes(id);
  const knees = end && id === 'kneeRaise';
  const height = pulling ? 54 : end && id === 'scapPull' ? 100 : 111;
  const grip = id === 'chinUp' ? 34 : 51;
  const elbow = pulling ? 49 : 42;
  const label = !end ? (id === 'chinUp' ? 'Palms toward you' : 'Palms away')
    : knees ? 'Knees raised' : id === 'scapPull' ? 'Shoulders down' : 'Chin above bar';
  return `<figure><svg viewBox="-110 0 220 310" aria-label="${exercises[id][0]} — ${label}" role="img">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-94 300V10H94V300" stroke="var(--line)" stroke-width="5"/>
      <path d="M-94 39H94" stroke="var(--muted)" stroke-width="8"/>
      <g transform="translate(0 ${height})">
        <path d="M0 -14V58" stroke="var(--ink)" stroke-width="18"/>
        <circle cy="-34" r="16" fill="var(--ink)"/>
        <path d="M-25 0Q0 -10 25 0L16 62H-16Z" fill="var(--accent)"/>
        ${[-1, 1].map(side => `<g transform="scale(${side} 1)">
          <path d="M10 62L${knees ? '29 45L17 91' : '13 119L12 169'}h10" stroke="var(--ink)" stroke-width="15"/>
          <path d="M24 2L${elbow} ${pulling ? 24 : -32}L${grip} ${39 - height}" stroke="var(--ink)" stroke-width="12"/>
          <circle cx="${grip}" cy="${39 - height}" r="8" fill="var(--ink)"/>
        </g>`).join('')}
      </g>
    </g></svg><figcaption>${label}</figcaption></figure>`;
}

function sideExpanderPose(id, end) {
  const curl = id === 'expFootCurl';
  const hand = curl ? (end ? '95 56' : '104 114') : (end ? '153 68' : '88 68');
  const elbow = curl ? '64 88' : end ? '108 70' : '42 93';
  const label = !end ? 'Start' : curl ? 'Curl' : 'Press forward';
  return `<figure><svg viewBox="0 0 180 214" role="img" aria-label="${exercises[id][0]} — ${label}, side view">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M60 106L${curl ? '45 153L40 195' : '35 153L17 195'}h17" stroke="var(--muted)" stroke-width="14"/>
      <path d="M65 106L${curl ? '69 153L68 195' : '101 153L111 195'}h21" stroke="var(--ink)" stroke-width="15"/>
      <path d="M63 50V109" stroke="var(--accent)" stroke-width="32"/>
      <circle cx="64" cy="24" r="15" fill="var(--ink)"/><path d="M79 21l5 7h-6" fill="var(--ink)"/>
      <path d="M64 54L${elbow}L${hand}" stroke="var(--ink)" stroke-width="13"/>
      <path d="${curl ? 'M73 202H84L81 185' : 'M53 59Q36 61 48 69'}L${hand}" stroke="var(--muted)" stroke-width="4"/>
      <path d="M${hand} m0 -7v14" stroke="var(--muted)" stroke-width="8"/>
    </g></svg><figcaption>${label}</figcaption></figure>`;
}

function seatedRowPose(end, both = false) {
  const hand = end ? '68 93' : '131 82';
  const label = both ? (end ? 'Handles at waist' : 'Arms extended') : (end ? 'Elbow back' : 'Arm extended');
  const farHand = end ? '94 79' : '148 66';
  return `<figure><svg viewBox="0 0 220 166" role="img" aria-label="${exercises[both ? 'expSeated' : 'expRow'][0]} — ${label}">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 151H207" stroke="var(--muted)" stroke-width="3"/>
      ${both ? `<path d="M58 123L135 111L177 122L180 93" stroke="var(--muted)" stroke-width="18"/>
      <path d="M62 50L${end ? '54 78' : '107 58'}L${farHand}" stroke="var(--muted)" stroke-width="13"/>
      <path d="M181 108L${farHand}" stroke="var(--muted)" stroke-width="3"/>
      <path d="M${farHand}m0 -9v18" stroke="var(--muted)" stroke-width="8"/>` : ''}
      <path d="M51 135L121 124L190 138L193 108" stroke="var(--ink)" stroke-width="19"/>
      <path d="M51 132L48 56" stroke="var(--accent)" stroke-width="33"/>
      <circle cx="49" cy="27" r="17" fill="var(--ink)"/>
      <path d="M65 23l5 8h-7" fill="var(--ink)"/>
      <path d="M49 57L${end ? '24 95' : '90 70'}L${hand}" stroke="var(--ink)" stroke-width="14"/>
      <path d="${both ? 'M180 108L201 122' : 'M201 114V130L181 122'}L${hand}" stroke="var(--muted)" stroke-width="4"/>
      <path d="M${hand}m0 -9v18" stroke="var(--muted)" stroke-width="8"/>
    </g></svg><figcaption>${label}</figcaption></figure>`;
}

function expanderPose(id, end) {
  if (id === 'expSeated') return seatedRowPose(end, true);
  if (id === 'expRow') return seatedRowPose(end);
  if (id === 'expFootCurl' || id === 'expChest') return sideExpanderPose(id, end);
  // Handle coordinates and elbow positions in a front view.
  const [left, right, elbowL, elbowR] = {
    expPull: [end ? [-95, 78] : [-45, 80], end ? [95, 78] : [45, 80], [-57, 86], [57, 86]],
    expDiagonal: [end ? [-90, 60] : [-45, 75], end ? [72, 143] : [40, 110], [-55, 75], [49, 108]],
    expCurl: [[-37, 159], end ? [40, 68] : [49, 143], [-36, 110], [36, 111]],
    expPress: [[-25, 68], end ? [40, 159] : [54, 100], [-50, 105], [36, 111]]
  }[id];
  return `<figure><svg viewBox="-110 0 220 205" role="img" aria-label="${exercises[id][0]} — ${end ? 'Extended cords' : 'Starting grip'}">
    <circle cy="31" r="20" fill="var(--ink)"/>
    <path d="M-31 63Q0 49 31 63L24 144H-24Z" fill="var(--accent)"/>
    <path d="M-24 144H24L31 205H6L0 167L-6 205H-31Z" fill="var(--muted)"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-27 69L${elbowL}L${left}M27 69L${elbowR}L${right}" stroke="var(--ink)" stroke-width="14"/>
      <path d="M${left}L${right}" stroke="var(--muted)" stroke-width="5"/>
      ${[left,right].map(([x,y]) => `<path d="M${x} ${y-10}v20" stroke="var(--muted)" stroke-width="9"/>`).join('')}
    </g></svg><figcaption>${end ? 'Extended' : 'Start'}</figcaption></figure>`;
}

const pushStart = ['High plank', 140, 50, 'M124 57L78 76', 'M78 76L22 100V111', 'M124 57V111H136'];
const pushLow = ['Lowered', 143, 84, 'M125 86L78 93', 'M78 93L22 100V111', 'M125 86L99 89L124 111H136'];
const stride = ['Split stance', 89, 15, 'M89 31V65', 'M89 65L111 86L120 111H135', 'M89 32L106 53L121 37', 'M89 65L65 86L36 104V111H48'];
const bent = ['Lowered', 89, 36, 'M89 52V81', 'M89 81L120 81V111H135', 'M89 52L106 73L121 57', 'M89 81L68 106L36 104V111H48'];
const stand = ['Stand', 89, 15, 'M89 31V65', 'M89 65V111H104', 'M89 32L106 53L121 37'];
const straps = 'M163 7L';
const lean = ['Lean back', 32, 34, 'M44 46L77 74', 'M77 74L119 111L129 99', 'M44 46L91 31', '', straps + '91 31'];
const legs = 'M90 64L76 111H66M90 64L104 111H114';
const upright = 'M74 32H106M90 32V64';
const weightsDown = ['Start', 90, 15, upright, legs, 'M73 33L65 77M107 33L115 77', '', '', [[65,77],[115,77]]];
const support = 'M133 71H170V115M137 71V115';
const handles = 'M114 113V99H137V113';

// Caption, head x/y, torso, legs, arms, optional far limbs, equipment and weights.
const frames = {
  dancing: [
    ['Find the beat', 82, 16, 'M82 34V66', 'M82 66L72 88L76 111H68M82 66L92 88L88 111H96', 'M82 34L61 51L49 37M82 34L103 51L115 37'],
    ['Step to the side', 108, 19, 'M104 37L97 69', 'M97 69L83 88L76 111H68M97 69L117 87L119 111H127', 'M104 37L79 48L59 42M104 37L126 39L141 19']
  ],
  classic: [pushStart, pushLow],
  handles: [
    ['Grip handles', 140, 38, 'M124 45L78 70', 'M78 70L22 100V111', 'M124 45V99', '', handles],
    ['Lowered', 143, 72, 'M125 74L78 87', 'M78 87L22 100V111', 'M125 74L99 77L124 99', '', handles]
  ],
  incline: [
    ['Hands raised', 153, 15, 'M138 24L94 51', 'M94 51L32 101V111', 'M138 24V69H151', '', support],
    ['Lowered', 153, 48, 'M135 55L93 74', 'M93 74L32 101V111', 'M135 55L111 43L136 69H151', '', support]
  ],
  close: [
    ['Narrow hands', 90, 36, 'M63 52H117M90 52V69', 'M90 69L83 109M90 69L97 109', 'M63 54L73 111H63M117 54L107 111H117'],
    ['Elbows tucked', 90, 71, 'M63 87H117M90 87V96', 'M90 96L83 109M90 96L97 109', 'M63 87L53 64L73 111H63M117 87L127 64L107 111H117']
  ],
  dive: [
    ['Hips high', 104, 77, 'M106 59L72 28', 'M72 28L22 104H34', 'M106 59L145 111H157'],
    ['Chest lifted', 144, 37, 'M138 53L94 95', 'M94 95L22 101V111', 'M138 53L145 111H157']
  ],
  scap: [
    ['Chest lowered', 140, 58, 'M124 65Q101 76 78 76', pushStart[4], pushStart[5]],
    ['Push away', 140, 48, 'M124 55Q101 52 78 76', pushStart[4], pushStart[5]]
  ],
  split: [stride, bent],
  lunge: [stand, ['Step back', ...bent.slice(1)]],
  hinge: [
    ['Stand', 86, 15, 'M86 31V65', 'M86 65V111H101', 'M86 32L98 76', '', '', [[98,76]]],
    ['Hips back', 119, 41, 'M102 47L63 67', 'M63 67L91 85L85 111H100', 'M102 47V94', '', '', [[102,94]]]
  ],
  bridge: [
    ['Hips down', 25, 100, 'M43 107H90', 'M90 107L122 67L143 111H160', 'M43 110H85'],
    ['Lift hips', 25, 100, 'M43 107L86 84', 'M86 84L122 64L143 111H160', 'M43 110H85']
  ],
  bug: [
    ['Knees bent', 41, 100, 'M58 107H101', 'M101 107V64H141', 'M58 107V56', 'M94 104V57H134M65 104V50'],
    ['Opposite reach', 41, 100, 'M58 107H101', 'M101 107V64H141', 'M58 107L12 83', 'M101 104L170 88M65 104V50']
  ],
  crunch: [
    ['Knees up', 26, 100, 'M44 107H90', 'M90 107V64H132', 'M44 111H86'],
    ['Curl pelvis', 26, 100, 'M44 107Q76 107 86 91', 'M86 91L65 53L103 32', 'M44 111H86']
  ],
  side: [
    ['Hip down', 33, 54, 'M46 66L88 107', 'M88 107L155 111', 'M46 66V111H19M46 66L88 98'],
    ['Hold', 30, 59, 'M46 66L92 85', 'M92 85L155 111', 'M46 66V111H19M46 66L91 76']
  ],
  curl: [weightsDown, ['Curl', 90, 15, upright, legs, 'M73 33L64 57L52 33M107 33L116 57L128 33', '', '', [[52,33],[128,33]]]],
  lateral: [weightsDown, ['Raise', 90, 15, upright, legs, 'M73 33L49 39L23 34M107 33L131 39L157 34', '', '', [[23,34],[157,34]]]],
  trxRow: [lean, ['Pull to ribs', 62, 16, 'M71 31L93 68', 'M93 68L119 111L129 99', 'M71 31L59 55L88 46', '', straps + '88 46']],
  trxCurl: [lean, ['Curl to temples', 62, 16, 'M71 31L93 68', 'M93 68L119 111L129 99', 'M71 31L99 31L74 16', '', straps + '74 16']],
  dbRow: [
    ['Arm down', 120, 27, 'M104 35L59 54', 'M59 54L83 79L80 111H97', 'M104 35V86', 'M59 54L43 82L19 111H33M104 35L149 69', support, [[104,86]]],
    ['Elbow back', 120, 27, 'M104 35L59 54', 'M59 54L83 79L80 111H97', 'M104 35L76 24L84 51', 'M59 54L43 82L19 111H33M104 35L149 69', support, [[84,51]]]
  ],
  prone: [
    ['Face down', 90, 15, 'M90 32V68', 'M90 68L77 108M90 68L103 108', 'M90 33L57 53L35 25M90 33L123 53L145 25'],
    ['Lift elbows', 90, 15, 'M90 32V68', 'M90 68L77 108M90 68L103 108', 'M90 33L62 47L40 19M90 33L118 47L140 19', 'M90 33L57 53L35 25M90 33L123 53L145 25']
  ],
  squat: [
    stand,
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

function drawFrame(id, [label, x, y, torso, legs, arms, far, equipment, weights = []]) {
  return `<figure><svg viewBox="0 0 180 125" role="img" aria-label="${exercises[id][0]} — ${label}">
    ${id === 'prone' ? '' : '<path d="M8 116H172" stroke="var(--muted)" stroke-width="2"/>'}
    ${id === 'chairDip' ? '<path d="M16 38V114M16 79H59V114" fill="none" stroke="var(--muted)" stroke-width="6"/>' : ''}
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${equipment ? `<path d="${equipment}" stroke="var(--muted)" stroke-width="5"/>` : ''}
      ${far ? `<path d="${far}" stroke="var(--muted)" stroke-width="7"/>` : ''}
      <path d="${legs}" stroke="var(--ink)" stroke-width="9"/>
      <path d="${torso}" stroke="var(--accent)" stroke-width="14"/>
      <path d="${arms}" stroke="var(--ink)" stroke-width="7"/>
    </g>
    ${weights.map(([x, y]) => `<g transform="translate(${x} ${y})" stroke="var(--muted)">
      <path d="M-9 0H9" stroke-width="4"/><path d="M-8 -7V7M8 -7V7" stroke-width="6"/>
    </g>`).join('')}
    <circle cx="${x}" cy="${y}" r="11" fill="var(--ink)"/>
  </svg><figcaption>${label}</figcaption></figure>`;
}

export function poseView(id) {
  if (frames[id]) return `<div class="poses">${frames[id].map(frame => drawFrame(id, frame)).join('')}</div>`;
  if (exercises[id][2] === 'expander') return `<div class="poses">${expanderPose(id, false)}${expanderPose(id, true)}</div>`;
  if (exercises[id][2] === 'bar') return `<div class="poses">${barPose(id, false)}${barPose(id, true)}</div>`;
}
