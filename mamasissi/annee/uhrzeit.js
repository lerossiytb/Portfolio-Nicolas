// Wann das Türchen aufgeht: jeden Tag eine andere Minute zwischen 8.00 und 9.50 Uhr, fest aus dem Datum berechnet.
// Die App und der Versand (.github/scripts/mama-sissi-rappel.mjs) nutzen dieselbe Datei, darum passen Türchen und Benachrichtigung zusammen.
function oeffnet(datum){let h=2166136261;for(const c of datum)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return 480+(h>>>0)%111}
