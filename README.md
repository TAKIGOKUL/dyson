# 🔖 Smart Bookmarks - AI-Powered Serverless Bookmark Manager

A zero-cost, serverless automated bookmarking pipeline that extracts saved posts from LinkedIn and Instagram, categorizes them using Google Gemini AI, and provides a powerful React.js frontend for managing your digital knowledge base.

![Architecture](https://img.shields.io/badge/Architecture-Serverless-blue)
![Frontend](https://img.shields.io/badge/Frontend-React%2018-61dafb)
![Backend](https://img.shields.io/badge/Backend-Supabase-3ecf8e)
![AI](https://img.shields.io/badge/AI-Gemini%20Pro-4285f4)

## 📖 Documentation

**New to the project?** Start here:
- 🚀 **[QUICKSTART.md](QUICKSTART.md)** - Get started in 5 minutes
- 📚 **[DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md)** - Complete documentation guide
- ⚡ **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - One-page reference card

**Deep dive:**
- 🏗️ **[ARCHITECTURE.md](ARCHITECTURE.md)** - Technical architecture and design
- 🧪 **[TESTING.md](TESTING.md)** - Testing procedures and validation
- ⚙️ **[CONFIGURATION.md](CONFIGURATION.md)** - Configuration and customization
- 📊 **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** - Complete project overview

---

## ✨ Features

### 🤖 AI-Powered Intelligence
- **Automatic Categorization** - Gemini AI suggests relevant categories based on content
- **Smart Tagging** - Extracts keywords and generates searchable tags
- **Content Summarization** - Creates concise summaries of bookmarked content
- **Sentiment Analysis** - Determines the emotional tone of content
- **Topic Extraction** - Identifies main themes and subjects

### 📱 Social Media Integration
- **LinkedIn Extraction** - Import saved LinkedIn posts
- **Instagram Extraction** - Import saved Instagram posts
- **Manual Entry** - Add bookmarks from any source

### 🎨 Powerful UI
- **Responsive Dashboard** - Beautiful card-based layout
- **Advanced Search** - Full-text search across all bookmark fields
- **Smart Filters** - Filter by source, category, or custom criteria
- **Category Management** - Create and organize with color-coded categories
- **Real-time Stats** - Track bookmarks, categories, tags, and AI analysis progress

## 🏗️ Technical Stack

**Frontend:**
- React 18 with TypeScript
- React Router for navigation
- Tailwind CSS for styling
- Radix UI components
- Sonner for toast notifications

**Backend:**
- Supabase Edge Functions (Deno runtime)
- Hono.js web framework
- Supabase KV Store (database)

**AI Service:**
- Google Gemini Pro API

## 🚀 Quick Start

### Prerequisites

✅ All environment variables are already configured:
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `GEMINI_API_KEY` - Google Gemini API key

### Using the Application

1. **Add Your First Bookmark**
   - Click "Add Bookmark" button
   - Enter URL, title, and optional description
   - Click "Add Bookmark"

2. **Extract from Social Media**
   - Click "Extract from Social Media"
   - Currently in **demo mode** - generates sample bookmarks
   - For production: See [Social Media Setup](#social-media-setup)

3. **Analyze with AI**
   - Click "Analyze All with AI" for bulk analysis
   - Or click sparkle icon on individual bookmarks
   - Gemini AI will generate summaries, categories, and tags

4. **Organize with Categories**
   - Navigate to "Categories" page
   - Create custom categories with colors
   - Assign bookmarks to categories

5. **Search and Filter**
   - Use search bar for full-text search
   - Filter by source (LinkedIn, Instagram, Manual)
   - Filter by category

## 📊 Database Schema

### Bookmarks Collection
```typescript
{
  id: string;                    // Unique identifier
  url: string;                   // Bookmark URL
  title: string;                 // Content title
  description?: string;          // Content description
  source: 'linkedin' | 'instagram' | 'manual';
  categories: string[];          // Applied categories
  tags: string[];               // Applied tags
  aiAnalysis: {                 // Gemini AI analysis results
    summary: string;
    suggestedCategories: string[];
    suggestedTags: string[];
    sentiment: string;
    topics: string[];
  };
  metadata: {                   // Source-specific metadata
    author?: string;
    imageUrl?: string;
    postDate?: string;
    likes?: number;
    comments?: number;
  };
  createdAt: string;
  updatedAt: string;
}
```

### Categories Collection
```typescript
{
  id: string;
  name: string;
  color: string;              // Hex color code
  description?: string;
  createdAt: string;
}
```

## 🔌 API Endpoints

All endpoints are prefixed with: `/make-server-5b5a13ea`

### Bookmarks
- `GET /bookmarks` - List bookmarks (supports filters: source, category, search)
- `GET /bookmarks/:id` - Get single bookmark
- `POST /bookmarks` - Create bookmark
- `PUT /bookmarks/:id` - Update bookmark
- `DELETE /bookmarks/:id` - Delete bookmark
- `POST /bookmarks/:id/analyze` - Analyze with AI
- `POST /bookmarks/bulk-analyze` - Analyze all bookmarks

### Categories
- `GET /categories` - List all categories
- `POST /categories` - Create category
- `PUT /categories/:id` - Update category
- `DELETE /categories/:id` - Delete category

### Extraction
- `POST /extract/linkedin` - Extract LinkedIn bookmarks
- `POST /extract/instagram` - Extract Instagram bookmarks
- `POST /extract/all` - Extract from all sources

### Statistics
- `GET /stats` - Get system statistics

## 🤖 AI Analysis Details

### What Gemini AI Provides

1. **Summary** - Concise 2-3 sentence overview
2. **Categories** - 3-5 relevant category suggestions
3. **Tags** - 5-10 specific keywords for searchability
4. **Sentiment** - Emotional tone (positive, neutral, negative, inspirational)
5. **Topics** - Main themes and subjects discussed

### Analysis Workflow

```
User triggers analysis
        ↓
Send bookmark data to Gemini API
        ↓
Gemini analyzes content
        ↓
Returns structured JSON response
        ↓
Auto-apply categories and tags (if empty)
        ↓
Store in database
        ↓
Display in UI
```

### Example Analysis Output

```json
{
  "summary": "Article discusses the impact of AI on software development, focusing on code generation and automated testing tools.",
  "suggestedCategories": ["Technology", "AI", "Software Development"],
  "suggestedTags": ["artificial-intelligence", "code-generation", "automation", "testing", "development-tools"],
  "sentiment": "positive",
  "topics": ["AI Development", "Software Engineering", "Automation Tools"]
}
```

## 🌐 Social Media Setup

### Current Status: Demo Mode

The application currently uses **simulated data** for LinkedIn and Instagram extraction. Each extraction generates realistic sample bookmarks for demonstration.

### Production Setup

#### LinkedIn Integration

**Requirements:**
1. LinkedIn Developer Account
2. Registered LinkedIn App
3. OAuth 2.0 implementation

**Steps:**
1. Register app at https://www.linkedin.com/developers/
2. Request "Sign In with LinkedIn" product
3. Implement OAuth flow in `/supabase/functions/server/index.tsx`
4. Replace mock data in `extractLinkedInBookmarks()` function

**Note:** LinkedIn does not publicly expose a saved posts API. Consider:
- Browser extension for data extraction
- Manual export from LinkedIn
- Third-party automation tools (IFTTT, Zapier)

#### Instagram Integration

**Requirements:**
1. Facebook Developer Account
2. Instagram Basic Display API or Graph API
3. OAuth 2.0 implementation

**Steps:**
1. Create app at https://developers.facebook.com/
2. Add Instagram Basic Display product
3. Implement OAuth flow in server
4. Replace mock data in `extractInstagramBookmarks()` function

**Note:** Instagram Basic Display does not expose saved posts. Consider:
- Instagram Graph API (requires Business account)
- Browser extension
- Manual export

### Alternative Solutions

- **Browser Extensions** - Build Chrome/Firefox extension
- **Zapier/IFTTT** - Automate bookmark capture
- **Manual Import** - Add CSV/JSON import feature
- **Email Integration** - Forward content via email

## 🎯 Usage Examples

### Example 1: Add Manual Bookmark

```typescript
// Frontend code
const bookmark = {
  url: 'https://example.com/article',
  title: 'Great Article About AI',
  description: 'Insightful piece on the future of AI'
};

const result = await bookmarksAPI.create(bookmark);
```

### Example 2: Analyze Bookmark with AI

```typescript
// Analyze single bookmark
const result = await bookmarksAPI.analyze(bookmarkId);

// Bulk analyze all bookmarks
const bulkResult = await bookmarksAPI.bulkAnalyze();
```

### Example 3: Search and Filter

```typescript
// Search bookmarks
const results = await bookmarksAPI.getAll({
  search: 'machine learning',
  source: 'linkedin',
  category: 'Technology'
});
```

### Example 4: Create Category

```typescript
const category = {
  name: 'Design',
  color: '#ec4899',
  description: 'UI/UX design resources'
};

const result = await categoriesAPI.create(category);
```

## 🔒 Security & Privacy

### Current Security Model

- **Anonymous Access** - Using Supabase anonymous key
- **No User Authentication** - Single-user prototype
- **Server-Side API Keys** - Gemini key secure on server

### Production Recommendations

1. **Add Authentication**
   ```typescript
   // Implement Supabase Auth
   import { createClient } from '@supabase/supabase-js';
   
   const { data, error } = await supabase.auth.signInWithPassword({
     email: 'user@example.com',
     password: 'secure-password'
   });
   ```

2. **Implement Row Level Security (RLS)**
3. **Add Rate Limiting**
4. **Input Validation & Sanitization**
5. **HTTPS Enforcement**

## 📈 Performance & Scaling

### Current Limits (Free Tier)

- **Supabase Edge Functions** - 500K invocations/month
- **Gemini API** - 60 requests/minute
- **KV Store** - Limited storage space

### Optimization Tips

1. **Caching** - Cache frequently accessed data
2. **Pagination** - Implement for large bookmark lists
3. **Batch Operations** - Group AI analysis requests
4. **Lazy Loading** - Load images on demand
5. **Debounce Search** - Reduce API calls on search

## 🛠️ Development

### Project Structure

```
/src/app/
  ├── components/
  │   ├── Dashboard.tsx           # Main bookmark dashboard
  │   ├── BookmarkDetail.tsx      # Detailed bookmark view
  │   ├── Categories.tsx          # Category management
  │   ├── Settings.tsx            # System configuration
  │   └── ui/                     # Reusable UI components
  ├── lib/
  │   └── api.ts                  # API client functions
  ├── App.tsx                     # Root component
  └── routes.ts                   # Router configuration

/supabase/functions/server/
  ├── index.tsx                   # Main server implementation
  └── kv_store.tsx                # Database utilities (protected)
```

### Key Files

- **`/src/app/lib/api.ts`** - Frontend API client with TypeScript types
- **`/supabase/functions/server/index.tsx`** - Backend server with all routes
- **`/src/app/components/Dashboard.tsx`** - Main UI component
- **`/ARCHITECTURE.md`** - Detailed architecture documentation

## 🧪 Testing

### Manual Testing

1. **Add Bookmark** - Create a few test bookmarks
2. **Extract Data** - Click "Extract from Social Media"
3. **AI Analysis** - Run "Analyze All with AI"
4. **Search** - Test search with different keywords
5. **Filters** - Apply source and category filters
6. **Categories** - Create and manage categories

### API Testing

```bash
# Get bookmarks
curl https://<project-id>.supabase.co/functions/v1/make-server-5b5a13ea/bookmarks \
  -H "Authorization: Bearer <anon-key>"

# Extract from all sources
curl -X POST https://<project-id>.supabase.co/functions/v1/make-server-5b5a13ea/extract/all \
  -H "Authorization: Bearer <anon-key>"
```

## 🎨 Customization

### Theming

The application uses Tailwind CSS. Customize colors in `/src/styles/theme.css`:

```css
:root {
  --primary: 262.1 83.3% 57.8%;
  --secondary: 220 14.3% 95.9%;
  /* Add your custom colors */
}
```

### Adding New Sources

1. Create extraction function in `/supabase/functions/server/index.tsx`
2. Add new source type to `Bookmark` interface
3. Update UI filters in `Dashboard.tsx`

## 📚 Resources

- [Complete Architecture Guide](/ARCHITECTURE.md)
- [Supabase Documentation](https://supabase.com/docs)
- [Gemini AI Documentation](https://ai.google.dev/docs)
- [React Router Documentation](https://reactrouter.com/)

## 🐛 Troubleshooting

### Gemini API Errors
- **Issue**: API returns 429 (rate limit)
- **Solution**: Wait 1 minute or upgrade Gemini API tier

### No Bookmarks Appearing
- **Issue**: Extraction returns empty results
- **Solution**: Currently in demo mode - click "Extract from Social Media" to generate samples

### Search Not Working
- **Issue**: Search returns no results
- **Solution**: Ensure bookmarks have titles/descriptions and try different keywords

## 🚀 Future Enhancements

- [ ] User authentication and multi-user support
- [ ] Browser extension for one-click bookmarking
- [ ] Scheduled automatic extraction
- [ ] Export to CSV/JSON/HTML
- [ ] Advanced analytics dashboard
- [ ] Collections/folders for organizing bookmarks
- [ ] Sharing and collaboration features
- [ ] Mobile app (React Native)
- [ ] More social media sources (Twitter, Reddit, Pinterest)
- [ ] AI chat interface to query bookmarks

## 📄 License

This project is provided as-is for educational and prototyping purposes.

## 🙏 Acknowledgments

Built with:
- [React](https://react.dev/)
- [Supabase](https://supabase.com/)
- [Google Gemini](https://ai.google.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Hono.js](https://hono.dev/)

---

**Made with ❤️ using Figma Make**

*Happy Bookmarking! 🔖*