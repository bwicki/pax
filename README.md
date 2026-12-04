# PAX-Briefing — Passagierseite für Ballonfahrten

**App 0.3.1 · README Dok. 261204-05**

Ersetzt den bisherigen Infotext an die Passagiere durch einen persönlichen Link. Die Seite zeigt zuerst eine
Warteseite, nach der Freigabe die Angaben zur Fahrt (eigener Treffpunkt, Start, Wetternotiz, Tracker-Links),
dazu den Briefing-Film mit Bestätigung und ein Formular für die Angaben zum Beförderungsschein.
Nur Heissluft. Dreisprachig DE/FR/EN. Auftritt: Wicki Partners Ballonteam.

**Live:** https://pax.wicki.aero · **Verwaltung:** https://pax.wicki.aero/admin.html · **Repository:** https://github.com/bwicki/pax
**Stack:** HTML/CSS/JS ohne Build-Schritt (GitHub Pages) + Cloudflare Worker mit D1, gleiche Bauart wie `bwicki/ops`.

> **Der Film stützt das Briefing, er ersetzt es nicht.** Nach AMC1 BOP.BAS.115 bleibt das mündliche Briefing
> Sache des Piloten; die Landeposition wird vor dem Start am Korb vorgezeigt und vor der Landung geübt.

---

## Die Seite der Passagiere

| Adresse | Inhalt |
|---|---|
| `/?p=<Kennung>` | persönlicher Link: Warteseite, nach der Freigabe die Fahrtseite |
| `/` | allgemeine Seite mit Film, Ablauf und Ausrüstung (für kurzfristig Zugeteilte) |
| `/?demo=wait`, `/?demo=fahrt` | Vorschau mit Beispieldaten, ohne Server |

Ansichten: Start, `#film`, `#ablauf`, `#ausruestung`, `#angaben`, `#tracker`, `#datenschutz`.

* **Warteseite:** solange die Fahrt ein Entwurf ist. Film, Ablauf, Ausrüstung und das Formular sind schon nutzbar.
* **Fahrtseite:** Wetternotiz, der *eigene* Treffpunkt, Start, Rückkehr, Ballon, Höhe, Temperatur, persönliche Notiz,
  Mitfahrende mit Vornamen (Pilot/innen und Pilot/innen in Ausbildung sind hervorgehoben), Tracker-Links.
* **Angaben:** Vorname, Name, Wohnort für den Beförderungsschein. Abgesetzt «Nur für deinen Piloten»: Gewicht und
  Stichworte zu Einschränkungen, nur mit Einwilligung. Diese Angaben lassen sich über den Link speichern und
  löschen, aber nie wieder auslesen.
* **Film:** dreizehn Szenen mit je einer Illustration (`img/film/<Name>.jpg`, Namen in `filmPics` in `js/config.js`),
  beim Abspielen sanft herangezoomt, mit dem Sprechertext als Untertitel. Fehlt eine Bilddatei, erscheint die gezeichnete
  Szene aus `js/scenes.js`. Die Seiten «Ablauf» und «Anziehen und mitnehmen» zeigen `ablauf.jpg` bzw. `kleidung.jpg`. Ton: eigene
  Aufnahmen je Szene (`filmAudio` in `js/config.js`, Dateien `audio/de/00.m4a` bis `12.m4a`), sonst auf Wunsch die
  Vorlesestimme des Geräts. Am Schluss erscheint «Ja, ich habe den Film gesehen». Wer den Film gemeinsam auf einem anderen Gerät geschaut
  hat, bestätigt auf seinem eigenen Link direkt. Der fertige Film wird in `js/config.js` unter `filmSrc` eingetragen.
* **Nachfahrer** erhalten dieselbe Art Link, ohne Formular.

## Verwaltung

Anmeldung mit dem Kennwort aus dem Secret `ADMIN_PASSWORD` (nach fünf Fehlversuchen 15 Minuten gesperrt, Sitzung 12 Stunden).

1. **Neue Fahrt** anlegen, die wenigen Angaben ausfüllen.
2. **Treffpunkte** anlegen, beliebig viele (Ort, Zeit, Kartenlink, Hinweis).
3. **Personen** erfassen: Vorname, Rolle, Kästchen Pilot, zugeteilter Treffpunkt, persönliche Notiz.
4. **Speichern als Entwurf** erzeugt die persönlichen Links; diese verschicken. Die Passagiere sehen die Warteseite.
5. **Speichern und freigeben**, sobald Startort und Wetter klar sind. Die Links bleiben dieselben.

Je Person zeigt die Verwaltung, ob die Angaben erfasst sind und wann der Film bestätigt wurde; die vertraulichen
Angaben stehen in einem abgesetzten Feld. Meldungen bleiben unten stehen und sind kopierbar.

## Daten und Schutz

* Persönliche Links tragen 22 Zeichen Zufall und sind nicht erratbar.
* Vertrauliche Angaben liegen in einer eigenen Tabelle, mit AES-GCM verschlüsselt (Secret `ENC_KEY`), und sind nur
  mit der Verwaltungs-Anmeldung lesbar. Löschung: 12 Monate nach dem Fahrtdatum (in den Einstellungen änderbar),
  täglich um 03:17 UTC; beim Entfernen einer Person oder Fahrt sofort.
* Namen, Wohnort und «Film gesehen» bleiben erhalten (später Übergabe an ops).
* Keine Cookies, keine Dienste Dritter, Schriften liegen im Repository.

## Einrichtung (einmalig, ohne lokalen Rechner)

1. GitHub → Repository `pax` → Settings → Secrets and variables → Actions → fünf Secrets anlegen:
   `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` (dieselben wie bei ops), `SESSION_SECRET` und `ENC_KEY`
   (je eine Zufallszeichenkette, mindestens 32 Zeichen), `ADMIN_PASSWORD` (mindestens 6 Zeichen; Schutz vor Durchprobieren: Sperre nach fünf Fehlversuchen).
2. GitHub → Actions → **Setup worker** → Run workflow.
3. Nach 1–2 Minuten `https://pax.wicki.aero/admin.html` öffnen und anmelden.

Der Workflow legt die Datenbank `pax` an, spielt das Schema ein, deployt den Worker `pax-api`, setzt die Secrets und
trägt die Worker-Adresse in `js/config.js` ein. `ENC_KEY` sicher aufbewahren: ohne ihn sind gespeicherte vertrauliche
Angaben nicht mehr lesbar. Spätere Änderungen unter `worker/` deployt **Deploy worker** automatisch.

## Schnittstelle des Workers

| Methode und Pfad | Zweck |
|---|---|
| `GET /api/health` | Zustand, Version, Secrets vorhanden |
| `GET /api/p/:kennung` | Warte- oder Fahrtseite einer Person (nie vertrauliche Angaben) |
| `PUT /api/p/:kennung` | Namen, Wohnort; vertrauliche Angaben schreiben oder löschen |
| `POST /api/p/:kennung/film` | «Film gesehen» |
| `POST /api/admin/login` | Anmeldung |
| `GET, POST /api/admin/flights` | Liste, neue Fahrt |
| `GET, PUT, DELETE /api/admin/flights/:id` | ganze Fahrt mit Treffpunkten und Personen |
| `GET, PUT /api/admin/settings` | Löschfrist, Vorgabe Tracker-Links |

## Offen

* Tonaufnahmen zum Briefing-Film (Drehbuch in `docs/`), Tonspuren FR/EN
* Übergabe aus ops: Fahrtdaten nach pax, Durchsicht und Freigabe über einen Knopf in ops, Namen in den Beförderungsschein
* Freigabe der französischen und englischen Texte
* Offline-Betrieb (PWA), Eintrag im Portal mit Aufrufzähler

## Lizenz

Alle Rechte vorbehalten, Quelltext zur Einsicht; siehe `LICENSE`. Schriften Nunito und Caveat unter SIL OFL 1.1 (`fonts/`).
