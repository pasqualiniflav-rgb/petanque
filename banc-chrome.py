#!/usr/bin/env python3
"""BANC CHROME — piloter Chrome par le protocole DevTools.

Le banc de visée (`banc-visee.html`) sert aux captures ; il remplace
`requestAnimationFrame` pour qu'un onglet masqué n'arrête pas tout. Pour
MESURER la fluidité, il faut l'inverse : la vraie boucle d'images, un
onglet visible, la densité de l'écran et le ralentisseur de processeur.
Seul le protocole DevTools donne les trois. D'où ce pilote.

    python3 banc-serveur.py 8765          # dans un autre terminal
    python3 banc-chrome.py mesure 4 6     # le jeu, processeur ralenti ×4
    python3 banc-chrome.py prototype 4 6  # la maquette, même protocole

Le jeu s'ouvre alors sur `banc-visee.html?mesure&reel` :
  `?mesure` allume le compteur du jeu (images par seconde, pire image,
  et le coût de chaque part du dessin) ; `?reel` demande au banc de
  laisser l'horloge et la boucle d'images du navigateur tranquilles.
"""
import asyncio, json, os, random, subprocess, sys, time, urllib.request
import websockets

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT = 0

def lancer(profil, largeur, hauteur):
    global PORT
    PORT = 9300 + random.randint(0, 600)
    os.makedirs(profil, exist_ok=True)
    p = subprocess.Popen([CHROME,
        f"--remote-debugging-port={PORT}", f"--user-data-dir={profil}",
        "--headless=new", f"--window-size={largeur},{hauteur}",
        "--no-first-run", "--no-default-browser-check", "--disable-extensions",
        "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
        "--disable-backgrounding-occluded-windows", "--hide-scrollbars",
        "--force-device-scale-factor=1", "--mute-audio", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version", timeout=0.4).read()
            return p
        except Exception:
            time.sleep(0.2)
    raise RuntimeError("Chrome n'a pas démarré")

def cible():
    for t in json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list")):
        if t["type"] == "page":
            return t["webSocketDebuggerUrl"]
    raise RuntimeError("pas d'onglet")

class Session:
    def __init__(self, ws): self.ws = ws; self.n = 0
    async def cmd(self, methode, **params):
        self.n += 1
        await self.ws.send(json.dumps({"id": self.n, "method": methode, "params": params}))
        while True:
            m = json.loads(await self.ws.recv())
            if m.get("id") == self.n:
                if "error" in m: raise RuntimeError(f"{methode}: {m['error']}")
                return m.get("result", {})
    async def js(self, expr, attendre=True, timeout=240):
        r = await asyncio.wait_for(self.cmd("Runtime.evaluate", expression=expr,
            awaitPromise=attendre, returnByValue=True, userGesture=True), timeout)
        if "exceptionDetails" in r:
            raise RuntimeError(json.dumps(r["exceptionDetails"])[:600])
        return r["result"].get("value")

async def ouvrir(url, densite=2, ralenti=1, largeur=390, hauteur=844):
    proc = lancer("/tmp/chrome-banc-%d" % random.randint(0, 10 ** 6), largeur, hauteur)
    ws = await websockets.connect(cible(), max_size=64 * 1024 * 1024, ping_interval=None)
    s = Session(ws)
    await s.cmd("Page.enable"); await s.cmd("Runtime.enable")
    await s.cmd("Emulation.setDeviceMetricsOverride", width=largeur, height=hauteur,
                deviceScaleFactor=densite, mobile=True)
    if ralenti and ralenti != 1:
        await s.cmd("Emulation.setCPUThrottlingRate", rate=ralenti)
    await s.cmd("Page.navigate", url=url)
    await asyncio.sleep(2.5)
    return s, ws, proc

async def ecran(s, chemin):
    import base64
    r = await s.cmd("Page.captureScreenshot", format="png", captureBeyondViewport=False)
    open(chemin, "wb").write(base64.b64decode(r["data"]))
    return chemin

# ---------- la mesure du JEU ----------------------------------------
URL_JEU = "http://localhost:8765/banc-visee.html?mesure&reel"

async def mesurer_jeu(ralenti, coups):
    s, ws, proc = await ouvrir(URL_JEU, densite=2, ralenti=ralenti)
    tout = []
    try:
        await s.js("localStorage.clear(); 1", attendre=False)
        await s.cmd("Page.navigate", url=URL_JEU); await asyncio.sleep(3)
        await s.js("BANC.partie()")
        await s.js("BANC.scene(7.5)")
        b = json.loads(await s.js("JSON.stringify(BOITE)", attendre=False))
        x, y = b["w"] * 0.5, b["h"] * 0.42
        for i in range(coups):
            await s.js("BANC.monTour()")
            await s.js(f"BANC.pose({x}, {y}, 1.4)")
            await s.js("MESURE.remise(); 1", attendre=False)
            await s.js(f"BANC.lancer({x}, {y})")
            await s.js("dors(2500)")
            tout.append(await s.js("MESURE.bilan()", attendre=False))
            parts = await s.js("MESURE.parts()", attendre=False)
            await asyncio.sleep(1.5)
        print(f"\n=== LE JEU · processeur ralenti ×{ralenti} · densité 2 · {coups} coups ===")
        print(f"{'coup':5} {'moment':8} {'images':>7} {'images/s':>9} {'pire image':>12} {'dessin moyen':>13}")
        for i, bil in enumerate(tout):
            for d in bil:
                print(f"{i+1:5} {d['moment']:8} {d['images']:7d} {d['ips']:9.1f} {d['pire']:9.1f} ms {d['cout']:10.2f} ms")
        print("\nparts du dessin du dernier coup (moyenne / pire, ms) :")
        for p in sorted(parts, key=lambda p: -p["total"]):
            print(f"  {p['nom']:10} {p['moyenne']:7.2f} / {p['pire']:6.2f}")
    finally:
        await ws.close(); proc.terminate()

# ---------- LE TRESSAUT : le dessin image par image (lot 7) ----------
# La physique avance par pas fixes de 1/60 s ; l'écran, lui, ne tombe
# jamais juste. Ce mode rejoue un lancer avec la VRAIE boucle d'images et
# relève, image par image, la position DESSINÉE de la boule. Un seul
# lancer donne les deux séries :
#   - le dessin d'aujourd'hui (`MESURE.dessinReleve`, position interpolée) ;
#   - celui d'avant la livraison 2, reconstitué exactement : à l'image qui
#     a joué N pas, l'ancien dessin montrait le pas N (`corpsReleve`).
# On en tire, pour chacune, le nombre d'images où la boule reste sur place
# et le pire rapport d'une image à la précédente.
#
#   python3 banc-chrome.py tressaut 1 3     # 3 lancers, sans ralenti
TRESSAUT = """(() => {
  const des = MESURE.dessinReleve(), cor = MESURE.corpsReleve();
  const par = new Map(); for (const c of cor) if (!par.has(c.pas)) par.set(c.pas, c);
  const serie = (pos) => {
    const d = [];
    for (let i = 1; i < des.length; i++) {
      const a = pos(des[i - 1]), b = pos(des[i]);
      if (!a || !b) continue;
      // hors chute et chocs : on écarte l'image où le corps touche le
      // sable et ses voisines ; hors fin de course (vol et roulé vif).
      const saut = des[i].pose !== des[i - 1].pose || (des[i].air > 0) !== (des[i - 1].air > 0);
      const dt = des[i].t - des[i - 1].t;
      d.push({ px: Math.hypot(b.x - a.x, b.y - a.y), dt, saut, pas: des[i].pas, air: des[i].air });
    }
    const m = d.map((x, i) => x.saut || (d[i-1] && d[i-1].saut) || (d[i+1] && d[i+1].saut));
    const u = d.filter((x, i) => !m[i] && x.pas > 1 && x.pas < cor.length - 1 && x.dt > 0 && x.dt < 200);
    // DEUX RAPPORTS. Le brut compare les déplacements, comme le demande
    // l'ordre de mission ; mais une image deux fois plus longue DOIT
    // avancer deux fois plus — ce n'est pas un tressaut. Le rapport des
    // VITESSES (px par milliseconde) est donc le vrai juge de la
    // régularité ; le brut, lui, dit ce que l'œil voit sur un écran
    // régulier.
    let surPlace = 0, pire = 0, où = -1, pireV = 0, oùV = -1;
    for (let i = 0; i < u.length; i++) {
      if (u[i].px === 0) surPlace++;
      if (i && u[i-1].px > 0.5) {
        const b = u[i].px / u[i-1].px;
        if (b > pire) { pire = b; où = i; }
        const r = (u[i].px / u[i].dt) / (u[i-1].px / u[i-1].dt);
        if (r > pireV) { pireV = r; oùV = i; }
      }
    }
    const dit = j => (j > 0 ? `${u[j-1].px.toFixed(2)} px en ${u[j-1].dt.toFixed(1)} ms puis ${u[j].px.toFixed(2)} px en ${u[j].dt.toFixed(1)} ms` : "");
    return { juges: u.length, surPlace, pire, pireV, detail: dit(où), detailV: dit(oùV) };
  };
  const dts = [];
  for (let i = 1; i < des.length; i++) dts.push(des[i].t - des[i-1].t);
  const bons = dts.filter(v => v > 0 && v <= 200);
  return JSON.stringify({
    images: des.length, pas: cor.length,
    ips: bons.length * 1000 / bons.reduce((a,b)=>a+b,0),
    pireImage: Math.max(...bons),
    apres: serie(e => e),
    avant: serie(e => par.get(e.pas) || null),
  });
})()"""

async def tressaut(ralenti, coups):
    s, ws, proc = await ouvrir(URL_JEU, densite=2, ralenti=ralenti)
    try:
        await s.js("localStorage.clear(); 1", attendre=False)
        await s.cmd("Page.navigate", url=URL_JEU); await asyncio.sleep(3)
        await s.js("BANC.partie()")
        await s.js("BANC.scene(7.5)")
        b = json.loads(await s.js("JSON.stringify(BOITE)", attendre=False))
        x, y = b["w"] * 0.5, b["h"] * 0.42
        print(f"\n=== LE TRESSAUT · processeur ralenti ×{ralenti} · densité 2 · {coups} lancers ===")
        print(f"{'lancer':6} {'images':>7} {'images/s':>9} {'pire':>8}  "
              f"{'AVANT : sur place/images, ×brut, ×vitesse':>42}  {'APRÈS':>34}")
        for i in range(coups):
            await s.js("BANC.monTour()")
            await s.js(f"BANC.pose({x}, {y}, 1.4)")
            await s.js("MESURE.remise(); 1", attendre=False)
            await s.js(f"BANC.lancer({x}, {y})")
            await s.js("dors(3000)")
            r = json.loads(await s.js(TRESSAUT, attendre=False))
            a, p = r["avant"], r["apres"]
            print(f"{i+1:6} {r['images']:7d} {r['ips']:9.1f} {r['pireImage']:6.1f}ms  "
                  f"{a['surPlace']:4d}/{a['juges']:<4d} ×{a['pire']:5.2f} ×{a['pireV']:5.2f}  "
                  f"{p['surPlace']:4d}/{p['juges']:<4d} ×{p['pire']:5.2f} ×{p['pireV']:5.2f}")
            print(f"       pire rapport brut APRÈS : {p['detail']}")
            await asyncio.sleep(1.2)
    finally:
        await ws.close(); proc.terminate()

# ---------- les lancers concurrents, dans un onglet VISIBLE ----------
# `banc-concurrents.html` fait rejouer trois clients en parallèle : il lui
# faut donc une vraie boucle d'images. Dans un onglet masqué,
# `requestAnimationFrame` gèle et les rejeux n'aboutissent pas — on lit
# alors des échecs qui n'en sont pas. D'où ce mode, qui l'ouvre dans
# l'onglet visible du pilote.
#
#   python3 banc-chrome.py concurrents              # sur la base du banc
#   python3 banc-chrome.py concurrents app-l1.js    # un autre jeu compilé
URL_CONCURRENTS = "http://localhost:8765/banc-concurrents.html?auto=banc"

async def concurrents(app=None):
    url = URL_CONCURRENTS + (f"&app={app}" if app else "")
    s, ws, proc = await ouvrir(url, densite=1, ralenti=1,
                               largeur=1200, hauteur=900)
    try:
        for _ in range(240):
            fini = await s.js("!!(window.RESULTATS && window.RESULTATS.fini)", attendre=False)
            if fini: break
            await asyncio.sleep(2)
        r = json.loads(await s.js("JSON.stringify(window.RESULTATS || {})", attendre=False))
        cas = r.get("cas", [])
        bons = sum(1 for c in cas if c.get("reussi"))
        print(f"\n=== LES LANCERS CONCURRENTS · base du banc · {app or 'app.js'} ===")
        for c in cas:
            print(f"  {'✓' if c.get('reussi') else '✗'} {c.get('cas', '?')}")
            if not c.get("reussi"):
                for v in c.get("verdicts", []) or []:
                    if not v.get("ok"): print(f"      — {v.get('quoi', v)}")
                if c.get("erreur"): print(f"      — {c['erreur'][:300]}")
        print(f"\n{bons} cas sur {len(cas)} réussis.")
        return 0 if cas and bons == len(cas) else 1
    finally:
        await ws.close(); proc.terminate()

# ---------- la même mesure sur le PROTOTYPE --------------------------
URL_PROTO = "http://localhost:8765/maquette-lancer-donnee.html#donnee2"
SONDE = """window.__ips = { t: [], on: false };
(() => { const r = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => r(t => { if (window.__ips.on) window.__ips.t.push(performance.now()); fn(t); }); })(); 1"""
GESTE = """(async () => {
  const cv = document.querySelector('#cv'), r = cv.getBoundingClientRect();
  const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: 'touch',
      isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y }));
  const dors = ms => new Promise(z => setTimeout(z, ms));
  ev('pointerdown', r.width * 0.5, r.height * 0.42); await dors(1400);
  window.__ips.t.length = 0; window.__ips.on = true;
  ev('pointerup', r.width * 0.5, r.height * 0.42); await dors(3500);
  window.__ips.on = false;
  const t = window.__ips.t, e = [];
  for (let i = 1; i < t.length; i++) e.push(t[i] - t[i-1]);
  const u = e.filter(v => v <= 200);
  return JSON.stringify({ images: u.length, ips: u.length * 1000 / u.reduce((a,b)=>a+b,0), pire: Math.max(...u) });
})()"""

async def mesurer_proto(ralenti, coups):
    s, ws, proc = await ouvrir(URL_PROTO, densite=2, ralenti=ralenti)
    try:
        await s.js(SONDE, attendre=False)
        await s.js("""(() => { const b = Array.from(document.querySelectorAll('button')).find(x => /jouer|commencer|essayer/i.test(x.textContent||'')); if (b) b.click(); return 1; })()""", attendre=False)
        await asyncio.sleep(1.2)
        await s.js("document.querySelector('#voile').hidden = true; 1", attendre=False)
        print(f"\n=== LE PROTOTYPE · processeur ralenti ×{ralenti} · densité 2 · {coups} coups ===")
        for i in range(coups):
            await asyncio.sleep(1.5)
            print(f"coup {i+1} :", await s.js(GESTE))
    finally:
        await ws.close(); proc.terminate()

# ---------- relever le prototype, image par image --------------------
# C'est la référence du lot 6 ter : le prototype en marche, pas une table.
# `tests/donnee.js` porte les valeurs qui en sortent.
URL_DONNEE2 = "http://localhost:8765/maquette-lancer-donnee.html#donnee2"
PREP_RELEVE = """(() => {
  document.querySelector('#voile').hidden = true;
  const st = document.querySelector('#stage');
  st.style.flex = '0 0 650px'; st.style.height = '650px';
  __lab.taille();
  window.__rel = { on: false, t: [] };
  const r = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => r(t => {
    fn(t);
    if (!window.__rel.on) return;
    // l'estampille de l'IMAGE : le prototype avance sa physique de
    // (ts − précédent), l'état relevé est celui de l'instant `t`
    window.__rel.t.push({ t, phase: __lab.G.phase, b: __lab.G.bodies.map(b => ({
      k: b.k, x: +b.x.toFixed(6), z: +b.z.toFixed(6), y: +b.y.toFixed(6),
      vx: +b.vx.toFixed(6), vz: +b.vz.toFixed(6), vy: +b.vy.toFixed(6),
      air: !!b.air, rest: !!b.rest, dead: !!b.dead })) });
  });
  return 1;
})()"""

def LANCER_RELEVE(bouton, D, decor):
    return """(async () => {
  const dors = ms => new Promise(z => setTimeout(z, ms));
  const G = __lab.G;
  const cv = document.querySelector('#cv'), r = cv.getBoundingClientRect();
  const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: 'touch',
      isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y }));
  G.left = 20; document.querySelector('#voile').hidden = true;
  for (let i = 0; i < 40 && G.phase !== 'aim'; i++) {
    ev('pointerdown', r.width / 2, r.height / 2); ev('pointerup', r.width / 2, r.height / 2);
    await dors(250);
  }
  await dors(2200);
  const bt = Array.from(document.querySelectorAll('button')).find(b => (b.textContent||'').trim() === BOUTON);
  if (bt) bt.click();
  await dors(300);
  G.bodies.length = 0;
  for (const o of DECOR) G.bodies.push({ k: o.k, team: o.team || null, x: o.x,
    y: o.k === 'c' ? 0.02 : 0.045, z: o.z, vx: 0, vy: 0, vz: 0,
    r: o.k === 'c' ? 0.02 : 0.045, m: o.k === 'c' ? 0.04 : 1,
    air: false, rest: true, dead: false, track: [] });
  const q = __lab.proj(0, 0, DIST);
  ev('pointerdown', q.x, q.y + 84);
  await dors(1500);
  const vrai = Math.random; Math.random = () => 0;     // pas de dispersion
  window.__rel.t.length = 0; window.__rel.on = true;
  ev('pointerup', q.x, q.y + 84);
  Math.random = vrai;
  for (let i = 0; i < 400; i++) { await dors(50); if (G.phase === 'measure' || G.phase === 'aim') break; }
  await dors(300); window.__rel.on = false;
  return JSON.stringify({ images: window.__rel.t.length, phase: G.phase });
})()""".replace("BOUTON", json.dumps(bouton)).replace("DIST", str(D)).replace("DECOR", json.dumps(decor))

CAS_RELEVE = [("roulette", "Roulette", 2.0), ("roulette", "Roulette", 3.0),
              ("demi", "Demi-portée", 4.0), ("demi", "Demi-portée", 5.0),
              ("plombee", "Plombée", 6.0), ("plombee", "Plombée", 6.5),
              ("tir", "Tir", 7.5)]

async def relever(sortie="proto-releve.json"):
    s, ws, proc = await ouvrir(URL_DONNEE2, densite=2, ralenti=1)
    out = {}
    try:
        await s.js("""(() => { const b = Array.from(document.querySelectorAll('button')).find(x => /jouer/i.test(x.textContent||'')); if (b) b.click(); return 1; })()""", attendre=False)
        await asyncio.sleep(1.2)
        await s.js(PREP_RELEVE, attendre=False)
        await asyncio.sleep(1.0)
        for cle, bouton, D in CAS_RELEVE:
            # Le prototype plafonne son pas à 50 ms : une image plus longue
            # lui fait PERDRE du temps. On recommence tant que ça arrive.
            for essai in range(5):
                info = await s.js(LANCER_RELEVE(bouton, D, [{"k": "c", "x": 0.0, "z": 13.0}]))
                rel = json.loads(await s.js("JSON.stringify(window.__rel.t)", attendre=False))
                dts = [rel[i]["t"] - rel[i-1]["t"] for i in range(1, len(rel))]
                pire = max(dts) if dts else 0
                if pire <= 40: break
                await asyncio.sleep(1.5)
            print(f"{cle} {D} : {len(rel)} relevés, pire image {pire:.1f} ms")
            out[f"{cle}-{D}"] = rel
            await asyncio.sleep(0.8)
        json.dump(out, open(sortie, "w"))
        print("écrit", sortie)
    finally:
        await ws.close(); proc.terminate()

if __name__ == "__main__":
    quoi = sys.argv[1] if len(sys.argv) > 1 else "mesure"
    chiffre = lambda i, d: int(sys.argv[i]) if len(sys.argv) > i and sys.argv[i].isdigit() else d
    ralenti = chiffre(2, 4)
    coups = chiffre(3, 6)
    if quoi == "releve":
        asyncio.run(relever(sys.argv[2] if len(sys.argv) > 2 else "proto-releve.json"))
    elif quoi == "tressaut":
        asyncio.run(tressaut(ralenti, coups))
    elif quoi == "concurrents":
        sys.exit(asyncio.run(concurrents(sys.argv[2] if len(sys.argv) > 2 else None)) or 0)
    else:
        asyncio.run((mesurer_proto if quoi == "prototype" else mesurer_jeu)(ralenti, coups))
