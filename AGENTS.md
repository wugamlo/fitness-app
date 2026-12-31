# Home Strength

Home Strength is a local, single-profile workout planner. Keep the workflow usable on a phone connected to the same Wi-Fi and keep core features independent of internet services.

## Project map

- `server.js` serves the UI and the revisioned SQLite profile API.
- `public/app.js` renders the UI, starts workouts, logs sets, and manages workout templates.
- `public/plans.js` defines the exercises and default 15- and 30-minute sessions.
- `public/guides.js` and `public/poses.js` provide exercise instructions and offline illustrations.
- `public/style.css` defines the dark theme and responsive layout.

## Exercise illustrations

- Give every exercise ID in `public/plans.js` two inline SVG figures in `public/poses.js`. Show the starting position and the key movement or hold. Match the steps in `public/guides.js`. Keep both figures available offline through the cached module.
- Use the squat and plank entries in `frames` as examples. Reuse `drawFrame` and its 180 × 125 viewBox for standard poses. For taller equipment or a different perspective, follow the bar or expander helpers and use the same scale and camera angle across the pair.
- Use theme variables. Draw the torso in `--accent`, the head and near limbs in `--ink`, and equipment, far limbs and the floor in `--muted`. Use a circular head, rounded strokes and a plain background. At the standard scale, use a head radius of 11 and stroke widths of 14 for the torso, 9 for legs and 7 for arms.
- Choose the view that shows the important joint or grip. Keep fixed supports and planted hands or feet in place. Show where the body contacts the equipment. Omit the floor line for overhead views.
- Give each figure a short action caption and each SVG `role="img"` with an accessible name including the exercise and phase. Avoid text inside the drawing.
- Check both frames at phone width in Exercises and during a workout. Select All equipment, confirm two figures per exercise, and reload offline. Inspect for clipping, overlapping limbs, unclear grips and captions that obscure the movement.

## State and compatibility

- Built-in edits are stored in `planVariants[sessionIndex][minutes]` as ordered exercise IDs and set counts. An absent entry uses the default routine for that length and the current equipment.
- Built-in session names are shared across both lengths. Saved custom workouts are stored separately.
- Start a workout with fresh set slots. Save the active workout and completed logs as snapshots so changes to a routine do not rewrite previous workouts.
- Keep existing profiles readable when introducing optional state. Use the revision check for writes so two browser tabs cannot silently overwrite one another.
- Keep real user data out of Git. Point `FITNESS_DATA_DIR` at a disposable directory during verification.

## Verification

Run the app on Node.js 24 or later with `npm start`. Check JavaScript syntax with `node --check` and whitespace with `git diff --check`. For changes to workout templates, verify at phone width that you can edit both lengths independently, reload, preview and start the correct version, and log a set. Check the custom workout builder and rotation when modifying the shared editor or start flow.

## Deployment

Deploy every completed app change immediately after verification, without waiting for a separate request. Commit the changes and push to `main` to trigger GitHub Pages. Confirm the deployment succeeded and verify the new build at https://wugamlo.github.io/fitness-app/ before reporting completion. Include the live link and build number in the reply.
