/* SetHit Step 1 module: Search screen (iTunes identity + 30s sample, Deezer rank ordering)
   and Rehearsal screen (Not Started / Learning / Ready, version link, Available pool).
   Persistence: Supabase table sethit_rehearsal_songs. Attached to the page as a
   self-governing overlay; the original app bundle is not modified. */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://mdzuhuyublqvdtoluwym.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1kenVodXl1YmxxdmR0b2x1d3ltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNTYxMjgsImV4cCI6MjExMTYzMjEyOH0.7gHJREnZw2DetUtnGi9W8IK6EWTIycRtbqTUsjOSvU0';
  var TABLE = 'sethit_rehearsal_songs';

  var GENRES = ['Rock', 'Hard Rock', 'Pop', 'Metal', 'Alternative', 'Blues', 'Jazz', 'Latin', 'Country'];
  var ALL_GENRES_MESSAGE = 'All genres';
  var ALL_QUERY_GENRES = ['Pop', 'Rock', 'Hip Hop', 'Country'];

  // iTunes RSS Top Songs genre ids (music store genre catalog).
  var GENRE_RSS_IDS = {
    'Rock': 21,
    'Hard Rock': 116030,
    'Pop': 14,
    'Metal': 115020,
    'Alternative': 20,
    'Blues': 2,
    'Jazz': 11,
    'Latin': 12,
    'Country': 6,
    'Hip Hop': 18
  };
  var STATUSES = ['Not Started', 'Learning', 'Ready'];
  var MUSICIAN_GENRES = ['All', 'Rock', 'Hard Rock', 'Pop', 'Metal', 'Alternative', 'Blues', 'Jazz', 'Latin', 'Country'];
  var MEMBERS = [
    { key: 'gtr', label: 'Gtr' },
    { key: 'bass', label: 'Bass' },
    { key: 'keys', label: 'Keys' },
    { key: 'vox', label: 'Vox' },
    { key: 'drums', label: 'Drums' },
    { key: 'click', label: 'Click' }
  ];

  var state = {
    rows: [],            // all rehearsal rows from Supabase (in_rehearsal true and false)
    query: '',
    genre: 'All',
    results: [],
    loading: false,
    error: '',
    searched: false,
    view: 'search',      // 'search' | 'rehearsal' | 'setlist' | 'mon' | 'com'
    musicians: [],
    mix: null,
    mixLoaded: false,
    musGenre: 'All',
    musLoaded: false,
    info: null,
    infoLoaded: false,
    rowsLoaded: false,
    rowsLoading: false,
    audio: null,
    playingId: null
  };

  /* ---------- Supabase REST helpers ---------- */

  function sbHeaders() {
    return {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    };
  }

  function safeJson(r) {
    // Some APIs (iTunes/Deezer) return empty or truncated bodies on certain
    // queries; read text first and parse defensively instead of crashing.
    return r.text().then(function (text) {
      if (!text || !text.trim()) return null;
      try { return JSON.parse(text); } catch (e) { return null; }
    });
  }

  function sbSelect() {
    return fetch(SUPABASE_URL + '/rest/v1/' + TABLE + '?select=*&order=created_at.asc', { headers: sbHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('Load failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) { return Array.isArray(data) ? data : []; });
  }

  function sbInsert(row) {
    return fetch(SUPABASE_URL + '/rest/v1/' + TABLE, {
      method: 'POST', headers: sbHeaders(), body: JSON.stringify(row)
    }).then(function (r) { if (!r.ok) throw new Error('Save failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) { return Array.isArray(data) ? data : []; });
  }

  function infoSelect() {
    return fetch(SUPABASE_URL + '/rest/v1/sethit_rehearsal_info?select=*&limit=1', { headers: sbHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('Load failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) { return Array.isArray(data) && data[0] ? data[0] : null; });
  }

  function infoSave(patch) {
    if (state.info && state.info.id) {
      return fetch(SUPABASE_URL + '/rest/v1/sethit_rehearsal_info?id=eq.' + encodeURIComponent(state.info.id), {
        method: 'PATCH', headers: sbHeaders(), body: JSON.stringify(patch)
      }).then(function (r) { if (!r.ok) throw new Error('Save failed (' + r.status + ')'); });
    }
    return fetch(SUPABASE_URL + '/rest/v1/sethit_rehearsal_info', {
      method: 'POST', headers: sbHeaders(), body: JSON.stringify(patch)
    }).then(function (r) { if (!r.ok) throw new Error('Save failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) {
        var saved = Array.isArray(data) && data[0] ? data[0] : null;
        if (saved) state.info = saved;
      });
  }

  function sbUpdate(id, patch) {
    return fetch(SUPABASE_URL + '/rest/v1/' + TABLE + '?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH', headers: sbHeaders(), body: JSON.stringify(patch)
    }).then(function (r) { if (!r.ok) throw new Error('Update failed (' + r.status + ')'); });
  }

  /* ---------- Search: iTunes (identity + sample) ---------- */

  function itunesUrl(term) {
    return 'https://itunes.apple.com/search?term=' + encodeURIComponent(term) +
      '&media=music&entity=song&limit=50';
  }

  function jsonp(url) {
    // JSONP via <script> + callback: iTunes wraps the JSON in the callback
    // name, so the response reaches the app even when fetch/CORS fails.
    return new Promise(function (resolve, reject) {
      var cb = 'shJsonp_' + Math.random().toString(36).slice(2);
      var script = document.createElement('script');
      var done = false;
      function cleanup() {
        if (window[cb]) { try { delete window[cb]; } catch (e) { window[cb] = undefined; } }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      function finish(ok, value) {
        if (done) return;
        done = true;
        cleanup();
        if (ok) resolve(value); else reject(value);
      }
      var timer = setTimeout(function () { finish(false, new Error('JSONP timeout')); }, 10000);
      window[cb] = function (data) { clearTimeout(timer); finish(true, data); };
      script.onerror = function () { clearTimeout(timer); finish(false, new Error('JSONP failed')); };
      script.src = url + (url.indexOf('?') === -1 ? '?' : '&') + 'callback=' + cb;
      document.head.appendChild(script);
    });
  }

  function fetchItunes(term) {
    return jsonp(itunesUrl(term)).then(function (data) {
      return (data && Array.isArray(data.results)) ? data.results : [];
    });
  }

  /* ---- Genre charts via iTunes RSS Top Songs (Search API can't match genre) ---- */

  function rssGenreUrl(genreId) {
    return 'https://itunes.apple.com/us/rss/topsongs/limit=100/genre=' + genreId + '/json';
  }

  function mapRssEntries(data) {
    var entries = data && data.feed && Array.isArray(data.feed.entry) ? data.feed.entry : [];
    return entries.map(function (e) {
      var img = e && e['im:image'] && e['im:image'].length ? e['im:image'][e['im:image'].length - 1].label : '';
      return {
        trackId: e && e.id && e.id.attributes ? e.id.attributes['im:id'] : '',
        trackName: e && e['im:name'] ? e['im:name'].label : '',
        artistName: e && e['im:artist'] ? e['im:artist'].label : '',
        artworkUrl100: img
      };
    }).filter(function (r) { return r.trackName && r.artistName; });
  }

  function enrichWithLookup(rows) {
    // RSS entries lack previewUrl/primaryGenreName; batch-look the tracks up
    // (same iTunes API, by id) so results keep the 30s sample and exact genre.
    var ids = rows.map(function (r) { return r.trackId; }).filter(Boolean);
    var chunks = [];
    for (var i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50).join(','));
    return Promise.all(chunks.map(function (chunk) {
      return fetch('https://itunes.apple.com/lookup?id=' + chunk)
        .then(function (r) { if (!r.ok) throw new Error('Lookup failed (' + r.status + ')'); return safeJson(r); })
        .then(function (data) { return (data && Array.isArray(data.results)) ? data.results : []; })
        .catch(function () { return []; });
    })).then(function (lists) {
      var byId = {};
      lists.reduce(function (a, l) { return a.concat(l); }, []).forEach(function (t) {
        if (t && t.trackId) byId[t.trackId] = t;
      });
      return rows.map(function (r) {
        var full = byId[r.trackId];
        if (full) {
          if (typeof full.previewUrl === 'string') r.previewUrl = full.previewUrl;
          if (typeof full.primaryGenreName === 'string') r.primaryGenreName = full.primaryGenreName;
          if (typeof full.artworkUrl100 === 'string') r.artworkUrl100 = full.artworkUrl100;
        }
        return r;
      });
    });
  }

  function fetchGenreTopSongs(genre) {
    // Hard Rock and Metal: the RSS chart has no reliable entry for them.
    // Use iTunes Search and filter by exact primaryGenreName instead.
    if (genre === 'Hard Rock' || genre === 'Metal') {
      var wanted = genre === 'Metal' ? ['metal', 'heavy metal'] : [normalize(genre)];
      return fetchItunes(genre).then(function (raw) {
        var rows = raw.filter(function (r) {
          var g = normalize(r.primaryGenreName);
          return wanted.indexOf(g) !== -1;
        });
        return rows;
      });
    }
    var id = GENRE_RSS_IDS[genre];
    if (!id) return Promise.resolve([]);
    return jsonp(rssGenreUrl(id)).then(function (data) {
      return enrichWithLookup(mapRssEntries(data));
    });
  }

  /* ---------- Search: Deezer rank (popularity) ---------- */

  function fetchDeezerRank(title, artist) {
    var url = 'https://api.deezer.com/search?q=' + encodeURIComponent((artist ? artist + ' ' : '') + title) + '&limit=1';
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('Deezer request failed (' + r.status + ')');
      return safeJson(r);
    }).then(function (data) {
      var t = data && Array.isArray(data.data) && data.data[0];
      return t && typeof t.rank === 'number' && Number.isFinite(t.rank) ? t.rank : 0;
    }).catch(function () { return 0; });
  }

  function normalize(s) {
    return String(s || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function genreMatches(itunesGenreName, selected) {
    if (selected === 'All') return true;
    var g = normalize(itunesGenreName);
    if (!g) return false;
    // Strict exact match: "Pop" only Pop, "Hard Rock" only Hard Rock. No mixing.
    // Exception: iTunes labels Alternative songs as "Alternative Rock", so the
    // Alternative chip must accept it (it was wiping out every result).
    if (selected === 'Alternative') return g === 'alternative' || g === 'alternative rock' || g === 'alternative & indie' || g === 'indie';
    if (selected === 'Hip Hop') return g === 'hip hop' || g === 'rap' || g === 'hip-hop/rap';
    return g === normalize(selected);
  }

  function buildResults(itunesResults) {
    var seen = {};
    var out = [];
    itunesResults.forEach(function (r) {
      var title = typeof r.trackName === 'string' ? r.trackName.trim() : '';
      var artist = typeof r.artistName === 'string' ? r.artistName.trim() : '';
      if (!title || !artist) return;
      var key = normalize(title) + '::' + normalize(artist);
      if (seen[key]) return;
      seen[key] = true;
      out.push({
        id: String(r.trackId || key),
        title: title,
        artist: artist,
        artwork: typeof r.artworkUrl100 === 'string' ? r.artworkUrl100.replace(/\/[0-9]+x[0-9]+bb\./, '/200x200bb.') : '',
        genre: typeof r.primaryGenreName === 'string' ? r.primaryGenreName : '',
        preview: typeof r.previewUrl === 'string' ? r.previewUrl : ''
      });
    });
    return out;
  }

  function runSearch() {
    var text = state.query.trim();
    state.error = '';
    state.loading = true;
    state.searched = true;
    render();

    // Text always wins: typed song/artist goes straight to iTunes (all genres).
    // Empty text keeps the genre behavior: selected genre uses its RSS Top Songs
    // chart; All merges the charts of Pop + Rock + Hip Hop + Country.
    var fetchPromise;
    if (text) {
      fetchPromise = fetchItunes(text);
    } else if (state.genre !== 'All') {
      fetchPromise = fetchGenreTopSongs(state.genre);
    } else {
      // All with empty text: merge the Top Songs charts of Pop + Rock + Hip Hop + Country.
      fetchPromise = Promise.all(ALL_QUERY_GENRES.map(function (g) {
        return fetchGenreTopSongs(g).catch(function () { return []; });
      })).then(function (lists) {
        return lists.reduce(function (acc, l) { return acc.concat(l); }, []);
      });
    }

    // iTunes results must always reach the screen. If the genre chart or the
    // Deezer lookups fail, show the songs unranked instead of an error.
    fetchPromise
      .catch(function () { return []; })
      .then(function (raw) {
        var rows = buildResults(raw);
        // Genre filter only applies to empty-text (genre-driven) searches.
        // Typed text always searches all genres.
        if (!text) {
          rows = rows.filter(function (r) { return genreMatches(r.genre, state.genre); });
        }
        return Promise.all(rows.map(function (r) {
          return fetchDeezerRank(r.title, r.artist).then(function (rank) {
            r.rank = rank;
            return r;
          });
        })).catch(function () { return rows; });
      })
      .then(function (rows) {
        rows.sort(function (a, b) { return (b.rank || 0) - (a.rank || 0); });
        state.results = rows;
        state.loading = false;
        if (!rows.length) state.error = 'No connection to the music service. Try again.';
        render();
      });
  }

  /* ---------- Rehearsal actions ---------- */

  function findByKey(title, artist) {
    var k = normalize(title) + '::' + normalize(artist);
    return state.rows.filter(function (r) { return normalize(r.title) + '::' + normalize(r.artist) === k; })[0];
  }

  function addToRehearsal(song) {
    var existing = findByKey(song.title, song.artist);
    if (existing) return Promise.resolve(existing);
    return sbInsert({
      title: song.title,
      artist: song.artist,
      artwork_url: song.artwork || null,
      itunes_track_id: song.id || null,
      status: 'Not Started',
      version_link: null,
      in_rehearsal: true,
      rank: typeof song.rank === 'number' ? song.rank : null
    }).then(function (saved) {
      var row = Array.isArray(saved) && saved[0] ? saved[0] : {
        id: 'temp-' + Date.now(),
        title: song.title, artist: song.artist,
        artwork_url: song.artwork || null,
        status: 'Not Started', version_link: null, in_rehearsal: true
      };
      state.rows.push(row);
      render();
      return row;
    });
  }

  function saveRehearsalInfo(date, place) {
    var patch = { rehearsal_date: date || null, place: place || null };
    state.info = Object.assign(state.info || { id: null }, patch);
    render();
    infoSave(patch).catch(function () { render(); });
  }

  function saveCantMakeIt() {
    state.info = Object.assign(state.info || { id: null }, { response: 'cant' });
    render();
    infoSave({ response: 'cant' }).catch(function () { render(); });
  }

  function setlistSongs() {
    return state.rows
      .filter(function (r) { return r.in_setlist; })
      .sort(function (a, b) { return (a.setlist_position || 0) - (b.setlist_position || 0); });
  }

  function addToSetlist(row) {
    if (row.status !== 'Ready' || row.in_setlist) return Promise.resolve();
    var maxPos = state.rows.reduce(function (m, r) {
      return r.in_setlist && typeof r.setlist_position === 'number' ? Math.max(m, r.setlist_position) : m;
    }, -1);
    row.in_setlist = true;
    row.setlist_position = maxPos + 1;
    render();
    return sbUpdate(row.id, { in_setlist: true, setlist_position: row.setlist_position });
  }

  function removeFromSetlist(row) {
    // X on Setlist: song stays in Rehearsal, still Ready.
    row.in_setlist = false;
    row.setlist_position = null;
    renumberSetlist();
    render();
    return sbUpdate(row.id, { in_setlist: false, setlist_position: null });
  }

  function renumberSetlist() {
    setlistSongs().forEach(function (r, i) { r.setlist_position = i; });
  }

  function persistSetlistOrder() {
    Promise.all(setlistSongs().map(function (r) {
      return sbUpdate(r.id, { setlist_position: r.setlist_position });
    })).catch(function () { /* order persists on next visit anyway */ });
  }

  function moveSetlistSong(row, delta) {
    var list = setlistSongs();
    var i = list.indexOf(row);
    var j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    var tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
    list.forEach(function (r, k) { r.setlist_position = k; });
    render();
    persistSetlistOrder();
  }

  function setStatus(row, status) {
    row.status = status;
    render();
    return sbUpdate(row.id, { status: status });
  }

  function removeToAvailable(row) {
    // X: leaves the rehearsal list but keeps the saved status.
    row.in_rehearsal = false;
    render();
    return sbUpdate(row.id, { in_rehearsal: false });
  }

  function restoreFromAvailable(row) {
    // Add to Rehearsal: comes back with the same status it had.
    row.in_rehearsal = true;
    render();
    return sbUpdate(row.id, { in_rehearsal: true });
  }

  function setVersionLink(row) {
    var link = window.prompt('Paste the link to the version of this song:', row.version_link || 'https://');
    if (link === null) return;
    link = String(link).trim();
    if (!link) return;
    if (!/^https?:\/\//i.test(link)) link = 'https://' + link;
    row.version_link = link;
    render();
    return sbUpdate(row.id, { version_link: link });
  }

  /* ---------- Monitor mix: one shared mix for the whole show ---------- */

  function mixSelect() {
    return fetch(SUPABASE_URL + '/rest/v1/sethit_monitor_mix?select=*&limit=1', { headers: sbHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('Load failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) { return Array.isArray(data) && data[0] ? data[0] : null; });
  }

  function mixSave(patch) {
    if (state.mix && state.mix.id) {
      return fetch(SUPABASE_URL + '/rest/v1/sethit_monitor_mix?id=eq.' + encodeURIComponent(state.mix.id), {
        method: 'PATCH', headers: sbHeaders(), body: JSON.stringify(patch)
      }).then(function (r) { if (!r.ok) throw new Error('Save failed (' + r.status + ')'); });
    }
    return fetch(SUPABASE_URL + '/rest/v1/sethit_monitor_mix', {
      method: 'POST', headers: sbHeaders(), body: JSON.stringify(patch)
    }).then(function (r) { if (!r.ok) throw new Error('Save failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) {
        var saved = Array.isArray(data) && data[0] ? data[0] : null;
        if (saved) state.mix = saved;
      });
  }

  function monitorCount(key) {
    var m = state.mix;
    return m && typeof m[key] === 'number' ? m[key] : 0;
  }

  function bumpMonitor(key, delta) {
    var next = {};
    MEMBERS.forEach(function (m) { next[m.key] = monitorCount(m.key); });
    next[key] = Math.max(0, next[key] + delta);
    state.mix = Object.assign({ id: state.mix && state.mix.id }, next);
    render();
    return mixSave(next);
  }

  function clearAllMonitors() {
    var next = {};
    MEMBERS.forEach(function (m) { next[m.key] = 0; });
    state.mix = Object.assign({ id: state.mix && state.mix.id }, next);
    render();
    mixSave(next).catch(function () { /* counters reset on next load anyway */ });
  }

  /* ---------- Community: musician list (no chat yet) ---------- */

  var MUSICIAN_SEED = [
    { name: 'Carlos Ríos', band: 'La Norteña', genre: 'Rock' },
    { name: 'Ana Torres', band: null, genre: 'Jazz' },
    { name: 'Martín López', band: 'Bachelores', genre: 'Pop' },
    { name: 'Sofía Vega', band: null, genre: 'Rock' },
    { name: 'Diego Paz', band: 'Camino Sur', genre: 'Blues' }
  ];

  function loadMusicians() {
    if (state.musLoaded || state.musLoading) return;
    state.musLoading = true;
    fetch(SUPABASE_URL + '/rest/v1/musicians?select=*&order=created_at.asc', { headers: sbHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('Load failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) {
        state.musicians = Array.isArray(data) ? data : [];
        if (!state.musicians.length) return seedMusicians();
      })
      .catch(function () { state.musicians = []; })
      .then(function () {
        state.musLoaded = true;
        state.musLoading = false;
        render();
      });
  }

  function seedMusicians() {
    // Empty table: insert the example musicians so Com never shows blank.
    return fetch(SUPABASE_URL + '/rest/v1/musicians', {
      method: 'POST', headers: sbHeaders(), body: JSON.stringify(MUSICIAN_SEED)
    }).then(function (r) { if (!r.ok) throw new Error('Seed failed (' + r.status + ')'); return safeJson(r); })
      .then(function (data) {
        if (Array.isArray(data) && data.length) state.musicians = data;
      })
      .catch(function () { state.musicians = MUSICIAN_SEED.slice(); });
  }

  /* ---------- Rendering ---------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function playToggle(song, btn) {
    if (!song.preview) return;
    if (state.audio && state.playingId === song.id) {
      state.audio.pause();
      state.audio = null;
      state.playingId = null;
      render();
      return;
    }
    if (state.audio) { state.audio.pause(); state.audio = null; }
    var a = new Audio(song.preview);
    state.audio = a;
    state.playingId = song.id;
    a.onended = function () { state.audio = null; state.playingId = null; render(); };
    a.play().catch(function () { state.audio = null; state.playingId = null; render(); });
    if (btn) btn.textContent = '❚❚';
  }

  function searchScreenHTML() {
    var chips = ['All'].concat(GENRES).map(function (g) {
      return '<button type="button" class="sh-chip' + (state.genre === g ? ' on' : '') + '" data-genre="' + esc(g) + '">' + esc(g) + '</button>';
    }).join('');

    var body = '';
    if (state.loading) {
      body = '<p class="sh-status">Searching…</p>';
    } else if (state.error) {
      body = '<p class="sh-status err">' + esc(state.error) + '</p>';
    } else if (!state.searched) {
      body = '<p class="sh-status">Type a song or artist and press Search. Sorted by popularity.</p>';
    } else if (!state.results.length) {
      body = '<p class="sh-status">No songs found.</p>';
    } else {
      var cards = state.results.map(function (s) {
        var inReh = findByKey(s.title, s.artist) && findByKey(s.title, s.artist).in_rehearsal;
        var addBtn = inReh
          ? '<button class="sh-add" disabled>In Rehearsal</button>'
          : '<button class="sh-add" data-add="' + esc(s.id) + '">+ Add to Rehearsal</button>';
        var sample = s.preview
          ? '<button class="sh-sample" data-play="' + esc(s.id) + '" aria-label="Play 30 second sample">' + (state.playingId === s.id ? '❚❚' : '▶') + '</button>'
          : '';
        var genreTag = state.genre === 'All'
          ? '<span class="sh-genre-tag">' + esc(s.genre) + ' · All genres</span>'
          : '<span class="sh-genre-tag">' + esc(s.genre) + '</span>';
        return '<div class="sh-card">' +
          (s.artwork ? '<img class="sh-cover" src="' + esc(s.artwork) + '" alt="">' : '<div class="sh-cover"></div>') +
          '<div class="sh-meta"><div class="sh-title">' + esc(s.title) + '</div>' +
          '<div class="sh-artist">' + esc(s.artist) + '</div>' + genreTag + '</div>' +
          sample + addBtn +
          '</div>';
      }).join('');
      body = '<div class="sh-list">' + cards + '</div>';
    }

    return '<div class="sh-screen">' +
      '<div class="sh-bar"><div class="sh-brand"><div class="sh-logo"><span></span></div>' +
      '<div><div class="sh-wordmark">Set<em>Hit</em></div><div class="sh-tagline">Play only hits</div></div></div></div>' +
      '<div class="sh-inputrow">' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>' +
      '<input id="sh-q" type="text" placeholder="Type song or artist or search for Genre…" value="' + esc(state.query) + '" autocomplete="off">' +
      '<button class="sh-btn-search" id="sh-go">Search</button></div>' +
      '<div class="sh-genres">' + chips + '<button class="sh-btn-clear" id="sh-clear">Clear</button></div>' +
      body + '</div>';
  }

  function rehearsalScreenHTML() {
    var active = state.rows.filter(function (r) { return r.in_rehearsal; });
    var available = state.rows.filter(function (r) { return !r.in_rehearsal; });
    if (!state.infoLoaded) {
      state.infoLoading = true;
      infoSelect().then(function (info) {
        state.info = info;
      }).catch(function () {
        state.info = null;
      }).then(function () {
        state.infoLoaded = true;
        state.infoLoading = false;
        render();
      });
    }

    function statusButtons(row) {
      return '<div class="sh-statusbar">' + STATUSES.map(function (st) {
        return '<button class="sh-statebtn' + (row.status === st ? ' on' : '') + '" data-state="' + st + '" data-row="' + esc(row.id) + '">' + st + '</button>';
      }).join('') + '</div>';
    }

    var activeList = active.length ? active.map(function (row) {
      return '<div class="sh-card">' +
        (row.artwork_url ? '<img class="sh-cover" src="' + esc(row.artwork_url) + '" alt="">' : '<div class="sh-cover"></div>') +
        '<div class="sh-meta"><div class="sh-title">' + esc(row.title) + '</div>' +
        '<div class="sh-artist">' + esc(row.artist) + '</div>' +
        (row.version_link
          ? '<a class="sh-verlink" href="' + esc(row.version_link) + '" target="_blank" rel="noopener noreferrer">Open version ↗</a>'
          : '') +
        statusButtons(row) +
        (row.status === 'Ready'
          ? '<button class="sh-btn-restore" data-addsetlist="' + esc(row.id) + '" style="margin-top:10px">Add to Setlist</button>'
          : '') +
        '</div>' +
        '<button class="sh-x" data-ver="' + esc(row.id) + '" title="Add version link" aria-label="Add version link">🔗</button>' +
        '<button class="sh-x" data-x="' + esc(row.id) + '" aria-label="Remove from rehearsal">✕</button>' +
        '</div>';
    }).join('') : '<div class="sh-empty">No songs in rehearsal yet. Add some from the Search tab.</div>';

    var info = state.info || { rehearsal_date: '', place: '', response: '' };
    var infoBox = '<div class="sh-info">' +
      '<div class="sh-info-fields">' +
      '<label class="sh-info-field"><span>Date</span>' +
      '<input id="sh-info-date" type="date" value="' + esc(info.rehearsal_date || '') + '"></label>' +
      '<label class="sh-info-field"><span>Place</span>' +
      '<input id="sh-info-place" type="text" placeholder="Where?" value="' + esc(info.place || '') + '"></label>' +
      '</div>' +
      '<div class="sh-info-btns">' +
      '<button class="sh-btn-save" id="sh-info-save">Save Rehearsal</button>' +
      '<button class="sh-btn-cant' + (info.response === 'cant' ? ' on' : '') + '" id="sh-info-cant">Can\'t make it</button>' +
      '</div></div>';

    var availList = available.length ? available.map(function (row) {
      return '<div class="sh-card">' +
        '<input type="checkbox" class="sh-check" aria-label="Select ' + esc(row.title) + '" data-row="' + esc(row.id) + '">' +
        (row.artwork_url ? '<img class="sh-cover" src="' + esc(row.artwork_url) + '" alt="">' : '<div class="sh-cover"></div>') +
        '<div class="sh-meta"><div class="sh-title">' + esc(row.title) + '</div>' +
        '<div class="sh-artist">' + esc(row.artist) + ' · ' + esc(row.status) + '</div></div>' +
        '<button class="sh-btn-restore" data-restore="' + esc(row.id) + '">Add to Rehearsal</button>' +
        '</div>';
    }).join('') : '<p class="sh-avail">Nothing in the Available pool right now.</p>';

    return '<div class="sh-screen">' +
      '<h2 class="sh-h2">Rehearsal</h2>' +
      infoBox +
      (active.length ? '' : '') + activeList +
      '<hr class="sh-sep">' +
      '<p class="sh-avail">Available from Library / Setlist — tap to add</p>' +
      '<div class="sh-list">' + availList + '</div>' +
      '</div>';
  }

  function setlistScreenHTML() {
    var songs = setlistSongs();
    var list = songs.length ? songs.map(function (row, i) {
      return '<div class="sh-card">' +
        (row.artwork_url ? '<img class="sh-cover" src="' + esc(row.artwork_url) + '" alt="">' : '<div class="sh-cover"></div>') +
        '<div class="sh-meta"><div class="sh-title">' + esc(row.title) + '</div>' +
        '<div class="sh-artist">' + esc(row.artist) + '</div></div>' +
        '<button class="sh-x" data-up="' + esc(row.id) + '" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button class="sh-x" data-down="' + esc(row.id) + '" aria-label="Move down"' + (i === songs.length - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button class="sh-x" data-delsetlist="' + esc(row.id) + '" aria-label="Remove from Setlist">✕</button>' +
        '</div>';
    }).join('') : '<div class="sh-empty">Add songs from Rehearsal</div>';

    return '<div class="sh-screen">' +
      '<h2 class="sh-h2">Setlist</h2>' +
      '<div class="sh-list">' + list + '</div>' +
      '</div>';
  }

  function comScreenHTML() {
    var chips = MUSICIAN_GENRES.map(function (g) {
      return '<button type="button" class="sh-chip' + (state.musGenre === g ? ' on' : '') + '" data-musgenre="' + esc(g) + '">' + esc(g) + '</button>';
    }).join('');

    var list = state.musicians.filter(function (m) {
      return state.musGenre === 'All' || normalize(m.genre) === normalize(state.musGenre);
    });
    var cards = list.length ? list.map(function (m) {
      var band = m.band ? esc(m.band) : 'buscando banda';
      return '<div class="sh-card">' +
        '<div class="sh-cover sh-avatar">' + esc((m.name || '?').charAt(0).toUpperCase()) + '</div>' +
        '<div class="sh-meta"><div class="sh-title">' + esc(m.name) + '</div>' +
        '<div class="sh-artist">' + band + '</div>' +
        '<span class="sh-genre-tag">' + esc(m.genre) + '</span></div>' +
        '</div>';
    }).join('') : '<div class="sh-empty">No musicians in this genre yet.</div>';

    return '<div class="sh-screen">' +
      '<h2 class="sh-h2">Community</h2>' +
      '<div class="sh-genres" style="margin-top:0">' + chips + '</div>' +
      '<div class="sh-list">' + cards + '</div>' +
      '</div>';
  }

  function monScreenHTML() {
    var mix = '<div class="sh-monitors">' + MEMBERS.map(function (m) {
      return '<div class="sh-mon">' +
        '<span class="sh-mon-label">' + esc(m.label) + '</span>' +
        '<span class="sh-mon-count">' + monitorCount(m.key) + '</span>' +
        '<div class="sh-mon-btns">' +
        '<button class="sh-mon-btn" data-mon-minus="' + m.key + '" aria-label="Less ' + esc(m.label) + '">−</button>' +
        '<button class="sh-mon-btn" data-mon-plus="' + m.key + '" aria-label="More ' + esc(m.label) + '">+</button>' +
        '</div></div>';
    }).join('') + '</div>';

    return '<div class="sh-screen">' +
      '<div class="sh-mon-head"><h2 class="sh-h2" style="margin:0">Monitor</h2>' +
      '<button class="sh-btn-clear" id="sh-mon-clear">Clear</button>' +
      '</div>' +
      '<p class="sh-avail" style="margin-top:0">One mix for the whole show</p>' +
      mix +
      '</div>';
  }

  function settingsScreenHTML() {
    return '<div class="sh-screen">' +
      '<h2 class="sh-h2">Settings</h2>' +
      '<div class="sh-card" style="padding:16px">' +
      '<div class="sh-set-row">' +
      '<span class="sh-set-label">Band name</span>' +
      '<span class="sh-set-value">SetHit</span>' +
      '</div>' +
      '<div class="sh-set-row">' +
      '<span class="sh-set-label">Language</span>' +
      '<span class="sh-set-value">English / Español</span>' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  function render() {
    updateStandaloneNav();
    var screen = document.getElementById('sh-screen');
    if (!screen) return;
    var html = state.view === 'search' ? searchScreenHTML()
      : state.view === 'setlist' ? setlistScreenHTML()
      : state.view === 'mon' ? monScreenHTML()
      : state.view === 'com' ? comScreenHTML()
      : state.view === 'set' ? settingsScreenHTML()
      : rehearsalScreenHTML();
    screen.innerHTML = html;
    var q = document.getElementById('sh-q');
    if (q) {
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          state.query = q.value;
          runSearch();
        }
      });
    }
  }

  /* ---------- Overlay: Search / Rehearsal / Setlist panel.
     The original app, its bottom menu and all its screens stay untouched;
     the overlay opens from a Search entry inside the Library screen. ---------- */

  var OVERLAY_TABS = [
    { id: 'search', label: 'Search' },
    { id: 'rehearsal', label: 'Rehearsal' },
    { id: 'setlist', label: 'Setlist' },
    { id: 'mon', label: 'Mon' },
    { id: 'com', label: 'Com' },
    { id: 'set', label: 'Set' }
  ];

  var overlay = null;

  function showOverlay() {
    ensureRowsLoaded();
    if (state.view === 'mon' && !state.mixLoaded) {
      state.mixLoading = true;
      mixSelect().then(function (mix) {
        state.mix = mix;
      }).catch(function () {
        state.mix = null;
      }).then(function () {
        state.mixLoaded = true;
        state.mixLoading = false;
        render();
      });
    }
    if (overlay && overlay.parentNode) {
      render();
      return;
    }
    // Tabs live only in the bottom menu now. The ← back button stays only for
    // the integrated mode (the standalone shell has no screen to go back to).
    var integrated = !!document.querySelector('#root nav');
    overlay = document.createElement('div');
    overlay.id = 'sh-overlay';
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:' + (integrated ? '2147483000' : '2147481000') + ';background:var(--bg,#0a0a0f);overflow-y:auto;-webkit-overflow-scrolling:touch';
    overlay.innerHTML =
      (integrated
        ? '<div style="max-width:1080px;margin:0 auto;padding:12px 16px"><button id="sh-ovl-close" aria-label="Back to app" style="width:36px;height:36px;border-radius:10px;border:1px solid #3a3a4d;background:#14141d;color:#fff;font-size:16px;cursor:pointer">←</button></div>'
        : '') +
      '<main id="sh-screen" class="max-w-[1080px] mx-auto px-4 pb-28" style="width:100%"></main>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button') : null;
      if (!t) return;
      if (t.id === 'sh-ovl-close') { closeOverlay(); return; }
      if (t.dataset.otab) {
        state.view = t.dataset.otab;
        if (state.view === 'com') loadMusicians();
        render();
      }
    });
    render();
  }

  function closeOverlay() {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
  }

  /* ---------- Bottom nav: remove Lib and Catalog, add a Search tab.
     The original bundle re-renders its views, so a MutationObserver keeps the
     nav fixed after every re-render. Search is the only search entry. ---------- */

  var libObserver = null;
  var navFixing = false;

  function fixNav() {
    // Guard + write-only-when-changed: any DOM write here re-triggers the
    // MutationObserver, so a run that changes nothing must stay a no-op or
    // the page freezes in an observer loop.
    if (navFixing) return;
    navFixing = true;
    try {
      var nav = document.querySelector('#root nav');
      if (!nav) return;
      var firstVisible = null;
      var model = null;
      Array.prototype.forEach.call(nav.querySelectorAll('button'), function (b) {
        var label = (b.textContent || '').trim();
        if (label === 'Lib' || label === 'Catalog') {
          if (b.style.display !== 'none') b.style.display = 'none';
          return;
        }
        if (b.id === 'sh-nav-search' || b.style.display === 'none') return;
        if (!firstVisible) firstVisible = b;
        // Prefer an inactive button as the style model (no red active class).
        if (!model || (model.className.indexOf('text-[#a9a7b8]') === -1 &&
                       b.className.indexOf('text-[#a9a7b8]') !== -1)) model = b;
      });
      if (!model || !firstVisible) return;
      var btn = document.getElementById('sh-nav-search');
      if (!btn) {
        btn = model.cloneNode(true);
        btn.id = 'sh-nav-search';
        btn.addEventListener('click', function () { showOverlay(); });
        // Insert Search as the first tab of the original menu.
        model.parentNode.insertBefore(btn, firstVisible);
      }
      if (btn.className !== model.className) btn.className = model.className;
      if ((btn.textContent || '').trim() !== 'Search') {
        // Same icon size/stroke as the other tabs, but a magnifying glass.
        btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>Search';
      }
    } finally {
      navFixing = false;
    }
  }

  function watchLibrary() {
    if (libObserver) return;
    libObserver = new MutationObserver(function () { fixNav(); });
    var root = document.getElementById('root');
    if (root) libObserver.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    fixNav();
  }

  /* ---------- Event delegation ---------- */

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button, a') : null;
    if (!t) return;

    if (t.id === 'sh-go') {
      var inp = document.getElementById('sh-q');
      if (inp) state.query = inp.value;
      runSearch();
      return;
    }
    if (t.id === 'sh-clear') {
      state.query = '';
      state.results = [];
      state.searched = false;
      state.error = '';
      state.genre = 'All';
      render();
      return;
    }
    if (t.dataset.genre) {
      state.genre = t.dataset.genre;
      render();
      if (state.searched) runSearch();
      return;
    }
    if (t.dataset.add) {
      var song = state.results.filter(function (s) { return s.id === t.dataset.add; })[0];
      if (song) addToRehearsal(song).catch(function (err) { state.error = err.message || 'Could not add'; render(); });
      return;
    }
    if (t.dataset.play) {
      var s2 = state.results.filter(function (s) { return s.id === t.dataset.play; })[0];
      if (s2) playToggle(s2, t);
      return;
    }
    if (t.dataset.state && t.dataset.row) {
      var row = state.rows.filter(function (r) { return r.id === t.dataset.row; })[0];
      if (row) setStatus(row, t.dataset.state).catch(function () { render(); });
      return;
    }
    if (t.dataset.x) {
      var rx = state.rows.filter(function (r) { return r.id === t.dataset.x; })[0];
      if (rx) removeToAvailable(rx).catch(function () { render(); });
      return;
    }
    if (t.dataset.restore) {
      var rr = state.rows.filter(function (r) { return r.id === t.dataset.restore; })[0];
      if (rr) restoreFromAvailable(rr).catch(function () { render(); });
      return;
    }
    if (t.dataset.ver) {
      var rv = state.rows.filter(function (r) { return r.id === t.dataset.ver; })[0];
      if (rv) setVersionLink(rv);
      return;
    }
    if (t.dataset.addsetlist) {
      var rs = state.rows.filter(function (r) { return r.id === t.dataset.addsetlist; })[0];
      if (rs) addToSetlist(rs).catch(function () { render(); });
      return;
    }
    if (t.dataset.delsetlist) {
      var rd = state.rows.filter(function (r) { return r.id === t.dataset.delsetlist; })[0];
      if (rd) removeFromSetlist(rd).catch(function () { render(); });
      return;
    }
    if (t.dataset.up || t.dataset.down) {
      var rid = t.dataset.up || t.dataset.down;
      var rm = state.rows.filter(function (r) { return r.id === rid; })[0];
      if (rm) moveSetlistSong(rm, t.dataset.up ? -1 : 1);
      return;
    }
    if (t.dataset.monPlus || t.dataset.monMinus) {
      bumpMonitor(t.dataset.monPlus || t.dataset.monMinus, t.dataset.monPlus ? 1 : -1).catch(function () { render(); });
      return;
    }
    if (t.id === 'sh-mon-clear') {
      clearAllMonitors();
      return;
    }
    if (t.id === 'sh-info-save') {
      var d = document.getElementById('sh-info-date');
      var p = document.getElementById('sh-info-place');
      saveRehearsalInfo(d ? d.value : '', p ? p.value : '');
      return;
    }
    if (t.id === 'sh-info-cant') {
      saveCantMakeIt();
      return;
    }
    if (t.dataset.musgenre) {
      state.musGenre = t.dataset.musgenre;
      render();
      return;
    }
  });

  /* ---------- Boot: the original app boots untouched. We only keep its bottom
     nav fixed (no Lib/Catalog, one Search tab). ---------- */

  function standaloneBoot() {
    // Standalone shell (no app bundle around): a minimal bottom menu with the
    // three module tabs. Nothing loads until the user opens a tab.
    var nav = document.createElement('nav');
    nav.id = 'sh-standalone-nav';
    nav.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:2147482000;display:flex;background:rgba(15,15,23,.98);border-top:1px solid #2a2a3d;padding-bottom:env(safe-area-inset-bottom,0px)';
    OVERLAY_TABS.forEach(function (t) {
      var b = document.createElement('button');
      b.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 0 8px;background:transparent;border:0;color:#a9a7b8;font-weight:800;font-size:11px;cursor:pointer';
      b.innerHTML = (t.id === 'search'
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>'
        : '') + t.label;
      b.addEventListener('click', function () {
        state.view = t.id;
        showOverlay();
        if (state.view === 'com') loadMusicians();
        updateStandaloneNav();
      });
      nav.appendChild(b);
    });
    document.body.appendChild(nav);
    updateStandaloneNav();
    // The standalone app IS the three screens: open Search right away.
    state.view = 'search';
    showOverlay();
  }

  function updateStandaloneNav() {
    var nav = document.getElementById('sh-standalone-nav');
    if (!nav) return;
    Array.prototype.forEach.call(nav.children, function (b) {
      b.style.color = b.textContent.trim() === state.view ? '#ff3b30' : '#a9a7b8';
    });
  }

  function boot() {
    var rootInner = document.querySelector('#root > div');
    if (rootInner && document.querySelector('#root nav')) watchLibrary();
    else standaloneBoot();
  }

  // No fetch at page load: the saved-songs list loads on first use only.
  function loadAndBoot() {
    boot();
  }

  function ensureRowsLoaded() {
    if (state.rowsLoaded || state.rowsLoading) return;
    state.rowsLoading = true;
    sbSelect().then(function (rows) {
      state.rows = Array.isArray(rows) ? rows : [];
    }).catch(function () {
      state.rows = [];
    }).then(function () {
      state.rowsLoaded = true;
      state.rowsLoading = false;
      updateStandaloneNav();
      render();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAndBoot);
  } else {
    loadAndBoot();
  }
})();
