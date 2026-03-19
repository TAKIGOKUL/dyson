const CACHE_NAME = 'smart-bookmarks-v1';

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Intercept the Web Share Target POST request when users forward content from WhatsApp/Browser to the App
  if (url.pathname === '/share' && event.request.method === 'POST') {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        const title = formData.get('title') || '';
        const text = formData.get('text') || '';
        const linkUrl = formData.get('url') || '';
        
        // PWA standard converts files into blob/file chunks in formData
        const files = formData.getAll('shared_files');
        
        let targetUrl = linkUrl || text; // Often, links from Android Sharesheet arrive in 'text'

        // Store into IndexedDB to securely pass from Service Worker to React App without mutating URL length bounds
        const db = await openDB();
        await storeSharedData(db, {
          title,
          text,
          url: targetUrl,
          files // store actual File objects for processing
        });

        return Response.redirect('/?action=shared', 303);
      } catch (err) {
        console.error('Service Worker share err:', err);
        return Response.redirect('/?error=share_failed', 303);
      }
    })());
    return;
  }

  // Pass-through
  event.respondWith(fetch(event.request)
    .catch(() => {
      // simple offline fallback if desired, skipping for prototype
      return new Response("Offline mode active.");
    })
  );
});

// IndexedDB Helper Methods
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('SmartBookmarksShared', 1);
    req.onupgradeneeded = (e) => {
      e.target.result.createObjectStore('shares', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function storeSharedData(db, data) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('shares', 'readwrite');
    const store = tx.objectStore('shares');
    data.id = 'latest_share'; 
    store.put(data);
    tx.oncomplete = resolve;
    tx.onerror = reject;
  });
}
