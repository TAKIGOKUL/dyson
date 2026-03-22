// ============================================================
// Smart Bookmarks Extension — background.js (Service Worker)
// ============================================================

const API_BASE = 'https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/server';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44';

// ── Context menu setup ──────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'save-link',
    title: 'Save Link to Smart Bookmarks',
    contexts: ['link'],
  });
  chrome.contextMenus.create({
    id: 'save-page',
    title: 'Save Page to Smart Bookmarks',
    contexts: ['page', 'selection'],
  });
  chrome.contextMenus.create({
    id: 'save-image',
    title: 'Save Image to Smart Bookmarks',
    contexts: ['image'],
  });
});

// ── Shared API helper ───────────────────────────────────────
async function apiPost(endpoint, body) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function saveBookmark({ url, title, description, source = 'manual' }) {
  return apiPost('/bookmarks', { url, title, description, source, categories: [], tags: [] });
}

async function extractFromUrl(url) {
  return apiPost('/extract/url', { url });
}

// ── Context menu click handler ──────────────────────────────
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  let url, title, description;

  if (info.menuItemId === 'save-link') {
    url = info.linkUrl;
    title = info.selectionText || info.linkUrl;
    description = '';
  } else if (info.menuItemId === 'save-image') {
    url = info.srcUrl;
    title = `Image from: ${tab?.title || info.srcUrl}`;
    description = `Image saved from ${tab?.url}`;
  } else {
    url = tab?.url;
    title = tab?.title || url;
    description = info.selectionText || '';
  }

  try {
    // Try rich URL extraction first (scrapes og:image, description etc)
    await extractFromUrl(url);
    notify('Saved & analyzed!', `"${title}" added to Smart Bookmarks`);
  } catch {
    // Fallback to manual save
    try {
      await saveBookmark({ url, title, description });
      notify('Saved!', `"${title}" added to Smart Bookmarks`);
    } catch (e) {
      notify('Error', 'Could not save bookmark: ' + e.message);
    }
  }
});

// ── Messages from popup/content script ─────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'SAVE_BOOKMARK') {
    (async () => {
      try {
        const result = await saveBookmark(msg.payload);
        sendResponse({ success: true, bookmark: result.bookmark });
      } catch (e) {
        sendResponse({ success: false, error: e.message });
      }
    })();
    return true; // keep channel open for async
  }

  if (msg.type === 'EXTRACT_URL') {
    (async () => {
      try {
        const result = await extractFromUrl(msg.payload.url);
        sendResponse({ success: true, bookmark: result.bookmark });
      } catch (e) {
        sendResponse({ success: false, error: e.message });
      }
    })();
    return true;
  }

  if (msg.type === 'GET_BOOKMARKS') {
    (async () => {
      try {
        const params = new URLSearchParams();
        if (msg.payload?.search) params.set('search', msg.payload.search);
        const url = `${API_BASE}/bookmarks${params.toString() ? '?' + params.toString() : ''}`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${ANON_KEY}` },
        });
        const data = await res.json();
        sendResponse({ success: true, bookmarks: data.bookmarks || [] });
      } catch (e) {
        sendResponse({ success: false, error: e.message });
      }
    })();
    return true;
  }
});

function notify(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title,
    message,
  });
}
