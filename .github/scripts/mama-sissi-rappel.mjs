// Erinnerung für Mama Sissi: Push jeden Morgen zu einer anderen Zeit zwischen 8 und 10 Uhr (Zürich),
// falls das Türchen von heute noch zu ist.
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
  if (PLAN && PLAN !== (versatz === 1 ? "17 6 * * *" : "17 5 * * *")) ende("Andere Jahreszeit, nichts zu tun.");
  const min = +z.hour * 60 + +z.minute;
  if (min > 12 * 60) ende("Zu spät gestartet, heute keine Erinnerung.");
  // Zufällige Minute zwischen 8.00 und 9.50, bei verspätetem Start zwischen jetzt und 9.50
  const von = Math.max(480, min), ziel = von + Math.floor(Math.random() * Math.max(1, 591 - von));
  console.log(`Erinnerung heute um ${Math.floor(ziel / 60)}.${String(ziel % 60).padStart(2, "0")} Uhr, falls noch nicht geöffnet.`);
  if (ziel > min) await new Promise(r => setTimeout(r, (ziel - min) * 6e4));
  try {
    const r = await fetch("https://abacus.jasoncameron.dev/get/nicolasrossi-ch/sissi-ouvert-" + heute);
    if (r.ok && (await r.json()).value > 0) ende("Schon geöffnet, keine Erinnerung nötig.");
  } catch { console.log("Zähler nicht erreichbar, Erinnerung geht trotzdem raus."); }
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
  "Bonne journée ! N'oublie pas ta petite fenêtre.",
  "Une pensée pour toi ce matin. Elle est dans le calendrier."
];
// Jeden Tag der nächste Text, damit nie zweimal hintereinander derselbe kommt
const text = TEXTE[Math.floor(Date.UTC(z.year, z.month - 1, z.day) / 864e5) % TEXTE.length];
let fehler = 0;
for (const code of ABO.trim().split(/\s+/)) {
  try {
    await webpush.sendNotification(JSON.parse(Buffer.from(code, "base64").toString()),
      JSON.stringify({ titel: "Bonjour, Mama Sissi !", text }), { TTL: 6 * 3600, urgency: "high" });
    console.log("Erinnerung gesendet.");
  } catch (e) { fehler++; console.log("Nicht gesendet, Status", e.statusCode || "unbekannt", "(404/410: Code auf dem Handy neu erstellen)"); }
}
process.exit(fehler ? 1 : 0);
