# Grid Frequency Study

The experiment applies a 15 MW generation loss after one second to a synthetic 100 MW aggregate area. All ratings are examples. They are not tuning or operating guidance.

- The swing equation uses M = 2 H S / f0 in MW·s/Hz and d(Δf)/dt = (Pgov + Pbess − Ploss − DΔf)/M. A first-order governor adds power according to droop, capped at its modeled limit.
- The BESS droop controller is lagged, clips at 8 MW, and draws DC energy through a fixed efficiency. It cannot discharge below its energy floor. Support is held over each numerical step; governor and frequency use RK4 within that step.
- The six tests check no-event equilibrium, initial rate of change of frequency, an energy ledger, frequency benefit, half-step convergence, and invalid inputs.

```sh
python frequency.py
python -m unittest -v
python build_study.py
```

[Study output](https://moneygoomba.github.io/bess-yard-studio/frequency-study/) includes numbers regenerated from the simulation and the frequency/power figure. The model is deliberately single-area with no secondary recovery, transmission limits, electromagnetic transients, or real dispatch authority.
