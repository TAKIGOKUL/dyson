// content.js — injected into every page
// Reads page metadata (og:title, og:description, og:image) and listens for keyboard shortcut

(function () {
  // Prevent double-injection
  if (window.__smartBmLoaded) return;
  window.__smartBmLoaded = true;

  function getPageMeta() {
    const getMeta = (attr, value) => {
      const el = document.querySelector(`meta[${attr}="${value}"]`);
      return el?.getAttribute('content') || '';
    };

    const title =
      getMeta('property', 'og:title') ||
      getMeta('name', 'twitter:title') ||
      document.title ||
      '';

    const description =
      getMeta('property', 'og:description') ||
      getMeta('name', 'twitter:description') ||
      getMeta('name', 'description') ||
      '';

    const imageUrl =
      getMeta('property', 'og:image') ||
      getMeta('name', 'twitter:image') ||
      '';

    const author =
      getMeta('name', 'author') ||
      getMeta('property', 'article:author') ||
      '';

    const publishedDate =
      getMeta('property', 'article:published_time') ||
      getMeta('name', 'date') ||
      '';

    return {
      url: window.location.href,
      title,
      description,
      imageUrl,
      author,
      publishedDate,
    };
  }

  // Listen for meta request from popup
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'GET_PAGE_META') {
      sendResponse(getPageMeta());
    }
  });

  // ── Keyboard shortcut: Alt+B to quick-save current page ──
  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'KeyB') {
      const meta = getPageMeta();
      chrome.runtime.sendMessage(
        { type: 'EXTRACT_URL', payload: { url: meta.url } },
        (res) => {
          if (res?.success) {
            showToast('✅ Saved to Smart Bookmarks!');
          } else {
            showToast('❌ Could not save: ' + (res?.error || 'Unknown error'));
          }
        }
      );
    }
  });

  function showToast(msg) {
    const existing = document.getElementById('__smart-bm-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = '__smart-bm-toast';
    toast.textContent = msg;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      background: 'linear-gradient(135deg, #312e81, #4c1d95)',
      color: 'white',
      padding: '12px 20px',
      borderRadius: '12px',
      fontSize: '14px',
      fontFamily: 'system-ui, sans-serif',
      fontWeight: '600',
      boxShadow: '0 8px 32px rgba(79,70,229,0.4)',
      zIndex: '2147483647',
      opacity: '0',
      transform: 'translateY(8px)',
      transition: 'all 0.25s ease',
      maxWidth: '320px',
      pointerEvents: 'none',
    });
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
})();
