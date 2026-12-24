# Home Strength

A mobile-friendly home workout planner and log for two dumbbells, a door-mounted TRX, and push-up handles. It aims for three flexible sessions per week with an upper-body focus, push-up variations, and dedicated abs work.

## Run locally

Requires Node.js 24 or later. No packages need to be installed.

```sh
npm start
```

Open [localhost:4173](http://localhost:4173) on the computer running the app. On your phone, connect to the same Wi-Fi and open the local network address printed at startup. Keep the server running while you train. Use it on a trusted network because anyone who can reach the app can view and edit the shared profile. For computer-only access, run `HOST=127.0.0.1 npm start`. Set `PORT` to choose another port.

## Use the app

- **Train** shows the next session and this week's planned days. Choose 15 or 30 minutes. The short workout includes push, pull, and abs. The longer workout adds legs and upper-body accessory work. You can swap an exercise before logging its first set.
- **Timers** include elapsed workout time with pause and resume, plus a manual or automatic 60-second rest countdown. The countdown is visual. A workout stays open when you reload, and timers continue unless paused.
- **My Workouts** lists the three built-in sessions, which you can rename and start at either length. Create your own routines here by choosing exercises, set counts, order, and a target duration.
- **Progress** shows past sessions and individual exercise performance. Log body weight and body fat percentage.
- **Library** filters exercises by the equipment you have. Start and finish illustrations are available offline in the library and during a workout. Open **How to do it** for step-by-step instructions and links to photos or videos where available. External guides require internet access. Dumbbell loads are recorded in kilograms per dumbbell.

Workouts and measurements are saved in `data/fitness.sqlite`. Git ignores the data folder. To make a backup, stop the server and copy the entire `data/` folder. You can configure a different location with `FITNESS_DATA_DIR`.
