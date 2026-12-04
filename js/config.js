/* PAX-Briefing — Laufzeitkonfiguration (wird vor der App geladen).
 * apiBase: Adresse des Cloudflare Workers. Leer = Vorschau mit Beispieldaten, ohne Server.
 * Der Workflow «Setup worker» trägt die Adresse hier ein.
 */
window.PAX_CONFIG = {
  apiBase: 'https://pax-api.balthasar.workers.dev',
  version: '0.3.1',
  retentionMonths: 12,
  filmSrc: '',   // optional: Pfad zu einer Filmdatei (mp4); leer = Bildfolge
  filmAudio: {}, // eigene Tonaufnahmen je Sprache, z. B. { de: 'audio/de/' } mit 00.m4a bis 12.m4a
  filmAudioExt: 'm4a',
  // Illustrationen: <picBase><Name>.<picExt>. filmPics in der Reihenfolge von film[] in js/i18n.js.
  // Fehlt eine Datei, zeigt der Film die gezeichnete Szene aus js/scenes.js, die Infoseiten kein Bild.
  picBase: 'img/film/', picExt: 'jpg',
  filmPics: ['willkommen', 'startplatz', 'kleidung', 'rauchen', 'haltegriffe', 'nur-pilot', 'gepaeck', 'landeposition', 'im-korb-bleiben', 'nach-der-landung', 'besondere-ausruestung', 'eine-bitte', 'gute-fahrt'],
  flowPic: 'ablauf', gearPic: 'kleidung',
};
