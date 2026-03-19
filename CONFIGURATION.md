# ⚙️ Configuration Guide

Complete configuration reference for the Smart Bookmarks system.

## 📋 Table of Contents

1. [Environment Variables](#environment-variables)
2. [API Configuration](#api-configuration)
3. [Frontend Configuration](#frontend-configuration)
4. [Backend Configuration](#backend-configuration)
5. [AI Configuration](#ai-configuration)
6. [Customization Options](#customization-options)

## 🔐 Environment Variables

### Current Configuration

Your system is pre-configured with these environment variables:

```bash
# Supabase Configuration
SUPABASE_URL=https://ejesasvsxjzjyhaylamr.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=[configured-securely]
SUPABASE_DB_URL=[configured-securely]

# AI Configuration
GEMINI_API_KEY=[configured-securely]
```

### Variable Descriptions

| Variable | Purpose | Location | Required |
|----------|---------|----------|----------|
| `SUPABASE_URL` | Supabase project URL | Backend & Frontend | Yes |
| `SUPABASE_ANON_KEY` | Public anonymous key | Backend & Frontend | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin access key | Backend only | Yes |
| `GEMINI_API_KEY` | Google AI API key | Backend only | Yes |

## 🌐 API Configuration

### Base URL

```typescript
const BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-5b5a13ea`;
```

**Current Value**: `https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea`

### Endpoints

All API endpoints are defined in `/src/app/lib/api.ts`:

```typescript
// Bookmarks
GET    /bookmarks              // List all bookmarks
GET    /bookmarks/:id          // Get single bookmark
POST   /bookmarks              // Create bookmark
PUT    /bookmarks/:id          // Update bookmark
DELETE /bookmarks/:id          // Delete bookmark
POST   /bookmarks/:id/analyze  // AI analyze single
POST   /bookmarks/bulk-analyze // AI analyze all

// Categories
GET    /categories             // List all categories
POST   /categories             // Create category
PUT    /categories/:id         // Update category
DELETE /categories/:id         // Delete category

// Extraction
POST   /extract/linkedin       // Extract LinkedIn bookmarks
POST   /extract/instagram      // Extract Instagram bookmarks
POST   /extract/all            // Extract from all sources

// System
GET    /stats                  // Get statistics
GET    /health                 // Health check
```

### Request Headers

All API requests include:

```typescript
{
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${publicAnonKey}`
}
```

## 🎨 Frontend Configuration

### Router Configuration

File: `/src/app/routes.ts`

```typescript
export const router = createBrowserRouter([
  { path: "/", Component: Dashboard },
  { path: "/bookmark/:id", Component: BookmarkDetail },
  { path: "/categories", Component: Categories },
  { path: "/settings", Component: Settings },
  { path: "*", Component: NotFound }
]);
```

### Component Structure

```
/src/app/
├── components/
│   ├── Dashboard.tsx           # Main bookmark view
│   ├── BookmarkDetail.tsx      # Single bookmark detail
│   ├── Categories.tsx          # Category management
│   ├── Settings.tsx            # System settings
│   └── ui/                     # Shadcn/ui components
├── lib/
│   └── api.ts                  # API client
├── App.tsx                     # Root component
└── routes.ts                   # Route definitions
```

### Styling Configuration

**Tailwind CSS v4** is used for styling.

Theme file: `/src/styles/theme.css`

```css
:root {
  --primary: 262.1 83.3% 57.8%;      /* Primary brand color */
  --secondary: 220 14.3% 95.9%;      /* Secondary color */
  --accent: 220 14.3% 95.9%;         /* Accent color */
  /* ... more color variables */
}
```

## 🔧 Backend Configuration

### Server File

File: `/supabase/functions/server/index.tsx`

### CORS Configuration

```typescript
app.use("/*", cors({
  origin: "*",
  allowHeaders: ["Content-Type", "Authorization"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  exposeHeaders: ["Content-Length"],
  maxAge: 600,
}));
```

### Logging

```typescript
app.use('*', logger(console.log));
```

All requests are logged to console for debugging.

### Error Handling

```typescript
try {
  // Operation
} catch (error) {
  console.error('Detailed error context:', error);
  return c.json({ 
    error: 'User-friendly message', 
    details: String(error) 
  }, 500);
}
```

## 🤖 AI Configuration

### Gemini API Settings

**Model**: `gemini-pro`

**Endpoint**: 
```
https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent
```

### Generation Parameters

```typescript
generationConfig: {
  temperature: 0.7,        // Creativity level (0.0 - 1.0)
  maxOutputTokens: 1024,   // Maximum response length
}
```

### Analysis Prompt

Located in `/supabase/functions/server/index.tsx`:

```typescript
const prompt = `Analyze this bookmarked content and provide categorization:

Title: ${bookmark.title}
Description: ${bookmark.description || 'N/A'}
URL: ${bookmark.url}
Source: ${bookmark.source}

Please provide:
1. A brief summary (2-3 sentences)
2. Suggested categories (3-5 relevant categories)
3. Suggested tags (5-10 specific keywords)
4. Sentiment (positive, neutral, negative, or inspirational)
5. Main topics discussed

Return as JSON with this structure:
{
  "summary": "...",
  "suggestedCategories": ["...", "..."],
  "suggestedTags": ["...", "..."],
  "sentiment": "...",
  "topics": ["...", "..."]
}`;
```

### Customizing AI Analysis

To modify what AI analyzes, edit the prompt in the `analyzeWithGemini` function:

1. Add more fields to analyze
2. Change response format
3. Adjust number of suggestions
4. Modify language/tone

Example - Add reading time:

```typescript
Please provide:
1. A brief summary (2-3 sentences)
2. Suggested categories (3-5 relevant categories)
3. Suggested tags (5-10 specific keywords)
4. Sentiment (positive, neutral, negative, or inspirational)
5. Main topics discussed
6. Estimated reading time in minutes  // NEW
```

## 🗄️ Database Configuration

### KV Store Schema

The system uses Supabase KV Store with these key patterns:

```typescript
// Bookmarks
bookmark:{id}  // Individual bookmark
bookmark:*     // All bookmarks (prefix query)

// Categories
category:{id}  // Individual category
category:*     // All categories (prefix query)
```

### Data Types

```typescript
interface Bookmark {
  id: string;
  url: string;
  title: string;
  description?: string;
  source: 'linkedin' | 'instagram' | 'manual';
  categories: string[];
  tags: string[];
  aiAnalysis?: AIAnalysis;
  metadata?: Metadata;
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
```

## 🎨 Customization Options

### 1. Change Primary Color

File: `/src/styles/theme.css`

```css
:root {
  --primary: 262.1 83.3% 57.8%;  /* Change these HSL values */
}
```

Color conversion:
- Blue: `217 91% 60%`
- Green: `142 76% 36%`
- Red: `0 84% 60%`
- Purple: `262 83% 58%` (current)

### 2. Modify Bookmark Card Layout

File: `/src/app/components/Dashboard.tsx`

Find the bookmark mapping section:

```typescript
{bookmarks.map((bookmark) => (
  <Card key={bookmark.id}>
    {/* Customize card structure here */}
  </Card>
))}
```

### 3. Add New Bookmark Sources

1. Add source type to interface in `/src/app/lib/api.ts`:

```typescript
source: 'linkedin' | 'instagram' | 'manual' | 'twitter';  // Add 'twitter'
```

2. Create extraction function in `/supabase/functions/server/index.tsx`:

```typescript
async function extractTwitterBookmarks(): Promise<Bookmark[]> {
  // Implementation
}

app.post("/make-server-5b5a13ea/extract/twitter", async (c) => {
  // Route handler
});
```

3. Update UI in Dashboard to show new source

### 4. Customize AI Analysis Fields

File: `/supabase/functions/server/index.tsx`

Add new analysis fields:

```typescript
interface AIAnalysis {
  summary?: string;
  suggestedCategories?: string[];
  suggestedTags?: string[];
  sentiment?: string;
  topics?: string[];
  readingTime?: number;        // NEW
  difficulty?: string;          // NEW
  keyTakeaways?: string[];     // NEW
}
```

Update Gemini prompt to request these fields.

### 5. Change Category Colors

File: `/src/app/components/Categories.tsx`

Modify predefined colors:

```typescript
const predefinedColors = [
  '#6366f1', '#8b5cf6', '#ec4899',  // Current colors
  '#yourColor1', '#yourColor2',     // Add your colors
];
```

### 6. Modify Search Behavior

File: `/supabase/functions/server/index.tsx`

Find search implementation:

```typescript
if (search) {
  const searchLower = search.toLowerCase();
  filteredBookmarks = filteredBookmarks.filter(b => 
    b.title.toLowerCase().includes(searchLower) ||
    (b.description?.toLowerCase() || '').includes(searchLower) ||
    b.tags.some(tag => tag.toLowerCase().includes(searchLower))
    // Add more fields to search
  );
}
```

### 7. Add Pagination

Current: All bookmarks load at once

To add pagination:

1. Update backend route:
```typescript
app.get("/make-server-5b5a13ea/bookmarks", async (c) => {
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  // Implement pagination logic
});
```

2. Update frontend API call:
```typescript
getAll: async (page = 1, limit = 20, filters?) => {
  // Add page and limit params
}
```

## 🔒 Security Configuration

### Current Security Level: Prototype

- Public API access (anonymous key)
- No user authentication
- Server-side API keys (Gemini)

### Production Security Checklist

- [ ] Implement Supabase Auth
- [ ] Add Row Level Security (RLS) policies
- [ ] Rate limiting on endpoints
- [ ] Input validation and sanitization
- [ ] HTTPS enforcement
- [ ] Environment variable protection
- [ ] API key rotation schedule
- [ ] CORS restrictions (change from `*`)

### Enable Authentication (Optional)

1. In `/supabase/functions/server/index.tsx`:

```typescript
async function requireAuth(c: Context) {
  const token = c.req.header('Authorization')?.split(' ')[1];
  const { data: { user } } = await supabase.auth.getUser(token);
  
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  
  return user;
}

// Protect routes
app.get("/make-server-5b5a13ea/bookmarks", async (c) => {
  const user = await requireAuth(c);
  if (!user) return;
  // Rest of handler
});
```

2. In frontend, add login flow

## 📊 Performance Configuration

### Current Settings

- No caching
- No request batching
- No pagination
- Real-time AI analysis

### Optimization Options

1. **Enable Response Caching**:
```typescript
// Cache frequently accessed data
const cache = new Map();
cache.set('stats', await calculateStats());
```

2. **Batch AI Requests**:
```typescript
// Process in batches of 5
for (let i = 0; i < bookmarks.length; i += 5) {
  const batch = bookmarks.slice(i, i + 5);
  await Promise.all(batch.map(analyzeWithGemini));
}
```

3. **Debounce Search**:
```typescript
// In Dashboard.tsx
const debouncedSearch = useMemo(
  () => debounce((query) => setSearchQuery(query), 300),
  []
);
```

## 🔔 Notification Configuration

Current: Using Sonner toast notifications

File: `/src/app/App.tsx`

```typescript
import { Toaster } from './components/ui/sonner';

<Toaster />  // Default position: bottom-right
```

Customize:

```typescript
<Toaster 
  position="top-center"
  expand={true}
  richColors
/>
```

## 📱 Responsive Configuration

Current breakpoints (Tailwind CSS):

```
sm: 640px   // Small devices
md: 768px   // Tablets
lg: 1024px  // Laptops
xl: 1280px  // Desktops
```

Usage in components:

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  {/* Responsive grid */}
</div>
```

## 🔄 Auto-Extraction Configuration

Currently: Manual extraction only

To add scheduled auto-extraction:

1. Create Supabase scheduled function (cron job)
2. Configure schedule (e.g., daily at 2 AM)
3. Trigger extraction endpoint

Example cron configuration:
```sql
select cron.schedule(
  'extract-bookmarks',
  '0 2 * * *',  -- Daily at 2 AM
  $$
  select net.http_post(
    url:='https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/extract/all',
    headers:='{"Authorization": "Bearer <key>"}'::jsonb
  );
  $$
);
```

## 📝 Logging Configuration

Current: Console logging enabled

Customize logging level:

```typescript
// Detailed logging
const DEBUG = true;

if (DEBUG) {
  console.log('Detailed debug info', data);
}

// Error logging
console.error('Error context:', error);
```

Production: Consider using logging service (Logtail, Sentry)

---

## 🎯 Quick Reference

### Change This → Do This

| What to Change | File | Section |
|----------------|------|---------|
| Primary color | `/src/styles/theme.css` | `:root { --primary }` |
| AI prompt | `/supabase/functions/server/index.tsx` | `analyzeWithGemini` function |
| API endpoints | `/src/app/lib/api.ts` | Export functions |
| Routes | `/src/app/routes.ts` | `createBrowserRouter` |
| UI components | `/src/app/components/` | Component files |
| CORS policy | `/supabase/functions/server/index.tsx` | `cors()` config |

---

**Configuration Tips**:
- Always test after making changes
- Keep environment variables secure
- Document custom configurations
- Version control your changes

For more details, see:
- [README.md](/README.md) - General documentation
- [ARCHITECTURE.md](/ARCHITECTURE.md) - Technical architecture
- [TESTING.md](/TESTING.md) - Testing procedures
