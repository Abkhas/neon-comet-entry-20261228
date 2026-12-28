# Headbutt the Comet

[![make.fun](https://make.fun/badge/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31.svg)](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31)
[![rank](https://make.fun/badge/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31/Abkhas/neon-comet-entry-20261228/rank.svg)](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31)
[![reward](https://make.fun/badge/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31/Abkhas/neon-comet-entry-20261228/reward.svg)](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31)

Slide a giant neon cat along the rooftops with **◀ ▶** (or drag) and headbutt
the falling comet back into the sky for 60 seconds. Centre the comet on the
gold ◎ CENTRE target ring on its forehead for a **perfect headbutt (+25)**
(giant gold pill + rebound trajectory arc at the contact point);
edge it to aim the
rebound toward spark clusters. Every miss smashes exactly **one of the 24 lit
buildings** (giant red `-1 BUILDING` pill on the tower caught mid-collapse),
left standing cracked, smoking and glowing — the `19/24 BUILDINGS
STANDING` counter on the centre-band HUD sign (three giant numbers: the
60-second clock, score and buildings, plus a small WAVE n/6 label) is
your health bar. Survive all **6 named waves** (FIRST
FALL → TAILWIND → CROSSFIRE → TWIN TAILS → ROOF RAIN → boss **MOTHER
COMET**; speed +15% per wave, 2 comets from wave 4, the giant boss comet
plus 2 regulars in wave 6, under a giant red **WAVE 6 — MOTHER COMET**
banner, hazard-ringed comets and buildings caught mid-collapse) with buildings standing to save the city at dawn.

Spend banked sparks mid-run: **[1] PATCH ROOF 120** (+3 buildings,
rebuilt with green repair plates — the end card reconciles the count,
e.g. `17 OF 24 STANDING` plus a separate `+6 PATCHED` chip after two patch buys),
**[2] WIDER HEAD 200**, **[3] SLOW COMET 80** (8 seconds).
Score: bounce 10 · perfect 25 · spark 5 (8 sparks per wave, 48 total).
Finish with buildings standing for a **star rating** (★★★ near-perfect
save → ☆☆☆ flattened) and a **rank** (S Comet Tamer → C Still Standing)
plus feat stats (perfects, sparks of 48), the final wave
reached, and a persistent **best score** on the
game-over screen.
**Space/tap** starts, **R** restarts, **P** pauses. **◀ ▶** / A·D / drag
slides the cat; edge headbutts aim the rebound.

Original art drawn entirely in canvas code — a 2D depth-stack neon city
(12 hazy back towers + 12 lit front rooftops) under one WebGL fragment
post-pass (split-tone, vignette, comet godrays) with the HUD above the pass
and a pure-2D fallback. Fully offline, no external assets.

Play locally: `node serve.ts`, then open the printed URL.
Entry for [Neon Arcade Sprint on make.fun](https://make.fun/c/u-kaji-titi-neon-arcade-sprint-best-60-second-arcade-ff334e31).
MIT licensed — see `LICENSE`.
