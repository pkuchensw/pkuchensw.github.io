(() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll('.theme-toggle, .sky-switch');
  function setTheme(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = theme;
    for (const button of buttons) {
      button.title = 'Switch to ' + (dark ? 'light' : 'dark') + ' theme';
      button.setAttribute('aria-label', button.title);
    }
    document.querySelector('meta[name="theme-color"]').content = dark ? '#090f20' : '#ffffff';
  }
  function restoreTheme() {
    try { setTheme(localStorage.getItem('siwei-theme') || 'light'); }
    catch { setTheme(root.dataset.theme || 'light'); }
  }
  restoreTheme();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreTheme();
  });
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click', toggleTheme);
  }
  function toggleTheme() {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try { localStorage.setItem('siwei-theme', theme); } catch { /* Private browsing can disable persistence. */ }
  }

  // Stops and curves use the same horizontal grid as the painting. Shorter
  // screens keep extra vertical room between the two rows of paper labels.
  const wide = {
    height: 500, qhfz: [86, 139], campus: [112, 226], honors: [236, 178],
    pku: [361, 159], uiuc: [661, 133], outdoors: [102, 320], photos: [801, 122],
    'rl-training': [277, 241], rsi: [473, 231], inference: [647, 244],
    darts: [230, 368], qlpo: [361, 405], coevo: [493, 364], 'brisk-dlm': [639, 404]
  };
  const compact = {
    height: 650, qhfz: [90, 187], campus: [104, 293], honors: [254, 216],
    pku: [375, 202], uiuc: [637, 182], outdoors: [98, 404], photos: [799, 157],
    'rl-training': [307, 328], rsi: [482, 300], inference: [638, 319],
    darts: [238, 508], qlpo: [389, 582], coevo: [530, 481], 'brisk-dlm': [692, 580]
  };
  const phone = {
    height: 860, qhfz: [91, 213], campus: [119, 376], honors: [265, 274],
    pku: [413, 219], uiuc: [616, 196], outdoors: [117, 555], photos: [797, 245],
    'rl-training': [338, 425], rsi: [500, 362], inference: [690, 411],
    darts: [148, 703], qlpo: [385, 789], coevo: [525, 639], 'brisk-dlm': [739, 777]
  };
  // From, to, curve for each layout. The first incoming trail is the primary
  // route used by the Up key. Additional trails share the same destination.
  const trails = [
    ['pku', 'qhfz', 'L342 166 304 184 265 194 236 178 185 195 138 168',
      'L347 206 314 228 275 238 254 216 174 245 129 189', 'L381 273 343 287 307 293 265 274 201 291'],
    ['pku', 'uiuc', 'L395 174 427 157 458 154 500 135 549 115 602 149 628 144',
      'L424 202 455 200 495 168 551 154 593 176', 'L435 244 470 244 513 222 555 202 587 213'],
    ['qhfz', 'campus', 'C110 173 49 201', 'C136 238 32 243', 'C156 274 27 288'],
    ['pku', 'rl-training', 'L344 186 350 199 310 212', 'L344 268 321 264 326 302', 'L398 302 353 344 379 365'],
    ['pku', 'rsi', 'L402 187 424 185 437 210', 'L428 246 413 271', 'L448 286 505 282'],
    ['uiuc', 'inference', 'L630 166 653 185 636 205', 'L621 228 655 252 623 280', 'L677 275 654 322 700 356'],
    ['rl-training', 'darts', 'C221 255 235 299 214 308 S242 339', 'C204 375 281 407 239 449 S270 471', 'C252 491 319 541 235 574 S246 645'],
    ['rl-training', 'qlpo', 'C289 299 350 271 320 333 S374 364', 'C296 396 376 373 348 449 S418 520', 'C396 500 300 542 369 605 S318 723'],
    ['rsi', 'coevo', 'C408 266 486 292 457 321 S484 347', 'C416 369 513 383 485 431 S531 462', 'C474 418 571 504 517 534 S562 587'],
    ['inference', 'brisk-dlm', 'C599 290 682 307 641 345 S674 368', 'C589 395 687 450 640 485 S710 526', 'C602 503 733 558 659 623 S739 695'],
    ['rl-training', 'coevo', 'C350 237 337 300 392 297 S412 358', 'C357 310 349 412 427 411 S442 477', 'C427 457 392 508 451 534 S457 602'],
    ['rl-training', 'brisk-dlm', 'C354 235 377 275 442 272 S557 275 544 315 S611 342',
      'C404 315 375 376 468 363 S572 397 567 439 S631 505', 'C429 422 487 477 567 479 S574 570 609 626 S616 710']
  ];

  const home = document.querySelector('.map-cover');
  const portrait = matchMedia('(max-width: 600px) and (max-aspect-ratio: 63/100)');
  document.querySelectorAll('.route-map').forEach(drawMap);

  function drawMap(map) {
    const diagram = map.querySelector('.route');
    const nav = map.querySelector('.pins');
    const onCover = !!map.closest('.map-cover');
    // Keep the same landmarks, project names and keyboard order in both views.
    nav.innerHTML = `
      <a class="campus" href="#qhfz"><img src="./assets/icons/qhfz.svg" width="40" height="30" alt="" /><span>QHFZ</span></a>
      <a class="campus" href="#pku"><img src="./assets/icons/pku.svg" width="40" height="30" alt="" /><span>PKU</span></a>
      <a class="campus" href="#uiuc"><img src="./assets/icons/uiuc.svg" width="40" height="30" alt="" /><span>UIUC</span></a>
      <a class="topic" href="#rl-training"><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M1 5h3V4h3V3h6v1h3v1h3v2h-3v1h-3v1H7V8H4V7H1zm0 4h3v1h3v1h6v-1h3V9h3v2h-3v1h-3v1H7v-1H4v-1H1zm0 4h3v1h3v1h6v-1h3v-1h3v2h-3v1h-3v1H7v-1H4v-1H1z"/></svg>Training</a>
      <a class="topic" href="#rsi"><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M1 8V5h2V3h2V1h9v2h2V1h3v8h-8V6h3V5h-1V4H6v1H5v1H4v2zM19 12v3h-2v2h-2v2H6v-2H4v2H1v-8h8v3H6v1h1v1h7v-1h1v-1h1v-2z"/></svg>RSI</a>
      <a class="topic" href="#inference"><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1h6v2h-2v3h-2v2h5v2h-2v2h-2v2h-2v2H9v2H6v-3h1v-3H3V9h2V7h2V5h2V3h1z"/></svg>Inference</a>
      <a class="work" href="#darts"><span>DARTS</span></a>
      <a class="work" href="#qlpo"><span>QLPO</span></a>
      <a class="work" href="#coevo"><span>COEVO</span></a>
      <a class="work" href="#brisk-dlm"><span>BRISK-DLM</span></a>
    `;
    const extra = (id, icon, title) => {
      const attrs = id === 'honors' ? 'href="#honors"'
        : home ? 'data-scene="' + id + '" href="#' + id + '"' : 'href="./index.html#' + id + '"';
      return '<a class="landmark" data-stop="' + id + '" ' + attrs + '>' +
        '<img src="./assets/icons/' + icon + '.svg" alt="" /><span>' + title + '</span></a>';
    };
    nav.insertAdjacentHTML('beforeend',
      extra('honors', 'award', 'Honors') + extra('outdoors', 'camp', 'Outdoors') + extra('photos', 'camera', 'Trips &amp; photos') +
      '<a class="campus-model" data-stop="campus" href="https://pkuchensw.github.io/qhf-campus/" aria-label="Launch QHFZ Campus Explorer, a 3D model of my school">' +
      '<img src="./assets/icons/model.svg" width="18" height="18" alt="" />3D Campus <span aria-hidden="true">↗</span></a>');
    diagram.setAttribute('preserveAspectRatio', 'none');
    const pins = nav.querySelectorAll('a');
    const byId = new Map([...pins].map(pin => [pin.dataset.stop || pin.hash.slice(1), pin]));
    for (const pin of pins) {
      if (pin.classList.contains('work')) {
        const id = pin.hash.slice(1);
        const source = home ? '#paper-' + id + ' .venue' : '#' + id + ' .where span';
        const badge = document.createElement('small');
        badge.textContent = document.querySelector(source).textContent;
        pin.append(badge);
      }
      if (home && pin.hash && !pin.dataset.scene) pin.href = './journey.html' + pin.hash;
    }
    const svg = tag => document.createElementNS(diagram.namespaceURI, tag);
    const routes = [];
    for (const [from, to, via, tight, cropped] of trails) {
      const group = svg('g');
      group.dataset.from = from;
      group.dataset.to = to;
      const pin = byId.get(to);
      const kind = pin.matches('.campus') ? 'pass' : pin.matches('.topic') ? 'fork'
        : pin.matches('.work') ? 'project' : 'model';
      group.dataset.kind = kind;
      group.dataset.branch = kind === 'project' ? from : to;
      if (kind !== 'pass') {
        pin.dataset.parent ||= from;
        pin.dataset.branch ||= group.dataset.branch;
      }
      if (kind === 'project') {
        pin.dataset.parents = [pin.dataset.parents, from].filter(Boolean).join(' ');
        if (pin.dataset.parent !== from) group.classList.add('cross-link');
      }
      const edge = svg('path');
      const path = svg('path');
      edge.setAttribute('class', 'path-edge');
      group.append(edge, path);
      diagram.append(group);
      routes.push({ from, to, via, tight, cropped, edge, path });
    }

    let lastLayout;
    function layout() {
      const points = (onCover && portrait.matches) || map.clientWidth < 480
        ? phone : map.clientWidth < 600 ? compact : wide;
      if (lastLayout === points) return;
      lastLayout = points;
      const height = points.height;
      map.style.aspectRatio = '900 / ' + height;
      diagram.setAttribute('viewBox', '0 0 900 ' + height);
      for (const [id, pin] of byId) {
        const [x, y] = points[id];
        pin.style.left = x / 900 * 100 + '%';
        pin.style.top = y / height * 100 + '%';
      }
      for (const route of routes) {
        const via = points === phone ? route.cropped : points === compact && route.tight ? route.tight : route.via;
        const d = 'M' + points[route.from] + ' ' + via + ' ' + points[route.to];
        route.path.setAttribute('d', d);
        route.edge.setAttribute('d', d);
      }
    }
    layout();
    new ResizeObserver(layout).observe(map);
    portrait.addEventListener('change', layout);
  }

  // Snow is optional and follows the visitor between the two pages in this tab.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = document.querySelector('.landscape');
  const snow = document.querySelector('.snow-toggle');
  function setSnow(on) {
    on = on && !reduced.matches;
    snow.hidden = reduced.matches;
    if (on && !scene.querySelector('.flake')) {
      for (let i = 0; i < 55; i++) {
        const flake = document.createElement('i');
        flake.className = 'flake';
        flake.style.left = (5 + Math.random() * 90) + '%';
        flake.style.width = (1 + i % 4) + 'px';
        flake.style.animationDuration = (5 + Math.random() * 9) + 's';
        flake.style.animationDelay = (-Math.random() * 14) + 's';
        scene.append(flake);
      }
    }
    snow.title = on ? 'Turn off snowfall' : 'Turn on snowfall';
    snow.setAttribute('aria-pressed', String(on));
    scene.classList.toggle('snowing', on);
  }
  function restoreSnow() {
    let enabled = false;
    try { enabled = sessionStorage.getItem('siwei-snow') === 'on'; } catch { /* Optional. */ }
    setSnow(enabled);
  }
  snow.addEventListener('click', () => {
    const enabled = !scene.classList.contains('snowing');
    try { sessionStorage.setItem('siwei-snow', enabled ? 'on' : 'off'); } catch { /* Optional. */ }
    setSnow(enabled);
  });
  reduced.addEventListener('change', restoreSnow);
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreSnow();
  });
  restoreSnow();
})();
