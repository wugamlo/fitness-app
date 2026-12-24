# Home Strength

A mobile-friendly home workout planner and log for two dumbbells, a door-mounted TRX, and push-up handles. It aims for three flexible sessions per week with an upper-body focus, push-up variations, and dedicated abs work.

## Run locally

Requires Node.js 24 or later. No packages need to be installed.

```sh
npm start
```

Open [localhost:4173](http://localhost:4173) on the computer running the app. On your phone, connect to the same Wi-Fi and open the local network address printed at startup. Keep the server running while you train. Use it on a trusted network because anyone who can reach the app can view and edit the shared profile. For computer-only access, run `HOST=127.0.0.1 npm start`. Set `PORT` to choose another port.

## Use the app

- **Train** shows the next session and this week's planned days. Choose 15 or 30 minutes. By default the short workout includes push, pull, and abs. The longer workout adds legs and upper-body accessory work. You can swap an exercise before logging its first set.
- **Timers** include elapsed workout time with pause and resume, plus a manual or automatic 60-second rest countdown. The countdown is visual. A workout stays open when you reload, and timers continue unless paused.
- **My Workouts** lists the three built-in sessions, which you can rename and start at either length. Create your own routines here by choosing exercises, set counts, order, and a target duration.
- **Progress** shows past sessions and individual exercise performance. Log body weight and body fat percentage.
- **Library** filters exercises by the equipment you have. Start and finish illustrations are available offline in the library and during a workout. Open **How to do it** for step-by-step instructions and links to photos or videos where available. External guides require internet access. Dumbbell loads are recorded in kilograms per dumbbell.

Workouts and measurements are saved in `data/fitness.sqlite`. Git ignores the data folder. To make a backup, stop the server and copy the entire `data/` folder. You can configure a different location with `FITNESS_DATA_DIR`.

## Customize the built-in workouts

1. Open **My Workouts** and select **15 min** or **30 min** under **Built-in sessions**.
2. Expand a session and select **Edit 15-minute version** or **Edit 30-minute version**.
3. Swap, add, remove, or reorder exercises and enter the set count for each one.
4. Save the version. The next time you select that length, both **Train** and **My Workouts** use your saved exercises and sets.

Each session has two independent versions with one shared name. The chosen length is a target. Add sets and exercises to fit how much time you have. Starting a workout copies its exercise list and set counts into a new workout, so later edits apply to future sessions. Untouched versions use the built-in exercises for your selected equipment. Saved versions retain your choices if you change the equipment list.

## Development

The app uses browser JavaScript and CSS with a Node.js HTTP server and SQLite. No build step is required. See [AGENTS.md](AGENTS.md) for the project layout, data conventions, and verification steps. To try changes without using your real profile:

```sh
FITNESS_DATA_DIR="$(mktemp -d)" HOST=127.0.0.1 PORT=4180 npm start
```

Open [localhost:4180](http://localhost:4180) for that test session.
