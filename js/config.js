/* PAX-Briefing — Laufzeitkonfiguration (wird vor der App geladen).
 * apiBase: Adresse des Cloudflare Workers. Leer = Vorschau mit Beispieldaten, ohne Server.
 * Der Workflow «Setup worker» trägt die Adresse hier ein.
 */
window.PAX_CONFIG = {
  apiBase: '',
  version: '0.2.0',
  retentionMonths: 12,
  filmSrc: '',   // optional: Pfad zu einer Filmdatei (mp4); leer = gezeichnete Szenen aus js/scenes.js
  filmAudio: {}, // eigene Tonaufnahmen je Sprache, z. B. { de: 'audio/de/' } mit 00.m4a bis 11.m4a
  filmAudioExt: 'm4a',
};
