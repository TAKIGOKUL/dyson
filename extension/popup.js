const projectId = "ejesasvsxjzjyhaylamr";
const publicAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44";
const BASE_URL = `https://${projectId}.supabase.co/functions/v1/server`;
const GEMINI_API_KEY = "AIzaSyDUWUIFwf5ZxJrQ3LyOgADtsC7aWdm-c0Y";

let scrapedData = null;
let aiData = null;

async function analyzeWithGemini(data) {
  const prompt = `Analyze this bookmarked content and extract job/opportunity details along with general categorization:

Title: ${data.title}
Description: ${data.description || 'N/A'}
URL: ${data.url}
Source: manual

Please provide:
1. Position or Job Title (extract the position name if it's a job or opportunity. Leave empty string if n/a)
2. Company or Source Name (extract the company or organization. Leave empty string if n/a)
3. Deadline or Application Date (if mentioned. Leave empty string if n/a)
4. A brief description of the position or general summary (2-3 sentences)
5. Suggested categories (Strictly select 1-3 categories ONLY from this list: "Event", "Internship", "Job", "Resources". Choose the best matches. Do not make up new categories.)
6. Sentiment (positive, neutral, negative, or inspirational)
7. Main topics discussed

Return strictly as JSON with exactly this structure:
{
  "position": "...",
  "company": "...",
  "deadline": "...",
  "summary": "...",
  "suggestedCategories": ["...", "..."],
  "sentiment": "...",
  "topics": ["...", "..."]
}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { 
          temperature: 0.1, 
          maxOutputTokens: 1024
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    
    let jsonText = text.trim();
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
    }
    if (!jsonText.startsWith('{')) {
       const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
       if (jsonMatch) {
         jsonText = jsonMatch[0];
       } else {
         jsonText = '{}';
       }
    }
    
    // Remove literal newlines to prevent 'Unterminated string' errors if the AI writes multiline descriptions
    jsonText = jsonText.replace(/[\n\r]/g, ' ');

    // Safely remove any trailing commas inside JSON objects or arrays
    jsonText = jsonText.replace(/,\s*([\}\]])/g, '$1');
    
    try {
      return JSON.parse(jsonText);
    } catch (parseErr) {
      console.warn('JSON parsing failed. Falling back to Regex extraction.', parseErr);
      // Invincible Regex fallback for partial/malformed AI outputs
      const extractStr = (key) => {
        const match = text.match(new RegExp(`"${key}"\\s*:\\s*"([^"]*)"`));
        return match ? match[1] : '';
      };
      const extractArr = (key) => {
        const match = text.match(new RegExp(`"${key}"\\s*:\\s*\\[([^\\]]*)\\]`));
        if (!match) return [];
        return match[1].split(',').map(s => s.replace(/["\n\r]/g, '').trim()).filter(Boolean);
      };
      return {
        position: extractStr("position"),
        company: extractStr("company"),
        deadline: extractStr("deadline"),
        summary: extractStr("summary"),
        suggestedCategories: extractArr("suggestedCategories"),
        sentiment: extractStr("sentiment"),
        topics: extractArr("topics")
      };
    }

  } catch (err) {
    throw err;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('brave://')) {
     document.getElementById('status').textContent = 'This page cannot be clipped.';
     return;
  }

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['scraper.js']
  }, async (results) => {
    if (results && results[0] && results[0].result) {
      scrapedData = results[0].result;
      
      document.getElementById('status').textContent = 'Generating AI metadata...';
      document.getElementById('contentForm').classList.remove('hidden');
      
      // Fallback
      document.getElementById('bmPosition').value = scrapedData.title;
      document.getElementById('bmDesc').value = scrapedData.description;
      
      if (scrapedData.imageUrl) {
        const img = document.getElementById('previewImage');
        img.src = scrapedData.imageUrl;
        img.style.display = 'block';
      }

      try {
        aiData = await analyzeWithGemini(scrapedData);
        
        document.getElementById('status').textContent = 'AI Generation complete! Review & Save.';
        document.getElementById('status').style.color = '#16a34a';

        if (aiData.position) document.getElementById('bmPosition').value = aiData.position;
        if (aiData.company) document.getElementById('bmCompany').value = aiData.company;
        if (aiData.deadline) document.getElementById('bmDeadline').value = aiData.deadline;
        if (aiData.summary) document.getElementById('bmDesc').value = aiData.summary;

        const catsContainer = document.getElementById('bmCats');
        catsContainer.innerHTML = '';
        
        if (aiData.suggestedCategories && aiData.suggestedCategories.length > 0) {
            aiData.suggestedCategories.forEach(c => {
              const el = document.createElement('span');
              el.className = 'cat-badge';
              el.textContent = c;
              catsContainer.appendChild(el);
            });
        } else {
           catsContainer.innerHTML = '<span style="color:#aaa; font-size:11px;">No categories found</span>';
        }
      } catch (err) {
        console.error(err);
        // Expose exact error to UI so the user can debug.
        document.getElementById('status').textContent = 'Error: ' + err.message;
        document.getElementById('status').style.color = '#dc2626';
        
        // Let user still save manually if AI fails
        document.getElementById('bmCats').innerHTML = '<span style="color:#aaa; font-size:11px;">AI failed, Manual save enabled</span>';
      }
    } else {
      document.getElementById('status').textContent = 'Failed to scrape this page.';
    }
  });
});

document.getElementById('saveBtn').addEventListener('click', async () => {
  if (!scrapedData) return;
  
  const position = document.getElementById('bmPosition').value;
  const company = document.getElementById('bmCompany').value;
  const deadline = document.getElementById('bmDeadline').value;
  const description = document.getElementById('bmDesc').value;
  const btn = document.getElementById('saveBtn');
  
  btn.disabled = true;
  btn.textContent = 'Saving directly...';
  
  let finalCats = [];
  if (aiData) {
     finalCats = (aiData.suggestedCategories || []).slice(0, 3);
  }

  const updatedAiAnalysis = {
     ...(aiData || {}),
     position,
     company,
     deadline,
     summary: description, 
     suggestedCategories: finalCats
  };

  const payload = {
    title: position || document.getElementById('bmPosition').value,
    description,
    url: scrapedData.url,
    source: 'manual',
    categories: finalCats,
    tags: [],
    metadata: { imageUrl: scrapedData.imageUrl },
    aiAnalysis: updatedAiAnalysis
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
    
    if (resp.ok) {
      const data = await resp.json();
      const newId = data.bookmark.id;
      await fetch(`${BASE_URL}/bookmarks/${newId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${publicAnonKey}`},
        body: JSON.stringify(payload)
      });

      document.getElementById('status').textContent = 'Bookmark safely stowed in Dashboard! 🎉';
      document.getElementById('status').style.color = '#16a34a';
      btn.textContent = 'Saved ✓';
    } else {
       btn.disabled = false;
       btn.textContent = 'Try Again';
       document.getElementById('status').textContent = 'Failed to save to database.';
    }
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Error saving';
    document.getElementById('status').textContent = 'Network error during save.';
  }
});
