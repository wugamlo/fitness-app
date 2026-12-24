# Home Strength

Home Strength is a local, single-profile workout planner. Keep the workflow usable on a phone connected to the same Wi-Fi and keep core features independent of internet services.

## Project map

- `server.js` serves the UI and the revisioned SQLite profile API.
- `public/app.js` renders the UI, starts workouts, logs sets, and manages workout templates.
- `public/plans.js` defines the exercises and default 15- and 30-minute sessions.
- `public/guides.js` and `public/poses/` provide exercise instructions and offline illustrations.
- `public/style.css` defines the dark theme and responsive layout.

## State and compatibility

- Built-in edits are stored in `planVariants[sessionIndex][minutes]` as ordered exercise IDs and set counts. An absent entry uses the default routine for that length and the current equipment.
- Built-in session names are shared across both lengths. Saved custom workouts are stored separately.
- Start a workout with fresh set slots. Save the active workout and completed logs as snapshots so changes to a routine do not rewrite previous workouts.
- Keep existing profiles readable when introducing optional state. Use the revision check for writes so two browser tabs cannot silently overwrite one another.
- Keep real user data out of Git. Point `FITNESS_DATA_DIR` at a disposable directory during verification.

## Verification

Run the app on Node.js 24 or later with `npm start`. Check JavaScript syntax with `node --check` and whitespace with `git diff --check`. For changes to workout templates, verify at phone width that you can edit both lengths independently, reload, preview and start the correct version, and log a set. Check the custom workout builder and rotation when modifying the shared editor or start flow.
