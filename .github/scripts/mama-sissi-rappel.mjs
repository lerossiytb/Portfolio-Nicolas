// Erinnerung für Mama Sissi: Push um 9.45 Uhr (Zürich), falls das Türchen von heute noch zu ist.
// Secrets: SISSI_PUSH_KEY (privater Schlüssel), SISSI_PUSH_ABO (Code vom Handy, mehrere durch Leerzeichen getrennt)
import webpush from "web-push";
const PUB = "BEwPh05_bBsUVkEeMO4RNyL5BS_36aHrNrbpWnXj8djThdNI8v05826PBVJQqMnsABK2fzQ9kBSUPWffH9ZZNpQ";
const { SISSI_PUSH_KEY: KEY, SISSI_PUSH_ABO: ABO, PLAN, TEST } = process.env;
const zuerich = () => Object.fromEntries(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
  .formatToParts(new Date()).map(p => [p.type, p.value]));
const ende = t => { console.log(t); process.exit(0); };

const z = zuerich(), heute = `${z.year}-${z.month}-${z.day}`, test = TEST === "true";
if (!KEY || !ABO) ende("Noch nicht eingerichtet: SISSI_PUSH_KEY oder SISSI_PUSH_ABO fehlt.");
if (!test) {
  if (heute < "2026-12-27" || heute > "2027-12-25") ende("Ausserhalb des Kalenders.");
  // Zwei Startzeiten (Sommer- und Winterzeit): nur die passende arbeitet
  const versatz = Math.round((Date.UTC(z.year, z.month - 1, z.day, z.hour, z.minute) - Date.now()) / 36e5);
  if (PLAN && PLAN !== (versatz === 1 ? "7 8 * * *" : "7 7 * * *")) ende("Andere Jahreszeit, nichts zu tun.");
  const min = +z.hour * 60 + +z.minute;
  if (min > 12 * 60) ende("Zu spät gestartet, heute keine Erinnerung.");
  if (min < 585) await new Promise(r => setTimeout(r, (585 - min) * 6e4));
  try {
    const r = await fetch("https://abacus.jasoncameron.dev/get/nicolasrossi-ch/sissi-ouvert-" + heute);
    if (r.ok && (await r.json()).value > 0) ende("Schon geöffnet, keine Erinnerung nötig.");
  } catch { console.log("Zähler nicht erreichbar, Erinnerung geht trotzdem raus."); }
}
webpush.setVapidDetails("https://nicolasrossi.ch", PUB, KEY.trim());
let fehler = 0;
for (const code of ABO.trim().split(/\s+/)) {
  try {
    await webpush.sendNotification(JSON.parse(Buffer.from(code, "base64").toString()),
      JSON.stringify({ titel: "Bonjour, Mama Sissi !", text: "Ta petite fenêtre du jour t'attend." }), { TTL: 8 * 3600, urgency: "high" });
    console.log("Erinnerung gesendet.");
  } catch (e) { fehler++; console.log("Nicht gesendet, Status", e.statusCode || "unbekannt", "(404/410: Code auf dem Handy neu erstellen)"); }
}
process.exit(fehler ? 1 : 0);
