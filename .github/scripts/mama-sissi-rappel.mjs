// Benachrichtigung für Mama Sissi: jeden Morgen genau dann, wenn das neue Türchen aufgeht (zwischen 8 und 10 Uhr, Zürich).
// Die Minute kommt aus mamasissi/annee/uhrzeit.js, dieselbe Datei nutzt die App.
// Secret: SISSI_PUSH_KEY (privater Schlüssel). Optional SISSI_PUSH_ABO: neuer Code vom Handy, ersetzt mama-sissi-abo.enc
import webpush from "web-push";
import { createDecipheriv, hkdfSync } from "node:crypto";
import { readFileSync } from "node:fs";
const PUB = "BEwPh05_bBsUVkEeMO4RNyL5BS_36aHrNrbpWnXj8djThdNI8v05826PBVJQqMnsABK2fzQ9kBSUPWffH9ZZNpQ";
const { SISSI_PUSH_KEY: KEY, SISSI_PUSH_ABO, PLAN, TEST } = process.env;
// Der Code vom Handy liegt verschlüsselt daneben und lässt sich nur mit SISSI_PUSH_KEY lesen
const lesen = () => {
  const d = Buffer.from(readFileSync(new URL("./mama-sissi-abo.enc", import.meta.url), "utf8").trim(), "base64");
  const c = createDecipheriv("aes-256-gcm", Buffer.from(hkdfSync("sha256", KEY.trim(), "mama-sissi", "abo", 32)), d.subarray(0, 12));
  c.setAuthTag(d.subarray(12, 28));
  return Buffer.concat([c.update(d.subarray(28)), c.final()]).toString();
};
const zuerich = () => Object.fromEntries(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
  .formatToParts(new Date()).map(p => [p.type, p.value]));
const oeffnet = new Function(readFileSync(new URL("../../mamasissi/annee/uhrzeit.js", import.meta.url), "utf8") + "\nreturn oeffnet")();
const ende = t => { console.log(t); process.exit(0); };

const z = zuerich(), heute = `${z.year}-${z.month}-${z.day}`, test = TEST === "true";
if (!KEY) ende("Noch nicht eingerichtet: SISSI_PUSH_KEY fehlt.");
let ABO = SISSI_PUSH_ABO;
if (!ABO) try { ABO = lesen(); } catch { console.log("SISSI_PUSH_KEY ist nicht der richtige Schlüssel."); process.exit(1); }
if (!test) {
  if (heute < "2026-12-27" || heute > "2027-12-25") ende("Ausserhalb des Kalenders.");
  // Zwei Startzeiten (Sommer- und Winterzeit): nur die passende arbeitet
  const versatz = Math.round((Date.UTC(z.year, z.month - 1, z.day, z.hour, z.minute) - Date.now()) / 36e5);
  if (PLAN && !(versatz === 1 ? ["47 5 * * *", "17 6 * * *"] : ["47 4 * * *", "17 5 * * *"]).includes(PLAN)) ende("Andere Jahreszeit, nichts zu tun.");
  const min = +z.hour * 60 + +z.minute;
  if (min > 12 * 60) ende("Zu spät gestartet, heute keine Benachrichtigung.");
  // Startet GitHub zu spät, geht die Nachricht sofort raus
  const ziel = oeffnet(heute);
  console.log(`Türchen und Benachrichtigung heute um ${Math.floor(ziel / 60)}.${String(ziel % 60).padStart(2, "0")} Uhr.`);
  if (ziel > min) await new Promise(r => setTimeout(r, (ziel - min) * 6e4 - new Date().getSeconds() * 1e3 + 5e3));
  // Zwei Läufe pro Morgen zur Sicherheit: nur der erste sendet
  try {
    const r = await fetch("https://abacus.jasoncameron.dev/hit/nicolasrossi-ch/sissi-gesendet-" + heute, { signal: AbortSignal.timeout(15000) });
    if (r.ok && (await r.json()).value > 1) ende("Heute schon gesendet.");
  } catch { console.log("Zähler nicht erreichbar, Nachricht geht trotzdem raus."); }
}
webpush.setVapidDetails("https://nicolasrossi.ch", PUB, KEY.trim());
const TEXTE = [
  "Ta petite fenêtre du jour t'attend.",
  "Coucou ! Une nouvelle photo est arrivée pour toi.",
  "Toc toc ! Qui se cache derrière la porte aujourd'hui ?",
  "Un petit bonjour de Nicolas t'attend dans le calendrier.",
  "Avec ton café, une petite surprise ?",
  "La porte du jour est prête. Tu viens l'ouvrir ?",
  "J'ai mis une photo pour toi. Va vite voir !",
  "Un sourire t'attend derrière la fenêtre du jour.",
  "Bonne journée ! Ta nouvelle photo est là.",
  "Une pensée pour toi ce matin. Elle est dans le calendrier."
];
// Jeden Tag der nächste Text, damit nie zweimal hintereinander derselbe kommt
const text = TEXTE[Math.floor(Date.UTC(z.year, z.month - 1, z.day) / 864e5) % TEXTE.length];
let fehler = 0;
for (const code of ABO.trim().split(/\s+/)) {
  try {
    await webpush.sendNotification(JSON.parse(Buffer.from(code, "base64").toString()),
      JSON.stringify({ titel: "Bonjour, Mama Sissi !", text }), { TTL: 6 * 3600, urgency: "high" });
    console.log("Benachrichtigung gesendet.");
  } catch (e) { fehler++; console.log("Nicht gesendet, Status", e.statusCode || "unbekannt", "(404/410: Code auf dem Handy neu erstellen)"); }
}
process.exit(fehler ? 1 : 0);
