# ⚡ Quick Reference Card

One-page reference for Smart Bookmarks. Print or bookmark this page!

## 🎯 Essential Commands

### Start Using the App
```
1. Open the application
2. Click "Extract from Social Media" → Get sample bookmarks
3. Click "Analyze All with AI" → Categorize automatically
4. Try search and filters
```

## 🔌 API Quick Reference

**Base URL**: `https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea`

### Bookmarks
```bash
# List all
GET /bookmarks

# Get one
GET /bookmarks/:id

# Create
POST /bookmarks
{"url": "...", "title": "...", "description": "..."}

# Update
PUT /bookmarks/:id
{"title": "Updated Title"}

# Delete
DELETE /bookmarks/:id

# AI analyze one
POST /bookmarks/:id/analyze

# AI analyze all
POST /bookmarks/bulk-analyze
```

### Categories
```bash
# List all
GET /categories

# Create
POST /categories
{"name": "Tech", "color": "#3b82f6", "description": "..."}

# Update
PUT /categories/:id

# Delete
DELETE /categories/:id
```

### Extraction
```bash
# LinkedIn
POST /extract/linkedin

# Instagram
POST /extract/instagram

# All sources
POST /extract/all
```

### System
```bash
# Statistics
GET /stats

# Health check
GET /health
```

## 🎨 UI Navigation

```
┌─────────────────────────────────────────┐
│  Smart Bookmarks    [Categories] [Settings] │
├─────────────────────────────────────────┤
│  Dashboard (/)                          │
│  • View all bookmarks                   │
│  • Search and filter                    │
│  • Add/delete bookmarks                 │
│  • Trigger AI analysis                  │
├─────────────────────────────────────────┤
│  Bookmark Detail (/bookmark/:id)        │
│  • Full bookmark information            │
│  • Complete AI analysis                 │
│  • Metadata and engagement              │
├─────────────────────────────────────────┤
│  Categories (/categories)               │
│  • Create/edit/delete categories        │
│  • Color picker                         │
│  • Category descriptions                │
├─────────────────────────────────────────┤
│  Settings (/settings)                   │
│  • System information                   │
│  • Architecture overview                │
│  • Integration status                   │
└─────────────────────────────────────────┘
```

## 🔑 Keyboard Shortcuts (Future Enhancement)

| Key | Action |
|-----|--------|
| `/` | Focus search |
| `N` | New bookmark |
| `C` | New category |
| `?` | Help |

## 📊 Data Models

### Bookmark
```typescript
{
  id: string
  url: string
  title: string
  description?: string
  source: 'linkedin' | 'instagram' | 'manual'
  categories: string[]
  tags: string[]
  aiAnalysis?: {
    summary: string
    suggestedCategories: string[]
    suggestedTags: string[]
    sentiment: string
    topics: string[]
  }
  metadata?: {
    author?: string
    imageUrl?: string
    postDate?: string
    likes?: number
    comments?: number
  }
  createdAt: string
  updatedAt: string
}
```

### Category
```typescript
{
  id: string
  name: string
  color: string  // Hex color
  description?: string
  createdAt: string
}
```

## 🤖 AI Analysis

**Trigger**: Click sparkle icon (✨) or "Analyze All with AI"

**Returns**:
- Summary (2-3 sentences)
- Categories (3-5 suggestions)
- Tags (5-10 keywords)
- Sentiment (positive/neutral/negative/inspirational)
- Topics (main themes)

**Processing Time**: 3-5 seconds per bookmark

**Rate Limit**: 60 requests/minute (Gemini free tier)

## 🎯 Common Workflows

### Workflow 1: Import & Organize
```
Extract → Analyze All → Review → Adjust Categories → Search
```

### Workflow 2: Manual Curation
```
Add Bookmark → Analyze → Apply Categories → Tag
```

### Workflow 3: Research
```
Search → Filter by Category → View Details → Open Links
```

## 🐛 Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| No bookmarks | Click "Extract from Social Media" |
| AI fails | Wait 60 seconds (rate limit) |
| Search no results | Check spelling, try broader terms |
| Page blank | Check browser console for errors |
| Can't delete | Refresh page and try again |

## 📁 Important Files

| File | Purpose |
|------|---------|
| `/src/app/App.tsx` | Root component |
| `/src/app/routes.ts` | Route config |
| `/src/app/lib/api.ts` | API client |
| `/src/app/components/Dashboard.tsx` | Main UI |
| `/supabase/functions/server/index.tsx` | Backend |

## 🎨 Customization Quick Hits

### Change Primary Color
```css
/* /src/styles/theme.css */
:root {
  --primary: 217 91% 60%;  /* Change to your color */
}
```

### Add Category Color
```typescript
/* /src/app/components/Categories.tsx */
const predefinedColors = [
  '#6366f1',  // Existing
  '#yourColor' // Add yours
];
```

### Modify AI Prompt
```typescript
/* /supabase/functions/server/index.tsx */
const prompt = `Your custom prompt here...`;
```

## 📚 Documentation Links

| Doc | Purpose | Time |
|-----|---------|------|
| [README.md](README.md) | Overview | 15 min |
| [QUICKSTART.md](QUICKSTART.md) | Tutorial | 5 min |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Technical | 30 min |
| [TESTING.md](TESTING.md) | Testing | 20 min |
| [CONFIGURATION.md](CONFIGURATION.md) | Settings | 20 min |
| [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) | Summary | 10 min |

## 🔐 Security Notes

⚠️ **Current**: Prototype mode (public access)  
✅ **Production**: Enable Supabase Auth + RLS

## 📊 Stats Card Meanings

| Stat | What It Means |
|------|---------------|
| Total Bookmarks | All saved bookmarks |
| Categories | Number of category definitions |
| Tags | Unique tags across all bookmarks |
| AI Analyzed | % of bookmarks with AI analysis |

## 🎯 Feature Checklist

- ✅ Add bookmarks manually
- ✅ Extract from social media (demo)
- ✅ AI analysis (single & bulk)
- ✅ Search bookmarks
- ✅ Filter by source
- ✅ Filter by category
- ✅ Create categories
- ✅ Color-code categories
- ✅ View bookmark details
- ✅ Delete bookmarks
- ✅ View statistics

## 💡 Pro Tips

1. **AI First**: Always run AI analysis before manual categorization
2. **Bulk Ops**: Use "Analyze All" for efficiency
3. **Color Code**: Use consistent colors for category types
4. **Tag Smart**: Let AI generate tags, add custom ones
5. **Regular Extract**: Extract weekly to avoid backlog

## 🚨 Rate Limits

| Service | Limit |
|---------|-------|
| Gemini API | 60 requests/minute |
| Supabase Edge Functions | 500K/month (free) |
| KV Store | 10GB storage (free) |

## 🔧 Environment Variables

✅ All pre-configured:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

## 📞 Get Help

1. Check [DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md)
2. Read [README.md § Troubleshooting](README.md#troubleshooting)
3. Review browser console
4. Check server logs

## 🎓 Next Steps

**New User?** → [QUICKSTART.md](QUICKSTART.md)  
**Developer?** → [ARCHITECTURE.md](ARCHITECTURE.md)  
**Need Details?** → [README.md](README.md)

---

## ⚡ One-Liner Commands

```bash
# Health check
curl https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/health

# Get stats
curl https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/stats \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Extract all
curl -X POST https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/extract/all \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Bulk analyze
curl -X POST https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/bookmarks/bulk-analyze \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

**Print this page and keep it handy! 📄**

*Smart Bookmarks - Quick Reference v1.0*
