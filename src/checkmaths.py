# Checks the answers printed in exam.txt, and the worked examples in lessons.txt, independently. Run: python3 checkmaths.py
import sympy as sp, math
from sympy import Rational as R, ln, exp, E, sqrt, Matrix as M
x, a, t = sp.symbols('x a t', real=True); n = 0
def ok(c, m):
    global n; n += 1
    assert c, m
z = lambda e: sp.simplify(e) == 0
near = lambda v, w, d=.006: abs(float(v) - w) <= d * abs(w)
ok(5 + 3*4 == 17 and 5 + 10*4 == 45 and sum(5 + 4*i for i in range(20)) == 860, 'seq1')
ok(R(6, 3) == R(12, 6), 'seq2')
u = R(3)
for i in range(8): ok(u == 12 - 9*R(2, 3)**i, 'seq3'); u = R(2, 3)*u + 4
ok(round(2000*1.035**6, 2) == 2458.51 and 2000*1.035**11 < 3000 < 2000*1.035**12, 'seq4')
ok(all(z(exp(2*v) - 6*exp(v) + 8) for v in (ln(2), ln(4))), 'exp1'); ok((3+3)*(3-1) == 12, 'exp2')
T = lambda t: 20 + 65*math.exp(-.08*t); ok(near(T(10), 49.2, .002) and near(T(18.33), 35, .002), 'exp3')
f = x*ln(x); ok(z(f.diff(x).subs(x, E) - 2) and z(f.subs(x, E) - E), 'exp4')
f = (3*x-1)/(x+2); ok(sp.limit(f, x, sp.oo) == 3 and sp.limit(f, x, -2, '+') == -sp.oo and sp.limit(f, x, -2, '-') == sp.oo, 'rf1')
f = (x+2)*exp(-x); ok(sp.limit(f, x, -sp.oo) == -sp.oo and sp.limit(f, x, sp.oo) == 0 and z(f.diff(x) + (x+1)*exp(-x)) and f.subs(x, -1) == E and z(f.diff(x, 2) - x*exp(-x)) and f.subs(x, 0) == 2, 'rf2')
f = x**2 - a*ln(x); ok(f.subs(x, 1) == 1 and sp.solve(f.diff(x).subs(x, 2), a) == [8], 'rf3')
f = (2*x+1)/(x-3); g = (3*x+1)/(x-2); ok(z(f.subs(x, g) - x), 'rf4')
f = 3*x**2-4*x+1; ok(sp.integrate(f, (x, 0, 2)) == 2 and (x**3-2*x**2+x+4).subs(x, 1) == 4, 'int1')
ok(sp.integrate(x+2-x**2, (x, -1, 2)) == R(9, 2) and R(10, 3) + R(7, 6) == R(9, 2), 'int2'); ok(sp.integrate(x*exp(x), (x, 0, 1)) == 1, 'int3')
ok(z(-2/(x+1) + 3/(x-2) - (x+7)/((x+1)*(x-2))) and near(sp.Integral((x+7)/((x+1)*(x-2)), (x, 3, 4)).evalf(), float(7*ln(2) - 2*ln(5)), 1e-9), 'int4')
c = M([2, 1, 0]).cross(M([1, 2, 3])); ok(c == M([3, -6, 3]) and z(c.norm()/2 - 3*sqrt(6)/2) and all(p-2*q+r == 3 for p, q, r in ((1, 0, 2), (3, 1, 2), (2, 2, 5))), 'geo1')
ok(5 + 0 + 5 == 10 and near(math.degrees(math.asin(3/math.sqrt(84))), 19.1, .003), 'geo2'); ok(near(math.degrees(math.acos(1/math.sqrt(12))), 73.2, .003), 'geo3')
c = M([0, 3, 1]).cross(M([1, 0, 4])); ok(c == M([12, 1, -3]) and M([2, 1, 0]).dot(c) == 25, 'geo4')
ok(R(6, 10)*R(5, 9) == R(1, 3) and 2*R(4, 10)*R(6, 9) == R(8, 15) and R(12, 45) == R(4, 15), 'cp')
B = lambda n, p, k: math.comb(n, k)*p**k*(1-p)**(n-k)
ok(near(B(15, .25, 4), .225, .003) and near(1-sum(B(15, .25, k) for k in range(6)), .148, .004) and near(math.sqrt(2.8125), 1.68, .002), 'bin1')
ok(near(1-.92**10, .566, .001) and 1-.92**27 < .9 <= 1-.92**28, 'bin2'); ok(abs(.3+.8+2.5-1.44-2.16) < 1e-9, 'bin3')
ok(6*R(25, 1296) == R(25, 216) and 1-R(5, 6)**4 == R(671, 1296), 'bin4')
X, Y = [1, 2, 3, 4, 5, 6], [42, 50, 55, 61, 70, 72]; mx, my = 3.5, sum(Y)/6
sxy = sum((p-mx)*(q-my) for p, q in zip(X, Y)); sxx = sum((p-mx)**2 for p in X); syy = sum((q-my)**2 for q in Y); s = sxy/sxx
print('biv1', sxy/math.sqrt(sxx*syy), s, my-s*mx, s*4.5+my-s*mx, s*12+my-s*mx)
ok(near(sxy/math.sqrt(sxx*syy), .992, .0006) and near(s, 6.17, .001) and near(my-s*mx, 36.7, .002) and near(s*4.5+my-s*mx, 64.5, .001) and s*12+my-s*mx > 100, 'biv1')
ok(near(math.exp(1.5), 4.48, .001) and near(math.exp(3.5), 33.1, .001) and near(math.exp(.25), 1.284, .001), 'biv2'); ok(-18*15+640 == 370, 'biv4')
# ---------- the new exam questions
f = t*exp(-t/2); ok(z(f.diff(t) - exp(-t/2)*(1-t/2)) and sp.solve(f.diff(t)) == [2] and sp.solve(f.diff(t, 2)) == [4] and near(2/E, .736, .001) and near(ln(2)/.4, 1.73, .002), 'exp5')
f = 4*exp(x)/(3+exp(x)); ok(f.subs(x, 0) == 1 and z(f.subs(x, ln(3)) - 2) and sp.limit(f, x, sp.oo) == 4 and z(f.diff(x, 2) - 12*exp(x)*(3-exp(x))/(3+exp(x))**3) and near(sp.Integral(f, (x, 0, ln(3))).evalf(), float(4*ln(1.5)), 1e-9), 'rf5')
f = exp(x)*(x-4); g = exp(2*x)*(x-4); ok(z(f.subs(x, 5) - exp(5)) and sp.solve(f.diff(x)) == [3] and f.subs(x, 3) == -exp(3) and sp.solve(g.diff(x, 2)) == [3], 'rf6')
ok(sp.integrate(sqrt(2*x+3) - 1, (x, -1, 3)) == R(14, 3), 'int5')
V = lambda *v: M(v); BA, BC, BT = V(-4, 0, 0), V(0, 4, 0), V(-2, 2, 6); c = BC.cross(BT)
ok(c == V(24, 0, 8) and all(3*p[0]+p[2] == 12 for p in ((4, 0, 0), (4, 4, 0), (2, 2, 6))) and near(math.degrees(math.acos(BA.dot(BT)/(4*math.sqrt(44)))), 72.5, .001) and abs(BA.dot(c)) == 96, 'geo5')
ok(all(2*(1+l) - 3*(-1+2*l) + 4*(2+l) == 13 for l in (0, 1, 5)), 'geo6'); D = lambda t: math.hypot(10-4*t, 2+3*t); ok(near(D(1.36), 7.6, 1e-9) and D(1.36) < min(D(1.3), D(1.4)), 'geo7')
ok(abs(3 + 2*1.8/.4 - 12) < 1e-9, 'seq5'); m = 3.2/.88**5; ok(near(m, 6.06, .001) and m*.88**15 < 1 < m*.88**14 and near(math.log(1/m)/math.log(.88), 14.1, .002), 'seq6')
ok(near(.35*.24+.65*.16, .188, 1e-9) and near(.084/.188, .447, .001), 'cp5')
import statistics as st
X, Y = [0, 2, 4, 6, 8], [50, 64, 80, 102, 128]; s, i = st.linear_regression(X, Y); ok(near(s, 9.7, 1e-6) and near(i, 46, 1e-6) and near(st.correlation(X, Y), .991, .0006) and 50*1.125**15 < 300 < 50*1.125**16, 'biv5')
# ---------- the worked examples in the lessons
hit = lambda f, v: z(f.subs(x, v))
ok(hit(4*exp(3*x)-20, ln(5)/3), 'w exp1'); ok(R(36, 4) == 9, 'w exp2'); ok(hit(3*exp(2*x)-5*exp(x)-2, ln(2)), 'w exp3'); ok(4*2 == 8, 'w exp4'); ok(near(math.log(.5/2.4)/math.log(.85), 9.65, .001), 'w exp5')
f = 2*x**3-4/x+1; ok(f.diff(x).subs(x, 2) == 25, 'w exp9'); ok(z((3*ln(x**2+4)+exp(-2*x)).diff(x) - 6*x/(x**2+4) + 2*exp(-2*x)), 'w exp6')
f = 4*ln(x**2+1); ok(f.diff(x).subs(x, 1) == 4 and z(f.subs(x, 1) - 4*ln(2)), 'w exp10'); f = x*exp(3-x); ok(sp.limit(f, x, sp.oo) == 0 and sp.limit(f, x, -sp.oo) == -sp.oo, 'w exp7')
ok(near(math.log(2)/.2, 3.47, .002) and near(-2.4/math.e, -.883, .001), 'w exp8'); ok(abs(1.1+.1*1.2-1.22) < 1e-12, 'w exp11')
ok(sp.limit((6*x+1)/(2*x-5), x, sp.oo) == 3, 'w rf1'); ok(sp.limit(4*exp(x)/(3+exp(x)), x, sp.oo) == 4, 'w rf2'); ok(z(x+3+2/(x+1) - (x**2+4*x+5)/(x+1)), 'w rf10'); ok(z((5*exp(x)/(exp(x)+2)).diff(x) - 10*exp(x)/(exp(x)+2)**2), 'w rf3')
ok(sp.solve(f.diff(x)) == [1] and f.subs(x, 1) == exp(2) and sp.solve(f.diff(x, 2)) == [2] and f.subs(x, 2) == 2*E and z(f.diff(x, 2) - exp(3-x)*(x-2)), 'w rf4 rf5')
f = (x+1)*exp(-x); ok(sp.solve(f.diff(x)) == [0] and sp.solve(f.diff(x, 2)) == [1] and f.subs(x, 1) == 2/E, 'w rf9'); f = exp(x)*(x-3); ok(z(f.subs(x, 1)+2*E) and z(f.subs(x, 4)-exp(4)), 'w rf6')
ok(z(ln(2*((exp(x)+5)/2)-5) - x), 'w rf7'); f = exp(x)*(3-x); ok(f.subs(x, 0) == 3 and f.diff(x).subs(x, 0) == 2, 'w rf8')
ok(z((-(x+1)*exp(3-x)).diff(x) - x*exp(3-x)), 'w int1'); ok(sp.integrate(sqrt(2*x+1)-1, (x, 0, 4)) == R(14, 3), 'w int2'); I = lambda f, a, b: float(sp.Integral(f, (x, a, b)).evalf())
ok(near(I(6/(3*x+1), 0, 2), 2*math.log(7), 1e-9), 'w int3'); ok(near(I(3*exp(x)/(exp(x)+2), 0, ln(4)), 3*math.log(2), 1e-9), 'w int4'); ok(near(I(4-x-6/(x+1), 1, 2), 2.5-6*math.log(1.5), 1e-9) and near(2.5-6*math.log(1.5), .067, .01), 'w int5')
ok(z(1/(x+1)+3/(x-3)-4*x/((x+1)*(x-3))), 'w int6'); ok(near(I(x*exp(-x/2), 0, 4), 4-12*math.exp(-2), 1e-9) and near(4-12*math.exp(-2), 2.38, .002), 'w int7')
ok(V(6, -2, -3).norm() == 7, 'w geo1'); ok(near(math.degrees(math.acos(8/(4*math.sqrt(24)))), 65.9, .001), 'w geo2'); ok(V(1, 2, 0).cross(V(3, 1, -1)) == V(-2, 1, -5), 'w geo3')
k = sp.symbols('k'); ok(z(V(1, 2, 1).dot(V(k, 1, -1).cross(V(1, 2, 3))) - 2 + 4*k), 'w geo4'); ok(V(3, 1, 0)+2*V(-1, 2, 5) == V(1, 5, 10), 'w geo5')
l, m = R(5, 3), R(4, 3); ok(1+l == 4-m and 2+l == 1+2*m and 2*l == R(10, 3) and 3+m == R(13, 3), 'w geo6'); ok(V(2, 0, 0).cross(V(1, 2, 6)) == V(0, -12, 4), 'w geo7'); ok(2*R(5, 2)+4-9 == 0, 'w geo8'); ok(3/sqrt(4+4+1) == 1, 'w geo9'); ok(V(3, 6, 2).norm() == 7 and 1+2*7 == 15, 'w geo10')
ok(6*3-4 == 14 and 6*9-4 == 50 and 6*22-4 == 128, 'w seq1'); ok(sum(60+15*i for i in range(30)) == 8325, 'w seq2'); ok((3*sqrt(3))**2 == 3*((3*sqrt(3))**2-18), 'w seq3'); ok(1/(1-3*R(-1, 4)) == R(4, 7), 'w seq4')
u = R(3)
for i in range(6): ok(u == 20-17*R(3, 4)**i, 'w seq5'); u = R(3, 4)*u+5
ok(9-5*.6**12 < 8.99 < 9-5*.6**13 and near(math.log(.002)/math.log(.6), 12.2, .003) and 5*.7**17 > .01 > 5*.7**18, 'w seq6')
ok(14+9-4 == 19 and R(1, 10)/R(4, 10) == R(1, 4) and R(6, 10)*R(5, 9) == R(1, 3) and R(18, 32) == R(9, 16), 'w cp'); ok(near(.045/.14, .321, .002), 'w cp5')
ok(abs(6*.3+.2-2) < 1e-9, 'w bin1'); ok(near(B(6, .3, 2), .324, .002), 'w bin2'); ok(abs(20*.6*.4-4.8) < 1e-9, 'w bin3'); ok(near(sum(B(20, .85, k) for k in (18, 19, 20)), .405, .001), 'w bin4'); ok(1-.96**16 < .5 <= 1-.96**17 and near(math.log(.5)/math.log(.96), 16.98, .001) and 1-.9**28 < .95 <= 1-.9**29, 'w bin5')
ok(near(.88**2, .774, .001) and 1150*8+24300 == 33500 and 85*1.12**11 < 300 < 85*1.12**12 and near(math.log(300/85)/math.log(1.12), 11.13, .001), 'w biv')
print(n, 'checks passed')
