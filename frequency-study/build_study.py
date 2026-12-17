"""Render the public study from the simulation; no frontend dependencies."""
from pathlib import Path
from frequency import demo,summary
from html import escape

colors=["#f0b374","#aef0ba","#9eb9fa"]
root=Path(__file__).resolve().parent


def plot(cases):
    width=1000
    x=lambda t:93+t*24
    yf=lambda hz:265-(hz-59.2)*220
    yp=lambda mw:430-mw*12
    svg=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 480" role="img" aria-label="Grid frequency and battery dispatch after a synthetic generation loss">',
         '<rect width="100%" height="100%" rx="16" fill="#102023"/>']
    def label(a,b,s,col="#b8cac2",z=14):
        svg.append(f'<text x="{a}" y="{b}" font-family="monospace" font-size="{z}" fill="{col}">{escape(s)}</text>')
    def line(a,b,c,d,col="#38504f",stroke=1):
        svg.append(f'<path d="M{a:.2f} {b:.2f} L{c:.2f} {d:.2f}" fill="none" stroke="{col}" stroke-width="{stroke}"/>')
    label(36,36,"FREQUENCY RESPONSE / 15 MW LOSS","#edf4ef",22)
    for j,(name,col) in enumerate(zip(cases,colors)):
        label(38+j*270,66,name,col,16)
    for hz in [59.2,59.4,59.6,59.8,60.0]:
        y=yf(hz);line(93,y,957,y);label(21,y+5,f"{hz:.1f} Hz")
    for mw in (0,4,8):
        y=yp(mw);line(93,y,957,y);label(40,y+5,f"{mw} MW")
    label(93,316,"BATTERY AC OUTPUT","#9fd5bd",15)
    for t in range(0,37,6):
        line(x(t),85,x(t),265);line(x(t),327,x(t),430)
        label(x(t)-10,454,f"{t}s")
    line(x(1),85,x(1),265,"#a5b2a4",1.4)
    for (name,rows),col in zip(cases.items(),colors):
        for key,y in (("frequency_hz",yf),("battery_mw",yp)):
            points=" ".join(f"{x(r['t_s']):.2f},{y(r[key]):.2f}" for r in rows[::4])
            svg.append(f'<polyline points="{points}" fill="none" stroke="{col}" stroke-width="2.6"/>')
    return "\n".join([*svg,"</svg>",""])


def build():
    cases=demo()
    (root/"response.svg").write_text(plot(cases),encoding="utf-8")
    table=""
    for label,rows in cases.items():
        nadir,t,_=summary(rows)
        empty=next((r["t_s"] for r in rows if r["dc_mwh"]<1e-9),None)
        depletion=f"{empty:.2f} s" if empty is not None else "Not reached"
        if label=="Governor only":depletion="No support"
        table+=f"<tr><td>{escape(label)}</td><td>{nadir:.4f} Hz</td><td>{t:.2f} s</td><td>{depletion}</td></tr>\n"
    (root/"index.html").write_text((root/"page-template.html").read_text(encoding="utf-8-sig").replace("__TABLE__",table),encoding="utf-8")


if __name__=="__main__":
    build()
