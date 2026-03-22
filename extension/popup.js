// popup.js — Smart Bookmarks Extension Popup Logic

const DASHBOARD_URL = 'https://ejesasvsxjzjyhaylamr.supabase.co'; // update to deployed app URL

let currentMeta = { url: '', title: '', description: '', imageUrl: '' };
let selectedCategory = null;

// ── Utility ─────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

function showStatus(msg, type = 'success') {
  const el = $('statusMsg');
  el.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
  el.className = `status-msg show ${type}`;
  setTimeout(() => { el.className = 'status-msg'; }, 4000);
}
//mmc
function setLoading(btn, loading, label) {
  if (loading) {
    btn.disabled = true;
    btn.innerHTML = `<div class="spinner"></div> ${label}`;
  } else {
    btn.disabled = false;
  }
}

// ── Load page meta from content script ──────────────────────
async function loadPageMeta() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;

    $('previewUrl').textContent = tab.url || '';
    $('previewTitle').textContent = tab.title || 'Untitled';
    $('bm-title').value = tab.title || '';

    currentMeta.url = tab.url || '';
    currentMeta.title = tab.title || '';

    // Try getting richer og: meta from content script
    try {
      const meta = await chrome.tabs.sendMessage(tab.id, { type: 'GET_PAGE_META' });
      if (meta) {
        currentMeta = { ...currentMeta, ...meta };
        $('previewTitle').textContent = meta.title || tab.title;
        $('bm-title').value = meta.title || tab.title || '';
        $('bm-desc').value = meta.description || '';

        if (meta.imageUrl) {
          const img = $('previewImg');
          img.src = meta.imageUrl;
          img.classList.remove('hidden');
          img.onerror = () => img.classList.add('hidden');
        }
      }
    } catch {
      // Content script may not be injected on chrome:// pages — that's fine
    }
  } catch (e) {
    console.error('loadPageMeta error:', e);
  }
}

// ── Tab switching ────────────────────────────────────────────
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');

    const panelId = 'panel-' + tab.dataset.tab;
    const panel = document.getElementById(panelId);
    panel.classList.add('active');

    if (tab.dataset.tab === 'recent') {
      loadRecentBookmarks();
    }
  });
});

// ── Category chips ───────────────────────────────────────────
document.querySelectorAll('.cat-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const cat = chip.dataset.cat;
    if (selectedCategory === cat) {
      selectedCategory = null;
      chip.classList.remove('selected');
    } else {
      document.querySelectorAll('.cat-chip').forEach((c) => c.classList.remove('selected'));
      selectedCategory = cat;
      chip.classList.add('selected');
    }
  });
});

// ── Save bookmark (manual) ───────────────────────────────────
$('saveBtn').addEventListener('click', async () => {
  const btn = $('saveBtn');
  const title = $('bm-title').value.trim();
  const description = $('bm-desc').value.trim();

  if (!currentMeta.url) { showStatus('No URL detected', 'error'); return; }
  if (!title) { showStatus('Title is required', 'error'); return; }

  setLoading(btn, true, 'Saving…');
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'SAVE_BOOKMARK',
      payload: {
        url: currentMeta.url,
        title,
        description,
        source: 'manual',
        categories: selectedCategory ? [selectedCategory] : [],
        tags: [],
      },
    });

    if (response?.success) {
      showStatus('Saved successfully!');
      btn.innerHTML = '✅ Saved!';
      setTimeout(() => { btn.innerHTML = 'Save 💾'; btn.disabled = false; }, 2000);
    } else {
      showStatus(response?.error || 'Save failed', 'error');
      btn.innerHTML = 'Save 💾';
      btn.disabled = false;
    }
  } catch (e) {
    showStatus(e.message || 'Error saving', 'error');
    btn.innerHTML = 'Save 💾';
    btn.disabled = false;
  }
});

// ── Extract & Analyze ────────────────────────────────────────
// The server now saves instantly and runs AI in the background,
// so this gets a fast response (~1-2 s) regardless of AI speed.
$('extractBtn').addEventListener('click', async () => {
  const btn = $('extractBtn');
  if (!currentMeta.url) { showStatus('No URL detected', 'error'); return; }

  setLoading(btn, true, 'Saving…');
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'EXTRACT_URL',
      payload: { url: currentMeta.url },
    });

    if (response?.success) {
      const bm = response.bookmark;
      // Pre-fill whatever the scraper got (AI will update the DB in background)
      if (bm?.title) $('bm-title').value = bm.title;
      if (bm?.description) $('bm-desc').value = bm.description;

      showStatus('Saved! ✨ AI is analyzing in the background — check the dashboard in a moment.');
      btn.innerHTML = '✅ Saved!';
      setTimeout(() => { btn.innerHTML = '🔍 Extract & Analyze'; btn.disabled = false; }, 3000);
    } else {
      showStatus(response?.error || 'Extraction failed', 'error');
      btn.innerHTML = '🔍 Extract & Analyze';
      btn.disabled = false;
    }
  } catch (e) {
    showStatus(e.message || 'Error extracting', 'error');
    btn.innerHTML = '🔍 Extract & Analyze';
    btn.disabled = false;
  }
});

// ── Recent bookmarks ─────────────────────────────────────────
async function loadRecentBookmarks(search = '') {
  const list = $('bookmarksList');
  list.innerHTML = '<div class="loading-state"><div class="loading-spinner"></div></div>';

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_BOOKMARKS',
      payload: { search },
    });

    if (!response?.success) throw new Error(response?.error);

    const bookmarks = response.bookmarks || [];
    if (bookmarks.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="emoji">◝(ᵔᵕᵔ)◜</div>
          <p>${search ? 'No bookmarks match your search.' : 'No bookmarks yet.<br>Save your first page above!'}</p>
        </div>`;
      return;
    }

    list.innerHTML = '';
    bookmarks.slice(0, 30).forEach((bm) => {
      const card = document.createElement('div');
      card.className = 'bm-card';

      const title = bm.aiAnalysis?.position || bm.title || 'Untitled';
      const company = bm.aiAnalysis?.company || '';
      const cats = (bm.categories?.length ? bm.categories : bm.aiAnalysis?.suggestedCategories || []).slice(0, 2);
      const deadline = bm.aiAnalysis?.deadline;
      const domain = (() => {
        try { return new URL(bm.url).hostname.replace('www.', ''); } catch { return ''; }
      })();

      const catTags = cats.map((c) => `<span class="bm-cat-tag">${c}</span>`).join('');
      const deadlineBadge = deadline ? `<span class="deadline-badge">⏰ ${deadline}</span>` : '';

      card.innerHTML = `
        <div class="bm-card-title">${escHtml(title)}</div>
        <div class="bm-card-meta">
          <span class="bm-card-url">${escHtml(domain || bm.url)}</span>
          ${company ? `<span>· ${escHtml(company)}</span>` : ''}
          ${catTags}
          ${deadlineBadge}
        </div>`;

      card.title = bm.url;
      card.addEventListener('click', () => chrome.tabs.create({ url: bm.url }));
      list.appendChild(card);
    });
  } catch (e) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="emoji">◝(•ᴗ•)◜</div>
        <p>Could not load bookmarks.<br><small>${escHtml(e.message)}</small></p>
      </div>`;
  }
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Search debounce ───────────────────────────────────────────
let searchTimer;
$('searchInput').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadRecentBookmarks(e.target.value), 350);
});

// ── Navigation buttons ────────────────────────────────────────
function openDashboard() {
  chrome.tabs.create({ url: 'https://ejesasvsxjzjyhaylamr.supabase.co' });
}
$('openDashboard').addEventListener('click', openDashboard);
$('footerDash').addEventListener('click', (e) => { e.preventDefault(); openDashboard(); });
$('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());

// ── Init ─────────────────────────────────────────────────────
loadPageMeta();
