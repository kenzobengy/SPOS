#!/usr/bin/env python3
"""Prepara le pagine per le app: app/www/{peppe,lab,openlab}, complete e senza bisogno di internet. Con "lab": solo il LAB, con la SUA versione."""
import glob, os, re, shutil, subprocess, sys, tarfile
A = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(A); W = A + '/www'
shutil.rmtree(W, ignore_errors=True); os.makedirs(W)
def npm(pkg, files):
    d = A + '/.npm'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    subprocess.run([shutil.which('npm'), 'pack', pkg, '--silent'], cwd=d, check=True, stdout=subprocess.DEVNULL)
    with tarfile.open(glob.glob(d + '/*.tgz')[0]) as t: t.extractall(d)
    for a, b in files: shutil.copy(d + '/package/' + a, b)
    shutil.rmtree(d)
def rep(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a); return s.replace(a, b)
def gioco(src, name):
    D = f'{W}/{name}'; os.makedirs(D)
    for f in os.listdir(src):
        if f.endswith('.js') or f == 'manifest.webmanifest': shutil.copy(f'{src}/{f}', D)
    for d in ('sfx', 'icons'): shutil.copytree(f'{src}/{d}', f'{D}/{d}')
    h = open(src + '/index.html', encoding='utf-8').read()
    h = rep(h, 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', './three.module.js')
    h = rep(h, '<script type="module" src="./main.js"></script>', '<script src="./app.js"></script>\n<script type="module" src="./main.js"></script>')
    open(D + '/index.html', 'w', encoding='utf-8').write(h); shutil.copy(A + '/comune/app.js', D)
def versione(sim):
    v = re.search(r"VERSION = 'v(\d+)'", open(sim, encoding='utf-8').read()).group(1); open(A + '/www/versione.txt', 'w').write(v); print('versione', v)
if sys.argv[1:] == ['lab']:
    gioco(R + '/lab', 'lab'); npm('three@0.160.0', [('build/three.module.js', W + '/lab/three.module.js')])
    assert 'cdn.jsdelivr' not in open(W + '/lab/index.html', encoding='utf-8').read(); versione(R + '/lab/sim.js'); sys.exit()
gioco(R, 'peppe'); gioco(R + '/lab', 'lab')
npm('three@0.160.0', [('build/three.module.js', W + '/peppe/three.module.js'), ('build/three.module.js', W + '/lab/three.module.js')])
D = W + '/openlab'; shutil.copytree(R + '/openlab', D); shutil.copy(A + '/comune/app.js', D)
npm('fflate@0.8.2', [('esm/browser.js', D + '/fflate.js')])
h = open(D + '/index.html', encoding='utf-8').read()
h = rep(h, 'https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js', './fflate.js'); h = rep(h, '<script type="module">', '<script src="./app.js"></script>\n<script type="module">')
h = rep(h, 'non stanno sul sito', "non stanno nell'app"); h = rep(h, 'il browser se lo ricorda', "l'app se lo ricorda")
open(D + '/index.html', 'w', encoding='utf-8').write(h)
for n in ('peppe', 'lab', 'openlab'):
    t = ''.join(open(f'{W}/{n}/{f}', encoding='utf-8', errors='ignore').read() for f in os.listdir(f'{W}/{n}') if f.endswith(('.html',)))
    assert 'cdn.jsdelivr' not in t, n
versione(R + '/sim.js')
