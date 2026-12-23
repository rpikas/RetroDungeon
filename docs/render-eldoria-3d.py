"""Renders Eldoria's 3D creature models to PNG files (headless Chromium via Playwright).
Usage: python docs\\render-eldoria-3d.py <outdir> <name> [<name> ...]   (names are creature names as Eldoria knows them)
        python docs\\render-eldoria-3d.py <outdir> --eq                  (every EverQuest monster)
Each picture is <outdir>\\<name without non-word characters>.png."""
import base64, functools, glob, http.server, json, os, re, sys, threading
from playwright.sync_api import sync_playwright

REPO = r"C:\Users\rober\source\repos\RetroDungeon"
WEB = REPO + r"\Adnd.Game\Eldoria\web"

PAGE = """<!doctype html><html><body style="margin:0;background:#000">
<script type="module">
import * as THREE from './lib/three.module.js';
import { createCreature } from './creatures.js';
const W = 640, H = 640;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x6a5a48, 1.5));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(4, 7, 6); scene.add(sun);
const fill = new THREE.DirectionalLight(0x9ab0ff, 0.8); fill.position.set(-5, 2, -3); scene.add(fill);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bounds = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
window.shoot = async name => {
  const rand = Math.random; let seed = 7; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; // repeatable variation (a constant would give every GLB material the same UUID)
  const m = createCreature(THREE, name);
  const dark = /wisp/i.test(name);
  renderer.setClearColor(dark ? 0x141a30 : 0x000000, dark ? 1 : 0);
  camera.clearViewOffset();
  const holder = new THREE.Group(); holder.add(m); scene.add(holder);
  let last = '', stable = 0;
  for (let i = 0; i < 60 && stable < 4; i++) {
    await sleep(250);
    m.userData.tick?.(0.4);
    const b = bounds(m); const key = [b.min.x, b.max.x, b.min.y, b.max.y, b.max.z].map(v => v.toFixed(2)).join();
    stable = key === last ? stable + 1 : 0; last = key;
  }
  if (m.children[0]?.userData?.body) for (let i = 0; i < 40; i++) { await sleep(250); m.userData.tick?.(0.4); } // figures load GLB head/body/armor asynchronously
  m.userData.tick?.(0.4);
  const b = bounds(m), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  holder.rotation.y = window.YAW ?? 0.65;
  const bb = bounds(holder), cc = bb.getCenter(new THREE.Vector3()), ss = bb.getSize(new THREE.Vector3());
  const r = Math.max(ss.length() * 0.5, 0.3);
  const dist = r / Math.sin(THREE.MathUtils.degToRad(15)) * 0.95;
  camera.position.set(cc.x, cc.y + r * 0.35, cc.z + dist);
  camera.lookAt(cc);
  renderer.render(scene, camera);
  if (!dark) {
    // Zoom in on the creature so every picture fills the frame.
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
    const g2 = c2.getContext('2d'); g2.drawImage(renderer.domElement, 0, 0);
    const px = g2.getImageData(0, 0, W, H).data;
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 > x0 && y1 > y0) {
      const sq = Math.max(x1 - x0, y1 - y0) * 1.1;
      camera.setViewOffset(W, H, (x0 + x1) / 2 - sq / 2, (y0 + y1) / 2 - sq / 2, sq, sq);
      renderer.render(scene, camera);
    }
  }
  window.__last = holder; window.__r = { renderer, scene, camera };
  const url = renderer.domElement.toDataURL('image/png');
  Math.random = rand;
  scene.remove(holder);
  holder.traverse(o => { o.geometry?.dispose?.(); });
  return url;
};
window.ready = true;
</script></body></html>"""


def eq_names():
    names = []
    for f in sorted(glob.glob(REPO + r"\Adnd.Data\Monsters\EQ*.json")):
        names += [m["Name"] for m in json.load(open(f, encoding="utf-8-sig"))["Monsters"]]
    return sorted(set(names), key=str.lower)


def main():
    out, args = sys.argv[1], sys.argv[2:]
    names = eq_names() if args == ["--eq"] else args
    os.makedirs(out, exist_ok=True)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=WEB)
    handler.log_message = lambda *a, **k: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        page = br.new_page(viewport={"width": 640, "height": 640})
        page.on("pageerror", lambda e: print("PAGE ERROR", e))
        if os.environ.get("ELDORIA_LOG"): page.on("console", lambda m: print("LOG", m.text[:300]))
        page.route(base + "/__render.html", lambda r: r.fulfill(body=PAGE, content_type="text/html"))
        page.goto(base + "/__render.html")
        page.wait_for_function("window.ready === true", timeout=60000)
        if os.environ.get("ELDORIA_YAW"):
            page.evaluate("y => { window.YAW = y; }", float(os.environ["ELDORIA_YAW"]))
        for n in names:
            url = page.evaluate("n => window.shoot(n)", n)
            path = os.path.join(out, re.sub(r"\W", "", n) + ".png")
            open(path, "wb").write(base64.b64decode(url.split(",", 1)[1]))
            print("ok", n, flush=True)
            if os.environ.get("ELDORIA_EVAL"):
                r = page.evaluate(os.environ["ELDORIA_EVAL"])
                if str(r).startswith("data:image"): open(os.path.join(out, "eval.png"), "wb").write(base64.b64decode(r.split(",", 1)[1]))
                else: print(r)
        br.close()


main()

