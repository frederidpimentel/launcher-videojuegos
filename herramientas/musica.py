#!/usr/bin/env python3
"""Compone la música del menú (src/ui/audio/menu.ogg). Es original: todo sale de este archivo, sin muestras ni grabaciones de nadie.
Uso: python3 herramientas/musica.py salida.wav   y después   ffmpeg -i salida.wav -c:a libvorbis -q:a 4 src/ui/audio/menu.ogg"""
import sys, wave
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

FS = 44100
rng = np.random.default_rng(27)
PULSO = 60 / 66
ACORDE = 8 * PULSO                      # cada acorde dura dos compases
COLA = 9.0
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# Re mayor, sin prisa. Bajo y voces de cada acorde, con las voces lo más quietas posible entre uno y otro
PROG = [(38, [57, 61, 64, 66]), (35, [57, 61, 62, 66]), (43, [55, 59, 62, 66]), (45, [57, 59, 62, 64]),
        (38, [57, 61, 64, 69]), (42, [57, 61, 64, 66]), (43, [54, 59, 62, 69]), (40, [55, 59, 62, 66])]
VUELTAS = 3
N = int((ACORDE * len(PROG) * VUELTAS + COLA) * FS)
seco, eco = np.zeros((N, 2)), np.zeros((N, 2))


def mete(pista, t, son, izq, der):
    a = int(t * FS); b = min(N, a + len(son))
    if b > a:
        pista[a:b, 0] += son[:b - a] * izq
        pista[a:b, 1] += son[:b - a] * der


def curva(n, sube, baja):
    e = np.ones(n); s, q = min(n, int(sube * FS)), min(n, int(baja * FS))
    e[:s] *= .5 - .5 * np.cos(np.pi * np.arange(s) / s); e[-q:] *= .5 + .5 * np.cos(np.pi * np.arange(q) / q)
    return e


def colchon(nota, dur, brillo):
    """Voz de cuerda sintética: armónicos que se apagan pronto, dos osciladores casi iguales por canal y un brillo que respira"""
    n = int(dur * FS); t = np.arange(n) / FS; f = hz(nota); sal = np.zeros((n, 2)); aire = .5 + .5 * np.sin(2 * np.pi * t / dur - np.pi / 2)
    for c in range(2):
        for d in (-.0011, .0002, .0009):
            fase = rng.uniform(0, 2 * np.pi); base = 2 * np.pi * f * (1 + d * (1 if c else -1)) * t + fase + .35 * np.sin(2 * np.pi * (.11 + .03 * c) * t)
            for k in range(1, 9):
                if f * k > 7000: break
                sal[:, c] += np.sin(base * k + rng.uniform(0, 6.3)) / k ** 1.5 * np.exp(-(k - 1) * (.95 - brillo * aire)) * (.8 if d < 0 else .6)
    return sal * curva(n, 2.6, 3.4)[:, None]


def campana(nota, fuerza, dur=3.2):
    """Marimba suave, de la familia de los sonidos de la interfaz"""
    n = int(dur * FS); t = np.arange(n) / FS; f = hz(nota)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.1) + .16 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 11) + .22 * np.sin(2 * np.pi * f * 2 * t + .4) * np.exp(-t * 4.2)
    return s * np.minimum(1, t / .006) * fuerza


# ----- Colchón y bajo
for v in range(VUELTAS):
    for i, (bajo, voces) in enumerate(PROG):
        t0 = (v * len(PROG) + i) * ACORDE; brillo = (.34, .5, .4)[v]
        for j, m in enumerate(voces + [voces[1] + 12]):
            s = colchon(m, ACORDE + 3.2, brillo) * (.0125 if j == len(voces) else .021) * (.72, 1, .85)[v]; pan = .72 + .28 * np.array([1, -1]) * (j / len(voces) - .5) * 2
            a = int(t0 * FS); b = min(N, a + len(s)); seco[a:b] += s[:b - a] * pan * .75; eco[a:b] += s[:b - a] * pan * .8
        n = int((ACORDE + 1.9) * FS); t = np.arange(n) / FS; f = hz(bajo)
        s = (np.sin(2 * np.pi * f * t) + .22 * np.sin(4 * np.pi * f * t)) * curva(n, 2.0, 2.2) * (.026, .036, .03)[v]
        if v or i > 1: mete(seco, t0, s, 1, 1)

# ----- Melodía: una frase de cuatro notas que vuelve, y respuestas que cambian con el acorde
FRASE = [(0, 78), (1.5, 76), (3, 73), (4.5, 69)]
RESP = {0: [(0, 81), (2, 78), (5, 76)], 1: [(1, 78), (3.5, 74)], 2: [(0, 74), (1.5, 78), (4, 83)], 3: [(1, 76), (2.5, 71), (5, 74)],
        4: [(0, 81), (3, 76)], 5: [(.5, 73), (2, 76), (4.5, 81)], 6: [(0, 78), (2.5, 74), (4, 71)], 7: [(1, 79), (3, 78), (5.5, 74)]}
for v in range(VUELTAS):
    for i in range(len(PROG)):
        t0 = (v * len(PROG) + i) * ACORDE
        if v == 0 and i < 2: continue
        notas = FRASE if i in (0, 4) else RESP[i]
        if v == 2 and i % 2: notas = notas[:1]
        for p, m in notas:
            t = t0 + p * PULSO + rng.normal(0, .012); g = .15 * rng.uniform(.72, 1) * (.8, 1, .85)[v]; x = rng.uniform(-.35, .35); s = campana(m, g)
            mete(seco, t, s, .8 - x, .8 + x); mete(eco, t, s, .9, .9)
            for k in range(1, 4): mete(eco, t + k * PULSO * .75, s * .42 ** k, 1 if k % 2 else .25, .25 if k % 2 else 1)      # repeticiones a un lado y a otro
            if v == 1 and rng.random() < .35: mete(eco, t + PULSO * .5, campana(m + 12, g * .3, 2.2), .5 + x, .5 - x)

# ----- Aire: ruido filtrado muy bajo, que sube y baja
r = rng.normal(0, 1, (N, 2)); aire = sosfilt(butter(2, [900, 4200], 'band', fs=FS, output='sos'), r, axis=0); t = np.arange(N) / FS
eco += aire * (.0035 * (.5 + .5 * np.sin(2 * np.pi * t / (ACORDE * 2) - 1.2)))[:, None]

# ----- Sala grande
m = int(4.6 * FS); t = np.arange(m) / FS; ir = rng.normal(0, 1, (m, 2)) * np.exp(-t * 1.55)[:, None] * np.minimum(1, t / .03)[:, None]
ir = sosfilt(butter(1, 3400, 'low', fs=FS, output='sos'), ir, axis=0); ir = sosfilt(butter(1, 180, 'high', fs=FS, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
sala = np.stack([fftconvolve(eco[:, c], ir[:, c])[:N] for c in range(2)], 1)
mezcla = seco * .9 + sala * .4
mezcla = sosfilt(butter(2, 34, 'high', fs=FS, output='sos'), mezcla, axis=0); mezcla = sosfilt(butter(1, 9000, 'low', fs=FS, output='sos'), mezcla, axis=0)
mezcla *= curva(N, 3.0, COLA - 1)[:, None]
mezcla = np.tanh(mezcla / np.abs(mezcla).max() * .8) * .95
print('duración %.1f s · pico %.2f · RMS %.1f dB' % (N / FS, np.abs(mezcla).max(), 20 * np.log10(np.sqrt((mezcla ** 2).mean()))))
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(FS); w.writeframes((mezcla * 32767 + rng.uniform(-.5, .5, mezcla.shape)).astype('<i2').tobytes())
