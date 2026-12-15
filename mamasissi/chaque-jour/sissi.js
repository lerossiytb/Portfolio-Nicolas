/* Petites fonctions communes : date en Suisse, accès à Supabase. */
(function () {
  const C = window.SISSI || {};
  const pad = n => String(n).padStart(2, "0");
  const S = {
    C,
    on: !!(C.url && C.key && window.supabase),
    todayISO() {
      const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      return p.slice(0, 10);
    },
    addDays(iso, n) {
      const d = new Date(iso + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    },
    parts(iso) { const [y, m, d] = iso.split("-").map(Number); return { y, m, d }; },
    frDate(iso, withDay) {
      const d = new Date(iso + "T12:00:00Z");
      return new Intl.DateTimeFormat("fr-CH", { timeZone: "UTC", weekday: withDay ? "long" : undefined, day: "numeric", month: "long" }).format(d);
    },
    pad
  };
  if (S.on) {
    S.db = window.supabase.createClient(C.url, C.key, { auth: { persistSession: false } });
    S.publicUrl = path => S.db.storage.from(C.bucket).getPublicUrl(path).data.publicUrl;
  }
  window.S = S;
})();
