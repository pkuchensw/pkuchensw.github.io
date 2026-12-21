// Orthographic globe. Coordinates on the ground, the flight paths and pick targets
// all share the same rotation, including during the transition into China.
window.createTripGlobe = function (map, places, pick, zoomChina) {
  const canvas = map.querySelector('.planet');
  const ctx = canvas.getContext('2d');
  const flights = map.querySelector('.flights');
  const zoom = map.querySelector('.china-zoom');
  const reset = map.querySelector('.globe-reset');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const home = places.find(place => place.name === 'Beijing');
  const rad = Math.PI / 180;
  const world = { lon: 150, lat: 57, zoom: 0 };
  const china = { lon: 104, lat: 29.4, zoom: 1 };
  const camera = { ...world };
  const limit = (n, min, max) => Math.min(max, Math.max(min, n));
  const wrap = n => n - Math.round(n / 360) * 360;
  let w, h, pad, cx, cy, radius, ratio;
  let sinLon, cosLon, sinLat, cosLat;
  let selected, view, dragging, frame, border;
  let moved = false;

  function vector(lon, lat) {
    const x = lon * rad, y = lat * rad;
    return [Math.sin(x) * Math.cos(y), Math.sin(y), Math.cos(x) * Math.cos(y)];
  }
  const positions = new Map(places.map(place => [place, vector(place.lon, place.lat)]));
  function project([x, y, z]) {
    const u = x * sinLon + z * cosLon;
    return {
      x: cx + radius * (x * cosLon - z * sinLon),
      y: cy + radius * (u * sinLat - y * cosLat),
      z: u * cosLat + y * sinLat
    };
  }
  const { rows, coasts, outline, regions } = window.atlasData;
  const dots = [];
  for (const [lat, ...runs] of rows) {
    const step = 1 / Math.cos(lat * rad);
    for (let i = 0; i < runs.length; i += 2) {
      for (let x = runs[i]; x < runs[i + 1]; x++) dots.push(vector(x * step, lat));
    }
  }
  function paths(rings) {
    return rings.map(coords => {
      const path = [];
      for (let i = 0; i < coords.length; i += 2) path.push(vector(coords[i] / 100, coords[i + 1] / 100));
      path.push(path[0]);
      return path;
    });
  }
  const shores = paths(coasts);
  const country = paths(outline);
  const provinces = paths(regions);
  const grid = [];
  for (let lon = -180; lon < 180; lon += 15) {
    grid.push(Array.from({ length: 91 }, (_, i) => vector(lon, i * 2 - 90)));
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    grid.push(Array.from({ length: 181 }, (_, i) => vector(2 * i - 180, lat)));
  }
  function trace(lines) {
    const path = new Path2D();
    for (const line of lines) {
      let draw = false;
      for (const point of line) {
        const p = project(point);
        if (p.z < 0) { draw = false; continue; }
        if (draw) path.lineTo(p.x, p.y);
        else path.moveTo(p.x, p.y);
        draw = true;
      }
    }
    return path;
  }

  // Use the same daylight and moonlight as the mountain behind the map.
  const day = {
    ocean: ['#ffffff', '#eef6ff', '#d6e8ff', '#b5d4ff'],
    land: ['#467cfa', '#2257e9', '#174acb', '#0e349c'],
    grid: '#628ddd45', shore: '#4378ea87', edge: '#769fee',
    china: ['#d9eaff', '#adcfff', '#81afff'], province: '#4676d4',
    outline: '#ff5a1a', chinaWash: '#ffc79d', stroke: '#ffffff',
    flight: '#1c51dd', pin: '#1949d4', selected: '#ff5517'
  };
  const night = {
    ocean: ['#203f82', '#152f6e', '#102355', '#1e468a'],
    land: ['#d8f0ff', '#89beff', '#588fff', '#5983e9'],
    grid: '#87bfff3b', shore: '#92d1ff77', edge: '#90baff',
    china: ['#2e69b5', '#1e4d99', '#162f6a'], province: '#78a9eb',
    outline: '#ffab66', chinaWash: '#ad5b37', stroke: '#0b214c',
    flight: '#99d2ff', pin: '#c1e6ff', selected: '#ff9859'
  };
  const theme = () => document.documentElement.dataset.theme === 'dark' ? night : day;
  function shade(gradient, colors, stops) {
    colors.forEach((color, index) => gradient.addColorStop(stops[index], color));
    return gradient;
  }

  function globe(moving = false) {
    const z = camera.zoom;
    const base = Math.min(w * .43, h * .493);
    const close = Math.min(w * 1.005, h * 1.105);
    radius = base + z * (close - base);
    cx = w * (.5 + (1 - z) * (w > h * 1.3 ? .048 : 0));
    cy = h * .495;
    sinLon = Math.sin(camera.lon * rad);
    cosLon = Math.cos(camera.lon * rad);
    sinLat = Math.sin(camera.lat * rad);
    cosLat = Math.cos(camera.lat * rad);
    ctx.clearRect(0, -pad, w, h + pad * 2);
    ctx.save();
    const disk = new Path2D();
    disk.arc(cx, cy, radius, 0, Math.PI * 2);
    const colors = theme();
    // A paper-white edge separates the rotating map from the painted ridge.
    ctx.lineWidth = 8;
    ctx.strokeStyle = colors.stroke;
    ctx.stroke(disk);
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 2.5;
    ctx.stroke(disk);
    ctx.clip(disk);
    const ocean = ctx.createRadialGradient(cx - radius * .4, cy - radius * .5, 0, cx, cy, radius);
    ctx.fillStyle = shade(ocean, colors.ocean, [0, .62, .91, 1]);
    ctx.fill(disk);
    ctx.globalAlpha = 1 - .67 * z;
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = .85;
    ctx.stroke(trace(grid));
    ctx.strokeStyle = colors.shore;
    ctx.lineWidth = .95;
    ctx.stroke(trace(shores));
    const light = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius * .68, cy + radius * .78);
    ctx.fillStyle = shade(light, colors.land, [0, .44, .74, 1]);
    ctx.globalAlpha = .95 - .9 * z;
    // Paint the visible hemisphere in one pass, thinning dots toward the horizon.
    const pitch = radius * rad;
    for (const [vx, vy, vz] of dots) {
      const u = vx * sinLon + vz * cosLon;
      const depth = u * cosLat + vy * sinLat;
      if (depth < 0) continue;
      const x = cx + radius * (vx * cosLon - vz * sinLon);
      const y = cy + radius * (u * sinLat - vy * cosLat);
      if (x < 0 || x > w || y < -pad || y > h + pad) continue;
      const size = Math.max(1 / ratio, Math.min(4.7, pitch * (.35 + .54 * depth)));
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    // Preserve the full outline, including the islands. Province lines appear on approach.
    border = trace(country);
    ctx.lineJoin = 'round';
    if (project(vector(105, 34)).z > .48) {
      const fill = ctx.createLinearGradient(cx - radius * .28, cy - radius * .38, cx + radius * .2, cy + radius * .34);
      ctx.fillStyle = shade(fill, colors.china, [0, .55, 1]);
      ctx.fill(border);
      ctx.globalAlpha = .92 * (1 - z);
      ctx.fillStyle = colors.chinaWash;
      ctx.fill(border);
      if (z > .35) {
        ctx.globalAlpha = .76 * z;
        ctx.lineWidth = 1;
        ctx.strokeStyle = colors.province;
        ctx.stroke(trace(provinces));
      }
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = 4;
    ctx.stroke(border);
    ctx.strokeStyle = colors.outline;
    ctx.lineWidth = 1.95;
    ctx.stroke(border);
    if (moving) drawMovingRoutes();
    ctx.restore();
    canvas.style.setProperty('--detail', z);
  }

  function svg(parent, type, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', type);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    parent.append(el);
    return el;
  }

  function controlPoint(start, end, place) {
    const dx = end.x - start.x, dy = end.y - start.y;
    const side = dx > 0 ? 1 : -1;
    const bend = place.name === 'Champaign' ? .09 : place.name === 'Chicago' ? .36 : .28;
    const mx = start.x + dx / 2 + dy * bend * side;
    const my = start.y + dy / 2 - Math.abs(dx) * bend;
    return { mx, my };
  }

  // Keep lines anchored to the moving globe. Restore the interactive SVG
  // and text once the camera settles, without laying them out on every frame.
  function drawMovingRoutes() {
    const colors = theme();
    const start = project(positions.get(home));
    for (const place of places) {
      const end = project(positions.get(place));
      if (end.z <= 0 || (camera.zoom > .45 && !place.domestic)) continue;
      const active = place === selected;
      if (place !== home && start.z > 0) {
        const { mx, my } = controlPoint(start, end, place);
        const long = Math.hypot(end.x - start.x, end.y - start.y) > 65;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.quadraticCurveTo(mx, my, end.x, end.y);
        if (active || long) {
          ctx.strokeStyle = colors.stroke;
          ctx.lineWidth = active ? 7 : 4.6;
          ctx.stroke();
          ctx.setLineDash(active ? [8, 7] : [5, 4]);
        }
        ctx.strokeStyle = active ? colors.selected : colors.flight;
        ctx.lineWidth = active ? 3.4 : long ? 2 : 1.65;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(end.x, end.y, active || place === home ? 5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = !place.photos.length ? colors.stroke : active ? colors.selected : colors.pin;
      ctx.strokeStyle = place.photos.length ? colors.stroke : colors.pin;
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();
    }
  }

  function route(start, end, place, active, animate) {
    const { mx, my } = controlPoint(start, end, place);
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    const d = 'M' + start.x + ',' + start.y + ' Q' + mx + ',' + my + ' ' + end.x + ',' + end.y;
    if (active || length > 65) svg(flights, 'path', { d, class: active ? 'flight-border' : 'flight-edge' });
    const line = svg(flights, 'path', { d, class: active ? 'flight active' : 'flight' });
    if (!active) {
      if (length > 65 && !reduced.matches) {
        svg(flights, 'path', { d, class: 'flight-spark', pathLength: 100,
          style: 'animation-delay:' + (place.lon % 4 - 4) + 's' });
      }
      return;
    }
    if (length < 66) return;
    const size = limit(w * .038, 18, 32);
    const plane = svg(flights, 'g', { class: 'flight-plane' });
    svg(plane, 'use', { href: '#trip-plane', x: -size / 2, y: -size / 2, width: size, height: size });
    const total = line.getTotalLength();
    const startTime = performance.now();
    function glide(t) {
      if (!plane.isConnected) return;
      const distance = total * (.04 + .56 * (1 - (1 - t) ** 3));
      const a = line.getPointAtLength(distance);
      const b = line.getPointAtLength(distance + 1);
      const angle = Math.atan2(b.y - a.y, b.x - a.x) / rad;
      plane.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ')rotate(' + angle + ')');
      if (t < 1) requestAnimationFrame(now => glide(limit((now - startTime) / 1350, 0, 1)));
    }
    glide(animate && !reduced.matches ? 0 : 1);
  }

  // Offsets only move the text. Pins stay at their projected coordinates.
  const callouts = {
    Chicago: [.212, -.055], Champaign: [.24, .113], Istanbul: [-.18, .044],
    Beijing: [.206, -.13], Seoul: [.152, .025], Kanas: [-.19, -.08],
    Lijiang: [-.187, .009], 'Hong Kong': [.158, .12], Singapore: [.18, .09]
  };
  const regional = {
    Beijing: [.613, .103], Datong: [.466, .162], Kanas: [.222, .144],
    'Tian Shan': [.143, .249], Dunhuang: [.313, .286], Xining: [.17, .354],
    Lanzhou: [.28, .409], 'Xi’an': [.391, .438], Chengdu: [.191, .51],
    Chongqing: [.268, .601], Lijiang: [.199, .697], Dali: [.316, .777],
    Kunming: [.409, .873], Xijiang: [.496, .748], Hainan: [.545, .917],
    Wuhan: [.741, .665], Harbin: [.847, .069], Aranya: [.844, .152],
    Qingdao: [.87, .235], Nanjing: [.865, .318], Suzhou: [.88, .401],
    Shanghai: [.888, .484], Hangzhou: [.885, .567], Hefei: [.887, .65],
    Susong: [.876, .733], Shenzhen: [.854, .816], 'Hong Kong': [.804, .899]
  };
  // Fan out the western labels down the left margin on a narrow map.
  const narrow = {
    Kanas: [.193, .101], 'Tian Shan': [.132, .19], Dunhuang: [.154, .279],
    Xining: [.137, .368], Lanzhou: [.154, .457], 'Xi’an': [.375, .423],
    Chengdu: [.165, .546], Chongqing: [.179, .635], Lijiang: [.204, .724],
    Dali: [.278, .811], Kunming: [.33, .904], Xijiang: [.47, .793],
    Hainan: [.552, .931], Wuhan: [.668, .661]
  };

  function drawRoutes(animate) {
    const regionalView = view === 'china';
    const start = project(positions.get(home));
    const points = new Map();
    flights.replaceChildren();
    for (const place of places) {
      const p = project(positions.get(place));
      const show = (!regionalView || place.domestic) && p.z > 0;
      place.label.hidden = !show;
      if (show) points.set(place, p);
    }
    const order = [...new Set([selected, home, ...places])].filter(place => points.has(place));
    for (const place of order.toReversed()) {
      if (place !== home && start.z > 0) route(start, points.get(place), place, place === selected, animate);
    }

    const area = map.getBoundingClientRect();
    const tabs = map.parentNode.querySelector('.atlas-views').getBoundingClientRect();
    const edge = tabs.bottom - area.top;
    const right = tabs.right - area.left;
    const key = map.parentNode.querySelector('.atlas-key').getBoundingClientRect();
    const corner = map.querySelector(reset.hidden ? '.spin-hint' : '.globe-reset').getBoundingClientRect();
    const occupied = [];
    function label(button, point, x, y, active) {
      const a = button.offsetWidth / 2, b = button.offsetHeight / 2;
      let lx = limit(x, a + 1, w - a - 1), ly = limit(y, b + 1, h - b - 1);
      if (ly < edge + b + 6 && lx < right + a + 6) {
        if (regionalView && button.textContent === 'Kanas') lx = right + a + 15;
        else ly = edge + b + 7;
      }
      const touchesControls = () => [key, corner].some(rect =>
        rect.height && rect.top > area.top && ly + b + 4 > rect.top - area.top &&
        lx + a + 4 > rect.left - area.left && lx - a - 4 < rect.right - area.left);
      if (touchesControls()) ly -= 2 * b + 5;
      const overlaps = () => occupied.some(rect => Math.abs(rect.x - lx) < rect.a + a + 3 &&
        Math.abs(rect.y - ly) < rect.b + b + 3) || touchesControls();
      const original = ly;
      for (const direction of [1, -1]) {
        if (!overlaps()) break;
        ly = limit(original + direction * (2 * b + 5), b + 1, h - b - 1);
        if (ly < edge + b + 6 && lx < right + a + 6) ly = original;
      }
      const overlap = overlaps();
      button.classList.toggle('dot-only', overlap);
      if (overlap) return;
      occupied.push({ x: lx, y: ly, a, b });
      button.style.left = lx + 'px';
      button.style.top = ly + 'px';
      svg(flights, 'path', { d: 'M' + point.x + ' ' + point.y + 'L' + lx + ' ' + ly,
        class: active ? 'leader active' : 'leader' });
    }
    for (const place of order) {
      const p = points.get(place);
      let target = regionalView ? (w < 600 && narrow[place.name]) || regional[place.name] : callouts[place.name];
      if (regionalView && place.name === 'Kanas' && w >= 600) target = [.264, .146];
      if (!target && selected === place) target = regionalView ? [.3, .5] : [.18, .105];
      if (!target) { place.label.classList.add('dot-only'); continue; }
      const [x, y] = target;
      label(place.label, p, regionalView ? x * w : p.x + radius * 2 * x,
        regionalView ? y * h : p.y + radius * 2 * y, place === selected);
    }
    const chinaAnchor = project(vector(95, 32));
    zoom.hidden = regionalView || chinaAnchor.z < .3;
    if (!zoom.hidden) {
      label(zoom, chinaAnchor, chinaAnchor.x - radius * .28, chinaAnchor.y + radius * .34, true);
    }

    for (const place of order.toReversed()) {
      const { x, y } = points.get(place);
      const active = place === selected, important = place === home || active;
      const r = important ? 5.5 : regionalView || !place.domestic ? 3.9 : 2.5;
      const cls = active ? 'active' : place === home ? 'origin' : '';
      const dot = svg(flights, 'g', { class: 'map-dot ' + cls + (place.photos.length ? '' : ' empty') });
      if (important) svg(dot, 'circle', { cx: x, cy: y, r: 10, class: 'halo' });
      svg(dot, 'circle', { cx: x, cy: y, r });
      svg(dot, 'title', {}).textContent = place.name;
      dot.addEventListener('click', () => pick(place));
    }
  }

  function settle(animate) {
    map.classList.remove('turning');
    reset.hidden = view === 'china' || (Math.abs(wrap(camera.lon - world.lon)) < .1 && Math.abs(camera.lat - world.lat) < .1);
    drawRoutes(animate);
  }

  function resize() {
    w = map.clientWidth;
    h = map.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(devicePixelRatio, 2);
    pad = Math.round(h * .14);
    canvas.width = w * ratio;
    canvas.height = (h + 2 * pad) * ratio;
    canvas.style.top = -pad + 'px';
    canvas.style.height = (h + 2 * pad) + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, pad * ratio);
    flights.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    globe();
    if (!frame && !dragging) settle(false);
  }

  function fly(target, animate) {
    cancelAnimationFrame(frame);
    frame = 0;
    const origin = { ...camera };
    const delta = wrap(target.lon - origin.lon);
    const far = Math.abs(delta) + Math.abs(target.lat - origin.lat) > .1 || origin.zoom !== target.zoom;
    if (!far || !animate || reduced.matches) {
      Object.assign(camera, target);
      if (far || map.classList.contains('turning')) globe();
      settle(animate);
      return;
    }
    map.classList.add('turning');
    const startTime = performance.now();
    function tick(time) {
      const t = limit((time - startTime) / 870, 0, 1);
      const s = t * t * (3 - 2 * t);
      camera.lon = origin.lon + s * delta;
      camera.lat = origin.lat + s * (target.lat - origin.lat);
      camera.zoom = origin.zoom + s * (target.zoom - origin.zoom);
      globe(t < 1);
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        settle(true);
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function show(mode, place, animate = true) {
    selected = place;
    view = mode;
    map.dataset.view = view;
    if (w !== map.clientWidth || h !== map.clientHeight) resize();
    fly(view === 'china' ? china : world, animate);
  }

  function onChina(event) {
    const box = canvas.getBoundingClientRect();
    return ctx.isPointInPath(border, (event.clientX - box.left) * ratio, (event.clientY - box.top) * ratio);
  }
  canvas.addEventListener('pointerdown', event => {
    if (view !== 'world' || frame || !event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    moved = false;
    dragging = { x: event.clientX, y: event.clientY, lon: camera.lon, lat: camera.lat };
  });
  canvas.addEventListener('pointermove', event => {
    if (view !== 'world' || frame || !event.isPrimary) return;
    if (!dragging) {
      canvas.classList.toggle('over-china', onChina(event));
      return;
    }
    const dx = event.clientX - dragging.x, dy = event.clientY - dragging.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    map.classList.add('turning');
    camera.lon = dragging.lon - dx * 66 / radius;
    camera.lat = limit(dragging.lat + dy * 66 / radius, -78, 78);
    globe(true);
  });
  function release(event) {
    if (!dragging || !event.isPrimary) return;
    dragging = null;
    if (moved) {
      globe();
      settle(false);
    }
    else if (event.type === 'pointerup' && onChina(event)) zoomChina();
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  zoom.addEventListener('click', zoomChina);
  reset.addEventListener('click', () => fly(world, true));
  new MutationObserver(() => {
    if (w && h) globe(!!frame || moved && !!dragging);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return { show, resize };
};
