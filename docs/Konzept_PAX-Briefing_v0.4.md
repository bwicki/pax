---
title: "Konzept PAX-Briefing-WebApp (pax.wicki.aero)"
subtitle: "Version 0.4 – Stand 03.12.2026 – Wicki Partners Ballonteam"
lang: de-CH
---

# 1 Kernaussage

Ein Link auf pax.wicki.aero ersetzt den bisherigen WhatsApp-Infotext. Der Passagier findet dort eine Warteseite, sobald freigegeben die Angaben zu seiner Fahrt, einen Briefing-Film von rund 2.5 Minuten und ein Formular für seine Angaben. Nur Heissluft, Absender Wicki Partners Ballonteam.

Zwei Punkte sind heikel und bestimmen die Bauweise:

- **Gesundheitsangaben.** Gewicht und Stichworte zu körperlichen Einschränkungen sind Gesundheitsdaten und damit besonders schützenswerte Personendaten. Sie brauchen eine ausdrückliche Einwilligung, einen Zugang nur für den Piloten und eine feste Löschfrist (entschieden: 12 Monate).
- **Film und Bestätigung.** Sie stützen das Briefing, ersetzen aber das mündliche Briefing und das Vorzeigen der Landeposition am Korb nicht (AMC1 BOP.BAS.115).

# 2 Entscheide

| Thema | Entscheid |
|---|---|
| Stil | F Papierschnitt mit zeichnerischen Elementen aus G (Tuschelinien, Handschrift); keine Figur |
| Teil 1 | Fahrtseite mit wenigen konkreten Angaben pro Fahrt, Rest Standard |
| Teil 2 | Lehrfilm, etwa 2.5 Minuten, synthetische Stimme, Bestätigung am Schluss |
| Ballonart | Nur Heissluft |
| Absender | Wicki Partners Ballonteam |
| Adresse | pax.wicki.aero, Repository bwicki/pax |
| Backend | Vorerst eigenes Backend für pax; später Übertragung der Fahrtdaten aus ops, Durchsicht und Freigabe über einen Knopf in ops |
| Angaben Passagier | Vorname, Name, Wohnort (Beförderungsschein); vertraulich, nur für den PIC: Gewicht, Stichworte zu Einschränkungen |
| Erfassung | Jeder Passagier einzeln |
| Entwürfe | L1 bis L3 abgenommen |
| Inhalt Film | Nach BOP.BAS.115 mit AMC1 und GM1 |
| Löschfrist vertrauliche Angaben | 12 Monate nach der Fahrt |
| Treffpunkte | Pro Fahrt mehrere möglich, jede Person einem zugeteilt |
| Kennzeichnung | Pro Person ankreuzbar: Pilot oder angehender Pilot |
| Nachfahrer | Gleicher Link wie Passagiere |
| Sichtbarkeit | Mitfahrende sehen einander mit Vornamen |
| Cloudflare | Gleiches Konto wie ops, Einrichtung über GitHub-Workflow |
| Repository | Claude committet direkt in bwicki/pax |
| Aufbewahrung | Namen bleiben in ops erhalten |
| Dritte Piloten | Allenfalls später |
| Ablage | Dropbox «049 PAX Briefing WebAPP» |

# 3 Die drei Zustände des Links

Der Passagier erhält einen persönlichen Link. Was er sieht, hängt vom Stand der Fahrt ab.

| Zustand | Auslöser | Inhalt |
|---|---|---|
| Warteseite | Link verschickt, Fahrt noch nicht freigegeben | Begrüssung, Hinweis «Deine Fahrt ist in Planung», Briefing-Film, Ablauf einer Ballonfahrt, Ausrüstung, Formular «Deine Angaben» |
| Fahrtseite | Du gibst die Fahrt frei | Zusätzlich die konkreten Angaben zur Fahrt und die Tracker-Links |
| Nach der Fahrt | Fahrtdatum vorbei | Dank, Tracker-Links entfallen; vertrauliche Angaben werden 12 Monate nach der Fahrt gelöscht |

Ohne persönlichen Link zeigt pax.wicki.aero die allgemeine Warteseite mit Film und Standardinformationen, für kurzfristig zugeteilte Passagiere.

# 4 Inhalt der Fahrtseite

Abgeleitet aus deinem Infotext vom 24.08.2025.

**Pro Fahrt, von dir erfasst (wenige Worte):**

| Feld | Beispiel aus dem Infotext |
|---|---|
| Datum | Sonntag, 24.08.2025 |
| Wettereinschätzung, freier Text | Nordwestlage in der Höhe, unten eher SE-Strömung; gute Verhältnisse |
| Startgebiet oder Startort | Zentraler Thurgau, genauer Ort am Vorabend |
| Treffpunkte, je mit Zeit und Kartenlink (einer oder mehrere) | 04:30, Katzenrüti, CH-Rümlang |
| Startzeit | ca. 06:15 |
| Rückkehr | ca. 11:30 bis 12:00 |
| Typ der Fahrt und Ballon | Ausbildungsballon HB-QWZ |
| Fahrtprofil | bis ca. 2’500 m ü. M. |
| Temperatur am Start | ca. 12 °C |
| Stand und nächstes Update | automatisch, plus freier Hinweis |

**Pro Person:** Rolle (Passagier oder Nachfahrer), zugeteilter Treffpunkt, Kästchen «Pilot / angehender Pilot», optional eine persönliche Notiz (z. B. Abholung zu Hause mit Zeit).

**Treffpunkte:** Pro Fahrt legst du beliebig viele Treffpunkte an (Ort, Zeit, Kartenlink, kurzer Hinweis). Jede Person wird genau einem zugeteilt; mehrere Personen können denselben haben. Neue Personen erhalten den ersten Treffpunkt als Vorgabe. Jede Person sieht nur ihren eigenen Treffpunkt und unter «Mit dir unterwegs» die Vornamen der anderen.

**Standard, aus Textbausteinen:**

- Ausrüstung: Jeans oder Trekkinghose, gute Schuhe, Käppi gegen die Hitzeabstrahlung des Brenners, Sonnenbrille, Softshell und leichte Überzugsjacke, Zwiebelschalenprinzip
- Gepäck: kleiner Rucksack mit Fotoausrüstung, Wasser, etwas Kleinem zum Essen
- Tracker-Links für Daheimgebliebene: Garmin, Flightradar24 mit Kennzeichen, APRS; Kennzeichen und Rufzeichen kommen aus dem gewählten Ballon
- Ablauf einer Ballonfahrt, häufige Fragen

Nachfahrer erhalten dieselbe Art Link. Für sie ist der Film freiwillig und das Formular entfällt.

# 5 Angaben des Passagiers

| Angabe | Zweck | Sichtbar für | Aufbewahrung |
|---|---|---|---|
| Vorname, Name, Wohnort | Beförderungsschein | Pilot, Beförderungsschein | Bleibt in ops erhalten |
| Gewicht | Tragkraftrechnung | Nur PIC | Löschung 12 Monate nach der Fahrt |
| Stichworte zu Einschränkungen (freiwillig) | Beurteilung durch den PIC | Nur PIC | Löschung 12 Monate nach der Fahrt |
| Film gesehen, Zeitpunkt | Nachweis für dich | Pilot | Mit der Fahrt in ops |

Umsetzung der Vertraulichkeit:

- Einwilligung als eigenes Kästchen direkt bei den vertraulichen Feldern, mit Hinweis, wer sie sieht
- Vertrauliche Felder in einer eigenen Tabelle, nur mit Piloten-Anmeldung abrufbar, nie in Links, Exporten oder im Beförderungsschein
- Automatische Löschung 12 Monate nach dem Fahrtdatum; die Frist ist in den Einstellungen änderbar und steht in der Datenschutzerklärung
- Kurze Datenschutzerklärung auf der Seite

# 6 Briefing-Film

- Länge etwa 2.5 Minuten, also rund 330 gesprochene Wörter auf Deutsch
- Stil wie die Seite: Papierschnitt mit Tuschelinien, ohne Figur; Humor über Situationen, nicht über eine Hauptfigur
- Acht kurze Szenen entlang der Themen nach AMC1 BOP.BAS.115; je Szene 15 bis 20 Sekunden
- Synthetische Stimme, drei Tonspuren (DE, FR, EN), Untertitel
- Hoch- und Querformat, Handy und Tablet, vorab ladbar
- Schlussszene: «Am Korb zeigt dir dein Pilot die Landeposition.»
- Danach freundlicher Abschluss mit einem Knopf «Ja, ich habe den Film gesehen»

Der Inhalt folgt AMC1 BOP.BAS.115 Bst. (b) Ziff. 1 bis 8; Ziff. 9 (Sauerstoff) entfällt bei Heissluft, Ziff. 10 nur falls zutreffend. Das Drehbuch liegt als eigenes Dokument vor (Drehbuch_Briefing-Film_v0.1).

# 7 Backend

**Phase 1, eigenes Backend für pax:** Cloudflare Worker mit Datenbank D1, gleiche Technik wie ops. Verwaltungsseite pax.wicki.aero/admin mit Anmeldung: Fahrt anlegen, Passagiere und Nachfahrer erfassen, persönliche Links erzeugen, freigeben, Übersicht «Angaben erfasst» und «Film gesehen».

**Phase 2, Anbindung an ops:** ops überträgt die Fahrtdaten aus dem Briefing an pax. In ops öffnet ein Knopf die Vorschau der Passagierseite; du siehst sie durch und gibst sie frei. Namen und Wohnort fliessen von pax in den Beförderungsschein in ops. Das Gewicht kann in die Tragkraftrechnung fliessen, bleibt aber auf den PIC beschränkt.

Damit Phase 2 ohne Umbau gelingt, verwendet pax von Anfang an dieselben Feldnamen und dieselbe Fahrt-Kennung wie ops.

# 8 Datenmodell und Abnahmekriterien für Version 0.1.0

| Tabelle | Felder |
|---|---|
| Fahrt | Kennung (wie ops), Datum, Wettertext, Startgebiet, Startzeit, Rückkehr, Typ, Ballon, Fahrtprofil, Temperatur, Hinweis, Status (Entwurf / freigegeben), Stand |
| Treffpunkt | Fahrt, Bezeichnung, Zeit, Kartenlink, Hinweis, Reihenfolge |
| Person | Fahrt, Link-Kennung, Rolle, Treffpunkt, Pilot/angehender Pilot, Notiz, Vorname, Name, Wohnort, Film gesehen am |
| Vertraulich | Person, Gewicht, Einschränkungen, Einwilligung am, Löschdatum |
| Ballon | Kennzeichen, Tracker-Links |

Abnahmekriterien:

1. Ein persönlicher Link zeigt vor der Freigabe die Warteseite, danach die Fahrtseite, ohne dass sich der Link ändert.
2. Zwei Personen derselben Fahrt mit verschiedenen Treffpunkten sehen je nur den eigenen.
3. Vertrauliche Angaben sind ohne Piloten-Anmeldung über keine Adresse abrufbar.
4. Der Knopf «Film gesehen» erscheint erst am Filmende; Zeitpunkt steht in der Verwaltung.
5. Alle Seiten sind auf dem Handy im Hochformat ohne seitliches Scrollen bedienbar, in DE, FR und EN.
6. Verwaltung: Fahrt anlegen, Treffpunkte und Personen erfassen, Links kopieren, freigeben, in unter 3 Minuten.

# 9 Vorgehen

1. Abnahme des Drehbuchs
2. Version 0.1.0: Seiten, Formular, Verwaltung, Backend, Einrichtung über GitHub-Workflow
3. Film DE, danach FR und EN
4. Anbindung an ops

# 10 Offene Fragen

1. Was bewirkt das Kästchen «Pilot / angehender Pilot»? (nur Kennzeichnung für dich / eigene Inhalte / Film freiwillig)
2. Gibt es Notausrüstung für Passagiere nach Ziff. 10? (nein / welche)
3. Gilt die Löschfrist von 12 Monaten auch für «Film gesehen»? (ja / bleibt in ops)

# Quellen

- BOP.BAS.115 mit AMC1 und GM1: https://balloonwiki.org/luftrecht/doku.php/en/bop.bas/115
- BAZL, Ballonbetrieb Part-BOP: https://www.bazl.admin.ch/en/bop
