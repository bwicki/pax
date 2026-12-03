# Changelog

## 0.2.0 — 2026-12-03 · Film mit eigenen Bildern, Vorgabe Deutsch

* **Briefing-Film:** jede der zwölf Szenen hat ein eigenes, leicht bewegtes Bild im Stil Papierschnitt mit Tuschelinien
  (`js/scenes.js`); bisher stand überall dasselbe Bild.
* **Ton:** eigene Aufnahmen je Szene möglich (`filmAudio`), die Szene wechselt am Ende der Aufnahme.
* **Sprache:** Vorgabe ist Deutsch, unabhängig von der Browsersprache; FR und EN über den Umschalter.

## 0.1.0 — 2026-12-03 · Erste Fassung

* Passagierseite mit persönlichem Link: Warteseite, Fahrtseite, Ablauf, Ausrüstung, Tracker-Links, Datenschutz; DE/FR/EN.
* Formular «Deine Angaben»: Vorname, Name, Wohnort; vertraulich und nur für den PIC Gewicht und Einschränkungen, mit Einwilligung.
* Briefing-Film als Bildfolge mit Sprechertext nach AMC1 BOP.BAS.115 (Vorabfassung), Bestätigung «Film gesehen», auch nach gemeinsamem Anschauen.
* Verwaltung: Fahrten, mehrere Treffpunkte je Fahrt, Personen mit Rolle, Pilot-Kennzeichnung, Treffpunkt und Notiz, persönliche Links, Freigabe.
* Worker `pax-api` mit D1: vertrauliche Angaben verschlüsselt, Löschfrist 12 Monate (einstellbar), tägliche Bereinigung.
* Workflows «Setup worker» und «Deploy worker»; Vorschau ohne Server über `?demo=wait` und `?demo=fahrt`.
