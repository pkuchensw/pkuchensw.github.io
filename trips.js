(() => {
  const cover = document.querySelector('.map-cover');
  const panel = document.getElementById('photos');
  const gallery = document.querySelector('.photo-strip');
  const rail = panel.querySelector('.place-strip');
  const picker = panel.querySelector('.trip-select');
  const card = panel.querySelector('.postcard');
  const open = card.querySelector('.postcard-open');
  const image = open.querySelector('img');
  const controls = card.querySelector('.postcard-controls');
  const map = panel.querySelector('.travel-map');
  const labels = map.querySelector('.place-labels');
  const views = panel.querySelectorAll('[data-map-view]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const places = window.tripAlbum.places.map(place => ({ ...place, domestic: place.region.endsWith('China'), photos: [] }));
  const lastPlace = {
    world: places.find(place => place.name === 'Chicago'),
    china: places.find(place => place.name === 'Lijiang')
  };
  let view = 'world';
  let visible = places;
  let selected = lastPlace.world;
  let photo = 0;
  let globe;
  let ready = false;

  function showPhoto(index) {
    const previousImage = image.getAttribute('src');
    const photos = selected.photos;
    const count = photos.length;
    photo = count ? (index + count) % count : 0;
    controls.hidden = count < 2;
    card.classList.toggle('stack', count > 1);
    open.hidden = !count;
    card.querySelector('.blank-print').hidden = count > 0;
    card.querySelector('.trip-city').textContent = selected.name;
    card.querySelector('.trip-region').textContent = selected.region;
    card.querySelector('.stamp-city').textContent = selected.name.toUpperCase();
    const lat = Math.abs(selected.lat).toFixed(2) + '°' + (selected.lat < 0 ? 'S' : 'N');
    const lon = Math.abs(selected.lon).toFixed(2) + '°' + (selected.lon < 0 ? 'W' : 'E');
    card.querySelector('.trip-coords').textContent = lat + '  ' + lon;
    card.querySelector('.trip-counter').textContent = (photo + 1) + ' / ' + count;
    const label = count ? photos[photo].querySelector('img').alt : 'No photos yet';
    card.querySelector('.trip-message').textContent = count ? label + ', ' + (photo + 1) + ' of ' + count : selected.name + ', ' + label;
    if (!count) {
      image.removeAttribute('src');
      image.alt = '';
      return;
    }
    open.setAttribute('aria-label', 'Enlarge ' + label);
    image.alt = label;
    image.dataset.picture = photos[photo].dataset.picture;
    image.src = photos[photo].querySelector('img').src;
    if (previousImage !== image.getAttribute('src') && !reduced.matches) {
      image.animate([{ opacity: .32, scale: 1.06 }, { opacity: 1, scale: 1 }], { duration: 440, easing: 'ease-out' });
    }
  }

  function revealPlace(smooth) {
    const target = selected.tile;
    rail.scrollTo({
      left: target.offsetLeft - (rail.clientWidth - target.offsetWidth) / 2,
      behavior: smooth && !reduced.matches ? 'smooth' : 'instant'
    });
  }

  function switchView(mode) {
    const previous = selected;
    view = mode;
    choose(view === 'china' && previous.domestic ? previous : lastPlace[view]);
  }
  function choose(place, animate = true) {
    const changed = place !== selected;
    selected = lastPlace[view] = place;
    visible = view === 'china' ? places.filter(item => item.domestic) : places;
    if (panel.dataset.mode !== view || !picker.options.length) {
      panel.dataset.mode = view;
      picker.replaceChildren(...visible.map(item => new Option(item.description, item.name)));
      for (const item of places) item.tile.hidden = !visible.includes(item);
      const total = visible.reduce((sum, item) => sum + item.photos.length, 0);
      panel.querySelector('.trip-totals').textContent = visible.length + ' places · ' + total + ' photos';
    }
    picker.value = selected.name;
    for (const tab of views) tab.setAttribute('aria-pressed', tab.dataset.mapView === view);
    for (const item of places) {
      for (const button of [item.label, item.tile]) button.setAttribute('aria-pressed', item === selected);
    }
    showPhoto(changed ? 0 : photo);
    if (changed && animate && !reduced.matches) {
      card.animate([{ translate: '0 15px', rotate: '-3deg', opacity: .65 }, { translate: '0 0', rotate: '0deg', opacity: 1 }],
        { duration: 450, easing: 'cubic-bezier(.19,.88,.2,1)' });
    }
    globe.show(view, selected, animate);
    revealPlace(animate);
  }

  function button(parent, place, description) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = place.name;
    el.setAttribute('aria-label', description);
    el.addEventListener('click', () => choose(place));
    parent.append(el);
    return el;
  }
  function build() {
    const photos = [...gallery.querySelectorAll('.photo-open')];
    picker.replaceChildren();
    labels.replaceChildren();
    rail.replaceChildren();
    for (const place of places) {
      place.photos = photos.filter(link => link.dataset.city === place.name)
        .sort((a, b) => a.dataset.number - b.dataset.number);
      const coverIndex = place.photos.findIndex(link => Number(link.dataset.number) === place.cover);
      if (coverIndex > 0) place.photos.unshift(...place.photos.splice(coverIndex, 1));
      const count = place.photos.length;
      const description = place.name + ' · ' + (count ? count + (count === 1 ? ' photo' : ' photos') : 'No photos yet');
      place.description = description;
      place.label = button(labels, place, description);
      if (place.name === 'Beijing') place.label.classList.add('origin');
      place.tile = button(rail, place, description);
      const thumb = document.createElement('span');
      if (count) {
        const img = new Image();
        img.alt = '';
        img.draggable = false;
        img.src = place.photos[0].querySelector('img').src;
        thumb.append(img);
      } else {
        thumb.className = 'empty-stamp';
      }
      place.tile.prepend(thumb);
    }
    globe ||= window.createTripGlobe(map, places, choose, () => switchView('china'));
    ready = true;
  }

  function step(delta) {
    choose(visible[(visible.indexOf(selected) + delta + visible.length) % visible.length]);
  }
  picker.addEventListener('change', () => choose(places.find(place => place.name === picker.value)));
  for (const tab of views) tab.addEventListener('click', () => switchView(tab.dataset.mapView));
  controls.firstElementChild.addEventListener('click', () => showPhoto(photo - 1));
  controls.lastElementChild.addEventListener('click', () => showPhoto(photo + 1));
  window.tripAlbum.onSwipe(open, delta => selected.photos.length > 1 ? showPhoto(photo + delta) : step(delta));
  rail.previousElementSibling.addEventListener('click', () => step(-1));
  rail.nextElementSibling.addEventListener('click', () => step(1));
  open.addEventListener('click', () => gallery.dispatchEvent(new CustomEvent('open-photo', {
    detail: { link: selected.photos[photo], links: selected.photos }
  })));
  gallery.addEventListener('trip-photo-change', event => {
    const index = selected.photos.indexOf(event.detail);
    if (index >= 0) showPhoto(index);
  });
  panel.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target === picker) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowLeft' ? -1 : 1;
    if (card.contains(event.target) && selected.photos.length > 1) {
      showPhoto(photo + delta);
    } else {
      step(delta);
      if (rail.contains(event.target)) selected.tile.focus({ preventScroll: true });
    }
  });

  function enter() {
    if (panel.inert) return;
    if (!ready) build();
    choose(selected);
  }
  new MutationObserver(enter).observe(cover, { attributes: true, attributeFilter: ['data-view'] });
  new MutationObserver(() => {
    ready = false;
    enter();
  }).observe(gallery, { childList: true });
  new ResizeObserver(() => {
    if (!ready || panel.inert) return;
    globe.resize();
    revealPlace(false);
  }).observe(map);
  enter();
})();
