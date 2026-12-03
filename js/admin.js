/* PAX-Briefing — Verwaltung (nur Deutsch). © 2026 Balthasar Wicki, Wicki Aero GmbH. Siehe LICENSE. */
(() => {
  const CFG = window.PAX_CONFIG || {};
  const app = document.getElementById('app');
  document.getElementById('ver').textContent = `v${CFG.version || ''}`;
  let session = sessionStorage.getItem('pax.admin') || '';
  let log = '';   // Meldungen bleiben stehen und sind kopierbar

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else if (k === 'checked') el.checked = !!v; else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }
  const say = (text) => { log = `${new Date().toLocaleTimeString('de-CH')}  ${text}\n${log}`.slice(0, 4000); const el = document.getElementById('log'); if (el) { el.textContent = log; el.hidden = false; } };
  async function api(method, path, body) {
    const res = await fetch(CFG.apiBase + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(session ? { Authorization: `Bearer ${session}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/api/admin/login') { session = ''; sessionStorage.removeItem('pax.admin'); viewLogin(); throw new Error('Sitzung abgelaufen – bitte neu anmelden'); }
    if (!res.ok) throw new Error({ wrong_password: 'Kennwort falsch', locked: 'Zu viele Fehlversuche – 15 Minuten warten', not_configured: 'Worker-Secrets fehlen (Workflow «Setup worker» ausführen)' }[j.error] || j.error || `HTTP ${res.status}`);
    return j;
  }
  const field = (label, el) => h('div', { class: 'field' }, h('label', {}, label), el);
  const input = (value, attrs = {}) => h('input', { type: 'text', value: value || '', ...attrs });
  const fmt = (ms) => (ms ? new Date(ms).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
  const logBox = () => h('pre', { class: 'log', id: 'log', hidden: !log }, log);
  const linkFor = (token) => `${location.origin}${location.pathname.replace(/admin\.html$/, '')}?p=${token}`;

  function viewLogin() {
    if (!CFG.apiBase) { app.replaceChildren(h('div', { class: 'card' }, h('h2', {}, 'Noch kein Server eingerichtet'), h('div', {}, 'In js/config.js ist keine Worker-Adresse eingetragen. GitHub → Actions → «Setup worker» ausführen (Anleitung im README). Die Passagierseite läuft bis dahin als Vorschau mit Beispieldaten.'))); return; }
    const pw = input('', { type: 'password', autocomplete: 'current-password' });
    const go = async () => { try { const r = await api('POST', '/api/admin/login', { password: pw.value }); session = r.token; sessionStorage.setItem('pax.admin', session); viewList(); } catch (e) { say(e.message); } };
    pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    app.replaceChildren(h('div', { class: 'card' }, h('h2', {}, 'Anmelden'), field('Kennwort (Secret ADMIN_PASSWORD)', pw), h('button', { class: 'btn', type: 'button', onclick: go }, 'Anmelden')), logBox());
  }

  async function viewList() {
    let flights = [], settings = {};
    try { [{ flights }, settings] = await Promise.all([api('GET', '/api/admin/flights'), api('GET', '/api/admin/settings')]); } catch (e) { say(e.message); if (!session) return; }
    const months = input(settings.retention_months, { type: 'number', min: 1, max: 120 });
    const trackers = h('textarea', { rows: 3 }, settings.trackers || '');
    app.replaceChildren(
      h('div', { class: 'rowbtns' }, h('button', { class: 'btn', type: 'button', onclick: async () => { try { const f = await api('POST', '/api/admin/flights', {}); viewFlight(f); } catch (e) { say(e.message); } } }, 'Neue Fahrt'),
        h('button', { class: 'btn plain', type: 'button', onclick: () => { session = ''; sessionStorage.removeItem('pax.admin'); viewLogin(); } }, 'Abmelden')),
      h('h2', {}, 'Fahrten'),
      h('div', { class: 'list', style: 'display:flex;flex-direction:column;gap:8px' }, flights.length ? flights.map((f) => h('a', { href: '#', onclick: async (e) => { e.preventDefault(); try { viewFlight(await api('GET', `/api/admin/flights/${f.id}`)); } catch (er) { say(er.message); } } },
        h('span', {}, h('b', {}, f.date), ` · ${[f.area, f.balloon].filter(Boolean).join(' · ') || 'ohne Angaben'}`),
        h('span', {}, h('span', { class: `tag${f.status === 'released' ? ' on' : ''}` }, f.status === 'released' ? 'freigegeben' : 'Entwurf'), ` ${f.n_persons} Pers. · Film ${f.n_film}/${f.n_pax}`))) : h('div', { class: 'small' }, 'Noch keine Fahrt.')),
      h('h2', {}, 'Einstellungen'),
      h('div', { class: 'box' }, field('Löschfrist für vertrauliche Angaben (Monate nach der Fahrt)', months), field('Vorgabe Tracker-Links (eine Zeile je Link: Bezeichnung | Adresse)', trackers),
        h('div', { class: 'rowbtns' }, h('button', { class: 'btn', type: 'button', onclick: async () => { try { await api('PUT', '/api/admin/settings', { retention_months: months.value, trackers: trackers.value }); say('Einstellungen gespeichert'); } catch (e) { say(e.message); } } }, 'Speichern'))),
      logBox());
  }

  function viewFlight(f) {
    const F = {};
    const fl = (key, label, attrs = {}, area = false) => { F[key] = area ? h('textarea', { rows: 3, ...attrs }, f[key] || '') : input(f[key], attrs); return field(label, F[key]); };
    let mps = f.meeting_points.map((m) => ({ ...m })), persons = f.persons.map((p) => ({ ...p }));
    const mpBox = h('div', { style: 'display:flex;flex-direction:column;gap:8px' }), pBox = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
    const tmpId = () => `neu-${Math.random().toString(36).slice(2, 10)}`;

    function drawMps() {
      mpBox.replaceChildren(...mps.map((m, i) => {
        const bind = (k, attrs) => input(m[k], { ...attrs, oninput: (e) => { m[k] = e.target.value; if (k === 'name') drawPersons(); } });
        return h('div', { class: 'box' }, h('div', { class: 'grid' }, field(`Treffpunkt ${i + 1}: Ort`, bind('name', { placeholder: 'z. B. Katzenrüti, CH-Rümlang' })), field('Zeit', bind('time', { placeholder: '04:30' })), field('Kartenlink', bind('map_url', { placeholder: 'https://maps.app.goo.gl/…' })), field('Hinweis', bind('hint', { placeholder: 'Bitte pünktlich' }))),
          h('div', { class: 'rowbtns' }, h('button', { class: 'btn plain', type: 'button', onclick: () => { mps.splice(i, 1); for (const p of persons) if (p.meeting_point_id === m.id) p.meeting_point_id = mps[0]?.id || ''; drawMps(); drawPersons(); } }, 'Treffpunkt entfernen')));
      }), h('div', { class: 'rowbtns' }, h('button', { class: 'btn plain', type: 'button', onclick: () => { mps.push({ id: tmpId(), name: '', time: '', map_url: '', hint: '' }); drawMps(); drawPersons(); } }, 'Treffpunkt hinzufügen')));
    }
    function drawPersons() {
      pBox.replaceChildren(...persons.map((p, i) => {
        const names = (k, ph) => input(p[k], { placeholder: ph, oninput: (e) => { p[k] = e.target.value; p.names_edited = true; } });
        const sel = (k, opts) => { const s = h('select', { onchange: (e) => { p[k] = e.target.value; } }, opts.map(([v, l]) => h('option', { value: v }, l))); s.value = p[k] || opts[0][0]; return s; };
        const c = p.confidential;
        const link = p.token ? linkFor(p.token) : '';
        return h('div', { class: 'box' },
          h('div', { class: 'grid' }, field('Vorname', names('first_name', 'Vorname')), field('Name', names('last_name', 'vom Pax erfasst')), field('Wohnort', names('city', 'vom Pax erfasst')),
            field('Rolle', sel('role', [['pax', 'Passagier'], ['retrieve', 'Nachfahrer']])), field('Pilot (reine Information)', sel('pilot_status', [['', '–'], ['trainee', 'Pilot/in in Ausbildung'], ['pilot', 'Pilot/in']])),
            field('Treffpunkt', sel('meeting_point_id', mps.length ? mps.map((m, j) => [m.id, `${j + 1}: ${[m.time, m.name].filter(Boolean).join(' ') || 'ohne Angaben'}`]) : [['', '– zuerst Treffpunkt anlegen –']]))),
          field('Persönliche Notiz (sieht nur diese Person)', input(p.note, { placeholder: 'z. B. Ich hole dich um 04:00 zu Hause ab', oninput: (e) => { p.note = e.target.value; } })),
          link ? field('Persönlicher Link', h('div', { class: 'rowbtns' }, input(link, { readonly: true, onfocus: (e) => e.target.select(), style: 'flex:1;min-width:200px' }), h('button', { class: 'btn plain', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(link); say(`Link kopiert: ${p.first_name || 'Person'}`); } catch { say(`Link: ${link}`); } } }, 'Kopieren'))) : h('div', { class: 'small' }, 'Link entsteht beim Speichern.'),
          p.token ? h('div', { class: 'small' }, `Angaben: ${p.data_at ? `erfasst ${fmt(p.data_at)}` : 'offen'} · Film: ${p.film_seen_at ? `gesehen ${fmt(p.film_seen_at)}` : 'offen'}`) : null,
          c ? h('div', { class: 'secret' }, h('b', {}, 'Vertraulich (nur PIC): '), c.unreadable ? 'nicht lesbar (ENC_KEY geändert?)' : `${c.weight != null ? `${c.weight} kg` : 'Gewicht nicht angegeben'}${c.restrictions ? ` · ${c.restrictions}` : ''}`, h('div', { class: 'small' }, `Einwilligung ${fmt(c.consent_at)} · Löschung am ${c.delete_after}`)) : null,
          h('div', { class: 'rowbtns' }, h('button', { class: 'btn plain', type: 'button', onclick: () => { if (p.token && !confirm(`${p.first_name || 'Person'} entfernen? Ihr Link wird ungültig, vertrauliche Angaben werden gelöscht.`)) return; persons.splice(i, 1); drawPersons(); } }, 'Person entfernen')));
      }), h('div', { class: 'rowbtns' }, h('button', { class: 'btn plain', type: 'button', onclick: () => { persons.push({ first_name: '', last_name: '', city: '', role: 'pax', pilot_status: '', meeting_point_id: mps[0]?.id || '', note: '' }); drawPersons(); } }, 'Person hinzufügen')));
    }
    const collect = (status) => ({ ...Object.fromEntries(Object.entries(F).map(([k, el]) => [k, el.value])), status, meeting_points: mps, persons });
    const save = async (status) => { try { const r = await api('PUT', `/api/admin/flights/${f.id}`, collect(status)); say(status === 'released' ? 'Gespeichert und freigegeben' : 'Gespeichert als Entwurf'); viewFlight(r); } catch (e) { say(e.message); } };

    app.replaceChildren(
      h('div', { class: 'rowbtns' }, h('button', { class: 'btn plain', type: 'button', onclick: viewList }, '← Alle Fahrten'), h('span', { class: `tag${f.status === 'released' ? ' on' : ''}`, style: 'align-self:center' }, f.status === 'released' ? 'freigegeben' : 'Entwurf – Passagiere sehen die Warteseite')),
      h('h2', {}, 'Fahrt'),
      h('div', { class: 'box' }, h('div', { class: 'grid' }, fl('date', 'Datum', { type: 'date' }), fl('area', 'Startgebiet / Startort', { placeholder: 'Zentraler Thurgau, genauer Ort am Vorabend' }), fl('takeoff', 'Start', { placeholder: 'ca. 06:15, kurz vor Sonnenaufgang' }), fl('back', 'Zurück', { placeholder: 'ca. 11:30 bis 12:00 am Treffpunkt' }), fl('kind', 'Typ der Fahrt', { placeholder: 'Ausbildungsfahrt' }), fl('balloon', 'Ballon', { placeholder: 'HB-QWZ' }), fl('profile', 'Fahrtprofil / Höhe', { placeholder: 'bis ca. 2’500 m ü. M.' }), fl('temp', 'Temperatur am Start', { placeholder: 'ca. 12 °C' })),
        fl('weather', 'Wettereinschätzung (erscheint als Handnotiz)', { placeholder: 'Nordwest in der Höhe, unten eher Südost …' }, true), fl('hint', 'Hinweis zum Stand', { placeholder: 'Update folgt spätestens am Vorabend.' }), fl('trackers', 'Tracker-Links (Bezeichnung | Adresse)', {}, true), fl('ops_id', 'Kennung in ops (optional, für die spätere Anbindung)')),
      h('h2', {}, 'Treffpunkte'), mpBox, h('h2', {}, 'Personen'), pBox,
      h('div', { class: 'rowbtns' }, h('button', { class: 'btn plain', type: 'button', onclick: () => save('draft') }, 'Speichern als Entwurf'), h('button', { class: 'btn', type: 'button', onclick: () => save('released') }, 'Speichern und freigeben'),
        h('button', { class: 'btn plain', type: 'button', onclick: async () => { if (!confirm('Fahrt mit allen Personen und Links löschen?')) return; try { await api('DELETE', `/api/admin/flights/${f.id}`); say('Fahrt gelöscht'); viewList(); } catch (e) { say(e.message); } } }, 'Fahrt löschen')),
      logBox());
    drawMps(); drawPersons();
    window.scrollTo(0, 0);
  }

  if (session) viewList(); else viewLogin();
})();
