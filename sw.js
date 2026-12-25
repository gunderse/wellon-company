// Keeps the game playable offline. Bump CACHE with every version.
const CACHE = 'company-of-the-oak-v0.11.0';
const FILES = ['./', './index.html', './style.css', './src/main.js', './src/board.js', './src/battle.js', './src/sfx.js', './src/save.js', './src/campaign.js', './src/voice.js', './voice/index.json', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable.png', './apple-touch-icon.png',
  './fonts/im-fell-english-sc-latin-400-normal.woff2', './fonts/lilita-one-latin-400-normal.woff2', './fonts/nunito-latin-700-normal.woff2', './fonts/nunito-latin-800-normal.woff2',
  './art/pt-erwin.webp', './art/pt-gideon.webp', './art/pt-pike.webp', './art/pt-fox.webp', './art/pt-processed.webp', './art/pt-auger.webp', './art/pt-golem.webp',
  './art/gem-ember.webp', './art/gem-oak.webp', './art/gem-tide.webp', './art/gem-lantern.webp', './art/gem-shade.webp', './art/gem-blade.webp', './art/gem-crown.webp', './art/gem-wither.webp',
  './art/ab-emberstrike.webp', './art/ab-holdline.webp', './art/ab-longbow.webp', './art/ab-cover.webp', './art/ab-orders.webp', './art/ab-fineprint.webp', './art/ab-fingers.webp', './art/ab-lock.webp', './art/ui-panel.webp', './art/ui-close.webp', './art/ui-btn-gold.webp', './art/title.webp', './art/ui-md-pause.webp', './art/ui-md-ledger.webp', './art/pt-ouldeon.webp', './art/pt-greatauger.webp', './art/map-c1.webp', './art/camp-forge.webp', './art/ic-iron.webp', './art/ui-md-map.webp', './art/ui-md-hero.webp', './art/ui-md-gear.webp', './art/ui-md-hamlet.webp', './art/ui-parchment.webp', './art/pt-breck.webp', './art/pt-guard.webp', './art/wp-erwin.webp', './art/wp-gideon.webp', './art/wp-pike.webp', './art/wp-fox.webp', './art/ch-oak.webp', './art/ch-tide.webp', './art/ch-lantern.webp', './art/ch-shade.webp', './art/ks-dove.webp', './art/ks-arrowhead.webp', './art/ks-quill.webp', './art/ks-ledger.webp', './art/ic-lock.webp', './art/md-camp.webp', './art/md-forge.webp', './art/md-company.webp', './art/md-tale.webp', './art/rw-chest.webp', './art/rw-laurel.webp', './art/ar-erwin-0.webp', './art/ar-erwin-1.webp', './art/ar-erwin-2.webp', './art/ar-gideon-0.webp', './art/ar-gideon-1.webp', './art/ar-gideon-2.webp', './art/ar-pike-0.webp', './art/ar-pike-1.webp', './art/ar-pike-2.webp', './art/ar-fox-0.webp', './art/ar-fox-1.webp', './art/ar-fox-2.webp', './art/pt-warcaller.webp', './art/pt-watchman.webp', './art/pt-dockhand.webp', './art/map-c2.webp', './art/map-c3.webp', './art/map-c4.webp', './art/bg-c1.webp', './art/bg-camp.webp', './art/fx-arrow.webp', './art/fx-burst.webp', './art/fx-chips.webp', './art/fx-fireburst.webp', './art/fx-flame.webp', './art/fx-heal.webp', './art/fx-loot.webp', './art/fx-puff.webp', './art/fx-sparks.webp', './art/fx-ward.webp', './art/fx-wardring.webp', './art/fx-stun.webp', './art/fx-feathers.webp', './art/fx-ghost.webp', './art/fx-strongbox.webp', './art/fx-warcry.webp', './art/pt-simonus.webp', './art/ab-song.webp', './art/fg-militia.webp', './art/fg-simonus.webp', './art/pt-captain.webp', './art/pt-alance.webp', './art/fx-alance.webp', './art/pt-eryss.webp', './art/ab-ward.webp', './art/fg-eryss.webp', './art/pt-ironclad.webp', './art/pt-andanna.webp', './art/pt-hound.webp', './art/pt-mender.webp',
  './music/hearth.mp3', './music/survival.mp3', './music/ouldeon.mp3', './music/boss.mp3', './music/horns.mp3', './music/erwin.mp3', './music/gideon.mp3', './music/pike.mp3', './music/fox.mp3', './music/simonus.mp3', './music/alance.mp3', './music/eryss.mp3'];
self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's own cache, so a new version never mixes with old files.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => fetch(f, { cache: 'reload' }).then((r) => r.ok && c.put(f, r)).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Network first with no-cache, so updates arrive at once; the cache is for playing offline.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
