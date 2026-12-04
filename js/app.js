/* PAX-Briefing — Passagierseite. © 2026 Balthasar Wicki, Wicki Aero GmbH. Siehe LICENSE.
 * Adressen: ?p=<persönlicher Link>  ·  ohne p: allgemeine Seite  ·  ?demo=wait|fahrt: Vorschau mit Beispieldaten
 * Ansichten über den Hash: #film #ablauf #ausruestung #angaben #tracker #datenschutz
 */
(() => {
  const CFG = window.PAX_CONFIG || {}, I18N = window.PAX_I18N;
  const qs = new URLSearchParams(location.search);
  const token = (qs.get('p') || '').trim();
  const demo = qs.get('demo') || (!CFG.apiBase && token ? 'fahrt' : '');
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } } };
  let lang = qs.get('lang') || store.get('pax.lang') || 'de';   // Vorgabe Deutsch, Umschalter in der Kopfzeile
  if (!I18N[lang]) lang = 'de';
  let data = null, loadError = '';
  const months = () => CFG.retentionMonths || 12;
  const t = (k, vars = {}) => String(I18N[lang][k] ?? I18N.de[k] ?? k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
  const T = (k) => I18N[lang][k] ?? I18N.de[k];

  /** Kleiner DOM-Helfer: Inhalte gehen immer als Text hinein, nie als HTML. */
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'html') el.innerHTML = v; else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }
  const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
  const fmtDate = (iso) => { try { return new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : lang === 'fr' ? 'fr-CH' : 'en-GB', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(`${iso}T12:00:00`)); } catch { return iso; } };
  const fmtWhen = (ms) => { try { return new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : lang === 'fr' ? 'fr-CH' : 'en-GB', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(ms)); } catch { return ''; } };

  const HERO = '<svg class="hero" role="img" aria-label="" viewBox="0 0 390 190" xmlns="http://www.w3.org/2000/svg"><circle cx="318" cy="46" r="24" fill="#f6c453"/><path d="M286 30l8 6M318 10v9M350 30l-8 6" stroke="#24332f" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M0 130C80 96 150 124 230 104c70-14 120 6 160-6v92H0z" fill="#9cc7a4"/><path d="M0 156c90-28 170 2 260-18 60-12 100 4 130-4v56H0z" fill="#5fa27a"/><path d="M0 176c100-18 220 4 390-14v28H0z" fill="#2f6b57"/><path d="M150 10c34 0 54 28 54 56 0 30-28 50-39 64h-30c-11-14-39-34-39-64 0-28 20-56 54-56z" fill="#e2573f"/><path d="M150 10c15 16 20 36 20 58 0 28-9 48-13 62h-14c-4-14-13-34-13-62 0-22 5-42 20-58z" fill="#f6c453"/><path d="M152 9c36-1 55 31 53 59-2 28-27 46-39 63M149 9c-35 2-54 31-52 59 2 28 26 46 37 63M133 131h34M136 131l3 12M164 131l-3 12" stroke="#24332f" stroke-width="2" stroke-linecap="round" fill="none"/><rect x="138" y="143" width="24" height="17" rx="3" fill="#8a5a2b"/><path d="M137 143h26l-2 18h-22zM145 143v17M150 143v17M155 143v17" stroke="#24332f" stroke-width="1.6" fill="none" stroke-linejoin="round"/><path d="M36 52c8-10 20-8 24 0 10-4 18 4 16 12H30c-4-6 0-12 6-12" fill="#fff" stroke="#24332f" stroke-width="2" stroke-linejoin="round"/><path d="M4 150c66-16 146 6 232-10 64-12 114 2 152-4" stroke="#24332f" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M226 84c12-6 22 4 34-2M256 76l5 6-8 3" stroke="#b03a26" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  const LOCK = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#1f4a45" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="12" height="8" rx="2"/><path d="M7 9V6a3 3 0 0 1 6 0v3"/></svg>';

  /* ---------- Daten ---------- */
  const DEMO = () => ({
    state: demo === 'wait' ? 'waiting' : 'released',
    me: { first_name: store.get('pax.demo.first') || 'Anna', last_name: '', city: '', role: 'pax', pilot_status: '', film_seen_at: Number(store.get('pax.demo.film')) || null, has_confidential: false, note: 'Ich hole dich um 04:00 zu Hause ab.' },
    flight: { date: '2025-08-24', weather: 'Nordwest in der Höhe, unten eher Südost. Interessante Lage, gute Verhältnisse.', area: 'Zentraler Thurgau, genauer Ort folgt am Vorabend', takeoff: 'ca. 06:15, kurz vor Sonnenaufgang', back: 'ca. 11:30 bis 12:00 am Treffpunkt', kind: 'Ausbildungsfahrt', balloon: 'HB-QWZ', profile: 'bis ca. 2’500 m ü. M.', temp: 'ca. 12 °C, tagsüber warm', hint: 'Update folgt spätestens am Vorabend.', updated_at: Date.now(), trackers: 'Garmin | https://share.garmin.com/bwi\nFlightradar24 (HB-QWZ) | https://www.flightradar24.com\nAPRS | https://aprs.fi/HB3XAD-11' },
    meeting_point: { name: 'Katzenrüti, CH-Rümlang', time: '04:30', map_url: '', hint: 'Bitte pünktlich.' },
    companions: [{ first_name: 'Beat', role: 'pax', pilot_status: 'trainee' }, { first_name: 'Peti', role: 'retrieve', pilot_status: '' }],
  });
  async function api(method, path, body) {
    const res = await fetch(CFG.apiBase + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(j.error || `http_${res.status}`), { status: res.status });
    return j;
  }
  async function load() {
    loadError = '';
    if (demo) { data = DEMO(); return; }
    if (!token) { data = null; return; }
    try { data = await api('GET', `/api/p/${encodeURIComponent(token)}`); } catch (e) { data = null; loadError = e.status === 404 ? 'notFound' : 'offline'; }
  }

  /* ---------- Ansichten ---------- */
  const tile = (href, n, title, sub, cls = '') => h('a', { class: `tile ${cls}`, href }, h('div', { class: 'n' }, n), h('div', {}, h('b', {}, title), h('span', {}, sub)));
  const backLink = () => h('a', { class: 'backlink', href: '#' }, `← ${t('back')}`);
  const isPax = () => !data || data.me.role === 'pax';

  function viewHome() {
    const out = [h('div', { html: HERO })];
    const me = data?.me;
    if (loadError) out.push(h('div', { class: 'msg err' }, t(loadError)));
    if (me?.first_name) out.push(h('div', { class: 'kicker' }, t('helloName', { name: me.first_name })));
    if (!data) {
      out.push(h('h1', {}, t('hello')), h('div', { class: 'card' }, h('div', { class: 'hand' }, t('generalTitle')), h('div', {}, t('generalText'))));
    } else if (data.state === 'waiting') {
      out.push(h('h1', {}, t(isPax() ? 'hello' : 'helloRetrieve')), h('div', { class: 'card' }, h('div', { class: 'hand' }, t('waitTitle')), h('div', {}, t('waitText'))));
    } else {
      const f = data.flight, mp = data.meeting_point;
      out.push(h('h1', {}, t('flightOn', { date: fmtDate(f.date) })));
      if (data.state === 'past') out.push(h('div', { class: 'card' }, h('div', { class: 'hand' }, t('pastTitle')), h('div', {}, t('pastText'))));
      if (f.weather) out.push(h('div', { class: 'note' }, h('small', {}, t('weatherBy')), h('div', { class: 'hand' }, f.weather)));
      const row = (k, v, extra) => (v ? h('div', { class: 'row' }, h('b', {}, k), h('span', {}, v, extra || null)) : null);
      const mapUrl = safeUrl(mp?.map_url);
      out.push(h('div', { class: 'card' }, h('h2', { class: 'kicker' }, t('essentials')), h('div', { class: 'rows' },
        mp ? row(t('meet'), [mp.time, mp.name].filter(Boolean).join(', ') + (mp.hint ? `\n${mp.hint}` : ''), mapUrl ? h('span', {}, ' · ', h('a', { href: mapUrl, target: '_blank', rel: 'noopener' }, t('map'))) : null) : null,
        row(t('forYou'), me.note), row(t('startArea'), f.area), row(t('start'), f.takeoff), row(t('backAt'), f.back), row(t('kind'), f.kind), row(t('balloon'), f.balloon), row(t('profile'), f.profile), row(t('temp'), f.temp)),
      h('div', { class: 'small' }, t('stand', { when: fmtWhen(f.updated_at) }), f.hint ? ` · ${f.hint}` : '')));
      if (data.companions?.length) out.push(h('div', { class: 'card' }, h('h2', { class: 'kicker' }, t('with')), h('div', { class: 'people' }, data.companions.map((c) => {
        const tag = c.pilot_status === 'pilot' ? t('pilotTag') : c.pilot_status === 'trainee' ? t('traineeTag') : c.role === 'retrieve' ? t('retrieveTag') : '';
        return h('div', { class: 'chip' }, c.first_name, tag ? h('small', {}, ` · ${tag}`) : null);
      })), data.companions.some((c) => c.pilot_status) ? h('div', { class: 'small' }, `${t('traineeTag')} / ${t('pilotTag')}: ${t('pilotHint')}`) : null));
    }
    let n = 0;
    const seen = !!me?.film_seen_at, hasData = !!(me?.first_name && me?.last_name && me?.city);
    out.push(tile('#film', seen ? '✓' : ++n, t('tFilm'), seen ? t('tFilmDone') : t('tFilmSub'), `main${seen ? ' done' : ''}`));
    out.push(tile('#ablauf', ++n, t('tFlow'), t('tFlowSub')));
    out.push(tile('#ausruestung', ++n, t('tGear'), t('tGearSub')));
    if (data && isPax()) out.push(tile('#angaben', hasData ? '✓' : ++n, t('tData'), hasData ? t('tDataDone') : t('tDataSub'), hasData ? 'done' : ''));
    if (data?.state === 'released' && data.flight.trackers) out.push(tile('#tracker', ++n, t('tTrack'), t('tTrackSub')));
    return out;
  }

  function viewFlow() {
    return [backLink(), h('h1', {}, t('flowTitle')), figure(CFG.flowPic, t('flowTitle')), h('div', { class: 'card' }, h('ol', { class: 'steps' }, T('flow').map(([a, b], i) => h('li', {}, h('div', { class: 'n' }, i + 1), h('div', {}, h('b', {}, a), b)))))];
  }
  function viewGear() {
    return [backLink(), h('h1', {}, t('gearTitle')), figure(CFG.gearPic, t('gearTitle')), h('div', { class: 'card' }, h('ul', { class: 'plain' }, T('gear').map((x) => h('li', {}, x)))), h('div', { class: 'card' }, h('h2', { class: 'kicker' }, t('packTitle')), h('ul', { class: 'plain' }, T('pack').map((x) => h('li', {}, x))))];
  }
  function viewTrack() {
    const lines = String(data?.flight?.trackers || '').split('\n').map((l) => l.split('|').map((s) => s.trim())).filter((p) => safeUrl(p[1] || p[0]));
    return [backLink(), h('h1', {}, t('trackTitle')), h('div', { class: 'card' }, h('div', {}, t('trackText')), h('ul', { class: 'plain' }, lines.map((p) => h('li', {}, h('a', { href: safeUrl(p[1] || p[0]), target: '_blank', rel: 'noopener' }, p[1] ? p[0] : p[0].replace(/^https?:\/\//, ''))))))];
  }
  function viewPrivacy() {
    return [backLink(), h('h1', {}, t('privTitle')), h('div', { class: 'card' }, h('ul', { class: 'plain' }, T('priv').map((x) => h('li', {}, x.replace('{months}', months())))))];
  }

  function viewData() {
    if (!data || !isPax()) return viewHome();
    const me = data.me, msg = h('div', { class: 'msg', hidden: true }), msg2 = h('div', { class: 'msg', hidden: true });
    const inp = (id, label, val, ph, type = 'text', extra = {}) => { const i = h('input', { id, type, value: val || '', placeholder: ph || '', autocomplete: 'off', ...extra }); return [h('div', { class: 'field' }, h('label', { for: id }, label), i), i]; };
    const [fFirst, first] = inp('f-first', t('first'), me.first_name, t('first'), 'text', { autocomplete: 'given-name' });
    const [fLast, last] = inp('f-last', t('last'), me.last_name, t('last'), 'text', { autocomplete: 'family-name' });
    const [fCity, city] = inp('f-city', t('city'), me.city, t('cityPh'), 'text', { autocomplete: 'address-level2' });
    const [fW, weight] = inp('f-w', t('weight'), '', '', 'text', { inputmode: 'decimal' });
    const restr = h('textarea', { id: 'f-r', rows: 2, placeholder: t('restrPh') });
    const ok = h('input', { id: 'f-ok', type: 'checkbox' });
    const show = (el, text, err) => { el.textContent = text; el.className = `msg${err ? ' err' : ''}`; el.hidden = false; };
    const send = async (body, el, okText) => {
      try {
        if (demo) { if (body.first_name != null) { store.set('pax.demo.first', body.first_name); Object.assign(data.me, body); } if (body.confidential) data.me.has_confidential = !body.confidential.delete; }
        else data = await api('PUT', `/api/p/${encodeURIComponent(token)}`, body);
        show(el, okText);
      } catch { show(el, t('error'), true); }
    };
    const saveNames = h('button', { class: 'btn', type: 'button', onclick: () => send({ first_name: first.value, last_name: last.value, city: city.value }, msg, t('saved')) }, t('save'));
    const saveConf = h('button', { class: 'btn', type: 'button', onclick: async () => {
      if (!ok.checked) return show(msg2, t('consentNeeded'), true);
      await send({ confidential: { weight: weight.value, restrictions: restr.value, consent: true } }, msg2, t('saved'));
      weight.value = ''; restr.value = ''; ok.checked = false; stored.hidden = !data.me.has_confidential; del.hidden = !data.me.has_confidential;
    } }, t('save'));
    const stored = h('div', { class: 'small', hidden: !me.has_confidential }, t('confStored'));
    const del = h('button', { class: 'btn link', type: 'button', hidden: !me.has_confidential, onclick: async () => { await send({ confidential: { delete: true } }, msg2, t('confDeleted')); stored.hidden = true; del.hidden = true; } }, t('confDelete'));
    return [backLink(), h('h1', {}, t('dataTitle')), h('div', {}, t('dataIntro')), fFirst, fLast, fCity, saveNames, msg,
      h('div', { class: 'conf' }, h('div', { class: 'hand', html: LOCK }, t('confTitle')), h('div', { class: 'small' }, t('confText', { months: months() })), stored, fW,
        h('div', { class: 'field' }, h('label', { for: 'f-r' }, t('restr')), restr), h('div', { class: 'check' }, ok, h('label', { for: 'f-ok' }, t('consent'))), saveConf, del, msg2)];
  }

  /* ---------- Film: Bildfolge als Vorabfassung, später <video> ---------- */
  let filmTimer = null, filmAudio = null;
  const stopFilm = () => { clearTimeout(filmTimer); filmTimer = null; if (filmAudio) { filmAudio.onended = filmAudio.onerror = null; filmAudio.pause(); filmAudio = null; } try { window.speechSynthesis?.cancel(); } catch { /* egal */ } };
  // Illustrationen (img/film/…); fehlt eine Datei, bleibt die gezeichnete Szene bzw. die Seite ohne Bild.
  const picMissing = new Set();
  const picSrc = (name) => { if (!name) return ''; const src = `${CFG.picBase || 'img/film/'}${name}.${CFG.picExt || 'jpg'}`; return picMissing.has(src) ? '' : src; };
  const SVG_FOR = [0, 1, 2, 3, 4, 4, 5, 7, 6, 8, 9, 10, 11];   // gezeichnete Ersatzszene je Filmbild (js/scenes.js hat zwölf)
  function figure(name, alt) {
    const src = picSrc(name); if (!src) return null;
    const fig = h('div', { class: 'figure' }), img = h('img', { src, alt, loading: 'lazy', decoding: 'async' });
    img.onerror = () => { picMissing.add(src); fig.remove(); };
    fig.append(img); return fig;
  }
  function viewFilm() {
    const scenes = T('film'), me = data?.me;
    let i = 0, playing = false, finished = false, aloud = false;
    const title = h('div', { class: 'hand' }), text = h('p'), fill = h('i'), count = h('div', { class: 'small' }), pic = h('div', { class: 'pic' });
    const audioBase = (CFG.filmAudio || {})[lang] || '';   // eigene Tonaufnahmen je Szene: <Ordner>/00.m4a …
    const seenBox = h('div');
    const confirmSeen = async () => {
      try {
        if (demo) { data.me.film_seen_at = Date.now(); store.set('pax.demo.film', String(Date.now())); }
        else data = await api('POST', `/api/p/${encodeURIComponent(token)}/film`);
        renderSeen();
      } catch { seenBox.append(h('div', { class: 'msg err' }, t('error'))); }
    };
    function renderSeen() {
      seenBox.replaceChildren();
      if (!data) { seenBox.append(h('div', { class: 'small' }, t('seenNoLink'))); return; }
      if (!isPax() && !finished) return;
      if (data.me.film_seen_at) { seenBox.append(h('div', { class: 'note' }, h('div', { class: 'hand' }, t('seenDone', { name: data.me.first_name || '' }).replace(/,\s+!/, '!')), h('div', { class: 'small' }, t('seenText')))); return; }
      if (finished) seenBox.append(h('div', { class: 'note' }, h('div', { class: 'hand' }, t('seenTitle')), h('div', { class: 'small' }, t('seenText')), h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn warm', type: 'button', onclick: confirmSeen }, t('seenBtn')))));
      else seenBox.append(h('div', { class: 'small' }, t('seenTogether')), h('button', { class: 'btn link', type: 'button', onclick: confirmSeen }, t('seenBtn')));
    }
    if (CFG.filmSrc) {
      const v = h('video', { src: CFG.filmSrc, controls: true, playsinline: true, preload: 'metadata' });
      v.addEventListener('ended', () => { finished = true; renderSeen(); });
      renderSeen();
      return [backLink(), h('h1', {}, t('filmTitle')), v, seenBox];
    }
    const btnPlay = h('button', { class: 'btn', type: 'button' }), btnPrev = h('button', { class: 'btn plain', type: 'button' }, t('prev')), btnNext = h('button', { class: 'btn plain', type: 'button' }, t('next'));
    const chk = h('input', { id: 'f-aloud', type: 'checkbox' });
    const dur = (s) => Math.max(4000, s.split(/\s+/).length * 430);
    function show() {
      const [a, b] = scenes[i];
      title.textContent = a; text.textContent = b; count.textContent = `${i + 1} / ${scenes.length}`;
      const drawn = () => { const draw = (window.PAX_SCENES || [])[SVG_FOR[i] ?? i]; pic.innerHTML = draw ? draw(a) : HERO.replace('class="hero"', ''); };
      const src = picSrc((CFG.filmPics || [])[i]);
      if (src) { const at = i, img = h('img', { src, alt: a, decoding: 'async' }); img.onerror = () => { picMissing.add(src); if (at === i) drawn(); }; pic.replaceChildren(img); const nxt = picSrc((CFG.filmPics || [])[i + 1]); if (nxt) new Image().src = nxt; }
      else drawn();
      pic.classList.toggle('run', playing);
      fill.style.width = `${((i + 1) / scenes.length) * 100}%`;
      btnPlay.textContent = finished && !playing ? t('again') : playing ? t('pause') : t('play');
      btnPrev.disabled = i === 0; btnNext.disabled = i === scenes.length - 1;
      if (i === scenes.length - 1 && !finished && !playing) { finished = true; btnPlay.textContent = t('again'); renderSeen(); }   // von Hand bis zum Schluss geblättert
    }
    function advance() {
      if (i < scenes.length - 1) { i++; show(); if (playing) run(); } else { playing = false; finished = true; stopFilm(); show(); renderSeen(); }
    }
    function run() {
      stopFilm();
      const b = scenes[i][1];
      if (audioBase) {
        const a = new Audio(`${audioBase}${String(i).padStart(2, '0')}.${CFG.filmAudioExt || 'm4a'}`); filmAudio = a;
        const fallback = () => { if (filmAudio === a) { filmAudio = null; filmTimer = setTimeout(advance, dur(b)); } };
        a.onended = () => { if (filmAudio === a) { filmAudio = null; filmTimer = setTimeout(advance, 500); } };
        a.onerror = fallback; a.play().catch(fallback);
      } else if (aloud && window.speechSynthesis && window.SpeechSynthesisUtterance) {
        const u = new SpeechSynthesisUtterance(b); u.lang = lang === 'de' ? 'de-CH' : lang === 'fr' ? 'fr-CH' : 'en-GB'; u.rate = 1;
        let done = false; const go = () => { if (!done) { done = true; clearTimeout(filmTimer); if (playing) advance(); } };
        u.onend = go; u.onerror = go; filmTimer = setTimeout(go, dur(b) * 2.5);
        try { window.speechSynthesis.speak(u); } catch { filmTimer = setTimeout(advance, dur(b)); }
      } else filmTimer = setTimeout(advance, dur(b));
    }
    btnPlay.onclick = () => { if (finished && !playing) { i = 0; finished = false; } playing = !playing; show(); if (playing) run(); else stopFilm(); };
    btnPrev.onclick = () => { if (i > 0) { i--; show(); if (playing) run(); } };
    btnNext.onclick = () => { stopFilm(); advance(); };
    chk.onchange = () => { aloud = chk.checked; if (playing) run(); };
    show(); renderSeen();
    return [backLink(), h('h1', {}, t('filmTitle')),
      h('div', { class: 'stage' }, pic, h('div', { class: 'bar' }, fill), h('div', { class: 'cap' }, count, title, text)),
      h('div', { class: 'ctrl' }, btnPrev, btnPlay, btnNext), audioBase ? null : h('div', { class: 'check' }, chk, h('label', { for: 'f-aloud' }, t('readAloud'))), seenBox];
  }

  /* ---------- Rahmen ---------- */
  const VIEWS = { '': viewHome, film: viewFilm, ablauf: viewFlow, ausruestung: viewGear, angaben: viewData, tracker: viewTrack, datenschutz: viewPrivacy };
  function render() {
    stopFilm();
    document.documentElement.lang = lang;
    for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    document.getElementById('ver').textContent = `v${CFG.version || ''}${demo ? ' · Vorschau' : ''}`;
    const view = VIEWS[location.hash.replace('#', '')] || viewHome;
    document.getElementById('app').replaceChildren(...view().filter(Boolean));
    document.getElementById('foot').replaceChildren(h('span', {}, t('questions')), h('a', { href: '#datenschutz' }, t('privacy')));
    window.scrollTo(0, 0);
  }
  for (const b of document.querySelectorAll('.langs button')) b.addEventListener('click', () => { lang = b.dataset.lang; store.set('pax.lang', lang); render(); });
  window.addEventListener('hashchange', render);
  load().then(render);
})();
