#!/usr/bin/env python3
"""Compila le app per computer: python3 costruisci.py win|mac|dir [peppe lab openlab]"""
import os, sys, json, shutil, subprocess
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.dirname(H); V = open(A + '/www/versione.txt').read().strip()
APP = {'peppe': ('Super Peppe Old-school Soccer', 'it.peppe.superpeppe', 'SuperPeppe'), 'lab': ('Super Peppe LAB', 'it.peppe.superpeppe.lab', 'SuperPeppe_LAB'), 'openlab': ('OpenLab', 'it.peppe.superpeppe.openlab', 'OpenLab')}
SO = sys.argv[1]; OUT = A + '/uscita'; os.makedirs(OUT, exist_ok=True)
for k in sys.argv[2:] or APP:
    nome, ident, corto = APP[k]; B = f'{H}/.lavoro/{k}'; shutil.rmtree(B, ignore_errors=True); os.makedirs(B)
    for f in ('main.js', 'preload.js'): shutil.copy(f'{H}/{f}', B)
    shutil.copytree(f'{A}/www/{k}', B + '/www'); shutil.copy(f'{A}/icone/{k}.png', B + '/icona.png')
    p = json.load(open(H + '/package.json')); el = p['devDependencies']['electron']; p.pop('devDependencies')
    p.update(name=corto.lower().replace('_', '-'), productName=nome, version=f'{V}.0.0', build={
        'appId': ident, 'productName': nome, 'electronVersion': el, 'copyright': '© 2026 Giuseppe Madonia', 'directories': {'output': 'dist', 'buildResources': '.'},
        'icon': 'icona.png', 'electronLanguages': ['it', 'en-US', 'en'], 'npmRebuild': False, 'compression': 'normal',
        'win': {'target': [{'target': 'nsis', 'arch': ['x64']}]},
        'nsis': {'oneClick': True, 'perMachine': False, 'artifactName': f'{corto}_v{V}_Windows.exe', 'createDesktopShortcut': 'always', 'shortcutName': nome, 'deleteAppDataOnUninstall': False},
        'mac': {'target': [{'target': 'dmg', 'arch': ['universal']}], 'identity': '-', 'hardenedRuntime': False, 'gatekeeperAssess': False, 'category': 'public.app-category.sports-games', 'artifactName': f'{corto}_v{V}_Mac.dmg'},
        'linux': {'target': 'dir'}})
    json.dump(p, open(B + '/package.json', 'w'), indent=1)
    subprocess.run([shutil.which('node'), H + '/node_modules/electron-builder/cli.js', {'win': '--win', 'mac': '--mac', 'dir': '--linux'}[SO], '--publish', 'never'] + (['--dir'] if SO == 'dir' else []), cwd=B, check=True)
    for f in os.listdir(B + '/dist'):
        if f.startswith(corto) and f.endswith(('.exe', '.dmg')): shutil.move(f'{B}/dist/{f}', f'{OUT}/{f}'); print('OK', f, os.path.getsize(f'{OUT}/{f}') // 1000000, 'MB')
