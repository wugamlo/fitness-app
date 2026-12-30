# Home Fitness

A local, mobile-friendly log for spontaneous strength sets, running and swimming. Structured workouts are optional.

## Install

Open [Home Fitness](https://wugamlo.github.io/fitness-app/) in Safari on iPhone, choose Share → Add to Home Screen, then launch it from that icon while online. Check **Settings → Application** for “Ready for offline use” before disconnecting. External guide links still need internet. When an update is available, save any edits and tap **Update now** to reload, or choose **Later**. The build number appears under Settings → Application.

## Data and backups

Each device and browser storage context has its own IndexedDB profile. Use the installed app consistently. There is no account, cloud sync or automatic migration from SQLite. Clearing website data, removing the app or losing a device can erase the profile. Export a JSON file regularly under **Settings → Backup & restore** and keep it somewhere safe. The file contains your private data in plain text. Restore replaces the local profile after confirmation. Backup reminders default to 30 days and can be changed or disabled. The device records when you start an export, so check that the file was saved.

## Run locally

Run `npm start` with Node.js 24 or later and visit http://localhost:4173. The server serves static files only. Service workers require localhost or HTTPS. GitHub Actions publishes only the public folder on pushes to main and versions the offline cache with the commit ID.

## Use the app

**Settings → Personal profile** stores optional first name, biological sex, birthday, height and fitness goal. Backups include these details. Today uses your first name. Progress → Body calculates BMI from height and the latest weight in the period. Estimated fat and lean mass use the most recent same-day weight and body fat pair. FFMI also requires height.

Use the gear to open **Settings → Activity history** or **Measurement history** to edit or delete a log. Remove individual sets before saving a workout correction. Deleting a record requires confirmation. You can also edit activities directly on Today.

- **Today** lets you log single sets with your previous reps and dumbbell load, choose favourites, start a rest timer, or record weight and body fat independently. Use **More** for other movements. Quick sets never advance the workout rotation. Favourite buttons show daily totals. Repeat a set from the confirmation or today’s activity. Personal bests compare load first, then reps or hold duration.
- **Running and Swimming** remember the last distance. Enter minutes and seconds, adjust the date and time if needed, and optionally record heart rate and notes. For a swim, multiply pool length by lengths using the built-in calculator.
- **Timers** include elapsed workout time with pause and resume, plus a manual or automatic 60-second rest countdown. The countdown is visual. A workout stays open when you reload, and timers continue unless paused.
- **Workouts** offers a five-minute mini workout and lists the three built-in sessions, which you can rename and start at either length. Create your own routines here by choosing exercises, set counts, order, and a target duration.
- **Progress** has Overview, Strength, Cardio and Body views. Tap a calendar day for its records. Body shows separate charts once two readings are available in the selected period. Weekly goals start at four sets per primary muscle group and one run and swim. In Settings, edit them or set a target to zero to disable it. Suggestions favour available exercises in groups furthest from their targets. Reps are counted as entered per side, timed holds count as sets only, and timed minutes include cardio and structured sessions.
- **Exercises** filters exercises by the equipment you have. Start and finish illustrations are available offline in the library and during a workout. Open **How to do it** for step-by-step instructions and links to photos or videos where available. External guides require internet access. Dumbbell loads are recorded in kilograms per dumbbell.

## Customize the built-in workouts

1. Open **Workouts** and select **15 min** or **30 min** under **Built-in sessions**.
2. Expand a session and select **Edit 15-minute version** or **Edit 30-minute version**.
3. Swap, add, remove, or reorder exercises and enter the set count for each one.
4. Save the version. The next time you select that length, **Workouts** uses your saved exercises and sets.

Each session has two independent versions with one shared name. The chosen length is a target. Add sets and exercises to fit how much time you have. Starting a workout copies its exercise list and set counts into a new workout, so later edits apply to future sessions. Untouched versions use the built-in exercises for your selected equipment. Saved versions retain your choices if you change the equipment list.

## Development

Use a fresh browser profile for testing. Unregister the local service worker when iterating on cached assets. The development server needs no dependencies or database.
