// News from the GSL server the moment a super admin publishes. The files next to the pages are the copy for when the server
// cannot be reached. gslLive(news) keeps a connection open and calls news({site, set}) at once and after every publish.
(() => {
  const S = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://gsl.gsl-server.workers.dev';
  window.gslLive = news => {
    const me = { on: false }; let wait = 2000;
    const open = () => {
      let ws, beat, heard = Date.now();
      try { ws = new WebSocket(S.replace(/^http/, 'ws') + '/live'); } catch (_) { return; }
      ws.onmessage = e => { heard = Date.now(); if (e.data == 'pong') return; me.on = true; wait = 2000; try { news(JSON.parse(e.data)); } catch (x) { console.error(x); } };
      ws.onopen = () => beat = setInterval(() => { if (Date.now() - heard > 2e5) ws.close(); else ws.send('ping'); }, 9e4);
      ws.onclose = () => { clearInterval(beat); me.on = false; setTimeout(open, wait * (.5 + Math.random())); wait = Math.min(wait * 2, 3e5); };
    };
    open(); return me;
  };
  // the same once, for a page that reads the settings only when it starts
  window.gslNow = ms => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return fetch(S + '/live', { signal: c.signal, cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null); };
})();
