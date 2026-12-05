// still frames of the ridge for posters and checks: ?h=hour&date=YYYY-MM-DD&season=&portrait=1&rooms=taken,bits&hi=index
const q = new URLSearchParams(location.search);
const iso = q.get('date') || TD.sky.now().iso, sun = TD.sky.sun(iso);
const api = Resort3D.mount(document.getElementById('c'), { still: 1, portrait: q.get('portrait') === '1', season: q.get('season') || TD.sky.season(iso),
  sky: { rise: sun.rise, set: sun.set, moon: (h) => TD.sky.moon(iso, h) } });
window.api = api;
if (q.get('rooms')) { const bits = q.get('rooms').split('').map(Number); const hi = new Array(13).fill(0); if (q.get('hi')) hi[+q.get('hi')] = q.get('sel') ? 1 : 0.5; api.rooms({ on: true, taken: bits, hi, dim: !!q.get('sel') }); }
api.set(+(q.get('h') || 6.2));
