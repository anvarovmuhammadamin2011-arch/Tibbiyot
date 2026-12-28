# Мусиқа тўлиқ кодда синтез қилинади: бировнинг асари эмас. python reklama/music.py chiqish.wav
import json, sys, wave
from pathlib import Path
import numpy as np
D = Path(__file__).parent; CUT = json.loads((D / 'vaqt.js').read_text().split('=')[1].strip(' ;\n'))
SR, B, DUR = 44100, .6, CUT[-1]; BARS = round(DUR / 2.4)
n = int(SR * DUR); L, R = np.zeros(n + SR * 3), np.zeros(n + SR * 3); rng = np.random.default_rng(3)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(t, x, g=1., pan=0.):
    i = int(t * SR); x = x[:max(0, len(L) - i)]; L[i:i + len(x)] += x * g * (1 - pan) ** .5; R[i:i + len(x)] += x * g * (1 + pan) ** .5
T = lambda d: np.arange(int(SR * d)) / SR
def kick(): t = T(.32); return np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def hat(): t = T(.07); return np.diff(rng.normal(size=len(t) + 1)) * np.exp(-t * 70)
def clap(): t = T(.2); x = np.convolve(rng.normal(size=len(t)), np.ones(6) / 6, 'same'); return np.diff(x, prepend=0) * np.exp(-t * 24)
def pluck(m, d=1.1): t = T(d); return sum(np.sin(2 * np.pi * f(m) * k * t) * np.exp(-t * (4 + 2.6 * k)) / k ** 1.4 for k in range(1, 6)) * np.minimum(1, t / .004)
def pad(m, d): t = T(d + .5); e = np.minimum(1, t / .35) * np.clip((d + .5 - t) / .6, 0, 1); return sum(np.sin(2 * np.pi * f(m) * k * (1 + c) * t) / k ** 2 for k in (1, 2, 3) for c in (-.0018, .0018)) * e
def whoosh(): t = T(.55); x = np.convolve(rng.normal(size=len(t)), np.ones(14) / 14, 'same'); return x * np.sin(np.pi * t / .55) ** 2
CH = [(48, 64, 67, 71), (45, 60, 64, 67), (41, 60, 65, 69), (43, 59, 62, 67)]   # Cmaj7 Am7 F G
for t in (0.05, 1.25, 2.45, 3.65, 4.85):                                                     # бошида юрак уриши
    add(t, kick(), .8); add(t + .22, kick(), .5)
for b in range(BARS):
    t0 = b * 4 * B; c = CH[b % 4]; last = b == BARS - 1
    for m in c[1:]: add(t0, pad(m, 4 * B), .035, (m % 3 - 1) * .4)
    add(t0, pad(c[0], 4 * B), .06)
    for q in range(4):
        t = t0 + q * B
        if t < CUT[1] - 1e-6 or last and q > 0: continue
        add(t, kick(), .55); add(t + B / 2, hat(), .035, .3)
        if q % 2: add(t, clap(), .16)
        for h in range(2): add(t + h * B / 2, pluck(c[1 + (q * 2 + h) % 3] + 12), .085, -.35 if h else .35)
        add(t + (B / 2 if q % 2 else 0), pluck(c[0], .5), .16)
for t in CUT[1:-1]: add(t - .25, whoosh(), .3)
for t in (CUT[2] + 2.1, CUT[3] + 2.4, CUT[4] + .9, CUT[5] + 1, CUT[6] + .9): add(t, pluck(84, .8), .11); add(t + .09, pluck(91, .8), .09)
for m in (60, 64, 67, 72): add((BARS - 1) * 4 * B, pluck(m, 2.4), .12)
x = np.stack([L, R], 1)[:n]; e = np.ones(n); k = int(SR * 1.2); e[-k:] = np.linspace(1, 0, k); x = np.tanh(x * e[:, None] * 1.15); x *= .85 / np.abs(x).max()
v = np.zeros(n)                                                                  # диктор; у гапирганда мусиқа пасаяди
for i in range(8):
    with wave.open(str(D / f'../android/build/ovoz/{i}.wav')) as w: a = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    k = int((CUT[i] + .3) * SR); assert k + len(a) <= n and (i == 7 or CUT[i] + .3 + len(a) / SR < CUT[i + 1]); v[k:k + len(a)] = a * .13 / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2))
w = int(SR * .3); s = np.cumsum(np.pad((np.abs(v) > .01).astype(float), (w // 2 + 1, w - w // 2 - 1 + 1))); g = np.minimum(1, (s[w:] - s[:-w])[:n] / w * 3)
x = np.tanh((x * (.42 - .28 * g)[:, None] + v[:, None]) * 1.1) * .9
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
