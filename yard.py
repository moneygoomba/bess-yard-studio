"""Deterministic, synthetic dispatch replay for a fictional 32 MW yard."""
from dataclasses import asdict, dataclass
from math import isfinite


@dataclass(frozen=True)
class Block:
    id: str
    feeder: str
    x: int
    y: int
    mw: float = 4.0
    capacity: float = 14.0
    initial: float = 9.8
    reserve: float = 2.8
    eta: float = .95


@dataclass(frozen=True)
class Event:
    start: int
    end: int
    scope: str
    factor: float
    label: str


BLOCKS = tuple(Block(f"B{i+1:02}", f"F-{i//2+1:02}", 12+(i%4)*31, 21+(i//4)*33)
               for i in range(8))
CASES = {
    "normal": (),
    "feeder": (Event(24, 72, "F-02", 0, "F-02 unavailable"),),
    "compound": (Event(24,72,"F-02",0,"F-02 unavailable"),
                 Event(43,94,"B06",.35,"B06 thermal derate")),
}
REQUEST = ((0, 12.), (18, 28.), (92, 20.), (120, 8.))
END = 144


def replay(events, policy, blocks=BLOCKS, request=REQUEST, stop=END):
    if policy not in ("fixed","adaptive"):
        raise ValueError("Unknown allocation policy")
    if not request or request[0][0] != 0 or stop <= 0:
        raise ValueError("Setpoint program must start at zero")
    if (any(not (0 <= t < stop and isfinite(mw) and mw >= 0) for t,mw in request)
        or any(a[0] >= b[0] for a,b in zip(request,request[1:]))):
        raise ValueError("Setpoint timestamps must be ordered; MW must be finite and nonnegative")
    names={b.id for b in blocks}
    if len(names)!=len(blocks) or not blocks or any(
        not (0 < b.eta <= 1 and b.mw > 0 and 0 <= b.reserve <= b.initial <= b.capacity)
        for b in blocks):
        raise ValueError("Invalid block ratings")
    scopes=names|{b.feeder for b in blocks}
    if any(not (0 <= e.start < e.end <= stop and 0 <= e.factor <= 1 and e.scope in scopes)
           for e in events):
        raise ValueError("Invalid event")
    points=sorted({*range(0,stop,4),stop,*(t for t,_ in request),
                   *(x for e in events for x in (e.start,e.end))})
    energy=[b.initial for b in blocks]
    rated=sum(b.mw for b in blocks)
    rows=[]
    for start,end in zip(points,points[1:]):
        h=(end-start)/60
        setpoint=next(mw for t,mw in reversed(request) if t<=start)
        active=[e for e in events if e.start<=start<e.end]
        factors=[min([1.]+[e.factor for e in active if e.scope in (b.id,b.feeder)])
                 for b in blocks]
        limits=[min(b.mw*k,max(0.,s-b.reserve)*b.eta/h)
                for b,k,s in zip(blocks,factors,energy)]
        available=sum(limits)
        allocation=(min(1.,setpoint/available) if available else 0.)
        outputs=[p*allocation if policy=="adaptive" else min(p,setpoint*b.mw/rated)
                 for b,p in zip(blocks,limits)]
        draw=[p*h/b.eta for b,p in zip(blocks,outputs)]
        energy=[s-d for s,d in zip(energy,draw)]
        delivered=sum(outputs)
        rows.append({"start":start,"end":end,"requested":setpoint,"delivered":delivered,
                     "available":available,"miss":max(0.,setpoint-delivered)*h,
                     "ac":delivered*h,"loss":sum(draw)-delivered*h,
                     "active":[e.label for e in active],
                     "blocks":[{"factor":k,"limit":l,"mw":p,"mwh":s}
                               for k,l,p,s in zip(factors,limits,outputs,energy)]})
    return rows


def build():
    def pack(rows):
        summary={k:round(sum(r[k] for r in rows),3) for k in ("miss","ac","loss")}
        return {"rows":rows,"summary":summary}
    return {"blocks":[asdict(b) for b in BLOCKS],"duration":END,
            "cases":{name:{policy:pack(replay(events,policy)) for policy in ("fixed","adaptive")}
                     for name,events in CASES.items()}}


if __name__=="__main__":
    import json
    from pathlib import Path
    data=build()
    Path(__file__).with_name("scenario.js").write_text(
        "const DATA = "+json.dumps(data,separators=(",",":"))+";\n",encoding="utf-8")
    for name,case in data["cases"].items():
        print(name, {k:v["summary"]["miss"] for k,v in case.items()})
