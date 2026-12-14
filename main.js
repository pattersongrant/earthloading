const WIKI = 'https://en.wikipedia.org';
const COMMONS = 'https://commons.wikimedia.org';
const DISPLAY_MS = 3000;
const STARTER_WAIT_MS = 900;
const FADE_MS = 550;
const slides = document.querySelector('#slides');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function articleUrl(title) {
  return WIKI + '/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'));
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const picked = Math.floor(Math.random() * (index + 1));
    [result[index], result[picked]] = [result[picked], result[index]];
  }
  return result;
}

function link(text, href) {
  const element = document.createElement('a');
  element.textContent = text;
  element.href = href;
  element.target = '_blank';
  element.rel = 'noopener noreferrer';
  return element;
}

function appendWikipediaCaption(container, caption) {
  for (const child of caption.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      container.append(child.textContent);
    } else if (child.nodeType === Node.ELEMENT_NODE && !child.matches('sup, .mw-editsection, .reference, .noprint, style')) {
      if (child.matches('a[href]')) {
        const href = new URL(child.getAttribute('href'), WIKI + '/wiki/');
        if (href.origin === WIKI && href.pathname.startsWith('/wiki/')) {
          container.append(link(child.textContent, href.href));
          continue;
        }
      }
      appendWikipediaCaption(container, child);
    }
  }
}

async function requestWiki(args) {
  const params = new URLSearchParams({ ...args, format: 'json', formatversion: '2', origin: '*' });
  const response = await fetch(WIKI + '/w/api.php?' + params, { signal: AbortSignal.timeout(8500) });
  if (!response.ok) throw new Error('Wikipedia request failed');
  const data = await response.json();
  if (data.error) throw new Error('Wikipedia API returned an error');
  return data;
}

const sceneWords = /\b(?:across|along|among|around|at|behind|beneath|beside|during|in|inside|near|on|outside|over|through|under|with)\b/i;
const actionWords = /\b(?:being|blooming|carrying|crossing|drying|feeding|floating|flying|gathering|grazing|growing|hanging|looking|perched|playing|resting|running|sitting|sleeping|standing|swimming|walking|washing|weaving)\b/i;
const unsuitableCaption = /\b(?:anatomy|carcass|casualties|diagram|dissection|distribution map|fig(?:ure)?\s*\d+|graphic|hunting|illustration|killed|logo|massacre|parasite|roadkill|skeleton|skull|specimen|stamp|symptoms)\b/i;

function descriptiveCaption(text, title) {
  if (!text || text.length > 125 || !/\p{L}/u.test(text) || unsuitableCaption.test(text)) return false;
  const words = (value) => value.normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim().replace(/^(?:a|an|the)\s+/, '').replace(/\s+/g, ' ');
  const caption = words(text);
  const subject = words(title.replace(/\s+\([^)]+\)$/, ''));
  const count = caption.split(' ').length;
  return count >= 3 && count <= 20 && caption !== subject;
}

async function fetchFigure({ title, pageId, keywords }) {
  if (hasInappropriateContent(title)) return null;
  const data = await requestWiki({
    action: 'parse',
    prop: 'text',
    ...(pageId ? { pageid: String(pageId) } : { page: title, redirects: '1' }),
  });
  if (!data.parse?.text || hasInappropriateContent(data.parse.title)) return null;

  const article = document.createElement('template');
  article.innerHTML = data.parse.text;
  const pattern = keywords ? new RegExp(keywords, 'i') : null;
  const candidates = [];

  for (const figure of article.content.querySelectorAll('figure, .thumbinner, .infobox-image, .gallerybox')) {
    const img = figure.querySelector('a.mw-file-description img, a.image img, a[href*="/File:"] img');
    const caption = figure.querySelector('figcaption, .thumbcaption, .infobox-caption, .gallerytext');
    const text = caption?.textContent.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
    const src = img?.getAttribute('src');
    if (!src || !descriptiveCaption(text, data.parse.title)) continue;
    if (hasInappropriateContent(text, src, img.getAttribute('alt'), img.getAttribute('srcset'))) continue;
    const url = new URL(src, WIKI);
    if (url.hostname !== 'upload.wikimedia.org' && url.hostname !== 'thumb.wikimedia.org') continue;
    if (!url.pathname.startsWith('/wikipedia/commons/')) continue;
    url.search = '';
    if (!/\.(jpe?g|png|webp)$/i.test(url.pathname) || /\.svg\.|(?:^|[_.%/-])(?:map|logo|diagram|distribution|range|collage)(?:[_.%/-]|$)/i.test(url.pathname)) continue;
    const fileLink = img.closest('a');
    const fileHref = fileLink?.getAttribute('href');
    if (!fileHref) continue;
    if (hasInappropriateContent(fileHref)) continue;
    const filePath = new URL(fileHref, WIKI + '/wiki/').pathname;
    const file = filePath.split('/wiki/File:')[1];
    if (!file) continue;
    const srcset = img.getAttribute('srcset')?.split(/,\s+(?=\/\/|https:\/\/)/).at(-1)?.trim().split(/\s+/)[0];
    const highDpi = srcset ? new URL(srcset, WIKI) : url;
    highDpi.search = '';
    const width = Number(img.getAttribute('width'));
    const height = Number(img.getAttribute('height'));
    if (width < 150 || width / height < 1.15 || width / height > 2.35) continue;
    const hasWikiLink = caption.querySelector('a[href^="/wiki/"], a[href^="./"], a[href^="https://en.wikipedia.org/wiki/"]');
    const score = (pattern?.test(text) ? 4 : 0) + (hasWikiLink ? 3 : 0) +
      (sceneWords.test(text) ? 1 : 0) + (actionWords.test(text) ? 2 : 0) + (width >= 220 ? 1 : 0);
    candidates.push({
      title: data.parse.title,
      caption,
      image: highDpi.href,
      fallback: url.href,
      source: COMMONS + '/wiki/File:' + file,
      score,
    });
  }

  const best = candidates.sort((a, b) => b.score - a.score)[0];
  if (!best) return null;
  return { ...best, caption: best.caption.cloneNode(true) };
}

function loadImage(card) {
  const image = new Image();
  image.alt = card.title;
  image.decoding = 'async';
  return new Promise((resolve, reject) => {
    let timeout;
    function start(url) {
      timeout = setTimeout(() => image.onerror(), 5500);
      image.src = url;
    }
    image.onload = () => {
      clearTimeout(timeout);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timeout);
      if (card.fallback && image.src !== card.fallback) start(card.fallback);
      else reject(new Error('Photo unavailable'));
    };
    start(card.image);
  });
}

function makeSlide(card, image) {
  const figure = document.createElement('figure');
  figure.className = 'slide';
  figure.inert = true;

  const caption = document.createElement('figcaption');
  const copy = document.createElement('div');
  if (typeof card.caption === 'string') {
    const captionLinks = card.captionLinks ?? [[card.title, card.title]];
    const lower = card.caption.toLowerCase();
    let cursor = 0;
    for (const [label, title] of captionLinks) {
      const offset = lower.indexOf(label.toLowerCase(), cursor);
      if (offset === -1) continue;
      const end = offset + label.length;
      copy.append(card.caption.slice(cursor, offset), link(card.caption.slice(offset, end), articleUrl(title)));
      cursor = end;
    }
    copy.append(card.caption.slice(cursor));
  } else {
    appendWikipediaCaption(copy, card.caption);
  }

  const source = link('', card.source);
  source.className = 'photo-source';
  source.title = card.credit || 'Photo source and license';
  source.setAttribute('aria-label', card.credit ? 'Photo by ' + card.credit : 'Photo source and license');
  source.innerHTML = '<svg viewBox="0 0 20 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 3h11v8h-4M2 7h11v7H2z"/></svg>';
  caption.append(copy, source);
  figure.append(image, caption);
  return figure;
}

const HISTORY_LIMIT = 500;
const REPLAY_LIMIT = 64;
const featuredByTitle = new Map(featuredCards.map((card) => [card.title, card]));
const titleKey = (title) => title.replaceAll('_', ' ').trim().toLowerCase();
const photoKey = (card) => decodeURIComponent(new URL(card.source).pathname.split('/File:').at(-1))
  .replaceAll('_', ' ').toLowerCase();
const startupCard = featuredByTitle.get('Bus stop');
const featuredForReplay = [startupCard, ...featuredCards.filter((card) => card !== startupCard)]
  .map((card) => ({ card, title: titleKey(card.title), photo: photoKey(card) }));
const localByPhoto = new Map(featuredForReplay.filter(({ card }) => card.localPhoto).map((slide) => [slide.photo, slide]));

function readHistory() {
  try {
    const history = JSON.parse(preference('earth-recent-cards') ?? '[]');
    return Array.isArray(history) ? history.filter((entry) => typeof entry?.title === 'string' &&
      typeof entry?.photo === 'string').slice(-HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

const history = readHistory();
const titlesShown = new Set(history.map(({ title }) => title));
const photosShown = new Set(history.map(({ photo }) => photo));
const queuedSubjects = new Set(subjects.map(({ title }) => titleKey(title)));
const pins = [...featuredCards.slice(0, 3), ...shuffle(featuredCards.slice(3))];
const seedDeck = shuffle(subjects.filter(({ title }) => !featuredByTitle.has(title)));
const discovery = createDiscovery(requestWiki, shuffle);
const ready = [];
const replay = new Map();
let discoveryDeck = [];
let lastTheme;
let activeSlide;
let nextChange = 0;
let pending = 0;
let consecutiveFailures = 0;
let nextRequest = 0;
let discoverPending = false;
let discoverAfter = 0;
let discoveryFailures = 0;
let freshWaitStarted;
let replayPending = false;
let replaying = false;
let takeCount = 0;

function refillDiscovery() {
  const now = performance.now();
  if (discoverPending || discovery.exhausted || discoveryDeck.length > 42 || now < discoverAfter) return;
  discoverPending = true;
  discovery.discover().then((batch) => {
    const fresh = batch.filter(({ title }) => {
      const key = titleKey(title);
      if (queuedSubjects.has(key) || titlesShown.has(key)) return false;
      queuedSubjects.add(key);
      return true;
    });
    discoveryDeck = shuffle([...discoveryDeck, ...fresh]);
    discoveryFailures = 0;
    discoverAfter = performance.now() + 1500;
  }).catch(() => {
    discoverAfter = performance.now() + Math.min(60000, 4000 * 2 ** discoveryFailures++);
  }).finally(() => {
    discoverPending = false;
  });
}

function nextSubject() {
  while (pins.length || seedDeck.length || discoveryDeck.length) {
    const subject = pins.shift() ?? (
      discoveryDeck.length && (takeCount++ % 3 !== 0 || !seedDeck.length) ?
        discoveryDeck.shift() : seedDeck.shift()
    );
    if (!titlesShown.has(titleKey(subject.title))) return subject;
  }
  return null;
}

async function prepare(subject) {
  const card = featuredByTitle.get(subject.title) ?? await fetchFigure(subject);
  if (!card) return null;
  const title = titleKey(card.title);
  const photo = photoKey(card);
  if (titlesShown.has(title) || photosShown.has(photo)) return null;
  return { card, title, photo, theme: subject.theme, element: makeSlide(card, await loadImage(card)) };
}

function fillQueue() {
  if (performance.now() < nextRequest) return;
  while (ready.length + pending < 3) {
    const subject = nextSubject();
    if (!subject) return;
    pending++;
    prepare(subject).finally(() => {
      pending--;
    }).then((slide) => {
      consecutiveFailures = 0;
      if (!slide) {
        nextRequest = Math.max(nextRequest, performance.now() + 1500);
        return;
      }

      if (titlesShown.has(slide.title) || photosShown.has(slide.photo) ||
        ready.some(({ title, photo }) => title === slide.title || photo === slide.photo)) return;
      ready.push(slide);
      if (!activeSlide) advance();
    }, () => {
      if (++consecutiveFailures >= 6) nextRequest = performance.now() + Math.min(12000, consecutiveFailures * 1000);
    });
  }
}

function recordSlide({ title, photo, card, theme }) {
  titlesShown.add(title);
  photosShown.add(photo);
  const prior = history.findIndex((entry) => entry.title === title || entry.photo === photo);
  if (prior !== -1) history.splice(prior, 1);
  history.push({ title, photo });
  if (history.length > HISTORY_LIMIT) history.shift();
  preference('earth-recent-cards', JSON.stringify(history));
  replay.delete(photo);
  replay.set(photo, { title, photo, card, theme });
  if (replay.size > REPLAY_LIMIT) replay.delete(replay.keys().next().value);
}

async function replayCard() {
  const current = activeSlide;
  const buffered = [...replay.values()];
  // Keep a two-card fallback from alternating while fresh photos load.
  const recent = buffered.slice(-2);
  const unusedLocal = [...localByPhoto.values()].filter(({ photo }) => !replay.has(photo));
  const usedLocal = buffered.filter(({ photo }) => localByPhoto.has(photo));
  const usedRemote = buffered.filter(({ photo }) => !localByPhoto.has(photo));
  const unusedRemote = featuredForReplay.filter(({ card, photo }) => !card.localPhoto && !replay.has(photo));
  const candidates = [...unusedLocal, ...usedLocal, ...usedRemote, ...unusedRemote];
  for (const slide of candidates) {
    if (recent.some(({ title, photo }) => slide.title === title || slide.photo === photo)) continue;
    const card = localByPhoto.get(slide.photo)?.card ?? slide.card;
    try {
      const element = makeSlide(card, await loadImage(card));
      if (activeSlide === current && ready.length === 0 && !document.hidden && !slides.matches(':focus-within')) {
        show({ ...slide, element }, true);
      }
      return;
    } catch {
      // Another cached or starter photo may still be available.
    }
  }
}

function show(slide, fallback = false) {
  const outgoing = activeSlide;
  const incoming = slide.element;
  slides.append(incoming);
  activeSlide = incoming;
  replaying = fallback;
  lastTheme = slide.theme;
  freshWaitStarted = undefined;
  recordSlide(slide);
  nextChange = performance.now() + DISPLAY_MS;
  if (outgoing) {
    outgoing.inert = true;
    outgoing.classList.add('outgoing');
    incoming.classList.add('incoming');
    // Commit the transparent state before beginning the fade.
    incoming.getBoundingClientRect();
  }
  incoming.inert = false;
  incoming.classList.add('active');
  if (outgoing) {
    setTimeout(() => {
      outgoing.remove();
      incoming.classList.remove('incoming');
    }, reducedMotion.matches ? 0 : FADE_MS);
  }
}

function advance() {
  if (document.hidden || slides.matches(':focus-within')) return;
  const now = performance.now();
  if (now >= nextChange) {
    const differentTheme = ready.findIndex(({ theme }) => !theme || theme !== lastTheme);
    if (ready.length) {
      show(ready.splice(differentTheme === -1 ? 0 : differentTheme, 1)[0]);
    } else {
      const noSources = discovery.exhausted && !discoverPending && !pending &&
        !pins.length && !seedDeck.length && !discoveryDeck.length;
      const wait = activeSlide ? 12500 : STARTER_WAIT_MS;
      freshWaitStarted ??= noSources || replaying ? now - wait : now;
      if (!replayPending && now - freshWaitStarted >= wait) {
        freshWaitStarted = now;
        replayPending = true;
        void replayCard().finally(() => { replayPending = false; });
      }
    }
  }
  refillDiscovery();
  fillQueue();
}

const music = document.querySelector('#music');
const audio = document.querySelector('#soundtrack');
const language = document.querySelector('#language');
const night = document.querySelector('#night');
const word = document.querySelector('#loading-word');
const canvas = document.querySelector('#earth');

function preference(key, value) {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

let musicEnabled = preference('earth-music') !== 'off';

function syncMusicButton() {
  music.setAttribute('aria-pressed', String(musicEnabled));
  music.title = audio.paused ? 'Play music' : 'Mute music';
}

async function playMusic() {
  try {
    await audio.play();
  } catch {
    // Browsers can require a tap, click, or key press before audible playback.
  }
  syncMusicButton();
}

function resumeMusicOnInteraction(event) {
  if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
  if (event.type === 'pointerup' && event.pointerType === 'mouse') return;
  if (musicEnabled && audio.paused && !audio.error && !music.contains(event.target)) void playMusic();
}

audio.addEventListener('play', syncMusicButton);
audio.addEventListener('pause', syncMusicButton);
music.addEventListener('click', () => {
  musicEnabled = audio.paused;
  preference('earth-music', musicEnabled ? 'on' : 'off');
  if (musicEnabled) void playMusic();
  else audio.pause();
  syncMusicButton();
});
document.addEventListener('pointerdown', resumeMusicOnInteraction);
document.addEventListener('pointerup', resumeMusicOnInteraction);
document.addEventListener('click', resumeMusicOnInteraction);
document.addEventListener('keydown', resumeMusicOnInteraction);
syncMusicButton();
if (musicEnabled) void playMusic();
fillQueue();

const translations = [
  ['en', 'Loading'], ['fr', 'Chargement'], ['es', 'Cargando'], ['ja', '読み込み中'],
  ['de', 'Lädt'], ['pt', 'Carregando'], ['ko', '불러오는 중'], ['it', 'Caricamento'],
  ['tr', 'Yükleniyor'], ['zh', '加载中'], ['pl', 'Ładowanie'], ['hi', 'लोड हो रहा है'],
  ['nl', 'Laden'], ['id', 'Memuat'], ['ar', 'جارٍ التحميل'], ['vi', 'Đang tải'],
  ['sv', 'Laddar'], ['fi', 'Ladataan'],
];
let languageTimer;

function rotateLanguages(enabled) {
  clearInterval(languageTimer);
  language.setAttribute('aria-pressed', String(enabled));
  const choices = enabled ? shuffle(translations.slice(1)) : translations;
  let index = 0;
  function update() {
    const [lang, text] = choices[index++ % choices.length];
    word.textContent = text;
    word.lang = lang;
    word.dir = 'auto';
    word.toggleAttribute('data-long', text.length >= 10);
  }
  update();
  if (enabled) languageTimer = setInterval(update, 4500);
}

language.addEventListener('click', () => {
  const enabled = language.getAttribute('aria-pressed') === 'false';
  preference('earth-languages', enabled ? 'on' : 'off');
  rotateLanguages(enabled);
});
rotateLanguages(preference('earth-languages') === 'on');

const planet = createPlanet(canvas, document.querySelector('#planet'), reducedMotion);

function setNight(enabled) {
  document.documentElement.toggleAttribute('data-night', enabled);
  document.querySelector('meta[name="theme-color"]').content = enabled ? '#000000' : '#faf9f5';
  night.setAttribute('aria-pressed', String(enabled));
  night.title = enabled ? 'Switch to day mode' : 'Switch to night mode';
  planet.setMoon(enabled);
}
night.addEventListener('click', () => {
  const enabled = night.getAttribute('aria-pressed') === 'false';
  preference('earth-night', enabled ? 'on' : 'off');
  setNight(enabled);
});
setNight(preference('earth-night') === 'on');

refillDiscovery();
setInterval(advance, 125);
