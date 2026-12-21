(() => {
  const map = document.querySelector('.route-map');
  const pins = [...map.querySelectorAll('.pins a:not([data-scene]):not([data-stop]), .pins [data-stop="honors"]'), ...document.querySelectorAll('.extras a')];
  const paths = [...document.querySelectorAll('.route g')];
  const pinFor = id => pins.find(pin => pin.hash === '#' + id);
  const home = document.querySelector('.map-cover');
  const note = document.querySelector('.map-note');
  const expand = document.querySelector('.journey-trigger');
  const stories = [...document.querySelectorAll('.map-note article, .stories article')];
  const notes = document.querySelector('.notes');
  const back = document.querySelector('.return-link');
  let selected;

  // A paper can have more than one incoming trail.
  function illuminate(id) {
    const pin = pinFor(id);
    const branches = pin?.dataset.parents?.split(' ') || [pin?.dataset.branch];
    for (const path of paths) {
      const { from, to, kind } = path.dataset;
      path.classList.toggle('lit', from === id || to === id || (kind === 'fork' && branches.includes(to)));
    }
    for (const topic of document.querySelectorAll('.pins .topic')) {
      topic.classList.toggle('related', branches.includes(topic.dataset.branch));
    }
    for (const paper of document.querySelectorAll('.pins .work')) {
      paper.classList.toggle('connected', paper.dataset.parents.split(' ').includes(id));
    }
  }

  function showFullStory(pin, id) {
    if (id === 'life') showPhoto(photo);
    const branch = pin.dataset.branch;
    notes.dataset.branch = branch || '';
    const work = pin.classList.contains('work');
    let label = 'Education';
    if (id === 'uiuc') label = 'Research collaboration';
    if (id === 'honors' || pin.closest('.extras')) label = 'Campus life';
    if (pin.classList.contains('topic')) label = 'LLM systems & efficiency';
    if (work) label = pinFor(branch).textContent;
    notes.querySelector('.map-kicker span').textContent = label;
    back.hidden = id === 'pku' || id === 'qhfz';
    const parent = pin.dataset.parent || 'pku';
    back.href = '#' + parent;
    back.querySelector('span').textContent = work ? 'All ' + label + ' projects' : 'Explore ' + parent.toUpperCase();
  }

  function showHomeNote(pin) {
    note.hidden = !pin;
    note.dataset.branch = pin?.dataset.branch || '';
    expand.href = './journey.html' + (pin?.hash || '');
    if (!pin) return;

    // Normal scrolling remains available. Bring the map back into view for
    // shortcuts in the profile, or reveal a note below the art on a phone.
    if (window.scrollY > home.offsetHeight * .15) {
      window.scrollTo({ top: 0 });
    } else if (note.getBoundingClientRect().bottom > innerHeight || note.getBoundingClientRect().top < 0) {
      note.scrollIntoView({ block: 'nearest' });
    }
  }

  function visit(hash, initial = false) {
    const requested = pinFor(hash.slice(1));
    const pin = requested || (home ? null : pinFor('qhfz'));
    if (pin && home?.querySelector('.show-photo')) home.querySelector('.view-switch').click();
    selected = pin?.hash.slice(1);
    for (const item of stories) item.hidden = (item.dataset.place || item.id) !== selected;
    for (const link of pins) {
      if (pin && link.hash === pin.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    illuminate(selected);
    if (home) {
      showHomeNote(pin);
    } else {
      showFullStory(pin, selected);
      if (!initial && location.hash !== pin.hash) history.replaceState(null, '', pin.hash);
    }
  }

  if (home) {
    // Use each paper's existing venue, then link its topic back to the map.
    for (const story of stories) {
      const id = story.dataset.place;
      const paper = document.getElementById('paper-' + id);
      if (!paper) continue;
      const venue = paper.querySelector('.venue');
      const badge = document.createElement('span');
      badge.textContent = venue.textContent;
      story.querySelector('h2').append(badge);
      const meta = document.createElement('div');
      meta.className = 'paper-meta';
      venue.replaceWith(meta);
      meta.append(venue);
      for (const branch of pinFor(id).dataset.parents.split(' ')) {
        const topic = pinFor(branch);
        const shortcut = topic.cloneNode(true);
        shortcut.className = 'paper-route';
        shortcut.setAttribute('aria-label', 'Explore ' + topic.textContent + ' on the map');
        meta.append(shortcut);
      }
    }
  }

  // The homepage keeps normal section links and only intercepts map shortcuts.
  const shortcuts = home
    ? document.querySelectorAll('a[href^="./journey.html#"]')
    : document.querySelectorAll('a[href^="#"]');
  for (const link of shortcuts) {
    const id = link.hash.slice(1);
    if (home) link.setAttribute('aria-controls', note.id);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const toggle = home && map.contains(link) && selected === id;
      visit(toggle ? '' : link.hash);
      if (!map.contains(link) && !link.closest('.extras') && selected) pinFor(selected).focus({ preventScroll: true });
    });
    if (!link.closest('.pins, .biography, .map-note')) continue;
    // Opening a note moves the map under the cursor. Preview only when
    // the user moves the pointer, never just because a pin moved.
    link.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || link.classList.contains('pointed')) return;
      link.classList.add('pointed');
      illuminate(id);
    });
    link.addEventListener('pointerleave', () => {
      link.classList.remove('pointed');
      illuminate(selected);
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) illuminate(id);
    });
    link.addEventListener('blur', () => illuminate(selected));
  }

  // Arrow keys move among campuses, research areas and individual projects.
  const rows = ['.campus, .landmark', '.topic, .campus-model', '.work'].map(selector => [...map.querySelectorAll(selector)]);
  map.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !event.key.startsWith('Arrow')) return;
    const pin = event.target.closest('.pins a');
    if (!pin) return;
    const row = rows.findIndex(links => links.includes(pin));
    if (row < 0) return;
    rows[row].sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left));
    const col = rows[row].indexOf(pin);
    let neighbor;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      neighbor = rows[row][col + (event.key === 'ArrowLeft' ? -1 : 1)];
    } else {
      const up = event.key === 'ArrowUp';
      const adjacent = rows[row + (up ? -1 : 1)];
      if (!adjacent) return;
      // Follow the actual fork even when another branch is closer on screen.
      const connected = adjacent.filter(item => up
        ? pin.dataset.parent === item.hash.slice(1)
        : (item.dataset.parents || item.dataset.parent || '').split(' ').includes(pin.hash.slice(1)));
      // Pin coordinates are percentages of the map, independent of label width.
      const delta = item => Math.abs(parseFloat(item.style.left) - parseFloat(pin.style.left));
      neighbor = (connected.length ? connected : adjacent).reduce((best, item) => delta(item) < delta(best) ? item : best);
    }
    event.preventDefault();
    if (neighbor) {
      if (neighbor.matches('.campus,.work,.topic,[data-stop="honors"]')) visit(neighbor.hash);
      neighbor.focus({ preventScroll: true });
    }
  });

  const album = document.querySelector('.album');
  const files = window.SIWEI_PHOTOS || [];
  let photo = 0;
  function showPhoto(index) {
    if (!files.length) return;
    photo = (index + files.length) % files.length;
    const { url, preview, caption, city } = window.tripAlbum.describe(files[photo]);
    const image = album.querySelector('img');
    album.hidden = false;
    image.src = preview;
    image.alt = [caption, city].filter(Boolean).join(' · ') || 'Siwei Chen’s photo album, photo ' + (photo + 1) + ' of ' + files.length;
    album.querySelector('.snapshot').href = url;
    album.querySelector('.album-count').textContent = (photo + 1) + ' / ' + files.length;
  }
  if (home) {
    function reset() {
      const pin = pinFor(selected);
      visit('');
      pin?.focus({ preventScroll: true });
    }
    note.querySelector('.map-reset').addEventListener('click', reset);
    home.addEventListener('scenechange', () => { if (selected) visit(''); });
    home.addEventListener('keydown', event => {
      if (selected && event.key === 'Escape') reset();
    });
    for (const link of document.querySelectorAll('.wordmark, .section-nav [href="#about"], .view-switch, .hiker-switch')) {
      link.addEventListener('click', () => { if (selected) visit(''); });
    }
    visit('');
  } else {
    const [prevPhoto, nextPhoto] = album.querySelectorAll('button');
    prevPhoto.addEventListener('click', () => showPhoto(photo - 1));
    nextPhoto.addEventListener('click', () => showPhoto(photo + 1));

    album.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        showPhoto(photo + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    window.addEventListener('hashchange', () => visit(location.hash));
    visit(location.hash, true);
    document.body.classList.add('ready');
  }
})();
