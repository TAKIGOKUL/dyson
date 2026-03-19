(async function() {
  function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.position = 'fixed';
    toast.style.bottom = '20px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%)';
    toast.style.padding = '15px 20px';
    toast.style.backgroundColor = isError ? '#ef4444' : '#8b5cf6';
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

  // Instagram uses an article or div grid for saved posts
  // A common approach is extracting all links that point to a post/reel
  const posts = document.querySelectorAll('article a[href^="/p/"], a[href^="/p/"], a[href^="/reel/"]');
  let scrapedCount = 0;

  const projectId = "ejesasvsxjzjyhaylamr";
  let publicAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44";
  const BASE_URL = `https://${projectId}.supabase.co/functions/v1/server`;

  if (posts.length === 0) {
    showToast('No Instagram posts found. Please navigate to a saved posts grid and ensure pages are loaded.', true);
    return;
  }

  // To avoid duplicates if same link is found twice (like image and overlay)
  const processedUrls = new Set();

  for (const post of posts) {
    const url = post.href;
    if (!url || processedUrls.has(url)) continue;
    processedUrls.add(url);

    const imgElement = post.querySelector('img');
    const descriptionText = imgElement && imgElement.alt ? imgElement.alt : '';
    // Instagram alt texts usually start with Image by... or May be an image of...
    const title = descriptionText.length > 50 ? descriptionText.substring(0, 47) + '...' : (descriptionText || 'Instagram Saved Post');
    const imageUrl = imgElement ? imgElement.src : '';

    const payload = {
      title,
      description: descriptionText,
      url,
      source: 'instagram',
      metadata: { imageUrl }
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

  showToast(`Successfully scraped and imported ${scrapedCount} Instagram bookmarks into Smart Bookmarks!`);
})();
