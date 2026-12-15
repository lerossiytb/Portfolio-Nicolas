// Holt die Bilder aus dem geteilten Google-Fotos-Album "Pour Mama Sissi"
// und schreibt sie nach <ordner>/photos.json (Branch "sissi-album").
// Aufruf: ALBUM_URL=https://photos.app.goo.gl/... node sissi-album.mjs <ordner>
// Hinweis: Google bietet dafür keine offizielle Schnittstelle mehr; gelesen wird
// die öffentliche Albumseite, wie sie jeder mit dem Link sieht.
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2] || ".";
const file = path.join(dir, "photos.json");
const url = process.env.ALBUM_URL;
if (!url) { console.error("ALBUM_URL fehlt"); process.exit(1); }

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const res = await fetch(url, { redirect: "follow", headers: { "user-agent": UA, "accept-language": "fr-CH,fr;q=0.9" } });
if (!res.ok) throw new Error("Album nicht erreichbar: HTTP " + res.status);
const html = await res.text();

// Die Daten stecken in AF_initDataCallback({key: 'ds:1', ... data: [...]})
function blocks(src) {
  const out = [];
  const re = /AF_initDataCallback\(\{key: '(ds:\d+)'.*?data:/gs;
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex, depth = 0, inStr = false, start = i;
    for (; i < src.length; i++) {
      const c = src[i];
      if (inStr) { if (c === "\\") i++; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === "[" || c === "{") depth++;
      else if (c === "]" || c === "}") { depth--; if (depth === 0) { i++; break; } }
    }
    try { out.push([m[1], JSON.parse(src.slice(start, i))]); } catch (e) {}
  }
  return out;
}

let items = [];
for (const [, data] of blocks(html)) {
  const list = Array.isArray(data) && Array.isArray(data[1]) ? data[1] : null;
  if (!list) continue;
  for (const e of list) {
    if (!Array.isArray(e) || typeof e[0] !== "string" || !Array.isArray(e[1]) || typeof e[1][0] !== "string") continue;
    if (!/googleusercontent\.com/.test(e[1][0])) continue;
    const s = JSON.stringify(e);
    items.push({
      id: e[0],
      url: e[1][0],
      w: e[1][1] || 0,
      h: e[1][2] || 0,
      taken: typeof e[2] === "number" ? e[2] : null,
      added: typeof e[5] === "number" ? e[5] : null,
      video: /"76647426"|video/i.test(s.slice(0, 4000)) && !/"76647426":null/.test(s)
    });
  }
  if (items.length) break;
}
console.log("Im Album gefunden:", items.length);
if (!items.length) {
  fs.writeFileSync(path.join(dir, "debug.txt"), html.slice(0, 200000));
  throw new Error("Keine Bilder erkannt (Albumseite hat sich vielleicht geändert)");
}

// Alte Liste lesen, damit "zuerst gesehen" erhalten bleibt
let old = [];
try { old = JSON.parse(fs.readFileSync(file, "utf8")).photos || []; } catch (e) {}
const seen = new Map(old.map(p => [p.id, p]));
const now = Date.now();

// Videos sicher erkennen: "=dv" liefert bei Videos eine Videodatei
async function isVideo(u) {
  try {
    const r = await fetch(u + "=dv", { method: "GET", headers: { "user-agent": UA, range: "bytes=0-1" }, redirect: "follow" });
    return r.ok && /^video\//.test(r.headers.get("content-type") || "");
  } catch (e) { return false; }
}

const photos = [];
for (const it of items) {
  const prev = seen.get(it.id);
  const video = prev && typeof prev.video === "boolean" ? prev.video : (it.video || await isVideo(it.url));
  photos.push({ ...it, video, seen: prev?.seen || now });
}
photos.sort((a, b) => (a.added || a.seen) - (b.added || b.seen));
fs.writeFileSync(file, JSON.stringify({ updated: now, photos }, null, 1));
console.log("Gespeichert:", photos.length, "davon Videos:", photos.filter(p => p.video).length);
