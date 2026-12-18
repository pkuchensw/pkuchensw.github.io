(() => {
  const root = document.documentElement;
  const cover = document.querySelector('.map-cover');
  const stage = cover.querySelector('.map-stage');
  const summit = cover.querySelector('.summit');
  const note = cover.querySelector('.map-note');
  const back = cover.querySelector('.return-path');
  const desktop = matchMedia('(min-width: 901px) and (aspect-ratio > 11/10) and (min-height: 540px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Use the same ordered files, captions and lightbox as the gallery below.
  const strip = document.querySelector('.photo-strip');
  const prints = cover.querySelector('.prints');
  const places = cover.querySelector('.place-picker');
  const pager = cover.querySelector('.trail-pager');
  const outdoorPrint = cover.querySelector('.outdoors .field-print');
  const play = cover.querySelector('.field-play');
  const picker = cover.querySelector('.activity-picker');
  let city = '';
  let page = 0;
  const perPage = 4;
  function fillPrint(button, link) {
    const { picture, caption, city, photoIndex } = link.dataset;
    const image = new Image();
    image.decoding = 'async';
    image.alt = link.querySelector('img').alt;
    image.src = picture === 'mountains' ? './assets/art/siwei.webp' : link.href;
    const title = document.createElement('span');
    title.textContent = caption || 'Photo ' + (Number(photoIndex) + 1);
    button.type = 'button';
    button.dataset.picture = picture || '';
    button.className = 'field-print';
    button.replaceChildren(image, title);
    if (city) {
      const place = document.createElement('small');
      place.textContent = city;
      button.append(place);
    }
    button.setAttribute('aria-label', 'Enlarge ' + title.textContent + (city ? ', ' + city : ''));
    button.onclick = () => strip.dispatchEvent(new CustomEvent('open-photo', {
      detail: { link, city: button === outdoorPrint ? '' : city }
    }));
  }
  function updatePlaces() {
    const cities = new Set([...strip.querySelectorAll('[data-city]')].map(link => link.dataset.city));
    if (!cities.has(city)) city = '';
    places.hidden = !cities.size;
    places.replaceChildren(...['', ...cities].map(name => {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = name || 'All';
      option.setAttribute('aria-pressed', String(city === name));
      option.onclick = () => {
        city = name;
        for (const child of places.children) child.setAttribute('aria-pressed', String(child === option));
        showPrints(0);
      };
      return option;
    }));
  }
  function showPrints(n) {
    const links = [...strip.querySelectorAll('.photo-open')].filter(link => !city || link.dataset.city === city);
    const pages = Math.ceil(links.length / perPage);
    if (!pages) return;
    page = (n + pages) % pages;
    prints.replaceChildren(...links.slice(page * perPage, (page + 1) * perPage).map(link => {
      const button = document.createElement('button');
      fillPrint(button, link);
      return button;
    }));
    pager.hidden = pages < 2;
    pager.querySelector('span').textContent = (page + 1) + ' / ' + pages;
  }
  pager.firstElementChild.onclick = () => showPrints(page - 1);
  pager.lastElementChild.onclick = () => showPrints(page + 1);

  function activity(id) {
    for (const button of picker.children) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      button.setAttribute('aria-pressed', String(panel.id === id));
      panel.hidden = panel.id !== id;
    }
    const picture = { climbing: 'mountains', ultimate: 'frisbee' }[id];
    const link = picture && strip.querySelector('[data-picture="' + picture + '"]');
    play.hidden = id !== 'sports';
    outdoorPrint.hidden = !link;
    if (link) fillPrint(outdoorPrint, link);
  }
  picker.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) activity(button.getAttribute('aria-controls'));
  });
  function updatePrints() {
    if (cover.dataset.view === 'photos') {
      updatePlaces();
      showPrints(page);
    }
    if (cover.dataset.view === 'outdoors') activity(picker.querySelector('[aria-pressed="true"]').getAttribute('aria-controls'));
  }
  new MutationObserver(updatePrints).observe(strip, { childList: true });

  const panels = [...cover.querySelectorAll('.vista')];
  const controls = cover.querySelector('.summit-controls');
  const scenes = ['outdoors', 'research', 'photos'];
  function select(scene, focus = true) {
    const previous = cover.dataset.view;
    if (!scene || scene === previous) return;
    const main = scene === 'research';
    if (!main) {
      cover.dispatchEvent(new Event('scenechange'));
      if (summit.classList.contains('show-photo')) cover.querySelector('.view-switch').click();
    }
    cover.dataset.view = scene;
    stage.inert = !main;
    controls.inert = !main;
    controls.style.visibility = main ? '' : 'hidden';
    back.hidden = main;
    for (const panel of panels) panel.inert = panel.id !== scene;
    updatePrints();
    if (focus) {
      const target = main ? stage.querySelector('[data-scene="' + previous + '"]')
        : document.getElementById(scene).querySelector('h2');
      if (!main) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    schedule();
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-scene]');
    if (!button || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    select(button.dataset.scene);
    if (!cover.contains(button)) window.scrollTo({ top: 0 });
  });
  function openSceneLink() {
    const id = location.hash.slice(1);
    if (!panels.some(panel => panel.id === id)) return;
    select(id, false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  window.addEventListener('hashchange', openSceneLink);
  window.addEventListener('load', openSceneLink);
  // Follow a shortcut from the academic page back to the central map.
  document.addEventListener('click', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('a[href^="./journey.html#"], a[href="#top"], a[href="#map"]');
    if (!link || cover.contains(link)) return;
    select('research', false);
    if (!link.hash || link.hash === '#map' || link.hash === '#top') {
      if (!note.hidden) cover.querySelector('.map-reset').click();
      if (summit.classList.contains('show-photo')) cover.querySelector('.view-switch').click();
    }
  }, true);
  const canPan = () => note.hidden && !summit.classList.contains('show-photo');
  function adjacent(step) {
    return scenes[scenes.indexOf(cover.dataset.view) + step];
  }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || !canPan() ||
        window.scrollY > cover.offsetHeight * .25 || document.querySelector('dialog[open]') ||
        (event.target !== document.body && !cover.contains(event.target)) || event.target.closest('.pins')) return;
    if (event.key === 'Escape') select('research');
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const target = adjacent(event.key === 'ArrowLeft' ? -1 : 1);
      if (target) {
        event.preventDefault();
        select(target);
      }
    }
  });
  let start;
  cover.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && canPan() && !places.contains(event.target) ? event.touches[0] : null;
  }, { passive: true });
  cover.addEventListener('touchend', event => {
    if (!start || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.8)) select(adjacent(dx < 0 ? 1 : -1), false);
  }, { passive: true });

  // Keep the full-resolution cover in viewport coordinates for the entire glide.
  // Cache the two resting layouts so scrolling only needs the current scroll offset.
  const source = stage.querySelector('.route-map');
  const art = source.querySelector('.summit-art');
  const markers = source.querySelectorAll('.pins, .route');
  const prompts = [controls, cover.querySelector('.profile-scroll')];
  const target = document.querySelector('.profile-map');
  const destination = target.querySelector('.route-map');
  const caption = target.querySelector('figcaption');
  const intro = document.querySelector('.intro');
  const header = document.querySelector('.site-header');
  const about = document.getElementById('about');
  const papers = document.getElementById('publications');
  const layers = [source, ...markers, ...prompts, destination, caption, intro, header, papers];
  const translate = (x, y) => 'translate3d(' + x + 'px,' + y + 'px,0)';
  const clamp = n => Math.max(0, Math.min(1, n));
  function ease(start, end, value) {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  }
  let bounds;
  let progress;
  let blend = 0;
  let lastTime;
  let pending = false;

  function measure(scroll) {
    const height = cover.offsetHeight;
    const start = stage.getBoundingClientRect();
    const end = target.getBoundingClientRect();
    const top = start.top + (document.body.classList.contains('in-transit') ? 0 : scroll)
      + (start.height - source.offsetHeight) / 2;
    // The sun and moon have their own responsive size and don't share the art's aspect ratio.
    const sky = getComputedStyle(art, '::after');
    const dockedSky = getComputedStyle(destination.querySelector('.summit-art'), '::after');
    return {
      height,
      skyWidth: parseFloat(dockedSky.width) / parseFloat(sky.width),
      skyY: parseFloat(dockedSky.top) / destination.offsetHeight - parseFloat(sky.top) / source.offsetHeight,
      artHeight: source.offsetHeight,
      profileHeight: about.offsetHeight,
      left: end.left - start.left,
      top: end.top + scroll - height - top,
      scaleX: end.width / source.offsetWidth,
      scaleY: destination.offsetHeight / source.offsetHeight
    };
  }

  function reset() {
    if (!document.body.classList.contains('in-transit')) return;
    document.body.classList.remove('in-transit');
    source.classList.remove('glide-inactive');
    art.style.removeProperty('--edge-fade');
    art.style.removeProperty('--sky-fit');
    for (const layer of layers) {
      layer.classList.remove('glide-hidden');
      layer.style.removeProperty('transform');
      layer.style.removeProperty('translate');
      layer.style.removeProperty('opacity');
    }
  }

  function fade(el, opacity) {
    el.style.opacity = opacity;
    el.classList.toggle('glide-hidden', opacity === 0);
  }

  function render(scroll) {
    const {height, left, top, scaleX, scaleY} = bounds;
    const move = ease(0, .86, progress);
    const handoff = ease(0, 1, blend);
    const reveal = ease(.61, .92, progress);
    const dock = Math.min(0, scroll - height);
    const x = left * move;
    const y = top * move - Math.max(0, scroll - height);
    const sx = 1 + (scaleX - 1) * move;
    const sy = 1 + (scaleY - 1) * move;

    const skyScale = 1 + (bounds.skyWidth - 1) * move;
    if (!document.body.classList.contains('in-transit')) document.body.classList.add('in-transit');
    source.style.transform = translate(x, y) + ' scale(' + sx + ',' + sy + ')';
    source.classList.toggle('glide-inactive', progress > .4);
    fade(source, handoff === 1 ? 0 : 1);
    art.style.setProperty('--edge-fade', ease(0, .19, progress));
    art.style.setProperty('--sky-fit', translate(0, bounds.skyY * bounds.artHeight * move)
      + ' scale(' + skyScale / sx + ',' + skyScale / sy + ')');
    for (const el of markers) fade(el, 1 - ease(.32, .78, progress));
    for (const el of prompts) {
      el.style.translate = '0 ' + scroll + 'px';
      fade(el, 1 - ease(0, .16, Math.max(progress, scroll / height)));
    }

    // Keep both layers registered even when the reader reverses mid-fade.
    destination.style.transform = translate(x - left, dock + top * (move - 1))
      + ' scale(' + sx / scaleX + ',' + sy / scaleY + ')';
    caption.style.transform = header.style.transform = translate(0, dock);
    fade(destination, handoff);
    const arrival = ease(.71, 1, progress);
    fade(caption, arrival);
    fade(header, arrival);
    intro.style.transform = translate(Math.max(-36, (move - 1) * left * .75), .68 * dock);
    fade(intro, reveal);
    fade(papers, ease(.63, .88, progress));
  }

  function transition(time) {
    pending = false;
    if (!desktop.matches || reduced.matches || !canPan() || cover.dataset.view !== 'research') {
      reset();
      bounds = progress = undefined;
      return;
    }
    const scroll = Math.max(0, window.scrollY);
    bounds ||= measure(scroll);
    const goal = clamp(scroll / bounds.height);
    const dt = Math.min(34, lastTime === undefined ? 16 : time - lastTime);
    lastTime = time;
    // Smooth discrete wheel ticks without intercepting wheel, touch or anchor navigation.
    if (progress === undefined) {
      progress = goal;
      blend = goal >= .86 ? 1 : 0;
    }
    const step = (goal - progress) * (1 - Math.exp(-dt / 45));
    progress += Math.max(-dt / 430, Math.min(dt / 430, step));
    // A fast fling past the profile should release the map with the rest of the page.
    progress = Math.max(progress, clamp((scroll - bounds.height) / bounds.profileHeight));
    if (Math.abs(goal - progress) < .002) progress = goal;
    // Finish the crossfade on a clock, so a paused wheel never leaves two
    // overlapping ridgelines on screens that use a different small painting.
    const docked = progress >= .86 ? 1 : 0;
    if (progress === 0 || progress === 1) {
      blend = docked;
      reset();
    } else {
      blend = clamp(blend + (docked ? 1 : -1) * dt / 120);
      render(scroll);
    }
    if (progress !== goal || blend !== docked) schedule();
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(transition);
  }
  function invalidate() {
    bounds = undefined;
    schedule();
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', invalidate);
  window.addEventListener('pageshow', invalidate);
  reduced.addEventListener('change', invalidate);
  const observer = new MutationObserver(invalidate);
  observer.observe(summit, { attributes: true, attributeFilter: ['class'] });
  observer.observe(note, { attributes: true, attributeFilter: ['hidden'] });
  const layout = new ResizeObserver(invalidate);
  for (const el of [cover, source, destination, about, header]) layout.observe(el);
  schedule();
})();
