// Which server GSL uses, and the news from it. Normally it is the one on Cloudflare. If that one stops, server.json names the
// spare server, and every page moves there by itself. The files next to the pages are the copy for when no server can be reached.
// gslLive(news) keeps a connection open and calls news({site, set}) at once and after every publish.
(() => {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), MAIN = local ? 'http://localhost:8787' : 'https://gsl.gsl-server.workers.dev';
  const HERE = new URL('.', document.currentScript.src).href, good = s => typeof s == 'string' && (/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(s) || (local && /^http:\/\/localhost:\d+$/.test(s)));
  // '' is the main server
  const spare = () => { const c = new AbortController(); setTimeout(() => c.abort(), 4000); return fetch(HERE + 'server.json?t=' + Date.now(), { cache: 'no-store', signal: c.signal }).then(r => r.json()).then(j => good(j.server) ? j.server : ''); };
  window.gslServer = () => spare().catch(() => '').then(s => s || MAIN);
  window.gslLive = news => {
    const me = { on: false }; let wait = 2000;
    const open = async () => {
      let ws, beat, heard = Date.now();
      // the spare server is small: visitors read the files on GitHub then, and ask again now and then
      if (await spare().catch(() => '')) { me.on = false; setTimeout(open, 12e4 * (1 + Math.random())); return; }
      try { ws = new WebSocket(MAIN.replace(/^http/, 'ws') + '/live'); } catch (_) { return; }
      ws.onmessage = e => { heard = Date.now(); if (e.data == 'pong') return; me.on = true; wait = 2000; try { news(JSON.parse(e.data)); } catch (x) { console.error(x); } };
      ws.onopen = () => beat = setInterval(() => { if (Date.now() - heard > 2e5) ws.close(); else ws.send('ping'); }, 9e4);
      ws.onclose = () => { clearInterval(beat); me.on = false; setTimeout(open, wait * (.5 + Math.random())); wait = Math.min(wait * 2, 3e5); };
    };
    open(); return me;
  };
  // the same once, for a page that reads the settings only when it starts
  window.gslNow = ms => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return spare().catch(() => '').then(s => s ? null : fetch(MAIN + '/live', { signal: c.signal, cache: 'no-store' }).then(r => r.ok ? r.json() : null)).catch(() => null); };
})();
