(function() {
  function scrapePage() {
    let title = document.title || '';
    if (!title) {
        const ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle) title = ogTitle.content;
    }

    let description = '';
    const descEl = document.querySelector('meta[name="description"]');
    const ogDescEl = document.querySelector('meta[property="og:description"]');
    if (descEl) description = descEl.content;
    else if (ogDescEl) description = ogDescEl.content;

    let imageUrl = '';
    const ogImageEl = document.querySelector('meta[property="og:image"]');
    if (ogImageEl) {
      imageUrl = ogImageEl.content;
    } else {
      // Find the first decent sized image as a fallback
      const img = document.querySelector('img[src]');
      if (img && img.src && !img.src.endsWith('.svg') && !img.src.includes('logo')) {
        imageUrl = img.src;
      }
    }
    
    // If description is empty or very short, extract page text for Gemini to do a better job
    if (description.length < 20) {
      let bodyText = '';
      const paragraphs = document.querySelectorAll('p');
      for(let i=0; i<paragraphs.length && bodyText.length < 800; i++) {
        const text = paragraphs[i].innerText.trim();
        if (text.length > 20) {
           bodyText += text + '\n';
        }
      }
      description = bodyText.substring(0, 500) + (bodyText.length > 500 ? '...' : '');
    }

    return {
      title: title.trim(),
      description: description.trim(),
      url: window.location.href,
      imageUrl: imageUrl
    };
  }

  return scrapePage();
})();
