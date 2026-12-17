# Gridyard: BESS Yard Studio

**[Open the public demo](https://moneygoomba.github.io/bess-yard-studio/)** · [Projects](https://moneygoomba.github.io/bess-yard-studio/projects.html) · [Grid frequency study](https://moneygoomba.github.io/bess-yard-studio/frequency-study/)

![Fictional Samsung SDI battery yard with GE inverter skids and a substation](assets/hero.png)

This is a fictional 32 MW / 112 MWh BESS. The explorable yard has 96 battery containers, 16 inverter skids, eight blocks, four collector feeders, and a two-transformer substation. The illustration is concept art; the orbitable model is rendered from geometry, not from the illustration.

## Walkthrough

1. Click **Enter the yard**, drag to orbit, then inspect **B03** or open the **Substation** panel.
2. Use **Jump to fault** to land at minute 24. F-02 drops B03 and B04. Switch between fixed shares and adaptive allocation: **21 MW vs. 24 MW delivered** against a 28 MW request at that point.
3. Try the compound scenario and scrub to minute 43. B06 is still online but capped at **1.4 MW** by a separate simulated thermal derate.

| Scenario | Fixed shares | Adaptive allocation |
| --- | ---: | ---: |
| No fault | 0.00 MWh unserved | 0.00 MWh unserved |
| Feeder outage | 5.60 MWh unserved | 3.20 MWh unserved |
| Feeder outage and thermal derate | 7.35 MWh unserved | 4.46 MWh unserved |

## Run it

Open `index.html` directly or serve the directory with `python3 -m http.server 8000`. No web dependencies or backend. Regenerate the replay with `python3 yard.py`; run `python3 -m unittest -v` and `node --test studio.test.cjs`.

- `yard.py`: event-aligned simulation of AC requests, energy reserves, efficiency, and per-block caps. Fixed shares clip each block separately; adaptive dispatch redistributes proportionally to headroom.
- `scenario.js`: generated deterministic data for three cases and two policies.
- `studio.js`: canvas projection, camera orbit, picking, inspector, and SVG timeline.

All names, equipment groupings, setpoints, and faults are illustrative. Samsung SDI and GE marks identify the requested concepts only; this project is not affiliated with either company. This is not a load-flow model, plant controller, switch plan, or construction design.

