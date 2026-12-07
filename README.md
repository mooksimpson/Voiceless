# Voiceless Wrath

A walk through four painted places: Streeton's Golden Summer, Roberts' Bailed Up, McCubbin's The Pioneer and Roberts' In a Corner on the Macintyre. Mirrored spheres recite Barcroft Boake, the sheep give tips, and the black cockatoos will take you flying.

By Mook Simpson.

## What's here

- `index.html` is the whole walk (Three.js r128 from cdnjs).
- `audio/` holds the music and animal sounds.
- `lib/` holds the Three.js loader helpers. `models/` holds the sheep, horse and coach, stored as JS files.
- `api/track.js` and `api/stats.js` are Vercel functions for anonymous visit stats. `stats.html` shows them.

## Hosting on Vercel

Import this repository as a Vercel project; no build settings are needed. For the stats:

1. In the project's Storage tab, create an Upstash for Redis store and connect it.
2. In Settings, then Environment Variables, add `STATS_KEY` with a password of your choice.
3. Redeploy, then open `/stats.html` and enter the key.

## Credits

- Farm animals: Quaternius, CC0.
- Coach: "carriage" by Jie gu.
- Poems: Barcroft Boake, 1897 (public domain).
