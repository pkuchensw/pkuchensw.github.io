(() => {
  const root = document.documentElement;
  const summit = document.querySelector('.summit');
  const viewSwitch = summit.querySelector('.view-switch');
  const hiker = summit.querySelector('.hiker-switch');
  const photo = summit.querySelector('.summit-photo');
  const art = summit.querySelector('.summit-art');

  function switchView() {
    const showPhoto = photo.hidden;
    const label = showPhoto ? 'Back to the research map' : 'See the mountain photo';
    photo.hidden = !showPhoto;
    art.hidden = showPhoto;
    summit.classList.toggle('show-photo', showPhoto);
    summit.querySelector('.snow-toggle').disabled = showPhoto;
    viewSwitch.setAttribute('aria-label', label);
    viewSwitch.querySelector('span').textContent = showPhoto ? 'Map' : 'Portrait';
    hiker.setAttribute('aria-label', label);
  }
  hiker.addEventListener('click', switchView);
  viewSwitch.addEventListener('click', switchView);
  hiker.hidden = false;
  viewSwitch.hidden = false;

  const menu = document.querySelector('.menu-toggle');
  menu.hidden = false;
  const nav = document.querySelector('.section-nav');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ridge = document.querySelector('.ridge');
  const climber = ridge.querySelector('.climber');

  // Interpolate the outline in pixel steps. The foreground heights also place
  // the hiker's feet, so the two stay aligned when the navigation resizes.
  function drawRidge(selector, outline) {
    const heights = [];
    let path = 'M0 14';
    for (let i = 1; i < outline.length; i++) {
      const [start, low] = outline[i - 1];
      const [end, high] = outline[i];
      for (let x = start; x < end; x++) {
        const height = Math.round(low + (high - low) * (x - start) / (end - start));
        if (height !== heights.at(-1)) path += 'H' + x + 'V' + (14 - height);
        heights.push(height);
      }
    }
    ridge.querySelector(selector).setAttribute('d', path + 'H360V14Z');
    return heights;
  }
  drawRidge('.far-peaks', [
    [0,0],[16,5],[22,3],[29,7],[36,4],[42,9],[45,8],[51,13],[58,6],[60,7],[72,3],[86,6],[91,4],
    [105,9],[112,5],[121,11],[128,5],[131,7],[146,3],[159,7],[174,2],[182,8],[184,7],[189,12],
    [195,6],[199,7],[206,4],[215,8],[217,7],[222,12],[235,3],[247,8],[252,6],[261,9],[278,3],
    [299,9],[303,5],[314,14],[324,5],[327,7],[339,4],[345,6],[360,0]
  ]);
  const trail = drawRidge('.near-peaks', [
    [0,0],[21,3],[28,2],[39,5],[56,2],[67,4],[85,2],[100,6],[120,2],[136,5],[144,3],
    [161,6],[178,2],[202,6],[213,3],[223,4],[239,2],[256,5],[273,2],[290,6],[306,3],
    [321,6],[338,3],[342,4],[360,0]
  ]);
  let stops;
  let lastColumn = 0;
  const columnAt = x => Math.round(x * (trail.length - 1));
  function measureRidge() {
    const compact = getComputedStyle(nav).position === 'absolute';
    const bounds = nav.getBoundingClientRect();
    const left = compact ? 0 : bounds.left - 44;
    const width = compact ? root.clientWidth : bounds.width + 88;
    ridge.style.setProperty('--trail-left', left + 'px');
    ridge.style.setProperty('--trail-width', width + 'px');
    stops = links.map((link, i) => {
      if (compact) return .07 + .86 * i / (links.length - 1);
      const rect = link.getBoundingClientRect();
      const x = (rect.left + rect.width / 2 - left) / width;
      link.style.setProperty('--elevation', trail[columnAt(x)] / 14);
      return x;
    });
  }
  function placeHiker(targets, active) {
    let x = stops[active];
    const next = targets.findIndex(top => top > window.scrollY);
    if (!reduced.matches && next > 0) {
      const start = targets[next - 1];
      const progress = (window.scrollY - start) / (targets[next] - start);
      x = stops[next - 1] + progress * (stops[next] - stops[next - 1]);
    }
    const column = columnAt(x);
    climber.style.left = x * 100 + '%';
    climber.style.bottom = trail[column] / 14 * 100 + '%';
    const walking = !reduced.matches && window.scrollY > targets[0] + 1;
    if (lastColumn !== column || !walking) {
      climber.classList.toggle('backward', walking && column < lastColumn);
      lastColumn = column;
    }
    climber.classList.toggle('stepping', walking && column % 4 < 2);
  }
  ridge.hidden = false;
  measureRidge();

  let scheduled = false;
  function updateNavigation() {
    const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const limit = Math.max(0, root.scrollHeight - window.innerHeight);
    const targets = sections.map(section => {
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      return Math.min(limit, Math.max(0, section.getBoundingClientRect().top + window.scrollY - padding - margin));
    });
    let current = sections[0];
    sections.forEach((section, i) => {
      if (targets[i] <= window.scrollY + 30 && targets[i] < limit) current = section;
    });
    // Several short sections can share the last scroll position. Honor the link that got us there.
    if (window.scrollY > 0 && window.scrollY >= limit - 4) {
      const requested = links.findIndex(link => link.hash === location.hash);
      current = targets[requested] === limit ? sections[requested] : sections.at(-1);
    }
    placeHiker(targets, sections.indexOf(current));
    links.forEach(link => {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  function scheduleUpdate() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateNavigation);
    }
  }
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  function updateLayout() {
    measureRidge();
    scheduleUpdate();
  }
  window.addEventListener('resize', updateLayout);
  document.fonts.ready.then(updateLayout);
  reduced.addEventListener('change', scheduleUpdate);
  window.addEventListener('hashchange', scheduleUpdate);
  window.addEventListener('load', updateLayout);
  updateNavigation();

  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', event => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    if (open && event.detail === 0) links[0].focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) closeMenu();
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.section-nav, .menu-toggle')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });

  const clock = document.querySelector('#beijing-time');
  const beijingTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit'
  });
  function showTime() {
    clock.textContent = beijingTime.format(new Date());
    setTimeout(showTime, 60000 - Date.now() % 60000);
  }
  showTime();
  clock.hidden = false;

  const filterBar = document.querySelector('.publication-filters');
  const filters = [...filterBar.querySelectorAll('button')];
  const papers = [...document.querySelectorAll('.publication')];
  function filterPapers(type) {
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.filter === type));
    for (const paper of papers) paper.hidden = type !== 'all' && type !== paper.dataset.type;
    scheduleUpdate();
  }
  filterBar.hidden = false;
  filters.forEach(filter => filter.addEventListener('click', () => filterPapers(filter.dataset.filter)));

  // Follow a research link even when its paper was hidden by a filter.
  function revealPaper(hash) {
    const paper = papers.find(entry => '#' + entry.id === hash);
    if (!paper?.hidden) return;
    filterPapers('all');
    paper.scrollIntoView();
  }
  document.querySelectorAll('a[href^="#paper-"]').forEach(link => {
    link.addEventListener('click', () => revealPaper(link.hash));
  });
  window.addEventListener('hashchange', () => revealPaper(location.hash));

  for (const dialog of document.querySelectorAll('.detail-dialog')) {
    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
  }
  const figure = document.querySelector('.figure-dialog');
  const method = figure.querySelector('img');
  const viewport = figure.querySelector('#figure-viewport');
  const zoom = figure.querySelector('.figure-zoom');
  function setFigureZoom(zoomed, x = .5, y = .5) {
    figure.classList.toggle('zoomed', zoomed);
    zoom.querySelector('span').textContent = zoomed ? 'Fit to screen' : 'Zoom in';
    if (!zoomed) return;
    // Read the new dimensions after restoring the paper's native resolution.
    viewport.scrollLeft = viewport.scrollWidth * x - viewport.clientWidth / 2;
    viewport.scrollTop = viewport.scrollHeight * y - viewport.clientHeight / 2;
  }
  zoom.addEventListener('click', () => {
    const zoomed = !figure.classList.contains('zoomed');
    setFigureZoom(zoomed);
    if (zoomed) viewport.focus({ preventScroll: true });
  });
  method.addEventListener('click', event => {
    setFigureZoom(!figure.classList.contains('zoomed'),
      event.offsetX / method.width, event.offsetY / method.height);
  });
  figure.addEventListener('close', () => setFigureZoom(false));
  if (figure.showModal) {
    for (const link of document.querySelectorAll('.paper-image')) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        method.alt = link.querySelector('img').alt;
        method.src = link.href;
        figure.querySelector('#figure-title').textContent = link.getAttribute('aria-label').replace('View the full ', '');
        figure.querySelector('.original-link').href = link.href;
        figure.showModal();
      });
    }
  }

  const demo = document.querySelector('.demo');
  const trigger = document.querySelector('.demo-trigger');
  const tokens = [...demo.querySelectorAll('.tokens button')];
  const words = tokens.map(token => token.textContent);
  function moveMismatch(index) {
    tokens.forEach((token, i) => {
      const mismatch = i === index;
      token.textContent = mismatch ? token.dataset.miss : words[i];
      token.classList.toggle('kept', i < index);
      token.setAttribute('aria-pressed', String(mismatch));
      const state = mismatch ? 'mismatch' : i < index ? 'kept' : 'discarded';
      token.setAttribute('aria-label', `Token ${i + 1}, ${token.textContent}, ${state}`);
    });
    demo.querySelector('.demo-result').textContent =
      `5 of 6 tokens match. The verifier keeps ${index} ${index === 1 ? 'token' : 'tokens'}.`;
  }
  if (demo.showModal) {
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      moveMismatch(2);
      demo.showModal();
    });
    tokens.forEach((token, i) => token.addEventListener('click', () => moveMismatch(i)));
  }

  const gallery = document.querySelector('[data-photo-gallery]');
  const lightbox = document.querySelector('.photo-lightbox');
  if (gallery && lightbox) {
    const photoApi = 'https://api.github.com/repos/pkuchensw/pkuchensw.github.io/contents/assets/pic?ref=main';
    const imageFile = /\.(?:avif|gif|jpe?g|png|webp)$/i;
    const strip = gallery.querySelector('.photo-strip');
    const count = gallery.querySelector('.gallery-count');
    const previous = gallery.querySelector('.gallery-previous');
    const next = gallery.querySelector('.gallery-next');
    const lightboxImage = lightbox.querySelector('.lightbox-image');
    const lightboxCount = lightbox.querySelector('.lightbox-count');
    const lightboxCaption = lightbox.querySelector('.lightbox-caption');
    let album = [];
    let position = 0;
    // Tie location and caption to each file, independent of its position in the album.
    const captions = {
      '0d4dbbc6': ['street', 'Lijiang', 'Street corners', 'Siwei in a red jacket on a sunlit stone lane'],
      'ac57e61e': ['poster', 'Seoul', 'DARTS · ICML 2026', 'Siwei presenting the DARTS poster'],
      'b4935b07': ['frisbee', 'Beijing', 'Ultimate Frisbee', 'An Ultimate Frisbee player reaches for a catch'],
      'z5f0052b': ['mountains', 'Lijiang', 'Mountain light', 'Siwei in front of sunlit snowy peaks']
    };
    let photoFiles = [];
    let photos = [];
    let current = 0;

    function normalizePhotoFiles(files) {
      return [...new Set(files.filter(file => typeof file === 'string' && !file.includes('/') && imageFile.test(file)))]
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    }
    function localPhotoUrl(file) {
      return './assets/pic/' + encodeURIComponent(file);
    }
    function updateCount() {
      if (!photos.length) {
        count.textContent = 'No photos';
        lightboxCount.textContent = '';
        return;
      }
      const text = `${current + 1} / ${photos.length}`;
      count.textContent = text;
      lightboxCount.textContent = text;
    }
    function renderPhotos(files) {
      const normalized = normalizePhotoFiles(files);
      if (normalized.join('\n') === photoFiles.join('\n')) return;
      photoFiles = normalized;
      if (lightbox.open) lightbox.close();
      strip.replaceChildren(...normalized.map((file, index) => {
        const figure = document.createElement('figure');
        const link = document.createElement('a');
        const image = document.createElement('img');
        figure.className = 'photo-slide';
        link.className = 'photo-open';
        link.href = localPhotoUrl(file);
        link.dataset.photoIndex = String(index);
        link.setAttribute('aria-label', `Open photo ${index + 1} of ${normalized.length}`);
        image.src = link.href;
        const named = file.match(/^(.+?)--(.+)\.[^.]+$/);
        const [picture, city, caption, alt] = captions[file.slice(0, 8)]
          || (named ? ['', named[1].trim(), named[2].trim()] : []);
        if (city && caption) {
          Object.assign(link.dataset, { picture, city, caption });
          link.setAttribute('aria-label', `Open ${caption}, ${city}`);
        }
        image.alt = city ? `${alt || caption} in ${city}` : `Photo ${index + 1} from Siwei Chen's gallery`;
        image.loading = 'lazy';
        image.decoding = 'async';
        link.append(image);
        figure.append(link);
        return figure;
      }));
      photos = [...strip.querySelectorAll('.photo-open')];
      current = 0;
      strip.scrollLeft = 0;
      strip.setAttribute('aria-busy', 'false');
      previous.hidden = photos.length < 2;
      next.hidden = photos.length < 2;
      updateCount();
    }
    // The final snap point depends on how much of the next slide is visible.
    function photoOffset(index) {
      return Math.min(photos[index].offsetLeft, strip.scrollWidth - strip.clientWidth);
    }
    function scrollToPhoto(index) {
      if (!photos.length) return;
      current = (index + photos.length) % photos.length;
      strip.scrollTo({ left: photoOffset(current), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      updateCount();
    }
    function showPhoto(index) {
      if (!album.length) return;
      position = (index + album.length) % album.length;
      const link = album[position];
      current = Number(link.dataset.photoIndex);
      lightboxImage.src = link.href;
      lightboxImage.alt = link.querySelector('img').alt;
      lightboxCaption.textContent = [link.dataset.caption, link.dataset.city].filter(Boolean).join(' · ');
      updateCount();
      lightboxCount.textContent = `${position + 1} / ${album.length}`;
      if (!lightbox.open) lightbox.showModal();
    }

    function openAlbum(link, city) {
      album = city ? photos.filter(photo => photo.dataset.city === city) : photos;
      for (const control of lightbox.querySelectorAll('.lightbox-control')) control.hidden = album.length < 2;
      showPhoto(album.indexOf(link));
    }
    strip.addEventListener('open-photo', event => openAlbum(event.detail.link, event.detail.city));

    previous.addEventListener('click', () => scrollToPhoto(current - 1));
    next.addEventListener('click', () => scrollToPhoto(current + 1));
    strip.addEventListener('click', event => {
      const photo = event.target.closest('.photo-open');
      if (!photo) return;
      event.preventDefault();
      openAlbum(photo);
    });
    strip.addEventListener('scroll', () => {
      if (lightbox.open || !photos.length) return;
      const distance = index => Math.abs(photoOffset(index) - strip.scrollLeft);
      current = photos.reduce((best, _, i) => distance(i) < distance(best) ? i : best, 0);
      updateCount();
    }, { passive: true });
    strip.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        scrollToPhoto(current + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
    lightbox.querySelector('.lightbox-previous').addEventListener('click', () => showPhoto(position - 1));
    lightbox.querySelector('.lightbox-next').addEventListener('click', () => showPhoto(position + 1));
    lightbox.addEventListener('close', () => scrollToPhoto(current));
    lightbox.addEventListener('click', event => {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        showPhoto(position + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });

    renderPhotos(Array.isArray(window.SIWEI_PHOTOS) ? window.SIWEI_PHOTOS : []);
    if (location.protocol === 'file:') return;
    fetch(photoApi, { headers: { Accept: 'application/vnd.github+json' } })
      .then(response => {
        if (!response.ok) throw new Error(`Photo directory request failed: ${response.status}`);
        return response.json();
      })
      .then(items => renderPhotos(items.filter(item => item.type === 'file').map(item => item.name)))
      .catch(() => { /* The bundled snapshot keeps the gallery available offline. */ });
  }
})();
