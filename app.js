/*
 * The page: language choice, and on the image the OSI layers, the text card
 * and the packet. The action button or Enter moves on to the next stop.
 */
(() => {
  const HIW = window.HIW;
  const ORDER = HIW.order;
  const FIRST = ORDER[0];
  const LAST = ORDER[ORDER.length - 1];

  const icon = (body, size = 20) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const RESTART = icon(
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  );
  const MORE = icon(
    '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    16,
  );
  const FEWER = icon('<path d="m18 15-6-6-6 6"/>', 16);

  const $ = (id) => document.getElementById(id);
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  function savedLanguage() {
    try {
      const saved = localStorage.getItem('how-internet-works-lang');
      if (saved === 'fi' || saved === 'en') return saved;
    } catch {
      // Storage may be blocked; Finnish is used then.
    }
    return 'fi';
  }

  let lang = savedLanguage();
  let stop = FIRST;
  let landedAt = null;
  // Whether the reader has opened the layers that do not fit on one row.
  let layersOpen = false;

  const words = () => HIW.texts[lang];

  /** What the laptop screen shows at a stop. */
  function screen(id) {
    const { screen: text } = words();
    const loading = (line) => ({ lines: [line], bar: true });
    if (id === 'url')
      return { lines: text.example, small: true, typed: 'yle.fi' };
    if (id === 'cache') return { lines: text.checks, stagger: true };
    if (id === 'cached') return { lines: [text.found] };
    if (id === 'render') return { page: true };
    if (ORDER.indexOf(id) < ORDER.indexOf('cached')) return loading(text.dns);
    if (id === 'tls') return { lines: text.secure, stagger: true };
    if (id === 'http' || id === 'ec2') return loading(text.wait);
    if (id === 'response') return loading(text.load);
    return loading(text.connect);
  }

  /* ---------- Rendering ---------- */

  function renderCard() {
    const text = words();
    const place = text.stops[stop];
    const landed = landedAt === stop;
    $('card').toggleAttribute('data-away', !landed);
    $('card-title').textContent = place.label;
    $('card-lead').textContent = place.lead;
    const packet = $('card-packet');
    packet.textContent = place.packet || '';
    packet.hidden = !place.packet;
    const action = $('card-action');
    const last = stop === LAST;
    action.innerHTML = last ? RESTART : '';
    action.append(make('span', '', last ? text.restart : place.next));
    action.tabIndex = landed ? 0 : -1;
    $('world').setAttribute('aria-label', `${text.map}: ${place.label}`);
  }

  /** The OSI layers along the top of the image: where the data moves now. */
  function renderLayers() {
    const text = words();
    const packet = HIW.layers[stop];
    const items = [make('li', 'osi-title', 'OSI')];
    for (let layer = 7; layer >= 1; layer--) {
      const proto = packet[layer];
      const name = text.osi[layer - 1];
      const item = make('li');
      item.dataset.layer = String(layer);
      item.title = name;
      item.append(make('span', 'osi-number', String(layer)));
      if (proto) {
        item.dataset.on = 'yes';
        const label = make('span', 'osi-text');
        label.append(
          make('span', 'osi-name', name),
          make('span', 'osi-proto', text.media[proto] || proto),
        );
        item.append(label);
      }
      items.push(item);
    }
    if (!packet[1]) items.push(make('li', 'osi-inside', text.inside));
    const more = make('li', 'osi-more');
    const button = make('button');
    button.type = 'button';
    button.setAttribute('aria-controls', 'osi');
    button.addEventListener('click', () => {
      layersOpen = !layersOpen;
      fitLayers();
    });
    more.append(button);
    items.push(more);
    const osi = $('osi');
    osi.setAttribute('aria-label', text.osiLabel);
    osi.replaceChildren(...items);
    fitLayers();
  }

  /** True when the visible items of the strip sit on a single row. */
  function oneRow(osi) {
    const boxes = [...osi.children]
      .filter((item) => !item.hidden)
      .map((item) => item.getBoundingClientRect());
    const bottom = Math.min(...boxes.map((box) => box.bottom));
    return boxes.every((box) => box.top < bottom - 1);
  }

  /**
   * Keeps the OSI strip on one row: the layers that do not fit, and as many
   * before them as the "…" button needs room for, wait behind the button.
   * Opened, the strip shows every layer and wraps as it needs to.
   */
  function fitLayers() {
    const osi = $('osi');
    const more = osi.querySelector('.osi-more');
    if (!more) return;
    const items = [...osi.children].filter(
      (item) => item !== more && !item.classList.contains('osi-title'),
    );
    for (const item of items) item.hidden = false;
    more.hidden = true;
    if (oneRow(osi)) return;

    const text = words();
    const button = more.firstChild;
    const label = layersOpen ? text.fewerLayers : text.moreLayers;
    button.innerHTML = layersOpen ? FEWER : MORE;
    button.setAttribute('aria-expanded', String(layersOpen));
    button.setAttribute('aria-label', label);
    button.title = label;
    more.hidden = false;
    if (layersOpen) return;
    for (let i = items.length - 1; i > 0 && !oneRow(osi); i--)
      items[i].hidden = true;
  }

  function renderStatic() {
    const text = words();
    document.documentElement.lang = lang;
    document.title = text.title;
    $('title').textContent = text.title;
    $('lang').setAttribute('aria-label', text.language);
    for (const button of document.querySelectorAll('[data-lang]'))
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  }

  function render() {
    renderCard();
    renderLayers();
  }

  /* ---------- Travel ---------- */

  function arrive(id) {
    landedAt = id;
    render();
  }

  function goTo(id, travel) {
    stop = id;
    landedAt = null;
    render();
    world.go(id, travel, () => arrive(id));
  }

  function next() {
    if (landedAt !== stop) return;
    if (stop === LAST) {
      goTo(FIRST, false);
      return;
    }
    goTo(ORDER[ORDER.indexOf(stop) + 1], true);
  }

  $('card-action').addEventListener('click', next);
  // Enter moves on too, except on a button or a link, which Enter presses itself.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.repeat) return;
    if (event.target.closest?.('button, a, input, textarea, select')) return;
    event.preventDefault();
    next();
  });

  for (const button of document.querySelectorAll('[data-lang]'))
    button.addEventListener('click', () => {
      lang = button.dataset.lang;
      try {
        localStorage.setItem('how-internet-works-lang', lang);
      } catch {
        // The choice then lasts only until the page is closed.
      }
      renderStatic();
      render();
      world.redraw();
    });

  // What fits on one row changes with the width of the image and the font.
  new ResizeObserver(() => fitLayers()).observe($('osi').parentElement);
  document.fonts?.ready.then(() => fitLayers());

  renderStatic();
  render();
  const world = HIW.createWorld($('world'), stop, words, screen, () =>
    arrive(FIRST),
  );
})();
