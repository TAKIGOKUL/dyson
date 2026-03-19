(async function() {
  function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.position = 'fixed';
    toast.style.top = '20px';
    toast.style.right = '20px';
    toast.style.padding = '15px 20px';
    toast.style.backgroundColor = isError ? '#ef4444' : '#10b981';
    toast.style.color = '#fff';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    toast.style.zIndex = '999999';
    toast.style.fontFamily = 'system-ui, sans-serif';
    toast.style.fontSize = '14px';
    toast.style.fontWeight = '600';
    toast.style.transition = 'opacity 0.3s ease-in-out';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // LinkedIn saved posts container classes (these can update, adjust as needed)
  const posts = document.querySelectorAll('.reusable-search__result-container, .feed-shared-update-v2');
  let scrapedCount = 0;
  
  const projectId = "ejesasvsxjzjyhaylamr";
  let publicAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44";
  const BASE_URL = `https://${projectId}.supabase.co/functions/v1/server`;

  if (posts.length === 0) {
    showToast('No LinkedIn posts found. Please ensure you are on the saved items page and posts are fully loaded.', true);
    return;
  }

  for (const post of posts) {
    // Attempt to extract title, description, link
    const titleEl = post.querySelector('.entity-result__title-text, .update-components-actor__name');
    const descEl = post.querySelector('.entity-result__primary-subtitle, .feed-shared-update-v2__description, .update-components-text');
    const linkEl = post.querySelector('.app-aware-link');
    
    // Fallbacks
    const title = titleEl ? titleEl.innerText.trim() : 'LinkedIn Saved Post';
    const description = descEl ? descEl.innerText.trim() : '';
    const url = linkEl ? linkEl.href : window.location.href;
    const author = titleEl ? titleEl.innerText.trim() : 'Unknown';

    if (!url) continue;

    const payload = {
      title,
      description,
      url,
      source: 'linkedin',
      metadata: { author }
    };

    try {
      const resp = await fetch(`${BASE_URL}/bookmarks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify(payload)
      });
      if(resp.ok) {
        scrapedCount++;
      } else {
        console.error('API Error', await resp.text());
      }
    } catch (e) {
      console.error('Failed to save bookmark', e);
    }
  }

  showToast(`Successfully scraped and imported ${scrapedCount} LinkedIn bookmarks into Smart Bookmarks!`);
})();
