#!/usr/bin/env python3
"""Crea la cartella /tmp/demo (repository pubblico a parte) partendo dalla versione ufficiale (cartella principale).
Demo: solo amichevole, 4 club e 2 nazionali, un tempo solo da 5 minuti. Uso: python3 demo-src/crea_demo.py"""
import os, re, json, shutil, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.environ.get('DEMO_DIR', '/tmp/demo'); URL = os.environ.get('DEMO_URL', 'https://kenzobengy.github.io/SuperPeppe/')
CLUB = ['DIAVOLI', 'MERENGUES', 'BAVARIA', 'MERSEYSIDE']; NAZ = ['N_ITALIA', 'N_SPAGNA']; SEC = 300
rd = lambda f: open(R + '/' + f, encoding='utf-8').read()
def wr(f, s): open(D + '/' + f, 'w', encoding='utf-8').write(s)
def sub(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a[:90]); return s.replace(a, b)
shutil.rmtree(D, ignore_errors=True); os.makedirs(D)

# squadre: solo le sei della demo
js = """const a=await import(%r),b=await import(%r);const all=[...Object.values(a),...Object.values(b)].filter(Array.isArray).flat();
const g=(k,l)=>{const t=all.find(x=>x.key===k);if(!t)throw new Error(k);return {...t,league:l};};
console.log(JSON.stringify([...%s.map(k=>g(k,'DEMO')),...%s.map(k=>g(k,'NZ2526F'))]));""" % (R + '/teams2526f.js', R + '/teams2526eu.js', json.dumps(CLUB), json.dumps(NAZ))
teams = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout.strip()
wr('teamsdemo.js', '// squadre della demo (nomi inventati)\nexport const TEAMS_DEMO = ' + teams + ';\n')

for f in 'sim kits sprites space volcano looks league youth career carui world nat2526 renames'.split(): shutil.copy(f'{R}/{f}.js', D)
shutil.copy(R + '/audio.js', D); shutil.copytree(R + '/sfx', D + '/sfx'); shutil.copytree(R + '/icons', D + '/icons')   # demo autonoma: va in un repository suo

m = rd('main.js')
i = m.index("import { TEAMS_SA2526F"); j = m.index("import { applyKits"); m = m[:i] + "import { TEAMS_DEMO } from './teamsdemo.js';\n" + m[j:]
i = m.index("const TEAMS = applyKits("); j = m.index("const teamsOf = "); m = m[:i] + """const TEAMS = applyKits(TEAMS_DEMO);
const COLLS = [{ id: 'demo', name: 'DEMO', leagues: [{ id: 'DEMO', name: 'CLUB' }, { id: 'NZ2526F', name: 'NAZIONALI' }] }];
""" + m[j:]
m = sub(m, "window.SPOS_LAB ? 'swosremake-settings' : 'spos-settings'", "'spos-demo-settings'")
m = sub(m, "let match = { t0: 'PANORMUS', t1: 'LAGUNA', cup: false };", "let match = { t0: 'DIAVOLI', t1: 'MERENGUES', cup: false };")
m = sub(m, "halfSeconds: settings.halfSeconds, vScale", f"halfSeconds: {SEC}, periods: 1, vScale")                    # un tempo solo
m = sub(m, "(settings.extraMode || 'none') : 'none'", "'none' : 'none'")
m = sub(m, "if (k === 'extraMode' && pitchCup) continue;", "if (k === 'extraMode' || k === 'halfSeconds') continue;")
m = sub(m, "const on = !pitchCup && !!settings.specialPitch;", "const on = false;")
m = sub(m, "const withYouth = (squad, key, src) => {", "const withYouth = (squad, key, src) => { return squad;")
m = sub(m, "saveHighlight(replay.frames); hlPersist(replay.frames);", "saveHighlight(replay.frames);")
m = sub(m, "pv.textContent = 'versione ' +", "pv.textContent = 'DEMO · versione ' +")
m = sub(m, "$('ver').textContent = 'SPOS ' + S.VERSION;", "$('ver').textContent = 'DEMO ' + S.VERSION;")
m = sub(m, "INQUADRATURA SWOS DALL'ALTO", "INQUADRATURA DALL'ALTO")
m = sub(m, "'* aggiunte rispetto a SWOS · H = highlights' : '* aggiunte rispetto a SWOS · S, Esc o fire per chiudere'", "'H = highlights' : 'S, Esc o fire per chiudere'")
m = sub(m, "v[1].passPct + '%'],", "v[1].passPct + '%'],").replace("'Passaggi riusciti *'", "'Passaggi riusciti'").replace("'Fuorigioco *'", "'Fuorigioco'")
wr('main.js', m)

T = [  # testi (italiano): prima, dopo, inglese
 ("Campo (i 7 di SWOS: cambiano scorrimento e rimbalzi della palla)", "Campo (cambia scorrimento e rimbalzi della palla)", "Pitch (changes ball roll and bounce)"),
 (" quando tira). In SWOS decideva il portiere da solo", " quando tira)", None),
 ("Sì</button><button data-opt=\"pkGuide\" data-val=\"false\">No, come SWOS", "Sì</button><button data-opt=\"pkGuide\" data-val=\"false\">No, decide il portiere", None),
 ("data-val=\"false\">No, come SWOS", "data-val=\"false\">No", None),
 (">SWOS dall'alto<", ">Dall'alto<", None),
 ("Fuorigioco (in SWOS non c'era)", "Fuorigioco", None),
 ("3, come SWOS", "3, come una volta", None),
 ("Due tempi · scegli difficoltà e tattica in Opzioni › Partita", "Demo: un tempo da 5 minuti, 4 club e 2 nazionali", None),
 (" Vulcano e Spazio: campi speciali, solo in amichevole.", "", None),
 (" Durata: minuti veri di gioco, il cronometro conta sempre fino a 90'.", "", None),
]
h = rd('index.html')
for a, b, _ in T: h = sub(h, a, b)
i = h.index("<script>if (location.pathname.endsWith('/'))"); j = h.index('<link rel="manifest"'); h = h[:i] + h[j:]
h = sub(h, "<title>Super Peppe Old-school Soccer</title>", """<title>Super Peppe Old-school Soccer · DEMO</title>
<meta name="description" content="Calcio in 3D vecchia scuola, con un tasto solo. Demo gratuita: si gioca nel browser, su computer e telefono.">
<meta property="og:type" content="website">
<meta property="og:title" content="Super Peppe Old-school Soccer · DEMO">
<meta property="og:description" content="Calcio in 3D vecchia scuola, con un tasto solo. Demo gratuita: si gioca nel browser, su computer e telefono.">
<meta property="og:url" content="@@">
<meta property="og:image" content="@@icons/spos-512.png">""".replace('@@', URL))
h = sub(h, 'content="Super Peppe"', 'content="Super Peppe DEMO"')
h = sub(h, '<p class="sub">Old-school Soccer</p>', '<p class="sub">Old-school Soccer · DEMO</p>', 2)
for b in ('cupbtn', 'leaguebtn', 'trainbtn', 'hlmenu'): h = sub(h, f'id="{b}" class="nav big"', f'id="{b}" class="nav big labonly"')
h = sub(h, "  body.nolab .labonly { display: none !important; }", "  body.nolab .labonly, #specrow { display: none !important; }")
h = re.sub(r"<script>[^\n]*spos_c5[^\n]*</script>[^\n]*\n", "", h)   # niente calcio a 5 nella demo
i = h.index('    <div class="optrow nav choice"><div class="t">Omini: 3D SPOS'); j = h.index('<div class="help">Frecce su/giù per la voce, sinistra/destra per cambiarla', i); h = h[:i] + '    </div>\n' + h[j:]   # via il collaudo
h = re.sub(r'\n[^\n]*data-open="collaudo"[^\n]*', '', h); h = re.sub(r'/\*[^\n]*?SWOS[^\n]*?\*/', '', h)
wr('index.html', h)

s = rd('i18n.js')
E = """campo (cambia scorrimento e rimbalzi della palla)=Pitch (changes ball roll and bounce)
rigori contro: scegli tu il lato del tuffo (leva a destra o a sinistra quando tira)=Penalties against you: you choose the side of the dive (stick left or right as he shoots)
no, decide il portiere=No, the keeper decides
dall'alto=From above
3, come una volta=3, as in the old days
demo: un tempo da 5 minuti, 4 club e 2 nazionali=Demo: one 5-minute half, 4 clubs and 2 national teams
old-school soccer · demo=Old-school Soccer · DEMO
demo · versione {}=DEMO · version {}
club=clubs
inquadratura dall'alto=camera: from above
ghiacciato: la palla scivola e rimbalza tanto, nevica · fangoso: la palla si ferma, piove forte · bagnato: piove · secco e duro: palla veloce e rimbalzi alti. pallone: con la neve (campo ghiacciato) c'e' sempre quello arancione.=Frozen: the ball slides and bounces a lot, it snows · Muddy: the ball stops, heavy rain · Wet: rain · Dry and Hard: fast ball and high bounces. Ball: in the snow (frozen pitch) it is always the orange one.
"""
have = {l.split('=')[0] for l in s.split('\n') if '=' in l}
s = '\n'.join(l for l in s.split('\n') if not ('swos' in l.lower() and '=' in l))
k = s.index("versione {n}=version {n}"); s = s[:k] + ''.join(l + '\n' for l in E.strip().split('\n') if l.split('=')[0] not in have) + s[k:]
wr('i18n.js', s)

w = json.loads(rd('manifest.webmanifest')); w.update(id='/' + URL.split('/', 3)[3], name='Super Peppe Old-school Soccer DEMO', short_name='Super Peppe DEMO', description='Calcio in 3D vecchia scuola: demo', start_url='./index.html', scope='./')
wr('manifest.webmanifest', json.dumps(w, ensure_ascii=False, indent=2))
wr('README.md', '# Super Peppe Old-school Soccer · DEMO\n\nCalcio in 3D vecchia scuola, con un tasto solo. Si gioca nel browser, su computer e telefono:\n\n' + URL + '\n\nDemo: amichevole, un tempo da 5 minuti, 4 club e 2 nazionali.\n\nIdeato da Giuseppe Madonia · © 2026 Giuseppe Madonia. Tutti i diritti riservati.\n\nMusica dei menù in partita: "Jazz Hole" – Blue Wave Theory, arr. Iori Branford, CC-BY-SA 4.0, opengameart.org\n')
print('demo creata:', len(os.listdir(D)), 'file')
