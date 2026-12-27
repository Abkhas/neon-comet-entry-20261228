# Headbutt the Comet

[![make.fun](https://make.fun/badge/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31.svg)](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31)
[![rank](https://make.fun/badge/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31/Abkhas/neon-comet-entry-20261228/rank.svg)](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31)
[![reward](https://make.fun/badge/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31/Abkhas/neon-comet-entry-20261228/reward.svg)](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31)

Slide a giant neon cat along the rooftops with **◀ ▶** (or drag) and headbutt
the falling comet back into the sky for 60 seconds. Centre the comet on the
glowing forehead stripe for a **perfect headbutt (+25)**; edge it to aim the
rebound toward spark clusters. Every miss smashes exactly **one of the 24 lit
buildings** — the giant counter is your health bar. Survive all **6 waves**
(speed +15% per wave; the comet splits into 2 in wave 4 and 3 in wave 6) with
buildings standing to save the city.

Spend banked sparks mid-run: **[1] PATCH ROOF 120** (+3 buildings),
**[2] WIDER HEAD 200**, **[3] SLOW COMET 80** (8 seconds).
Score: bounce 10 · perfect 25 · spark 5 (8 sparks per wave, 48 total).
Finish with buildings standing for a **rank** (S Comet Tamer → C Still
Standing) plus feat stats (perfects, best combo, sparks of 48) and a
persistent **best score** on the game-over screen.
**Space/tap** starts, **R** restarts, **P** pauses. **◀ ▶** / A·D / drag
slides the cat; edge headbutts aim the rebound.

Original art drawn entirely in canvas code — a 2D depth-stack neon city
(12 hazy back towers + 12 lit front rooftops) under one WebGL fragment
post-pass (split-tone, vignette, comet godrays) with the HUD above the pass
and a pure-2D fallback. Fully offline, no external assets.

Play locally: `node serve.ts`, then open the printed URL.
Entry for [Neon Arcade Sprint on make.fun](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31).
MIT licensed — see `LICENSE`.
