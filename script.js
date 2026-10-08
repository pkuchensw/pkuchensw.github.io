(() => {
  const root = document.documentElement;
  const button = document.querySelector('.theme-toggle');
  function setTheme(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = theme;
    button.setAttribute('aria-label', 'Switch to ' + (dark ? 'light' : 'dark') + ' theme');
    button.title = button.getAttribute('aria-label');
    button.querySelector('img').src = './assets/icons/' + (dark ? 'sun' : 'moon') + '.svg';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1d222a' : '#eef1f5';
  }
  let saved;
  try { saved = localStorage.getItem('siwei-theme'); } catch { /* Theme switching also works without storage. */ }
  setTheme(saved === 'dark' ? 'dark' : 'light');
  button.hidden = false;
  button.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try { localStorage.setItem('siwei-theme', theme); } catch { /* Private browsing can disable persistence. */ }
  });

  const links = [...document.querySelectorAll('.section-nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let scheduled = false;
  function updateNavigation() {
    const offset = Math.max(document.querySelector('.site-header').getBoundingClientRect().height, parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + 30;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= offset) current = section;
    }
    // Short final sections cannot always reach the top of the viewport.
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      const target = sections.find(section => '#' + section.id === location.hash);
      const top = target?.getBoundingClientRect().top;
      current = target && top >= offset - 4 && top < window.innerHeight ? target : sections.at(-1);
    }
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
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('hashchange', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate);
  updateNavigation();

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
        image.alt = `Photo ${index + 1} from Siwei Chen's gallery`;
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
    function scrollToPhoto(index) {
      if (!photos.length) return;
      current = (index + photos.length) % photos.length;
      const maxScroll = strip.scrollWidth - strip.clientWidth;
      const progress = photos.length > 1 ? current / (photos.length - 1) : 0;
      strip.scrollTo({ left: maxScroll * progress, behavior: 'smooth' });
      updateCount();
    }
    function showPhoto(index) {
      if (!photos.length) return;
      current = (index + photos.length) % photos.length;
      const source = photos[current].querySelector('img');
      lightboxImage.src = photos[current].href;
      lightboxImage.alt = source.alt;
      updateCount();
      if (!lightbox.open) lightbox.showModal();
    }

    previous.addEventListener('click', () => scrollToPhoto(current - 1));
    next.addEventListener('click', () => scrollToPhoto(current + 1));
    strip.addEventListener('click', event => {
      const photo = event.target.closest('.photo-open');
      if (!photo) return;
      event.preventDefault();
      showPhoto(Number(photo.dataset.photoIndex));
    });
    strip.addEventListener('scroll', () => {
      const maxScroll = strip.scrollWidth - strip.clientWidth;
      const progress = maxScroll > 0 ? strip.scrollLeft / maxScroll : 0;
      current = Math.round(progress * (photos.length - 1));
      updateCount();
    }, { passive: true });
    strip.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        scrollToPhoto(current + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
    lightbox.querySelector('.lightbox-previous').addEventListener('click', () => showPhoto(current - 1));
    lightbox.querySelector('.lightbox-next').addEventListener('click', () => showPhoto(current + 1));
    lightbox.addEventListener('close', () => scrollToPhoto(current));
    lightbox.addEventListener('click', event => {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        showPhoto(current + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });

    renderPhotos(Array.isArray(window.SIWEI_PHOTOS) ? window.SIWEI_PHOTOS : []);
    fetch(photoApi, { headers: { Accept: 'application/vnd.github+json' } })
      .then(response => {
        if (!response.ok) throw new Error(`Photo directory request failed: ${response.status}`);
        return response.json();
      })
      .then(items => renderPhotos(items.filter(item => item.type === 'file').map(item => item.name)))
      .catch(() => { /* The bundled snapshot keeps the gallery available offline. */ });
  }
})();
