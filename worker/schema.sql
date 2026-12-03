-- PAX-Briefing — Schema (D1 / SQLite). Wiederholbar (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS flights (
  id TEXT PRIMARY KEY,
  ops_id TEXT,                 -- Kennung des Briefings in ops (Phase 2)
  date TEXT NOT NULL,          -- YYYY-MM-DD
  weather TEXT, area TEXT, takeoff TEXT, back TEXT, kind TEXT, balloon TEXT,
  profile TEXT, temp TEXT, hint TEXT, trackers TEXT,
  status TEXT NOT NULL DEFAULT 'draft',   -- draft | released
  updated_at INTEGER, created_at INTEGER
);
CREATE TABLE IF NOT EXISTS meeting_points (
  id TEXT PRIMARY KEY, flight_id TEXT NOT NULL,
  name TEXT, time TEXT, map_url TEXT, hint TEXT, pos INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS mp_flight ON meeting_points(flight_id);
CREATE TABLE IF NOT EXISTS persons (
  id TEXT PRIMARY KEY, flight_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,            -- persönlicher Link
  role TEXT NOT NULL DEFAULT 'pax',      -- pax | retrieve
  pilot_status TEXT NOT NULL DEFAULT '', -- '' | trainee | pilot (reine Information)
  meeting_point_id TEXT, note TEXT,
  first_name TEXT, last_name TEXT, city TEXT,
  film_seen_at INTEGER, data_at INTEGER, pos INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS persons_flight ON persons(flight_id);
-- Vertraulich (nur PIC): AES-GCM-verschlüsselt, eigene Tabelle, nie über den persönlichen Link lesbar
CREATE TABLE IF NOT EXISTS confidential (
  person_id TEXT PRIMARY KEY, data TEXT NOT NULL,
  consent_at INTEGER NOT NULL, delete_after TEXT NOT NULL   -- YYYY-MM-DD
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS login_fails (at INTEGER NOT NULL);
