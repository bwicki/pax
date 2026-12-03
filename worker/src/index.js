/* PAX-Briefing — Cloudflare Worker (API). © 2026 Balthasar Wicki, Wicki Aero GmbH. Siehe LICENSE.
 *
 * Öffentlich (persönlicher Link, 22 Zeichen Zufall):
 *   GET  /api/health
 *   GET  /api/p/:token          Warteseite oder Fahrtseite — nie vertrauliche Angaben
 *   PUT  /api/p/:token          Vorname, Name, Wohnort; vertrauliche Angaben (nur schreibend)
 *   POST /api/p/:token/film     «Film gesehen»
 * Verwaltung (Authorization: Bearer <Sitzung>, HMAC-signiert, 12 h):
 *   POST /api/admin/login       { password }  — gegen das Worker-Secret ADMIN_PASSWORD
 *   GET  /api/admin/flights     Liste
 *   POST /api/admin/flights     neue Fahrt
 *   GET|PUT|DELETE /api/admin/flights/:id   ganze Fahrt mit Treffpunkten und Personen
 *   GET|PUT /api/admin/settings
 * Secrets: SESSION_SECRET, ENC_KEY, ADMIN_PASSWORD.
 */
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const rnd = (n) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
const str = (v, max = 200) => (v == null ? '' : String(v).trim().slice(0, max));
const today = () => new Date().toISOString().slice(0, 10);

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
/** Vergleich ohne Laufzeitunterschied (über HMAC beider Werte). */
async function safeEqual(env, a, b) {
  const [x, y] = await Promise.all([hmac(env.SESSION_SECRET, `cmp:${a}`), hmac(env.SESSION_SECRET, `cmp:${b}`)]);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.min(x.length, y.length); i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
async function aesKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode(env.ENC_KEY));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function seal(env, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), enc.encode(JSON.stringify(obj)));
  return `${b64u(iv)}.${b64u(ct)}`;
}
async function unseal(env, s) {
  try {
    const [iv, ct] = String(s).split('.');
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(iv) }, await aesKey(env), unb64u(ct))));
  } catch { return null; }
}

const SESSION_MS = 12 * 3600 * 1000;
async function makeSession(env) {
  const payload = `admin.${Date.now() + SESSION_MS}`;
  return `${payload}.${await hmac(env.SESSION_SECRET, payload)}`;
}
async function isAdmin(env, req) {
  const m = /^Bearer (admin\.(\d+))\.([A-Za-z0-9_-]+)$/.exec(req.headers.get('Authorization') || '');
  if (!m || Number(m[2]) < Date.now()) return false;
  return (await hmac(env.SESSION_SECRET, m[1])) === m[3];
}

const DEFAULT_SETTINGS = {
  retention_months: '12',
  trackers: 'Garmin | https://share.garmin.com/bwi\nFlightradar24 | https://www.flightradar24.com\nAPRS | https://aprs.fi/HB3XAD-11',
};
async function getSettings(env) {
  const { results } = await env.DB.prepare('SELECT key, value FROM settings').all();
  const s = { ...DEFAULT_SETTINGS };
  for (const r of results) s[r.key] = r.value;
  return s;
}
function addMonths(dateStr, months) {
  const d = new Date(`${dateStr || today()}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
/** Vertrauliche Angaben löschen, deren Frist abgelaufen ist. */
async function purge(env) {
  const r = await env.DB.prepare('DELETE FROM confidential WHERE delete_after < ?').bind(today()).run();
  await env.DB.prepare('DELETE FROM login_fails WHERE at < ?').bind(Date.now() - 24 * 3600 * 1000).run();
  return r.meta?.changes || 0;
}

const FLIGHT_FIELDS = ['date', 'weather', 'area', 'takeoff', 'back', 'kind', 'balloon', 'profile', 'temp', 'hint', 'trackers', 'ops_id'];
const flightOut = (f) => Object.fromEntries(['id', 'status', 'updated_at', ...FLIGHT_FIELDS].map((k) => [k, f[k] ?? '']));

/* ---------- persönlicher Link ---------- */
async function personByToken(env, token) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return null;
  return env.DB.prepare('SELECT * FROM persons WHERE token = ?').bind(token).first();
}
async function publicView(env, p) {
  const f = await env.DB.prepare('SELECT * FROM flights WHERE id = ?').bind(p.flight_id).first();
  const conf = await env.DB.prepare('SELECT consent_at FROM confidential WHERE person_id = ?').bind(p.id).first();
  const me = { first_name: p.first_name || '', last_name: p.last_name || '', city: p.city || '', role: p.role, pilot_status: p.pilot_status || '', film_seen_at: p.film_seen_at || null, has_confidential: !!conf };
  if (!f) return { state: 'waiting', me };
  const past = f.date < today();
  if (f.status !== 'released') return { state: 'waiting', me };
  const mp = p.meeting_point_id ? await env.DB.prepare('SELECT name, time, map_url, hint FROM meeting_points WHERE id = ? AND flight_id = ?').bind(p.meeting_point_id, f.id).first() : null;
  const { results: others } = await env.DB.prepare('SELECT first_name, role, pilot_status FROM persons WHERE flight_id = ? AND id != ? ORDER BY pos').bind(f.id, p.id).all();
  const flight = { date: f.date, weather: f.weather || '', area: f.area || '', takeoff: f.takeoff || '', back: f.back || '', kind: f.kind || '', balloon: f.balloon || '', profile: f.profile || '', temp: f.temp || '', hint: f.hint || '', updated_at: f.updated_at, trackers: past ? '' : (f.trackers || '') };
  return { state: past ? 'past' : 'released', me: { ...me, note: p.note || '' }, flight, meeting_point: mp || null, companions: others.filter((o) => o.first_name).map((o) => ({ first_name: o.first_name, role: o.role, pilot_status: o.pilot_status || '' })) };
}
async function publicUpdate(env, p, body) {
  const sets = [], vals = [];
  for (const k of ['first_name', 'last_name', 'city']) if (k in body) { sets.push(`${k} = ?`); vals.push(str(body[k], 80)); }
  if (sets.length) await env.DB.prepare(`UPDATE persons SET ${sets.join(', ')}, data_at = ? WHERE id = ?`).bind(...vals, Date.now(), p.id).run();
  const c = body.confidential;
  if (c && p.role === 'pax') {
    if (c.delete === true) await env.DB.prepare('DELETE FROM confidential WHERE person_id = ?').bind(p.id).run();
    else {
      if (c.consent !== true) return { error: 'consent_required' };
      const w = Number(String(c.weight ?? '').replace(',', '.'));
      const data = { weight: Number.isFinite(w) && w >= 20 && w <= 250 ? Math.round(w) : null, restrictions: str(c.restrictions, 500) };
      const f = await env.DB.prepare('SELECT date FROM flights WHERE id = ?').bind(p.flight_id).first();
      const months = Number((await getSettings(env)).retention_months) || 12;
      await env.DB.prepare('INSERT INTO confidential (person_id, data, consent_at, delete_after) VALUES (?, ?, ?, ?) ON CONFLICT(person_id) DO UPDATE SET data = excluded.data, consent_at = excluded.consent_at, delete_after = excluded.delete_after')
        .bind(p.id, await seal(env, data), Date.now(), addMonths(f?.date, months)).run();
    }
  }
  return null;
}

/* ---------- Verwaltung ---------- */
async function adminFlight(env, id) {
  const f = await env.DB.prepare('SELECT * FROM flights WHERE id = ?').bind(id).first();
  if (!f) return null;
  const { results: mps } = await env.DB.prepare('SELECT id, name, time, map_url, hint FROM meeting_points WHERE flight_id = ? ORDER BY pos').bind(id).all();
  const { results: ps } = await env.DB.prepare('SELECT * FROM persons WHERE flight_id = ? ORDER BY pos').bind(id).all();
  const persons = [];
  for (const p of ps) {
    const c = await env.DB.prepare('SELECT data, consent_at, delete_after FROM confidential WHERE person_id = ?').bind(p.id).first();
    const cd = c ? await unseal(env, c.data) : null;
    persons.push({ id: p.id, token: p.token, role: p.role, pilot_status: p.pilot_status || '', meeting_point_id: p.meeting_point_id || '', note: p.note || '', first_name: p.first_name || '', last_name: p.last_name || '', city: p.city || '', film_seen_at: p.film_seen_at || null, data_at: p.data_at || null,
      confidential: c ? { weight: cd?.weight ?? null, restrictions: cd?.restrictions ?? '', consent_at: c.consent_at, delete_after: c.delete_after, unreadable: !cd } : null });
  }
  return { ...flightOut(f), meeting_points: mps, persons };
}
async function adminSaveFlight(env, id, body) {
  const f = await env.DB.prepare('SELECT id FROM flights WHERE id = ?').bind(id).first();
  if (!f) return false;
  const now = Date.now();
  const vals = FLIGHT_FIELDS.map((k) => (k === 'date' ? (/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : today()) : str(body[k], k === 'weather' || k === 'hint' || k === 'trackers' ? 1000 : 200)));
  const status = body.status === 'released' ? 'released' : 'draft';
  const stmts = [env.DB.prepare(`UPDATE flights SET ${FLIGHT_FIELDS.map((k) => `${k} = ?`).join(', ')}, status = ?, updated_at = ? WHERE id = ?`).bind(...vals, status, now, id)];
  // Treffpunkte: neue IDs für neue Einträge, fehlende löschen
  const mpIds = new Map();
  const mps = Array.isArray(body.meeting_points) ? body.meeting_points.slice(0, 20) : [];
  stmts.push(env.DB.prepare('DELETE FROM meeting_points WHERE flight_id = ?').bind(id));
  mps.forEach((m, i) => {
    const mid = /^[A-Za-z0-9_-]{6,40}$/.test(m.id || '') ? m.id : rnd(9);
    mpIds.set(m.id || `#${i}`, mid);
    stmts.push(env.DB.prepare('INSERT INTO meeting_points (id, flight_id, name, time, map_url, hint, pos) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(mid, id, str(m.name), str(m.time, 40), /^https?:\/\//.test(m.map_url || '') ? str(m.map_url, 500) : '', str(m.hint, 300), i));
  });
  const firstMp = mps.length ? mpIds.get(mps[0].id || '#0') : null;
  // Personen: vorhandene behalten ihren Link; vom Passagier erfasste Namen nur überschreiben, wenn die Verwaltung sie ausdrücklich mitschickt
  const { results: existing } = await env.DB.prepare('SELECT id FROM persons WHERE flight_id = ?').bind(id).all();
  const keep = new Set();
  const ps = Array.isArray(body.persons) ? body.persons.slice(0, 12) : [];
  ps.forEach((p, i) => {
    const role = p.role === 'retrieve' ? 'retrieve' : 'pax';
    const pilot = ['trainee', 'pilot'].includes(p.pilot_status) ? p.pilot_status : '';
    const mp = mpIds.get(p.meeting_point_id) || firstMp;
    const known = existing.find((e) => e.id === p.id);
    if (known) {
      keep.add(known.id);
      const sets = ['role = ?', 'pilot_status = ?', 'meeting_point_id = ?', 'note = ?', 'pos = ?'], v = [role, pilot, mp, str(p.note, 300), i];
      if (p.names_edited) for (const k of ['first_name', 'last_name', 'city']) { sets.push(`${k} = ?`); v.push(str(p[k], 80)); }
      stmts.push(env.DB.prepare(`UPDATE persons SET ${sets.join(', ')} WHERE id = ?`).bind(...v, known.id));
    } else {
      stmts.push(env.DB.prepare('INSERT INTO persons (id, flight_id, token, role, pilot_status, meeting_point_id, note, first_name, last_name, city, pos) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(rnd(9), id, rnd(16), role, pilot, mp, str(p.note, 300), str(p.first_name, 80), str(p.last_name, 80), str(p.city, 80), i));
    }
  });
  for (const e of existing) if (!keep.has(e.id)) {
    stmts.push(env.DB.prepare('DELETE FROM confidential WHERE person_id = ?').bind(e.id));
    stmts.push(env.DB.prepare('DELETE FROM persons WHERE id = ?').bind(e.id));
  }
  await env.DB.batch(stmts);
  return true;
}

async function route(req, env) {
  const url = new URL(req.url), path = url.pathname.replace(/\/+$/, ''), method = req.method;
  const body = async () => { try { return await req.json(); } catch { return {}; } };
  if (path === '/api/health') return json({ ok: true, app: 'pax', version: env.APP_VERSION, secrets: { session: !!env.SESSION_SECRET, enc: !!env.ENC_KEY, admin: !!env.ADMIN_PASSWORD } });
  if (!env.SESSION_SECRET || !env.ENC_KEY || !env.ADMIN_PASSWORD) return json({ error: 'not_configured' }, 503);

  let m = /^\/api\/p\/([^/]+)(\/film)?$/.exec(path);
  if (m) {
    const p = await personByToken(env, m[1]);
    if (!p) return json({ error: 'not_found' }, 404);
    if (m[2]) {
      if (method !== 'POST') return json({ error: 'method' }, 405);
      if (!p.film_seen_at) await env.DB.prepare('UPDATE persons SET film_seen_at = ? WHERE id = ?').bind(Date.now(), p.id).run();
      return json(await publicView(env, await personByToken(env, m[1])));
    }
    if (method === 'PUT') {
      const err = await publicUpdate(env, p, await body());
      if (err) return json(err, 400);
      return json(await publicView(env, await personByToken(env, m[1])));
    }
    if (method === 'GET') return json(await publicView(env, p));
    return json({ error: 'method' }, 405);
  }

  if (path === '/api/admin/login' && method === 'POST') {
    const since = Date.now() - 15 * 60 * 1000;
    const fails = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_fails WHERE at > ?').bind(since).first();
    if ((fails?.n || 0) >= 5) return json({ error: 'locked' }, 429);
    const { password } = await body();
    if (!(await safeEqual(env, String(password || ''), env.ADMIN_PASSWORD))) {
      await env.DB.prepare('INSERT INTO login_fails (at) VALUES (?)').bind(Date.now()).run();
      return json({ error: 'wrong_password' }, 401);
    }
    return json({ token: await makeSession(env), expires_in_h: 12 });
  }
  if (path.startsWith('/api/admin/')) {
    if (!(await isAdmin(env, req))) return json({ error: 'unauthorized' }, 401);
    if (path === '/api/admin/flights' && method === 'GET') {
      await purge(env);
      const { results } = await env.DB.prepare(`SELECT f.*, (SELECT COUNT(*) FROM persons p WHERE p.flight_id = f.id) AS n_persons,
        (SELECT COUNT(*) FROM persons p WHERE p.flight_id = f.id AND p.role = 'pax' AND p.film_seen_at IS NOT NULL) AS n_film,
        (SELECT COUNT(*) FROM persons p WHERE p.flight_id = f.id AND p.role = 'pax') AS n_pax FROM flights f ORDER BY f.date DESC LIMIT 200`).all();
      return json({ flights: results.map((f) => ({ ...flightOut(f), n_persons: f.n_persons, n_pax: f.n_pax, n_film: f.n_film })) });
    }
    if (path === '/api/admin/flights' && method === 'POST') {
      const b = await body(), id = rnd(9), now = Date.now(), s = await getSettings(env);
      await env.DB.prepare('INSERT INTO flights (id, date, trackers, status, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : today(), s.trackers, 'draft', now, now).run();
      return json(await adminFlight(env, id), 201);
    }
    m = /^\/api\/admin\/flights\/([A-Za-z0-9_-]+)$/.exec(path);
    if (m) {
      if (method === 'GET') { const f = await adminFlight(env, m[1]); return f ? json(f) : json({ error: 'not_found' }, 404); }
      if (method === 'PUT') { const ok = await adminSaveFlight(env, m[1], await body()); return ok ? json(await adminFlight(env, m[1])) : json({ error: 'not_found' }, 404); }
      if (method === 'DELETE') {
        await env.DB.batch([
          env.DB.prepare('DELETE FROM confidential WHERE person_id IN (SELECT id FROM persons WHERE flight_id = ?)').bind(m[1]),
          env.DB.prepare('DELETE FROM persons WHERE flight_id = ?').bind(m[1]),
          env.DB.prepare('DELETE FROM meeting_points WHERE flight_id = ?').bind(m[1]),
          env.DB.prepare('DELETE FROM flights WHERE id = ?').bind(m[1]),
        ]);
        return json({ ok: true });
      }
    }
    if (path === '/api/admin/settings' && method === 'GET') return json(await getSettings(env));
    if (path === '/api/admin/settings' && method === 'PUT') {
      const b = await body(), stmts = [];
      if ('retention_months' in b) { const n = Math.min(120, Math.max(1, Math.round(Number(b.retention_months) || 12))); stmts.push(env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('retention_months', String(n))); }
      if ('trackers' in b) stmts.push(env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('trackers', str(b.trackers, 1000)));
      if (stmts.length) await env.DB.batch(stmts);
      return json(await getSettings(env));
    }
  }
  return json({ error: 'not_found' }, 404);
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const cors = { 'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || '*'), 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      const res = await route(req, env);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (e) {
      return json({ error: e.message || 'error' }, 500, cors);
    }
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(purge(env));
  },
};
