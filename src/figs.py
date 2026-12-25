# The drawings used in lessons.txt ("@name | caption"). Colours: f = the main curve, g = tangent or second curve, h = third thing.
import math
from math import exp, log as ln, sqrt
E = math.e
C = dict(f='var(--accent)', g='var(--g)', h='var(--right)', x='var(--wrong)', k='var(--text)', m='var(--muted)')
n = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def svg(body, w, h, label): return f'<svg class="fig" viewBox="0 0 {w} {h}" role="img" aria-label="{label}">{body}</svg>'
def text(x, y, s, c='k', a='start', cls=''): return f'<text x="{n(x)}" y="{n(y)}" text-anchor="{a}" style="fill:{C[c]}"{cls and f" class={cls}"}>{s}</text>'
def line(x1, y1, x2, y2, c='k', w=2, dash=''): return f'<path d="M{n(x1)} {n(y1)}L{n(x2)} {n(y2)}" style="stroke:{C[c]};stroke-width:{w};fill:none{";stroke-dasharray:6 5" if dash else ""}"/>'
def dot(x, y, c='k', r=5, hollow=False): return f'<circle cx="{n(x)}" cy="{n(y)}" r="{r}" style="fill:{"var(--card)" if hollow else C[c]};stroke:{C[c]};stroke-width:2"/>'
def arrow(x1, y1, x2, y2, c='f', w=3):
    t = math.atan2(y2-y1, x2-x1); p = [(x2-13*math.cos(t+s), y2-13*math.sin(t+s)) for s in (-.4, .4)]
    return line(x1, y1, x2-8*math.cos(t), y2-8*math.sin(t), c, w) + f'<path d="M{n(x2)} {n(y2)}L{n(p[0][0])} {n(p[0][1])}L{n(p[1][0])} {n(p[1][1])}Z" style="fill:{C[c]}"/>'

def graph(label, box, fns=(), pts=(), txt=(), va=(), ha=(), shade=(), segs=(), tx=(), ty=(), H=250, names=('x', 'y')):
    """fns (f, colour, from, to[, dashed]); pts (x, y, text, dx, dy[, colour[, hollow]]); txt (x, y, text, colour); segs (x1, y1, x2, y2, colour[, dashed]); shade (top, bottom, a, b, colour)"""
    x0, x1, y0, y1 = box; W, P = 340, 12; Q = 28 if tx and y0 > -(y1-y0)*.1 else P   # room under the axis for its numbers
    X = lambda x: P+(x-x0)/(x1-x0)*(W-2*P); Y = lambda y: P+(y1-y)/(y1-y0)*(H-P-Q); o = []
    for top, bot, a, b, c in shade:
        xs = [a+(b-a)*i/60 for i in range(61)]
        o.append(f'<path d="M{"L".join(f"{n(X(x))} {n(Y(top(x)))}" for x in xs)}L{"L".join(f"{n(X(x))} {n(Y(bot(x)))}" for x in xs[::-1])}Z" style="fill:{C[c]};fill-opacity:.22"/>')
    ax, ay = min(max(0, x0), x1), min(max(0, y0), y1)
    o.append(line(X(ax), H-3, X(ax), 3, 'm', 1.5) + line(3, Y(ay), W-3, Y(ay), 'm', 1.5) + text(X(ax)+7, 15, names[1], 'm') + text(W-3, Y(ay)-8, names[0], 'm', 'end'))
    num = lambda v: v if isinstance(v, str) else f'{v:g}'.replace('-', '−')
    for t in tx: v, s = t if isinstance(t, tuple) else (t, t); o.append(line(X(v), Y(ay)-4, X(v), Y(ay)+4, 'm', 1.5) + text(X(v), Y(ay)+19, num(s), 'm', 'middle', 'tk'))
    for t in ty: v, s = t if isinstance(t, tuple) else (t, t); o.append(line(X(ax)-4, Y(v), X(ax)+4, Y(v), 'm', 1.5) + text(X(ax)-8, Y(v)+5, num(s), 'm', 'end', 'tk'))
    for v in va: o.append(line(X(v), 3, X(v), H-3, 'x', 2, 1))
    for v in ha: o.append(line(3, Y(v), W-3, Y(v), 'x', 2, 1))
    for s in segs: o.append(line(X(s[0]), Y(s[1]), X(s[2]), Y(s[3]), s[4], 2, len(s) > 5))
    for f in fns:
        g, c, a, b = f[:4]; d, pen, N = '', False, 160
        for i in range(N+1):
            x = a+(b-a)*i/N
            try: y = g(x)
            except (ValueError, ZeroDivisionError, OverflowError): y = math.nan
            if not y0-(y1-y0)*.02 <= y <= y1+(y1-y0)*.02: pen = False; continue
            d += ('L' if pen else 'M') + f'{n(X(x))} {n(Y(y))}'; pen = True
        o.append(f'<path d="{d}" style="fill:none;stroke:{C[c]};stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round{";stroke-dasharray:7 6;stroke-width:2" if len(f) > 4 else ""}"/>')
    for p in pts:
        x, y, s, dx, dy = p[:5]; c = p[5] if len(p) > 5 else 'k'
        o.append(dot(X(x), Y(y), c, hollow=len(p) > 6) + (text(X(x)+dx, Y(y)+dy, s, 'k', 'end' if dx < 0 else 'middle' if dx == 0 else 'start') if s else ''))
    for x, y, s, c in txt: o.append(text(X(x), Y(y), s, c))
    return svg(''.join(o), W, H, label)
z = lambda x: 0
cub = lambda x: x**3-3*x*x+2
FIG = {}
F = FIG.__setitem__
# exponentials and logs
F('expx', graph('The graph of e to the x', (-3, 2.2, -.6, 6), [(exp, 'f', -3, 2)], [(0, 1, '(0, 1)', -9, -8), (1, E, '(1, e)', -9, -4)], tx=(-2, -1, 1), ha=[0]))
F('inv', graph('e to the x and ln x are reflections in y = x', (-2.6, 4.2, -2.6, 4.2), [(exp, 'f', -2.6, 1.45), (ln, 'g', .07, 4.2), (lambda x: x, 'm', -2.6, 4.2, 1)], [(0, 1, '(0, 1)', -9, -4), (1, 0, '(1, 0)', 6, 20)], [(1.5, 3.7, 'y = eˣ', 'f'), (2.4, .45, 'y = ln x', 'g'), (2.9, 2.45, 'y = x', 'm')], H=316))
F('hid', graph('e to the x meets y = 2 once and never meets y = minus one half', (-3, 2, -1.2, 4), [(exp, 'f', -3, 1.4), (lambda x: 2, 'h', -3, 2, 1), (lambda x: -.5, 'x', -3, 2, 1)], [(ln(2), 2, 'x = ln 2', 9, 20)], [(-2.9, 2.2, 'y = 2: one solution', 'h'), (-2.9, -1, 'y = −½: no solution', 'x')], H=230))
F('dom', graph('The graph of ln(x - 3) exists only for x greater than 3', (-.5, 8, -3, 2.4), [(lambda x: ln(x-3), 'f', 3.04, 8)], [(4, 0, '(4, 0)', 4, 20)], [(4.7, 1.95, 'y = ln(x − 3)', 'f'), (.25, -1.4, 'no graph', 'm'), (1.35, 1.9, 'x = 3', 'x')], va=[3], shade=[(lambda x: 2.4, lambda x: -3, -.5, 3, 'x')], H=220))
F('dec', graph('0.8 to the n falls below 0.1 between n = 10 and n = 11', (0, 15, 0, 1.05), [(lambda x: .8**x, 'm', 0, 15, 1), (lambda x: .1, 'x', 0, 15, 1)], [(k, .8**k, '', 0, 0, 'h' if k > 10 else 'f') for k in range(15)], [(3.2, .75, '0.8ⁿ', 'f'), (1, .13, '0.1', 'x'), (9.7, .24, 'n = 11', 'h')], tx=(5, 10), H=220, names=('n', '')))
F('slope', graph('A line that goes up 2 when x goes up 1 has slope 2', (-1, 4, -1, 6), [(lambda x: 2*x-1, 'f', -.1, 3.5)], [(1, 1, '', 0, 0), (2, 3, '', 0, 0)], [(1.35, .5, '1', 'g'), (2.12, 2.1, '2', 'g')], segs=[(1, 1, 2, 1, 'g'), (2, 1, 2, 3, 'g')], tx=(1, 2, 3), ty=(1, 3), H=230))
F('secant', graph('Lines through two points of a curve approach the tangent', (-.6, 3.2, -1.4, 7), [(lambda x: x*x, 'f', -.6, 2.6), (lambda x: 3*x-2, 'm', .2, 2.9, 1), (lambda x: 2*x-1, 'g', -.2, 3.2)], [(1, 1, '', 0, 0), (2, 4, '', 0, 0, 'm')], [(2.35, 3.2, 'tangent,', 'g'), (2.35, 2.45, 'slope 2', 'g'), (.12, 4.4, 'line through', 'm'), (.12, 3.65, 'two points', 'm')], tx=(1, 2), H=270))
F('eslope', graph('On e to the x the slope equals the height', (-1.6, 1.9, -.4, 5), [(exp, 'f', -1.6, 1.6), (lambda x: x+1, 'g', -1.3, .9), (lambda x: E*x, 'g', .15, 1.75)], [(0, 1, 'height 1, slope 1', -9, -8), (1, E, 'height e, slope e', -12, -4)], H=270))
F('norm', graph('Tangent and normal at the point (1, 1) of x squared', (-1.2, 3.2, -.8, 3.3), [(lambda x: x*x, 'f', -1.2, 1.8), (lambda x: 2*x-1, 'g', .15, 2.1), (lambda x: 1.5-x/2, 'h', -1.2, 3.2)], [(1, 1, '(1, 1)', -12, 6)], [(1.95, 2.55, 'tangent', 'g'), (2.05, .75, 'normal', 'h')], H=316))
F('grow', graph('e to the x overtakes x squared and ln x stays lowest', (0, 6, -3, 42), [(exp, 'f', 0, 3.75), (lambda x: x*x, 'g', 0, 6), (lambda x: ln(x), 'h', .1, 6)], [], [(2.35, 38, 'eˣ', 'f'), (5, 31, 'x²', 'g'), (4.6, 4, 'ln x', 'h')], tx=(2, 4), H=240))
F('half', graph('Half of the amount is left after every 3 units of time', (0, 11, 0, 108), [(lambda x: 100*2**(-x/3), 'f', 0, 11)], [(0, 100, '100', 10, 2), (3, 50, '50', 9, -4), (6, 25, '25', 7, -8), (9, 12.5, '12.5', 3, -10)], [], segs=[(3, 0, 3, 50, 'm', 1), (6, 0, 6, 25, 'm', 1), (9, 0, 9, 12.5, 'm', 1)], tx=(3, 6, 9), H=230, names=('t', '')))
F('euler', graph('Two Euler steps stay below e to the x', (-.1, 1.15, .6, 3), [(exp, 'f', -.1, 1.09)], [(0, 1, '(0, 1)', 10, 16), (.5, 1.5, '(0.5, 1.5)', 9, 14, 'g'), (1, 2.25, '2.25', -4, 24, 'g')], [(.6, 2.6, 'exact curve', 'f')], segs=[(0, 1, .5, 1.5, 'g'), (.5, 1.5, 1, 2.25, 'g')], tx=(.5, 1), H=250))
# real functions
F('asy', graph('A curve with asymptotes x = 1 and y = 2', (-5, 7, -5, 9), [(lambda x: 2+3/(x-1), 'f', -5, .57), (lambda x: 2+3/(x-1), 'f', 1.42, 7)], [], [(1.2, -4.2, 'x = 1', 'x'), (-4.9, 2.5, 'y = 2', 'x')], va=[1], ha=[2], H=260))
F('obl', graph('A curve that approaches the line y = x + 1', (-5, 6, -6, 8), [(lambda x: x+1+1/(x-1), 'f', -5, .87), (lambda x: x+1+1/(x-1), 'f', 1.13, 6), (lambda x: x+1, 'x', -5, 6, 1)], [(0, 0, 'max', -10, -10), (2, 4, 'min', 6, 20)], [(1.15, -5.3, 'x = 1', 'x'), (-4.9, .5, 'y = x + 1', 'x')], va=[1], H=280))
F('hole', graph('(e to the x minus 1) over x approaches 1 at x = 0', (-3, 2.2, -.4, 3.2), [(lambda x: (exp(x)-1)/x if x else 1, 'f', -3, 2)], [(0, 1, 'height → 1', 10, 20, 'f', 1)], tx=(-2, -1, 1), H=220))
F('cubic', graph('A cubic with a maximum at (0, 2) and a minimum at (2, -2)', (-1.4, 3.4, -3.6, 3.6), [(cub, 'f', -1.4, 3.4)], [(0, 2, 'max (0, 2)', 9, -8), (2, -2, 'min (2, −2)', 0, 24)], [(-1.36, .3, 'up', 'h'), (1.12, .35, 'down', 'x'), (2.86, .3, 'up', 'h')], segs=[(-.6, 2, .6, 2, 'g'), (1.4, -2, 2.6, -2, 'g')], H=270))
F('flat', graph('x cubed has slope 0 at the origin but no maximum or minimum', (-1.7, 1.7, -2.4, 2.4), [(lambda x: x**3, 'f', -1.4, 1.4)], [(0, 0, 'slope 0', 8, 22)], [(.5, 1.9, 'y = x³', 'f')], segs=[(-.55, 0, .55, 0, 'g')], H=210))
_t = lambda f, d, a, w: (a-w, f(a)-d(a)*w, a+w, f(a)+d(a)*w, 'g')
F('up', graph('Concave up: tangents with slopes -2, 0 and 2 lie below the curve', (-2.1, 2.1, -1.1, 4), [(lambda x: x*x, 'f', -2, 2)], [(a, a*a, '', 0, 0, 'g') for a in (-1, 0, 1)], [(-2, .3, 'slope −2', 'g'), (-.45, -.75, 'slope 0', 'g'), (1.12, .3, 'slope 2', 'g')], segs=[_t(lambda x: x*x, lambda x: 2*x, a, w) for a, w in ((-1, .55), (0, .8), (1, .55))], H=230))
F('down', graph('Concave down: tangents with slopes 2, 0 and -2 lie above the curve', (-2.1, 2.1, -3.6, 1.5), [(lambda x: -x*x, 'f', -2, 2)], [(a, -a*a, '', 0, 0, 'g') for a in (-1, 0, 1)], [(-2.05, -.4, 'slope 2', 'g'), (-.45, .4, 'slope 0', 'g'), (1.02, -.4, 'slope −2', 'g')], segs=[_t(lambda x: -x*x, lambda x: -2*x, a, w) for a, w in ((-1, .55), (0, .8), (1, .55))], H=230))
F('poi', graph('Concave down left of x = 1, concave up right of it', (-1.4, 3.4, -3.6, 3.6), [(cub, 'f', -1.4, 1), (cub, 'h', 1, 3.4), (lambda x: 3-3*x, 'g', .15, 1.9)], [(1, 0, '(1, 0)', 9, -9)], [(.22, 3.25, 'concave down', 'f'), (1.75, -3.35, 'concave up', 'h'), (-.55, -2.4, 'tangent,', 'g'), (-.55, -3, 'slope −3', 'g')], H=290))
F('x4', graph('x to the fourth is concave up on both sides of 0', (-1.6, 1.6, -.4, 3), [(lambda x: x**4, 'f', -1.4, 1.4)], [(0, 0, '', 0, 0)], [(-.62, 1.5, 'f″(0) = 0, but', 'k'), (-.62, 1.15, 'no inflection', 'k'), (-1, 2.7, 'y = x⁴', 'f')], H=210))
xe = lambda x: x*exp(2-x)
F('study', graph('x e to the 2 - x with maximum (1, e) and point of inflection (2, 2)', (-.7, 6, -2.4, 3.4), [(xe, 'f', -.7, 6)], [(1, E, 'max (1, e)', 6, -9), (2, 2, 'inflection (2, 2)', 8, -4)], [(3.4, -.55, 'y → 0', 'x')], ha=[0], H=250))
F('fam', graph('Curves x + a ln x for a = 1, 2 and -1 all pass through (1, 1)', (-.4, 4, -2.4, 6), [(lambda x: x+ln(x), 'f', .04, 4), (lambda x: x+2*ln(x), 'g', .04, 4), (lambda x: x-ln(x), 'h', .01, 4)], [(1, 1, '(1, 1)', 10, 18)], [(2.25, 5.2, 'a = 2', 'g'), (3.2, 3.5, 'a = 1', 'f'), (2.9, 1.2, 'a = −1', 'h')], H=250))
F('invf', graph('f and its inverse are reflections in y = x', (-3.4, 5, -3.4, 5), [(lambda x: 2*x+1, 'f', -2.2, 2), (lambda x: (x-1)/2, 'g', -3.4, 5), (lambda x: x, 'm', -3.4, 5, 1)], [(1, 3, '(1, 3)', -9, 0, 'f'), (3, 1, '(3, 1)', 4, 22, 'g')], [(2.05, 4.5, 'f', 'f'), (4.3, 2.2, 'f⁻¹', 'g'), (3.6, 4.55, 'y = x', 'm')], H=316))
F('mod', graph('The modulus of 2x - 3 with the line y = 1', (-1, 4, -3.4, 4.4), [(lambda x: 2*x-3, 'm', -.2, 1.5, 1), (lambda x: abs(2*x-3), 'f', -.7, 3.7), (lambda x: 1, 'g', -1, 4)], [(1, 1, '', 0, 0), (2, 1, '', 0, 0)], [(2.1, 3.9, 'y = |2x − 3|', 'f'), (3.35, 1.25, 'y = 1', 'g'), (.7, -2.7, 'y = 2x − 3', 'm')], tx=(1, 2), H=250))
F('piece', graph('Left: a gap. Middle: a corner. Right: smooth', (0, 12, 0, 6), [(lambda x: 1+x*.5, 'f', .3, 2), (lambda x: 3.6+(x-2)*.5, 'f', 2, 3.6), (lambda x: 1+(x-4.4)*1.4, 'f', 4.5, 6), (lambda x: 3.24-(x-6)*.9, 'f', 6, 7.8), (lambda x: 1+(x-8.5)**2*.45, 'f', 8.5, 10), (lambda x: 2.0125+(x-10)*1.35, 'f', 10, 11.6)], [(2, 2, '', 0, 0, 'f'), (2, 3.6, '', 0, 0, 'f', 1), (6, 3.24, '', 0, 0, 'f'), (10, 2.0125, '', 0, 0, 'f')], [(1.2, 5.3, 'gap', 'x'), (5, 5.3, 'corner', 'x'), (8.7, 5.3, 'smooth', 'h')], H=190, names=('', '')))
F('match', graph('Two decreasing curves with different asymptotes', (-2, 5, -2, 5), [(lambda x: 1+exp(1-x), 'f', -.4, 5), (lambda x: -ln(x+1), 'g', -.995, 5)], [(0, 0, '', 0, 0, 'g')], [(1.5, 2.3, '1 + e¹⁻ˣ', 'f'), (2.2, -.6, '−ln(x + 1)', 'g'), (3.7, .3, 'y = 1', 'x')], segs=[(-2, 1, 5, 1, 'x', 1), (-1, -2, -1, 5, 'x', 1)], H=260))
# integration
F('prim', graph('Three primitives of 2x with the same slope at x = 1', (-2.2, 2.6, -1.6, 6), [(lambda x, c=c: x*x+c, k, -2.2, 2.6) for c, k in ((-1, 'h'), (0, 'f'), (2, 'g'))], [], [(-1.5, 5, 'x² + 2', 'g'), (.3, .9, 'x²', 'f'), (1.75, .9, 'x² − 1', 'h')], segs=[(.5, c+1-1, 1.5, c+1+1, 'k') for c in (-1, 0, 2)], H=270))
F('areaint', graph('The area under x squared from 1 to 3', (-.4, 3.6, -1, 10), [(lambda x: x*x, 'f', -.4, 3.15)], [], [(2.12, 2, 'area', 'k'), (1.35, 7, 'y = x²', 'f')], shade=[(lambda x: x*x, z, 1, 3, 'f')], tx=(1, 3), H=240))
_p = lambda x: x*(x-3)
F('below', graph('The curve is below the axis from 0 to 3', (-.8, 4.6, -3.2, 5), [(_p, 'f', -.8, 4.5)], [], [(.85, -1, 'integral', 'x'), (.95, -1.7, '−4.5', 'x'), (3.15, 2.2, '+', 'h')], shade=[(z, _p, 0, 3, 'x'), (_p, z, 3, 4, 'h')], tx=((3, '3'), (4, '4')), H=250))
F('between', graph('The region between 4 - x squared and x + 2', (-3, 2.7, -1.6, 5), [(lambda x: 4-x*x, 'f', -2.35, 2.35), (lambda x: x+2, 'g', -3, 2.6)], [(-2, 0, '(−2, 0)', 6, 21), (1, 3, '(1, 3)', 10, 6)], [(.55, 4.4, 'top: 4 − x²', 'f'), (-2.95, 1.5, 'bottom:', 'g'), (-2.95, .8, 'x + 2', 'g')], shade=[(lambda x: 4-x*x, lambda x: x+2, -2, 1, 'f')], H=270))
F('imp', graph('The area under 1 over x squared from 1 to infinity is 1', (-.2, 6.5, -.25, 1.9), [(lambda x: 1/x/x, 'f', .7, 6.5)], [], [(1.6, .95, 'y = 1/x²', 'f'), (2.4, .5, 'total area 1', 'k')], shade=[(lambda x: 1/x/x, z, 1, 6.5, 'f')], tx=(1, 3, 5), H=210))
F('split', graph('A piece of a curve split into thin rectangles', (0, 4, 0, 4.2), [(lambda x: 1+x*x/6, 'f', 0, 4)], [], [(1.1, 3.4, 'narrower strips give', 'k'), (1.1, 2.95, 'a better value', 'k')], shade=[(lambda x, k=k: 1+(.4+k*.3)**2/6, z, .4+k*.3+.02, .7+k*.3-.02, 'f') for k in range(10)], tx=((.4, 'a'), (3.4, 'b')), H=220))
# geometry
F('vec', svg(line(60, 190, 300, 190, 'm', 1.5)+line(60, 190, 60, 20, 'm', 1.5)+line(60, 190, 20, 222, 'm', 1.5)+text(302, 208, 'y', 'm', 'end')+text(70, 28, 'z', 'm')+text(30, 232, 'x', 'm')+dot(110, 160)+text(102, 184, 'A', 'k', 'middle')+dot(245, 65)+text(256, 60, 'B')+arrow(110, 160, 243, 67)+text(150, 95, 'AB = B − A', 'f', 'end'), 340, 240, 'The arrow from A to B is the vector AB'))
def ang(cx, u, v, lab, sub, c): return arrow(cx, 100, cx+u[0], 100+u[1], 'f')+arrow(cx, 100, cx+v[0], 100+v[1], 'g')+text(cx+12, 140, lab, c, 'middle')+text(cx+12, 162, sub, 'm', 'middle')
F('dot', svg(ang(40, (72, 0), (50, -52), 'u · v &gt; 0', 'acute', 'k')+ang(150, (72, 0), (0, -72), 'u · v = 0', '90°', 'h')+line(162, 100, 162, 88, 'm', 1.5)+line(150, 88, 162, 88, 'm', 1.5)+ang(272, (60, 0), (-44, -54), 'u · v &lt; 0', 'obtuse', 'k'), 340, 172, 'The sign of the dot product shows whether the angle is acute, right or obtuse'))
F('cross', svg(f'<path d="M60 170L200 200L290 150L150 120Z" style="fill:{C["f"]};fill-opacity:.2"/>'+arrow(60, 170, 200, 200)+arrow(60, 170, 150, 120, 'g')+arrow(60, 170, 60, 30, 'h')+text(128, 212, 'u', 'f')+text(98, 134, 'v', 'g')+text(72, 42, 'u × v', 'h')+text(172, 166, 'area |u × v|')+line(60, 156, 73, 159, 'm', 1.5)+line(73, 159, 73, 173, 'm', 1.5), 340, 225, 'u cross v is perpendicular to u and v; its length is the area of the parallelogram'))
def box():
    o, a, b, c = (60, 180), (150, 25), (60, -45), (35, -105); P = lambda i, j, k: (o[0]+i*a[0]+j*b[0]+k*c[0], o[1]+i*a[1]+j*b[1]+k*c[1])
    L = lambda p, q, *r: line(*P(*p), *P(*q), *r)
    hid = L((0, 1, 0), (1, 1, 0), 'm', 1.5, 1)+L((0, 1, 0), (0, 1, 1), 'm', 1.5, 1)
    vis = ''.join(L(p, q, 'm', 1.8) for p, q in (((1, 0, 0), (1, 1, 0)), ((1, 0, 0), (1, 0, 1)), ((0, 0, 1), (1, 0, 1)), ((0, 0, 1), (0, 1, 1)), ((1, 0, 1), (1, 1, 1)), ((0, 1, 1), (1, 1, 1)), ((1, 1, 0), (1, 1, 1))))
    T = [P(0, 0, 0), P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)]
    face = f'<path d="M{"L".join(f"{n(x)} {n(y)}" for x, y in (T[0], T[1], T[3]))}Z" style="fill:{C["f"]};fill-opacity:.25"/>'
    return svg(face+hid+vis+''.join(line(*T[i], *T[j], 'f', 2) for i, j in ((1, 3), (1, 2), (2, 3)))+''.join(arrow(*T[0], *t, 'g') for t in T[1:])+text(140, 215, 'a', 'g')+text(84, 172, 'b', 'g')+text(60, 115, 'c', 'g'), 340, 225, 'A parallelepiped built on a, b and c, with the tetrahedron inside it')
F('box', box())
F('line3', svg(line(20, 190, 320, 40, 'f', 3)+dot(80, 160)+text(80, 186, 'A (λ = 0)')+arrow(80, 160, 140, 130, 'g', 4)+text(104, 128, 'd', 'g', 'end')+dot(200, 100)+text(206, 124, 'λ = 2')+dot(260, 70)+text(266, 94, 'λ = 3'), 340, 210, 'Points of a line for different values of lambda'))
F('skew', svg(''.join(text(x, 24, s, 'k', 'middle') for x, s in ((56, 'parallel'), (170, 'meet'), (284, 'skew')))+line(14, 110, 88, 50, 'f', 3)+line(26, 132, 100, 72, 'g', 3)+line(128, 130, 212, 50, 'f', 3)+line(130, 62, 210, 120, 'g', 3)+dot(170, 91)+line(242, 128, 326, 52, 'f', 3)+line(244, 58, 276, 88, 'g', 3)+line(292, 103, 322, 131, 'g', 3)+text(276, 158, 'no common point', 'm', 'middle', 'tk'), 340, 168, 'Three positions of two lines in space'))
_pl = lambda y=170: f'<path d="M20 {y}L110 {y-60}L320 {y-60}L230 {y}Z" style="fill:{C["f"]};fill-opacity:.2;stroke:{C["f"]};stroke-width:2"/>'
F('plane', svg(_pl()+arrow(165, 142, 165, 25, 'g', 4)+text(176, 40, 'normal n', 'g')+line(165, 130, 178, 130, 'm', 1.5)+line(178, 130, 178, 142, 'm', 1.5)+arrow(165, 142, 235, 142, 'f')+arrow(165, 142, 120, 160, 'f'), 340, 185, 'The normal is perpendicular to every direction in the plane'))
F('lp', svg(line(250, 20, 180, 140, 'g', 3)+_pl()+line(180, 140, 160, 174, 'g', 2, 1)+dot(180, 140)+text(192, 136, 'one point')+text(264, 34, 'L', 'g'), 340, 185, 'A line that crosses a plane at one point'))
F('lpang', svg(_pl(190)+arrow(150, 160, 150, 25, 'h', 3)+arrow(150, 160, 262, 62, 'g', 4)+line(150, 160, 262, 160, 'k', 2, 1)+text(160, 36, 'n', 'h')+text(270, 62, 'd', 'g')+text(190, 153, 'θ')+text(158, 108, '90° − θ', 'm'), 340, 205, 'Theta is the angle between the line and the plane, 90 minus the angle with the normal'))
F('foot', svg(line(20, 170, 320, 110, 'f', 3)+dot(150, 30)+text(160, 34, 'P')+line(150, 30, 173, 139, 'g', 3)+dot(173, 139)+text(178, 164, 'N')+text(172, 88, 'shortest distance', 'g')+line(162, 141, 160, 130, 'm', 1.5)+line(160, 130, 171, 128, 'm', 1.5), 340, 185, 'The shortest distance from P to a line is measured at a right angle'))
F('circ', graph('A circle with centre (2, 1) and radius 3', (-2.2, 6.2, -2.7, 4.7), [(lambda x: 1+sqrt(9-(x-2)**2), 'f', -1, 5), (lambda x: 1-sqrt(9-(x-2)**2), 'f', -1, 5)], [(2, 1, 'C(2, 1)', 0, 26)], [(3.1, 1.25, 'r = 3', 'g')], segs=[(2, 1, 5, 1, 'g')], H=282))
# sequences
F('ap', graph('Terms 3, 7, 11, 15, 19 on a straight line', (0, 6, 0, 22), [(lambda x: 4*x-1, 'm', .5, 5.5, 1)], [(k, 4*k-1, str(4*k-1), -9, -5, 'f') for k in range(1, 6)], [(3.4, 5, '+ 4 each time', 'g')], tx=range(1, 6), H=220, names=('n', 'uₙ')))
F('gp', graph('Terms 3, 6, 12, 24, 48 on an exponential curve', (0, 6, 0, 52), [(lambda x: 1.5*2**x, 'm', .4, 5.05, 1)], [(k, 1.5*2**k, str(3*2**(k-1)), -9, -5, 'f') for k in range(1, 6)], [(.7, 40, '× 2 each time', 'g')], tx=range(1, 6), H=230, names=('n', 'uₙ')))
F('sums', graph('Partial sums of 1/2 + 1/4 + 1/8 approach 1', (0, 8, 0, 1.2), [(lambda x: 1, 'x', 0, 8, 1)], [(k, 1-.5**k, {1: '½', 2: '¾', 3: '⅞'}.get(k, ''), 9, 16, 'f') for k in range(1, 8)], [(.2, 1.06, 'S = 1', 'x')], tx=range(1, 8), H=220, names=('n', 'Sₙ')))
F('rest', graph('The sequence approaches 8 and the distance to 8 halves each time', (-.4, 7, 0, 9.4), [(lambda x: 8, 'x', -.4, 7, 1)], [(k, 8-6*.5**k, '', 0, 0, 'f') for k in range(7)], [(.2, 8.5, 'ℓ = 8', 'x'), (.12, 4.6, '−6', 'g'), (1.12, 6.2, '−3', 'g')], segs=[(k, 8-6*.5**k, k, 8, 'g') for k in range(7)], tx=range(1, 7), H=240, names=('n', 'uₙ')))
# probability
_v = lambda fill='': f'<rect x="8" y="8" width="324" height="184" rx="10" style="fill:none;stroke:{C["m"]};stroke-width:2"/>{fill}<circle cx="130" cy="100" r="70" style="fill:none;stroke:{C["f"]};stroke-width:3"/><circle cx="210" cy="100" r="70" style="fill:none;stroke:{C["g"]};stroke-width:3"/>'+text(70, 40, 'A', 'f', 'middle')+text(270, 40, 'B', 'g', 'middle')
_lens = f'<path d="M170 42.6A70 70 0 0 1 170 157.4A70 70 0 0 1 170 42.6Z" style="fill:{C["h"]};fill-opacity:.35"/>'
F('venn', svg(_v(_lens)+text(98, 106, 'only A', 'k', 'middle')+text(170, 106, 'both', 'k', 'middle')+text(242, 106, 'only B', 'k', 'middle')+text(22, 182, 'neither', 'm'), 340, 200, 'Venn diagram of A and B with four regions'))
F('given', svg(f'<circle cx="230" cy="100" r="80" style="fill:{C["g"]};fill-opacity:.2;stroke:{C["g"]};stroke-width:3"/><circle cx="110" cy="100" r="80" style="fill:none;stroke:{C["m"]};stroke-width:2;stroke-dasharray:6 5"/>'+f'<path d="M170 47.1A80 80 0 0 1 170 152.9A80 80 0 0 1 170 47.1Z" style="fill:{C["h"]};fill-opacity:.45"/>'+text(100, 14, 'tennis', 'm', 'middle')+text(250, 14, 'football: 12', 'g', 'middle')+text(170, 107, '3', 'k', 'middle')+text(250, 107, '9', 'k', 'middle'), 340, 190, 'Only the 12 football players count; 3 of them play tennis'))
def tree(l, label, ends=True):
    a, a1, b, b1, b2, b3, pa, pa1, p1, p2, p3, p4, e1, e2, e3, e4 = l
    return svg(line(14, 120, 100, 65, 'f', 2.5)+line(14, 120, 100, 175, 'f', 2.5)+''.join(line(130, y, 210, yy, 'g', 2.5) for y, yy in ((60, 32), (60, 88), (180, 152), (180, 208)))
        +text(114, 66, a, 'k', 'middle')+text(114, 186, a1, 'k', 'middle')+text(50, 80, pa, 'f', 'end')+text(50, 176, pa1, 'f', 'end')
        +''.join(text(222, y, s, 'k') for y, s in ((37, b), (93, b1), (157, b2), (213, b3)))+''.join(text(166, y, s, 'g', 'middle') for y, s in ((36, p1), (98, p2), (156, p3), (218, p4)))
        +''.join(text(336, y, s, 'k', 'end') for y, s in ((37, e1), (93, e2), (157, e3), (213, e4))), 340, 230, label)
F('tree', tree(('R', 'B', 'R', 'B', 'R', 'B', '5/8', '3/8', '4/7', '3/7', '5/7', '2/7', '20/56', '15/56', '15/56', '6/56'), 'Tree for two draws without replacement from 5 red and 3 blue'))
F('bayes', tree(('W', 'W′', 'R', 'R′', 'R', 'R′', '0.05', '0.95', '0.9', '0.1', '0.1', '0.9', '0.045', '0.005', '0.095', '0.855'), 'Tree with first branches 0.05 and 0.95'))
def bars(ps, label, mark=(), xs=None, H=200):
    m = max(ps); w = 316/len(ps); o = line(6, H-28, 334, H-28, 'm', 1.5)
    for i, p in enumerate(ps): h = p/m*(H-62); c = 'g' if i in mark else 'f'; o += f'<rect x="{n(12+i*w+w*.12)}" y="{n(H-28-h)}" width="{n(w*.76)}" height="{n(h)}" style="fill:{C[c]}"/>'+text(12+i*w+w/2, H-8, xs[i] if xs else i, 'm', 'middle', 'tk')+(text(12+i*w+w/2, H-34-h, f'{p:g}', 'k', 'middle', 'tk') if len(ps) < 7 else '')
    return svg(o, 340, H, label)
B = lambda N, p: [math.comb(N, k)*p**k*(1-p)**(N-k) for k in range(N+1)]
F('drv', bars([.1, .2, .4, .3], 'Bar chart of a probability distribution'))
F('b10', bars(B(10, .3), 'The distribution B(10, 0.3), highest at 3', (3,)))
F('b10ge', bars(B(10, .3), 'B(10, 0.3) with the values 5 to 10 marked', range(5, 11)))
F('b40', bars(B(40, .9)[29:], 'B(40, 0.9), highest at 36 to 37', (7,), range(29, 41)))
F('atl', graph('The probability of at least one success rises towards 1', (0, 31, 0, 1.12), [(lambda x: .95, 'x', 0, 31, 1)], [(k, 1-.9**k, '', 0, 0, 'h' if k > 28 else 'f') for k in range(1, 31)], [(1, .99, '0.95', 'x'), (8.5, .4, 'p = 0.1: n = 29 is the', 'k'), (8.5, .3, 'first n above 0.95', 'k')], tx=(10, 20, 30), H=220, names=('n', '')))
# statistics
_s = [(.4, .5), (.9, .8), (1.3, 1.5), (1.8, 1.6), (2.2, 2.4), (2.7, 2.5), (3.2, 3.3)]
def scat(cx, pts, r, s): return ''.join(dot(cx+x*25-46, 120-y*25, 'f', 4) for x, y in pts)+line(cx-50, 125, cx+48, 125, 'm', 1.5)+line(cx-50, 125, cx-50, 25, 'm', 1.5)+text(cx, 150, r, 'k', 'middle')+text(cx, 172, s, 'm', 'middle', 'tk')
F('scat', svg(scat(58, _s, 'r ≈ 0.98', 'positive')+scat(172, [(x, 3.7-y) for x, y in _s], 'r ≈ −0.98', 'negative')+scat(286, [(.4, 2.4), (.8, .9), (1.4, 3.2), (1.8, 1.4), (2.2, 2.9), (2.8, .7), (3.3, 2.2)], 'r ≈ −0.09', 'none'), 340, 180, 'Three scatter diagrams: positive, negative and no correlation'))
_d = [(1, 42), (2, 50), (3, 55), (4, 61), (5, 70), (6, 72)]; _a = lambda x: 6.171*x+36.733
F('reg', graph('Regression line through the mean point, with vertical distances', (0, 7, 30, 84), [(_a, 'f', .4, 6.8)], [(x, y, '', 0, 0) for x, y in _d]+[(3.5, 58.33, 'mean point', 10, 20, 'g')], [], segs=[(x, y, x, _a(x), 'x') for x, y in _d], tx=range(1, 7), H=250))
F('curved', graph('Data that follow an exponential curve', (0, 7, 0, 32), [(lambda x: 2*exp(.42*x), 'f', 0, 6.6)], [(x, 2*exp(.42*x)*k, '', 0, 0) for x, k in ((0, 1.05), (1, .95), (2, 1.05), (3, .94), (4, 1.04), (5, .97), (6, 1.02))], [(1.3, 24, 'y = aeᵇˣ', 'f')], tx=range(1, 7), H=230))
F('strait', graph('The same data with ln y on the vertical axis lie on a line', (0, 7, 0, 3.6), [(lambda x: ln(2)+.42*x, 'g', 0, 6.6)], [(x, ln(2)+.42*x+ln(k), '', 0, 0) for x, k in ((0, 1.05), (1, .95), (2, 1.05), (3, .94), (4, 1.04), (5, .97), (6, 1.02))], [(.8, 2.8, 'ln y = ln a + bx', 'g')], tx=range(1, 7), H=210, names=('x', 'ln y')))
