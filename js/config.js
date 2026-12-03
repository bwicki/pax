/* PAX-Briefing — Laufzeitkonfiguration (wird vor der App geladen).
 * apiBase: Adresse des Cloudflare Workers. Leer = Vorschau mit Beispieldaten, ohne Server.
 * Der Workflow «Setup worker» trägt die Adresse hier ein.
 */
window.PAX_CONFIG = {
  apiBase: '',
  version: '0.1.0',
  retentionMonths: 12,
  filmSrc: '',   // später: Pfad zum fertigen Film (mp4); leer = Bildfolge
};
