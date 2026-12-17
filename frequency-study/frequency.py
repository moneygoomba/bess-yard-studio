"""Offline single-area frequency response: synthetic loss, not operating settings."""
from dataclasses import dataclass
from math import exp, isfinite


@dataclass(frozen=True)
class Area:
    nominal_hz: float = 60.
    base_mw: float = 100.
    inertia_s: float = 4.
    damping: float = 12.       # MW / Hz
    gov_gain: float = 38.      # MW / Hz
    gov_lag_s: float = 4.
    gov_limit_mw: float = 26.


@dataclass(frozen=True)
class Battery:
    max_mw: float = 8.
    droop_mw_per_hz: float = 42.
    lag_s: float = .2
    usable_dc_mwh: float = .06
    eta: float = .95


def run(loss_mw=15., area=Area(), battery=Battery(), dt=.02, end=36., event=1.):
    scalars=(*vars(area).values(),*vars(battery).values(),loss_mw,dt,end,event)
    if not all(map(isfinite,scalars)) or min(area.nominal_hz,area.base_mw,
            area.inertia_s,area.gov_lag_s,battery.lag_s,dt)<=0:
        raise ValueError("Invalid time base or dynamics")
    if (min(area.damping,area.gov_gain,area.gov_limit_mw,battery.max_mw,
            battery.droop_mw_per_hz,battery.usable_dc_mwh,loss_mw)<0
        or not 0 < battery.eta <= 1 or not 0 <= event < end or end/dt>100_000
        or any(abs(t/dt-round(t/dt))>1e-7 for t in (event,end))):
        raise ValueError("Nonphysical limits or event not on sample grid")
    mass=2*area.inertia_s*area.base_mw/area.nominal_hz  # MW s / Hz
    df=gov=actual=0.
    reserve=battery.usable_dc_mwh
    rows=[]
    for k in range(round(end/dt)+1):
        loss=loss_mw if k>=round(event/dt) else 0.
        rows.append(dict(t_s=k*dt,frequency_hz=area.nominal_hz+df,governor_mw=gov,
                         battery_mw=actual,dc_mwh=reserve,loss_mw=loss))
        if k==round(end/dt):
            break
        command=min(battery.max_mw,max(0.,-battery.droop_mw_per_hz*df))
        # Start-of-step droop command; average support is held for one interval.
        alpha=exp(-dt/battery.lag_s)
        actual=min(command+(actual-command)*alpha,reserve*3600*battery.eta/dt)
        reserve=max(0.,reserve-actual*dt/(3600*battery.eta))

        def rhs(freq,p):
            target=min(area.gov_limit_mw,max(0.,-area.gov_gain*freq))
            return (p+actual-loss-area.damping*freq)/mass,(target-p)/area.gov_lag_s

        x1,y1=rhs(df,gov)
        x2,y2=rhs(df+.5*dt*x1,gov+.5*dt*y1)
        x3,y3=rhs(df+.5*dt*x2,gov+.5*dt*y2)
        x4,y4=rhs(df+dt*x3,gov+dt*y3)
        df+=dt*(x1+2*x2+2*x3+x4)/6
        gov+=dt*(y1+2*y2+2*y3+y4)/6
    return rows


def summary(rows):
    nadir=min(rows,key=lambda x:x["frequency_hz"])
    return (nadir["frequency_hz"],nadir["t_s"],rows[-1]["dc_mwh"])


def demo(dt=.02):
    return {
        "Governor only":run(battery=Battery(max_mw=0.),dt=dt),
        "Battery droop":run(dt=dt),
        "Low energy reserve":run(battery=Battery(usable_dc_mwh=.008),dt=dt),
    }


if __name__=="__main__":
    for label,rows in demo().items():
        nadir,t,remaining=summary(rows)
        print(f"{label:19} nadir {nadir:.4f} Hz at {t:.2f} s | {remaining*1000:.2f} kWh DC remaining")
