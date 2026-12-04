# Changelog

## 0.3.1 — 2026-12-04 · Reihenfolge

* **Briefing-Film:** «Im Korb bleiben» steht neu hinter «Landeposition».
* **Bilder (ohne Codeänderung, 04.12.2026):** zehn Illustrationen in `img/film/` (1600×900); Kleidung, Rauchen, Haltegriffe
  und Gepäck folgen und zeigen bis dahin die gezeichnete Ersatzszene.

## 0.3.0 — 2026-12-04 · Illustrationen, dreizehn Szenen, Texte nachgeführt

* **Briefing-Film:** je Szene eine Illustration aus `img/film/` (Namen in `filmPics`), beim Abspielen sanft herangezoomt.
  Solange eine Bilddatei fehlt, erscheint die bisherige gezeichnete Szene.
* **Neue Szene «Nur für den Piloten»** (Brenner, Leinen, Ventile, Gasflaschen); «Haltegriffe» nennt neu auch die Brennerstützen.
  Der Film hat damit dreizehn Szenen; eigene Tonaufnahmen heissen `00` bis `12`.
* **Texte (DE/FR/EN):** Mithelfen beim Füllen am Startplatz, Kamera am Riemen um den Hals, «Im Korb bleiben, bis der Pilot
  es sagt», Schluss mit «Guet Land».
* **Infoseiten:** «So läuft eine Ballonfahrt ab» und «Anziehen und mitnehmen» zeigen oben eine Illustration (`flowPic`, `gearPic`).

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
