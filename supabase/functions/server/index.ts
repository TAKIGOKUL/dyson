import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface Bookmark {
  id: string;
  url: string;
  title: string;
  description?: string;
  source: 'linkedin' | 'instagram' | 'manual';
  categories: string[];
  tags: string[];
  aiAnalysis?: {
    summary?: string;
    suggestedCategories?: string[];
    suggestedTags?: string[];
    sentiment?: string;
    topics?: string[];
    position?: string;
    company?: string;
    deadline?: string;
  };
  metadata?: {
    author?: string;
    imageUrl?: string;
    postDate?: string;
    likes?: number;
    comments?: number;
  };
  createdAt: string;
  updatedAt: string;
}

interface Category {
  id: string;
  name: string;
  color: string;
  description?: string;
  createdAt: string;
}

// ============================================================================
// GEMINI AI INTEGRATION
// ============================================================================

// AbortController-based timeout wrapper
function withTimeout<T>(promise: Promise<T>, ms: number, label = 'operation'): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return promise.finally(() => clearTimeout(timer)).catch((e) => {
    if (e?.name === 'AbortError') throw new Error(`${label} timed out after ${ms}ms`);
    throw e;
  });
}

// Fast base64 encoder that avoids char-by-char string concatenation (which hangs on large images)
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 8192;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function analyzeWithGemini(bookmark: Bookmark): Promise<any> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const metaExtra = [
    bookmark.metadata?.author    ? `Author: ${bookmark.metadata.author}`       : '',
    bookmark.metadata?.postDate  ? `Posted: ${bookmark.metadata.postDate}`      : '',
    bookmark.metadata?.likes != null    ? `Likes: ${bookmark.metadata.likes}`   : '',
    bookmark.metadata?.comments != null ? `Comments: ${bookmark.metadata.comments}` : '',
  ].filter(Boolean).join('\n');

  const isInstagram = bookmark.url.includes('instagram.com');
  const contextNotes = isInstagram 
    ? 'NOTE: This is an Instagram post. Focus purely on extracting the core subject and caption from the description, ignoring boilerplate (e.g. "likes", "comments"). The "Company or Source Name" should be the Instagram username. The title should be the literal subject of the post, NOT "Instagram".'
    : 'Analyze this bookmarked content and extract job/opportunity details along with general categorization.';

  const textPrompt = `${contextNotes}
${metaExtra ? `\nAdditional metadata:\n${metaExtra}` : ''}

Title: ${bookmark.title}
Description: ${bookmark.description || 'N/A'}
URL: ${bookmark.url}
Source: ${bookmark.source}

${bookmark.metadata?.imageUrl ? 'An image is attached — use its visual content to improve the title and description where the text alone is insufficient.' : ''}

Please provide:
1. Position or Job Title (if job/opportunity, else leave empty)
2. Company or Source Name (if Instagram, the username. Otherwise company/source)
3. Deadline or Application Date (if mentioned, else leave empty)
4. A brief, apt summary (2-3 sentences) — capturing the strict essence of the post/caption
5. A sharp, accurate title for this content (NEVER just "Instagram")
6. Suggested categories — pick 1-3 ONLY from: "Event", "Internship", "Job", "Resources"
7. Sentiment: positive / neutral / negative / inspirational
8. Main topics

Return ONLY valid JSON:
{
  "position": "",
  "company": "",
  "deadline": "",
  "summary": "",
  "title": "",
  "suggestedCategories": [],
  "sentiment": "",
  "topics": []
}`;

  // ── Optional: attach og:image as multimodal part (with strict 5 s timeout) ──
  const parts: any[] = [{ text: textPrompt }];
  if (bookmark.metadata?.imageUrl) {
    try {
      const imgCtrl = new AbortController();
      const imgTimer = setTimeout(() => imgCtrl.abort(), 5000);
      const imgRes = await fetch(bookmark.metadata.imageUrl, { signal: imgCtrl.signal }).finally(() => clearTimeout(imgTimer));
      if (imgRes.ok) {
        const buf = await imgRes.arrayBuffer();
        // Skip huge images (> 2 MB) to avoid blowing the Gemini payload limit
        if (buf.byteLength < 2 * 1024 * 1024) {
          const base64 = arrayBufferToBase64(buf);
          const mime = (imgRes.headers.get('content-type') || 'image/jpeg').split(';')[0];
          parts.push({ inlineData: { mimeType: mime, data: base64 } });
        }
      }
    } catch (imgErr) {
      console.warn('og:image fetch skipped (timeout or error):', (imgErr as Error).message);
    }
  }

  // ── Call Gemini with a 25 s timeout ──
  try {
    const geminiCtrl = new AbortController();
    const geminiTimer = setTimeout(() => geminiCtrl.abort(), 25000);
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        signal: geminiCtrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 1024 }
        })
      }
    ).finally(() => clearTimeout(geminiTimer));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', errorText);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

    let jsonText = text.trim();
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
    }
    if (!jsonText.startsWith('{')) {
      const m = jsonText.match(/\{[\s\S]*\}/);
      jsonText = m ? m[0] : '{}';
    }
    jsonText = jsonText.replace(/[\n\r]/g, ' ').replace(/,\s*([\}\]])/g, '$1');

    try {
      return JSON.parse(jsonText);
    } catch {
      const extractStr = (key: string) => (text.match(new RegExp(`"${key}"\\s*:\\s*"([^"]*)"`)) || [])[1] || '';
      const extractArr = (key: string) => {
        const m = text.match(new RegExp(`"${key}"\\s*:\\s*\\[([^\\]]*)\\]`));
        return m ? m[1].split(',').map((s: string) => s.replace(/["\n\r]/g, '').trim()).filter(Boolean) : [];
      };
      return {
        position: extractStr('position'), company: extractStr('company'),
        deadline: extractStr('deadline'), summary: extractStr('summary'),
        title: extractStr('title'), suggestedCategories: extractArr('suggestedCategories'),
        sentiment: extractStr('sentiment'), topics: extractArr('topics'),
      };
    }
  } catch (error) {
    console.error('Gemini analysis error:', (error as Error).message);
    return { summary: '', suggestedCategories: ['Resources'], sentiment: 'neutral', topics: [] };
  }
}

// ============================================================================
// SOCIAL MEDIA EXTRACTION (SIMULATED)
// ============================================================================

async function extractLinkedInBookmarks(): Promise<Bookmark[]> {
  // In a real implementation, this would use LinkedIn API with OAuth
  // For demo purposes, we'll create sample data
  const sampleBookmarks: Bookmark[] = [
    {
      id: `linkedin-${Date.now()}-1`,
      url: 'https://www.linkedin.com/posts/example-1',
      title: 'The Future of AI in Software Development',
      description: 'Exploring how artificial intelligence is transforming the way we build software, from code generation to automated testing and deployment.',
      source: 'linkedin',
      categories: [],
      tags: [],
      metadata: {
        author: 'Tech Leader',
        imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995',
        postDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        likes: 342,
        comments: 28
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `linkedin-${Date.now()}-2`,
      url: 'https://www.linkedin.com/posts/example-2',
      title: '5 Essential Skills for Modern Product Managers',
      description: 'Product management has evolved significantly. Here are the key skills you need to succeed in 2026 and beyond.',
      source: 'linkedin',
      categories: [],
      tags: [],
      metadata: {
        author: 'PM Expert',
        imageUrl: 'https://images.unsplash.com/photo-1552664730-d307ca884978',
        postDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        likes: 189,
        comments: 15
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  return sampleBookmarks;
}

async function extractInstagramBookmarks(): Promise<Bookmark[]> {
  // In a real implementation, this would use Instagram API with OAuth
  // For demo purposes, we'll create sample data
  const sampleBookmarks: Bookmark[] = [
    {
      id: `instagram-${Date.now()}-1`,
      url: 'https://www.instagram.com/p/example-1',
      title: 'Minimalist Workspace Design Inspiration',
      description: 'Clean, organized workspace setup with natural lighting and plants. Perfect for productivity and creativity.',
      source: 'instagram',
      categories: [],
      tags: [],
      metadata: {
        author: '@design_studio',
        imageUrl: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b',
        postDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        likes: 1523,
        comments: 42
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `instagram-${Date.now()}-2`,
      url: 'https://www.instagram.com/p/example-2',
      title: 'Daily UI Challenge - Mobile Banking App',
      description: 'Day 47 of 100 days UI challenge. Modern banking app with focus on user experience and accessibility.',
      source: 'instagram',
      categories: [],
      tags: [],
      metadata: {
        author: '@ui_designer',
        imageUrl: 'https://images.unsplash.com/photo-1551650975-87deedd944c3',
        postDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        likes: 891,
        comments: 34
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  return sampleBookmarks;
}

// ============================================================================
// ROUTES - BOOKMARKS
// ============================================================================

// Get all bookmarks with optional filters
app.get("/server/bookmarks", async (c) => {
  try {
    const source = c.req.query('source');
    const category = c.req.query('category');
    const search = c.req.query('search');

    const bookmarks = await kv.getByPrefix<Bookmark>('bookmark:');
    let filteredBookmarks = bookmarks;

    // Filter by source
    if (source && source !== 'all') {
      filteredBookmarks = filteredBookmarks.filter(b => b.source === source);
    }

    // Filter by category
    if (category && category !== 'all') {
      filteredBookmarks = filteredBookmarks.filter(b => 
        b.categories.includes(category)
      );
    }

    // Search in title and description
    if (search) {
      const searchLower = search.toLowerCase();
      filteredBookmarks = filteredBookmarks.filter(b => 
        b.title.toLowerCase().includes(searchLower) ||
        (b.description?.toLowerCase() || '').includes(searchLower) ||
        b.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }

    // Sort: bookmarks with a deadline come first (nearest deadline first),
    // then the rest sorted by most recently created.
    filteredBookmarks.sort((a, b) => {
      const deadlineA = a.aiAnalysis?.deadline ? new Date(a.aiAnalysis.deadline).getTime() : Infinity;
      const deadlineB = b.aiAnalysis?.deadline ? new Date(b.aiAnalysis.deadline).getTime() : Infinity;
      if (deadlineA !== deadlineB) return deadlineA - deadlineB;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return c.json({ bookmarks: filteredBookmarks, count: filteredBookmarks.length });
  } catch (error) {
    console.error('Error fetching bookmarks:', error);
    return c.json({ error: 'Failed to fetch bookmarks', details: String(error) }, 500);
  }
});

// Get single bookmark by ID
app.get("/server/bookmarks/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const bookmark = await kv.get<Bookmark>(`bookmark:${id}`);

    if (!bookmark) {
      return c.json({ error: 'Bookmark not found' }, 404);
    }

    return c.json({ bookmark });
  } catch (error) {
    console.error('Error fetching bookmark:', error);
    return c.json({ error: 'Failed to fetch bookmark', details: String(error) }, 500);
  }
});

// Create new bookmark
app.post("/server/bookmarks", async (c) => {
  try {
    const body = await c.req.json();
    const { url, title, description, source = 'manual', categories = [], tags = [], aiAnalysis, metadata = {} } = body;

    if (!url || !title) {
      return c.json({ error: 'URL and title are required' }, 400);
    }

    const id = `${source}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const bookmark: Bookmark = {
      id,
      url,
      title,
      description,
      source,
      categories,
      tags,
      metadata,
      ...(aiAnalysis && { aiAnalysis }),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await kv.set(`bookmark:${id}`, bookmark);

    return c.json({ bookmark, message: 'Bookmark created successfully' }, 201);
  } catch (error) {
    console.error('Error creating bookmark:', error);
    return c.json({ error: 'Failed to create bookmark', details: String(error) }, 500);
  }
});

// Update bookmark
app.put("/server/bookmarks/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();

    const existingBookmark = await kv.get<Bookmark>(`bookmark:${id}`);
    if (!existingBookmark) {
      return c.json({ error: 'Bookmark not found' }, 404);
    }

    const updatedBookmark: Bookmark = {
      ...existingBookmark,
      ...body,
      id, // Ensure ID doesn't change
      updatedAt: new Date().toISOString()
    };

    await kv.set(`bookmark:${id}`, updatedBookmark);

    return c.json({ bookmark: updatedBookmark, message: 'Bookmark updated successfully' });
  } catch (error) {
    console.error('Error updating bookmark:', error);
    return c.json({ error: 'Failed to update bookmark', details: String(error) }, 500);
  }
});

// Delete bookmark
app.delete("/server/bookmarks/:id", async (c) => {
  try {
    const id = c.req.param('id');
    
    const existingBookmark = await kv.get<Bookmark>(`bookmark:${id}`);
    if (!existingBookmark) {
      return c.json({ error: 'Bookmark not found' }, 404);
    }

    await kv.del(`bookmark:${id}`);

    return c.json({ message: 'Bookmark deleted successfully' });
  } catch (error) {
    console.error('Error deleting bookmark:', error);
    return c.json({ error: 'Failed to delete bookmark', details: String(error) }, 500);
  }
});

// Analyze bookmark with AI
app.post("/server/bookmarks/:id/analyze", async (c) => {
  try {
    const id = c.req.param('id');
    
    const bookmark = await kv.get<Bookmark>(`bookmark:${id}`);
    if (!bookmark) {
      return c.json({ error: 'Bookmark not found' }, 404);
    }

    const analysis = await analyzeWithGemini(bookmark);

    const updatedBookmark: Bookmark = {
      ...bookmark,
      // Use AI-generated title (from image + metadata) if available, fall back to position or original
      title: analysis.title || analysis.position || bookmark.title,
      description: analysis.summary || bookmark.description,
      aiAnalysis: analysis,
      // Sync categories from AI suggestion when not already set
      categories: bookmark.categories.length > 0
        ? bookmark.categories
        : (analysis.suggestedCategories?.slice(0, 3) || []),
      tags: [],
      updatedAt: new Date().toISOString()
    };

    await kv.set(`bookmark:${id}`, updatedBookmark);

    return c.json({ 
      bookmark: updatedBookmark, 
      analysis,
      message: 'AI analysis completed successfully' 
    });
  } catch (error) {
    console.error('Error analyzing bookmark:', error);
    return c.json({ error: 'Failed to analyze bookmark', details: String(error) }, 500);
  }
});

// Analyze raw content with AI without saving
app.post("/server/analyze-raw", async (c) => {
  try {
    const body = await c.req.json();
    const dummyBookmark: Bookmark = {
      id: 'temp-' + Date.now(),
      url: body.url || '',
      title: body.title || '',
      description: body.description || '',
      source: 'manual',
      categories: [],
      tags: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const analysis = await analyzeWithGemini(dummyBookmark);
    return c.json({ analysis, message: 'Raw AI analysis completed successfully' });
  } catch (error) {
    console.error('Error analyzing raw content:', error);
    return c.json({ error: 'Failed to analyze raw content', details: String(error) }, 500);
  }
});

// Bulk analyze bookmarks
app.post("/server/bookmarks/bulk-analyze", async (c) => {
  try {
    const bookmarks = await kv.getByPrefix<Bookmark>('bookmark:');
    const results = [];

    for (const bookmark of bookmarks) {
      try {
        const analysis = await analyzeWithGemini(bookmark);
                const updatedBookmark: Bookmark = {
            ...bookmark,
            aiAnalysis: analysis,
            // Auto-apply suggested categories if no categories exist
            categories: bookmark.categories.length > 0 
              ? bookmark.categories 
              : analysis.suggestedCategories?.slice(0, 3) || [],
            // Tags removed
            tags: [],
            updatedAt: new Date().toISOString()
          };

        await kv.set(`bookmark:${bookmark.id}`, updatedBookmark);
        results.push({ id: bookmark.id, success: true });
      } catch (error) {
        console.error(`Error analyzing bookmark ${bookmark.id}:`, error);
        results.push({ id: bookmark.id, success: false, error: String(error) });
      }
    }

    return c.json({ 
      results, 
      total: bookmarks.length,
      successful: results.filter(r => r.success).length,
      message: 'Bulk analysis completed' 
    });
  } catch (error) {
    console.error('Error in bulk analysis:', error);
    return c.json({ error: 'Failed to perform bulk analysis', details: String(error) }, 500);
  }
});

// ============================================================================
// ROUTES - CATEGORIES
// ============================================================================

// Default category definitions
const DEFAULT_CATEGORIES: Omit<Category, 'createdAt'>[] = [
  { id: 'cat-default-1', name: 'Event',      color: '#3b82f6', description: 'Upcoming events and webinars' },
  { id: 'cat-default-2', name: 'Internship', color: '#10b981', description: 'Internship opportunities' },
  { id: 'cat-default-3', name: 'Job',        color: '#f59e0b', description: 'Full-time and part-time jobs' },
  { id: 'cat-default-4', name: 'Resources',  color: '#8b5cf6', description: 'Helpful tools and articles' },
];

// Get all categories — seed defaults if KV is empty
app.get("/server/categories", async (c) => {
  try {
    let categories = await kv.getByPrefix<Category>('category:');

    // Seed defaults if none exist yet
    if (categories.length === 0) {
      const now = new Date().toISOString();
      for (const def of DEFAULT_CATEGORIES) {
        const cat: Category = { ...def, createdAt: now };
        await kv.set(`category:${def.id}`, cat);
        categories.push(cat);
      }
    }

    // Sort alphabetically
    categories.sort((a, b) => a.name.localeCompare(b.name));

    return c.json({ categories, count: categories.length });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return c.json({ error: 'Failed to fetch categories', details: String(error) }, 500);
  }
});

// Create category
app.post("/server/categories", async (c) => {
  try {
    const body = await c.req.json();
    const { name, color, description } = body;

    if (!name) {
      return c.json({ error: 'Category name is required' }, 400);
    }

    const id = `cat-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const category: Category = {
      id,
      name,
      color: color || '#6366f1',
      description,
      createdAt: new Date().toISOString()
    };

    await kv.set(`category:${id}`, category);

    return c.json({ category, message: 'Category created successfully' }, 201);
  } catch (error) {
    console.error('Error creating category:', error);
    return c.json({ error: 'Failed to create category', details: String(error) }, 500);
  }
});

// Update category
app.put("/server/categories/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();

    const existingCategory = await kv.get<Category>(`category:${id}`);
    if (!existingCategory) {
      return c.json({ error: 'Category not found' }, 404);
    }

    const updatedCategory: Category = {
      ...existingCategory,
      ...body,
      id // Ensure ID doesn't change
    };

    await kv.set(`category:${id}`, updatedCategory);

    return c.json({ category: updatedCategory, message: 'Category updated successfully' });
  } catch (error) {
    console.error('Error updating category:', error);
    return c.json({ error: 'Failed to update category', details: String(error) }, 500);
  }
});

// Delete category
app.delete("/server/categories/:id", async (c) => {
  try {
    const id = c.req.param('id');
    
    const existingCategory = await kv.get<Category>(`category:${id}`);
    if (!existingCategory) {
      return c.json({ error: 'Category not found' }, 404);
    }

    await kv.del(`category:${id}`);

    return c.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    return c.json({ error: 'Failed to delete category', details: String(error) }, 500);
  }
});

// ============================================================================
// ROUTES - SOCIAL MEDIA EXTRACTION
// ============================================================================

// Extract LinkedIn bookmarks
app.post("/server/extract/linkedin", async (c) => {
  try {
    console.log('Starting LinkedIn bookmark extraction...');
    
    const newBookmarks = await extractLinkedInBookmarks();
    const savedBookmarks = [];

    for (const bookmark of newBookmarks) {
      // Check if bookmark already exists
      const existing = await kv.get<Bookmark>(`bookmark:${bookmark.id}`);
      if (!existing) {
        await kv.set(`bookmark:${bookmark.id}`, bookmark);
        savedBookmarks.push(bookmark);
      }
    }

    return c.json({ 
      message: 'LinkedIn extraction completed',
      extracted: newBookmarks.length,
      new: savedBookmarks.length,
      bookmarks: savedBookmarks
    });
  } catch (error) {
    console.error('Error extracting LinkedIn bookmarks:', error);
    return c.json({ error: 'Failed to extract LinkedIn bookmarks', details: String(error) }, 500);
  }
});

// Extract Instagram bookmarks
app.post("/server/extract/instagram", async (c) => {
  try {
    console.log('Starting Instagram bookmark extraction...');
    
    const newBookmarks = await extractInstagramBookmarks();
    const savedBookmarks = [];

    for (const bookmark of newBookmarks) {
      // Check if bookmark already exists
      const existing = await kv.get<Bookmark>(`bookmark:${bookmark.id}`);
      if (!existing) {
        await kv.set(`bookmark:${bookmark.id}`, bookmark);
        savedBookmarks.push(bookmark);
      }
    }

    return c.json({ 
      message: 'Instagram extraction completed',
      extracted: newBookmarks.length,
      new: savedBookmarks.length,
      bookmarks: savedBookmarks
    });
  } catch (error) {
    console.error('Error extracting Instagram bookmarks:', error);
    return c.json({ error: 'Failed to extract Instagram bookmarks', details: String(error) }, 500);
  }
});

// Extract from URL
// Strategy: save bookmark immediately with scraped metadata, then fire-and-forget AI analysis.
// This means the extension/client gets a fast response (~1-2 s) while AI runs in the background.
app.post("/server/extract/url", async (c) => {
  try {
    const { url } = await c.req.json();
    if (!url) return c.json({ error: 'URL is required' }, 400);

    let title = url;
    let description = '';
    let imageUrl: string | undefined = undefined;

    // ── Fetch the page HTML with a 10 s timeout ──
    try {
      const htmlCtrl = new AbortController();
      const htmlTimer = setTimeout(() => htmlCtrl.abort(), 10000);
      const response = await fetch(url, {
        signal: htmlCtrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
      }).finally(() => clearTimeout(htmlTimer));

      if (response.ok) {
        const html = await response.text();

        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
          || html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["'][^>]*>/i);
        title = titleMatch ? titleMatch[1].trim() : url;

        const descMatch =
          html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["'][^>]*>/i) ||
          html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:description["'][^>]*>/i) ||
          html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i) ||
          html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
        description = descMatch ? descMatch[1].trim() : '';

        const imgMatch =
          html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["'][^>]*>/i) ||
          html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:image["'][^>]*>/i);
        imageUrl = imgMatch ? imgMatch[1].trim() : undefined;
      } else {
        console.warn(`URL fetch returned ${response.status}, using URL slug as title`);
        const slug = url.split('/').filter(Boolean).pop() || url;
        title = slug.replace(/[-_]/g, ' ');
      }
    } catch (fetchErr) {
      console.warn('URL fetch failed/timed out:', (fetchErr as Error).message);
      const slug = url.split('/').filter(Boolean).pop() || url;
      title = slug.replace(/[-_]/g, ' ');
    }

    const id = `manual-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const bookmark: Bookmark = {
      id,
      url,
      title: title.substring(0, 200),
      description: description.substring(0, 2000),
      source: url.includes('instagram.com') ? 'instagram' : 'manual',
      categories: [],
      tags: [],
      metadata: imageUrl ? { imageUrl } : {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // ── Save immediately so the client gets a fast response ──
    await kv.set(`bookmark:${id}`, bookmark);

    // ── Fire-and-forget AI analysis (runs after response is sent) ──
    // Using EdgeRuntime.waitUntil keeps the task alive after the response.
    const analyzeTask = (async () => {
      try {
        const analysis = await analyzeWithGemini(bookmark);
        const updated: Bookmark = {
          ...bookmark,
          title: analysis.title || analysis.position || bookmark.title,
          description: analysis.summary || bookmark.description,
          aiAnalysis: analysis,
          categories: analysis.suggestedCategories?.slice(0, 3) || [],
          tags: [],
          updatedAt: new Date().toISOString(),
        };
        await kv.set(`bookmark:${id}`, updated);
        console.log(`Background analysis done for ${id}`);
      } catch (err) {
        console.error(`Background analysis failed for ${id}:`, err);
      }
    })();

    // Attach to the request context so Deno/CF keeps the promise alive
    try { (c.executionCtx as any)?.waitUntil?.(analyzeTask); } catch { /* not available in all runtimes */ }

    return c.json({ bookmark, message: 'Saved! AI analysis running in background.' }, 201);
  } catch (error) {
    console.error('Error in extract/url:', error);
    return c.json({ error: 'Failed to extract URL', details: String(error) }, 500);
  }
});

// Extract URL metadata + AI analysis synchronously for preview (does NOT save to DB)
app.post("/server/extract/preview", async (c) => {
  try {
    const { url } = await c.req.json();
    if (!url) return c.json({ error: 'URL is required' }, 400);

    let title = url;
    let description = '';
    let imageUrl: string | undefined = undefined;

    // ── Fetch HTML ──
    try {
      const htmlCtrl = new AbortController();
      const htmlTimer = setTimeout(() => htmlCtrl.abort(), 10000);
      const response = await fetch(url, {
        signal: htmlCtrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
      }).finally(() => clearTimeout(htmlTimer));

      if (response.ok) {
        const html = await response.text();
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i) || html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["'][^>]*>/i);
        title = titleMatch ? titleMatch[1].trim() : url;
        const descMatch = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["'][^>]*>/i) || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:description["'][^>]*>/i) || html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i) || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
        description = descMatch ? descMatch[1].trim() : '';
        const imgMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["'][^>]*>/i) || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:image["'][^>]*>/i);
        imageUrl = imgMatch ? imgMatch[1].trim() : undefined;
      } else {
        const slug = url.split('/').filter(Boolean).pop() || url;
        title = slug.replace(/[-_]/g, ' ');
      }
    } catch {
      const slug = url.split('/').filter(Boolean).pop() || url;
      title = slug.replace(/[-_]/g, ' ');
    }

    const bookmark: Bookmark = {
      id: `preview-${Date.now()}`,
      url,
      title: title.substring(0, 200),
      description: description.substring(0, 2000),
      source: url.includes('instagram.com') ? 'instagram' : 'manual',
      categories: [], tags: [],
      metadata: imageUrl ? { imageUrl } : {},
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };

    // ── Run AI Analysis synchronously ──
    const analysis = await analyzeWithGemini(bookmark);
    const updated: Bookmark = {
      ...bookmark,
      title: analysis.title || analysis.position || bookmark.title,
      description: analysis.summary || bookmark.description,
      aiAnalysis: analysis,
      categories: analysis.suggestedCategories?.slice(0, 3) || [],
    };

    return c.json({ bookmark: updated, message: 'Preview extracted' }, 200);
  } catch (error) {
    console.error('Error in extract/preview:', error);
    return c.json({ error: 'Failed to extract preview', details: String(error) }, 500);
  }
});

// Extract from all sources
app.post("/server/extract/all", async (c) => {
  try {
    console.log('Starting extraction from all sources...');
    
    const linkedinBookmarks = await extractLinkedInBookmarks();
    const instagramBookmarks = await extractInstagramBookmarks();
    const allNewBookmarks = [...linkedinBookmarks, ...instagramBookmarks];
    const savedBookmarks = [];

    for (const bookmark of allNewBookmarks) {
      const existing = await kv.get<Bookmark>(`bookmark:${bookmark.id}`);
      if (!existing) {
        await kv.set(`bookmark:${bookmark.id}`, bookmark);
        savedBookmarks.push(bookmark);
      }
    }

    return c.json({ 
      message: 'Extraction from all sources completed',
      extracted: allNewBookmarks.length,
      new: savedBookmarks.length,
      sources: {
        linkedin: linkedinBookmarks.length,
        instagram: instagramBookmarks.length
      },
      bookmarks: savedBookmarks
    });
  } catch (error) {
    console.error('Error extracting from all sources:', error);
    return c.json({ error: 'Failed to extract from all sources', details: String(error) }, 500);
  }
});

// ============================================================================
// ROUTES - STATISTICS
// ============================================================================

app.get("/server/stats", async (c) => {
  try {
    const bookmarks = await kv.getByPrefix<Bookmark>('bookmark:');
    const categories = await kv.getByPrefix<Category>('category:');

    const sourceStats = {
      linkedin: bookmarks.filter(b => b.source === 'linkedin').length,
      instagram: bookmarks.filter(b => b.source === 'instagram').length,
      manual: bookmarks.filter(b => b.source === 'manual').length
    };

    const analyzedCount = bookmarks.filter(b => b.aiAnalysis).length;

    // Get all unique tags
    const allTags = new Set<string>();
    bookmarks.forEach(b => b.tags.forEach(tag => allTags.add(tag)));

    return c.json({
      totalBookmarks: bookmarks.length,
      totalCategories: categories.length,
      totalTags: allTags.size,
      analyzedBookmarks: analyzedCount,
      sourceStats,
      analysisProgress: bookmarks.length > 0 
        ? Math.round((analyzedCount / bookmarks.length) * 100) 
        : 0
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return c.json({ error: 'Failed to fetch statistics', details: String(error) }, 500);
  }
});

// Health check endpoint
app.get("/server/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

Deno.serve(app.fetch);
