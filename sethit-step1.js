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

  var state = {
    rows: [],            // all rehearsal rows from Supabase (in_rehearsal true and false)
    query: '',
    genre: 'All',
    results: [],
    loading: false,
    error: '',
    searched: false,
    view: 'search',      // 'search' | 'rehearsal' | 'setlist'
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

  function fetchItunes(term) {
    return fetch(itunesUrl(term)).then(function (r) {
      if (!r.ok) throw new Error('iTunes request failed (' + r.status + ')');
      return safeJson(r);
    }).then(function (data) {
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
    return fetch(rssGenreUrl(id)).then(function (r) {
      if (!r.ok) throw new Error('Genre chart failed (' + r.status + ')');
      return safeJson(r);
    }).then(function (data) {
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

    fetchPromise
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
        }));
      })
      .then(function (rows) {
        rows.sort(function (a, b) { return (b.rank || 0) - (a.rank || 0); });
        state.results = rows;
        state.loading = false;
        render();
      })
      .catch(function (err) {
        state.loading = false;
        state.error = err && err.message ? err.message : 'Search failed';
        state.results = [];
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

  /* ---------- Rendering ---------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function groupName() {
    var h = document.querySelector('#root h1');
    return h ? h.textContent.replace('✎', '').trim() : 'SetHit';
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
          ? '<button class="sh-add" disabled>✓ In Rehearsal</button>'
          : '<button class="sh-add" data-add="' + esc(s.id) + '">+ Add</button>';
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
      '<div class="sh-group"><h1>' + esc(groupName()) + '</h1>' +
      '<p class="sh-sub">Let\'s find the song people love most</p></div>' +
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

  function render() {
    var screen = document.getElementById('sh-screen');
    if (!screen) return;
    var html = state.view === 'search' ? searchScreenHTML()
      : state.view === 'setlist' ? setlistScreenHTML()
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
    updateNav();
  }

  /* ---------- Bottom nav (replace old tabs with the new set) ---------- */

  var TABS = [
    { id: 'search', label: 'Search', icon: 'search' },
    { id: 'rehearsal', label: 'Rehearsal', icon: 'calendar-days' },
    { id: 'setlist', label: 'Setlist', icon: 'list-music' },
    { id: 'mon', label: 'Mon', icon: 'monitor-smartphone' },
    { id: 'com', label: 'Com', icon: 'users' },
    { id: 'set', label: 'Set', icon: 'settings' }
  ];

  var ICONS = {
    'search': '<circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>',
    'calendar-days': '<path d="M8 2v4"></path><path d="M16 2v4"></path><rect width="18" height="18" x="3" y="4" rx="2"></rect><path d="M3 10h18"></path><path d="M8 14h.01"></path><path d="M12 14h.01"></path><path d="M16 14h.01"></path><path d="M8 18h.01"></path><path d="M12 18h.01"></path><path d="M16 18h.01"></path>',
    'list-music': '<path d="M21 15V6"></path><path d="M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"></path><path d="M12 12H3"></path><path d="M16 6H3"></path><path d="M12 18H3"></path>',
    'monitor-smartphone': '<path d="M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8"></path><path d="M10 19v-3.96 3.15"></path><path d="M7 19h5"></path><rect width="6" height="10" x="16" y="12" rx="2"></rect>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
    'settings': '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle>'
  };

  function buildNav() {
    var nav = document.querySelector('#root nav');
    if (!nav) return null;
    nav.innerHTML = '<div class="max-w-[1080px] mx-auto grid px-2" style="display:grid;grid-template-columns:repeat(6,1fr)" id="sh-nav"></div>';
    var wrap = nav.querySelector('#sh-nav');
    TABS.forEach(function (t) {
      var b = document.createElement('button');
      b.className = 'flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-bold';
      b.style.color = state.view === t.id ? '#ff3b30' : '#a9a7b8';
      b.dataset.tab = t.id;
      b.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[t.icon] + '</svg>' + t.label;
      b.addEventListener('click', function () {
        if (t.id === 'search' || t.id === 'rehearsal' || t.id === 'setlist') {
          state.view = t.id;
          render();
        } else {
          // Existing screens stay reachable through their original bundle logic:
          // clicking them re-shows the original app and hides the overlay.
          hideOverlay(t.id);
        }
      });
      wrap.appendChild(b);
    });
    return nav;
  }

  function updateNav() {
    var wrap = document.getElementById('sh-nav');
    if (!wrap) return;
    Array.prototype.forEach.call(wrap.children, function (b) {
      b.style.color = b.dataset.tab === state.view ? '#ff3b30' : '#a9a7b8';
    });
  }

  /* ---------- Overlay lifecycle ---------- */

  var overlay = null;
  var originalChildren = null;

  function showOverlay() {
    var rootInner = document.querySelector('#root > div');
    if (!rootInner) return;
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'sh-overlay';
      overlay.innerHTML = '<main id="sh-screen" class="max-w-[1080px] mx-auto px-4 pb-28" style="width:100%"></main>';
    }
    if (!overlay.parentNode) {
      originalChildren = Array.prototype.slice.call(rootInner.childNodes);
      Array.prototype.forEach.call(originalChildren, function (n) { rootInner.removeChild(n); });
      rootInner.appendChild(overlay);
    }
    buildNav();
    render();
  }

  function hideOverlay(targetTab) {
    var rootInner = document.querySelector('#root > div');
    if (rootInner && overlay && overlay.parentNode) {
      rootInner.removeChild(overlay);
      Array.prototype.forEach.call(originalChildren, function (n) { rootInner.appendChild(n); });
    }
    buildOriginalNavActive(targetTab);
  }

  function buildOriginalNavActive(targetTab) {
    // Rebuild the original nav buttons with no active tab, so the user can
    // return by tapping Search. Simplest correct behavior: rebuild via the
    // original markup stored at startup.
    var nav = document.querySelector('#root nav');
    if (nav && originalNavHTML) {
      nav.innerHTML = originalNavHTML;
      var btns = nav.querySelectorAll('button');
      Array.prototype.forEach.call(btns, function (b) {
        b.addEventListener('click', function () {
          // Any old tab click returns to the original app view; Search tab is gone from it,
          // so we also re-show overlay when user presses Lib (home) twice? Keep simple:
          // the Search entry point is the floating button.
        });
      });
    }
    ensureSearchEntry();
  }

  var originalNavHTML = null;
  var searchEntry = null;

  function ensureSearchEntry() {
    if (searchEntry) return;
    searchEntry = document.createElement('button');
    searchEntry.id = 'sh-entry';
    searchEntry.setAttribute('aria-label', 'Open SetHit Search');
    searchEntry.style.cssText = 'position:fixed;bottom:calc(72px + env(safe-area-inset-bottom,0px));right:16px;z-index:2147483000;width:56px;height:56px;border-radius:50%;background:#ff3b30;border:0;color:#fff;font-size:22px;box-shadow:0 10px 30px rgba(255,59,48,.45);cursor:pointer;display:flex;align-items:center;justify-content:center';
    searchEntry.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>';
    searchEntry.addEventListener('click', function () {
      showOverlay();
      if (searchEntry && searchEntry.parentNode) searchEntry.parentNode.removeChild(searchEntry);
      searchEntry = null;
    });
    document.body.appendChild(searchEntry);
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
  });

  /* ---------- Boot ---------- */

  function boot() {
    var nav = document.querySelector('#root nav');
    if (nav) originalNavHTML = nav.innerHTML;
    var rootInner = document.querySelector('#root > div');
    if (rootInner) {
      showOverlay();
    }
  }

  function loadAndBoot() {
    sbSelect().then(function (rows) {
      state.rows = Array.isArray(rows) ? rows : [];
    }).catch(function () {
      state.rows = [];
    }).then(function () {
      boot();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAndBoot);
  } else {
    loadAndBoot();
  }
})();
