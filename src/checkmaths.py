# Checks the answers printed in exam.txt independently. Run: python3 checkmaths.py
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
print(n, 'checks passed')
