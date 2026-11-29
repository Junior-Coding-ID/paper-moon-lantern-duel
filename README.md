# Paper Moon: Lantern Duel

[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) [![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Junior-Coding-ID/paper-moon-lantern-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) [![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Junior-Coding-ID/paper-moon-lantern-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete original 2D local-versus fighting game — vanilla JS + Canvas 2D + WebAudio,
no libraries, no network. Two paper fighters duel on **The Folded Theatre** under one
wandering lantern. Stand in its light to strike farther; fight from the shadow, faster.

## The lantern

One lantern drifts left–right every **8 s** (1 s telegraph, 350 ms slide, HUD countdown
always visible). A fighter is in **LIGHT** when `|x − x_lantern| ≤ 245 px`:

| Zone | Normal reach | Normal recovery | Special |
| ---- | ---- | ---- | ---- |
| LIGHT | +12 px | +4 frames | unaffected |
| SHADOW | −8 px | −4 frames | unaffected |

## Fighters

| | RANTING — The Bamboo Marionette | BULAN — The Crescent Lantern |
| ---- | ---- | ---- |
| Style | Long range, ink black + ivory, red thread | Close range, amber + indigo, chest lantern |
| Quick | Needle Jab 72 px / 10f / 4 dmg | Paper Knuckle 64 px / 12f / 5 dmg |
| Heavy | Bamboo Thrust 158 px / 27f / 10 dmg | Folded Elbow 96 px / 18f / 7 dmg |
| Sweep (back+heavy) | Paper Sweep 104 px / 22f / 7 dmg | Crescent Fan 124 px / 29f / 11 dmg |
| Step (fwd+quick) | Thread Step 112 px / 25f / 8 dmg | Lantern Bump 82 px / 24f / 8 dmg |
| Special (50 meter) | Marionette Lance 190 px / 42f / 14 dmg | Veil Pulse 108 px / 36f / 13 dmg |

## Frame data & arena (locked)

- **Arena:** x 90–1190 (1100 px wide). **Spawns:** P1 x=410, P2 x=870 (460 px apart).
- **Walk speed:** P1 forward 3.4 px/f (204 px/s), back 2.9 px/f (174 px/s); P2 forward
  3.3 px/f (198 px/s), back 2.8 px/f (168 px/s).
- **No "run away forever" bug:** the fastest back-walk (2.9 px/f) is slower than the
  slowest forward-walk (3.3 px/f), so a retreating fighter can always be caught.
- **Bamboo Thrust connects from neutral:** reach 158 px (+12 in LIGHT = 170) plus both
  fighters' half-widths (~23 + ~37 px) ≈ 218–230 px of threat. From spawn the pair
  closes ~6.7 px/f combined, so Thrust is in range after ~35 frames of walking.
- **Input buffer:** 1 slot per player, TTL 6 frames — a slightly-early attack fires the
  moment the fighter can act.
- **Callouts:** `GUARD!` on a successful block, `COUNTER!` on a counter-hit,
  `SWEETSPOT!` when Bamboo Thrust lands at the tip of its reach.
- **Block:** normal 25% damage, special 50%, plus pushback. **Meter:** max 100,
  +8 per hit / +5 per blocked hit, special costs 50, no regeneration.
- **Rounds:** Best-of-3, 75 s timer, 1000 HP. Timeout = higher HP wins; an exact tie is
  a 10 s sudden death, first blood wins.
- **Feel:** hitstop light 4f / heavy 6f / special 8f / block 2f; shake heavy 5 px,
  special 7 px; torn-paper sparks 6 / 10 / 14 particles. WebAudio oscillator sounds.

## Controls (local 2P only — VS CPU is a v2 scope)

| | P1 | P2 |
| ---- | ---- | ---- |
| Move | A / D | ← / → |
| Block | S | ↓ |
| Quick / Heavy / Special | F / G / H | K / L / ; — or , / . / — or numpad 1 / 2 / 3 |
| Start / rematch | ENTER | ENTER |
| Range guide | R | R |
| Pause | ESC | ESC |

No jumping by design. Extra moves: forward+quick = Step, back+heavy = Sweep.

## Play

Serve `game/` with any static server and open `game/index.html`, e.g.:

```sh
node tools/serve.mjs   # http://localhost:8080
```

Screenshots are real renders of this code (`node tools/shots.mjs`, headless Chromium):
01 cover (R2, 1–0, t=44, Ranting x=500 Thrust vs Bulan x=715 block), 02 range study
(R1, t=71, spawns 410/870, guide on), 03 light vs shadow (R2, t=38, x=330 vs x=940),
04 winner (R2, 2–0, Ranting HP 412 vs Bulan KO).

## Submit

`main.ts` (Node 22, stdlib only) copies `game/` + `screenshots/` to `/output` and writes
`/output/dossier.json` via the vendored `vendor/makefun-game.ts`:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
