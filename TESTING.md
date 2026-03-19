# 🧪 Testing Guide

This guide helps you verify that all components of the Smart Bookmarks system are working correctly.

## ✅ System Health Check

### 1. Backend Health Check

Open your browser's developer console and run:

```javascript
fetch('https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/health', {
  headers: {
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44'
  }
})
.then(r => r.json())
.then(console.log);
```

**Expected Output:**
```json
{
  "status": "ok",
  "timestamp": "2026-03-19T..."
}
```

### 2. Statistics Endpoint

```javascript
fetch('https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/stats', {
  headers: {
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44'
  }
})
.then(r => r.json())
.then(console.log);
```

**Expected Output:**
```json
{
  "totalBookmarks": 0,
  "totalCategories": 0,
  "totalTags": 0,
  "analyzedBookmarks": 0,
  "sourceStats": {
    "linkedin": 0,
    "instagram": 0,
    "manual": 0
  },
  "analysisProgress": 0
}
```

## 🧪 Feature Testing Checklist

### Dashboard Features

- [ ] Dashboard loads without errors
- [ ] Stats cards display (4 cards: Bookmarks, Categories, Tags, AI Analyzed)
- [ ] Action buttons visible (Add Bookmark, Extract, Analyze All)
- [ ] Search bar functional
- [ ] Source filter dropdown works
- [ ] Category filter dropdown works

### Bookmark Creation

- [ ] Click "Add Bookmark" opens dialog
- [ ] Form accepts URL, title, description
- [ ] Validation works (URL and title required)
- [ ] New bookmark appears in grid after creation
- [ ] Bookmark card shows title and description

### Social Media Extraction

- [ ] "Extract from Social Media" button works
- [ ] Demo bookmarks are created (LinkedIn + Instagram)
- [ ] New bookmarks appear in grid
- [ ] Bookmarks have metadata (author, likes, images)
- [ ] Source badges display correctly (LinkedIn/Instagram icons)

### AI Analysis

#### Single Bookmark Analysis
- [ ] Sparkle icon appears on bookmarks without analysis
- [ ] Clicking sparkle triggers analysis
- [ ] Loading state shows during analysis
- [ ] Success toast appears
- [ ] AI summary displays in card
- [ ] Suggested categories and tags appear

#### Bulk Analysis
- [ ] "Analyze All with AI" button works
- [ ] Progress indication during bulk analysis
- [ ] All bookmarks get analyzed
- [ ] AI Analyzed stat updates
- [ ] Categories auto-applied if empty

### Category Management

- [ ] Navigate to Categories page
- [ ] "Add Category" opens dialog
- [ ] Form accepts name, color, description
- [ ] Color picker works
- [ ] Predefined colors selectable
- [ ] Category appears in list after creation
- [ ] Edit category works
- [ ] Delete category works (with confirmation)
- [ ] Categories appear in dashboard filter

### Search & Filtering

- [ ] Search finds bookmarks by title
- [ ] Search finds bookmarks by description
- [ ] Search finds bookmarks by tags
- [ ] Source filter shows correct bookmarks
- [ ] Category filter shows correct bookmarks
- [ ] Multiple filters work together
- [ ] Clear filters shows all bookmarks

### Bookmark Detail View

- [ ] Clicking bookmark title navigates to detail page
- [ ] Full bookmark information displays
- [ ] AI analysis section shows (if analyzed)
- [ ] Metadata displays (author, date, engagement)
- [ ] "Back to Dashboard" button works

### Settings Page

- [ ] Settings page loads
- [ ] System information displays
- [ ] Architecture overview shows
- [ ] Data schema documentation visible

## 🔍 API Testing

### Test Creating a Bookmark

```bash
curl -X POST https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/bookmarks \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/test",
    "title": "Test Bookmark",
    "description": "Testing the API"
  }'
```

### Test Getting All Bookmarks

```bash
curl https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/bookmarks \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44"
```

### Test Social Media Extraction

```bash
curl -X POST https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/extract/all \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44"
```

### Test Creating a Category

```bash
curl -X POST https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/categories \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVqZXNhc3ZzeGp6anloYXlsYW1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMzk0MzMsImV4cCI6MjA4MjYxNTQzM30.BurDuE8-B7_UAgA2CUdfDDiz7UeMRGoXHtdZLkEvC44" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Technology",
    "color": "#3b82f6",
    "description": "Tech-related bookmarks"
  }'
```

## 🐛 Common Issues & Solutions

### Issue: "Failed to fetch" Error

**Symptoms**: API calls fail with network errors

**Possible Causes**:
1. Server not running
2. CORS issues
3. Network connectivity

**Solutions**:
1. Check health endpoint
2. Verify browser console for CORS errors
3. Check internet connection

### Issue: Gemini API Errors

**Symptoms**: AI analysis fails with error messages

**Possible Causes**:
1. API key not configured
2. Rate limit exceeded
3. Invalid API key

**Solutions**:
1. Verify `GEMINI_API_KEY` is set
2. Wait 60 seconds (rate limit: 60 requests/minute)
3. Check API key at https://makersuite.google.com/app/apikey

### Issue: Bookmarks Not Persisting

**Symptoms**: Bookmarks disappear after page reload

**Possible Causes**:
1. KV store connection issues
2. Database write errors

**Solutions**:
1. Check server logs for errors
2. Verify Supabase connection
3. Test with simple bookmark creation

### Issue: Search Returns No Results

**Symptoms**: Search doesn't find existing bookmarks

**Possible Causes**:
1. Search string case sensitivity
2. Bookmarks missing title/description
3. Client-side filter bug

**Solutions**:
1. Try different search terms
2. Ensure bookmarks have content
3. Check browser console for errors

## 📊 Performance Testing

### Test Bulk Operations

1. Extract sample bookmarks (creates ~4 bookmarks)
2. Run bulk AI analysis
3. Measure time taken
4. Expected: ~10-15 seconds for 4 bookmarks

### Test Search Performance

1. Create 50+ bookmarks (extract multiple times)
2. Run bulk analysis
3. Test search with various queries
4. Expected: Instant results (<100ms)

### Test Filter Performance

1. Create bookmarks with multiple categories
2. Apply different filters
3. Expected: Instant filtering (<50ms)

## 🎯 Integration Testing

### End-to-End Workflow Test

1. **Setup**:
   - Clear all bookmarks and categories
   - Verify stats show zeros

2. **Create Categories**:
   - Add 3 categories (Technology, Design, Business)
   - Verify they appear in filter dropdown

3. **Extract Bookmarks**:
   - Click "Extract from Social Media"
   - Verify 4 sample bookmarks created
   - Check stats update

4. **Analyze with AI**:
   - Click "Analyze All with AI"
   - Wait for completion
   - Verify all bookmarks have AI analysis
   - Check categories auto-applied

5. **Search & Filter**:
   - Search for "AI" or "design"
   - Apply source filter
   - Apply category filter
   - Verify correct results

6. **Manual Bookmark**:
   - Add manual bookmark
   - Analyze with AI
   - Assign to category
   - Verify in filtered view

7. **Cleanup**:
   - Delete some bookmarks
   - Delete a category
   - Verify stats update correctly

## ✅ Pre-Production Checklist

Before deploying to production:

- [ ] All feature tests pass
- [ ] API tests return expected results
- [ ] No console errors in browser
- [ ] No server errors in logs
- [ ] Gemini API key valid and working
- [ ] Categories can be created and deleted
- [ ] Bookmarks persist after page reload
- [ ] Search and filters work correctly
- [ ] AI analysis completes successfully
- [ ] UI responsive on mobile devices
- [ ] Settings page displays correctly

## 🔬 Advanced Testing

### Load Testing

```bash
# Create 100 bookmarks (run multiple times)
for i in {1..25}; do
  curl -X POST https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/extract/all \
    -H "Authorization: Bearer <your-key>"
done
```

### Concurrent Requests

```bash
# Test concurrent bookmark creation
for i in {1..10}; do
  curl -X POST https://ejesasvsxjzjyhaylamr.supabase.co/functions/v1/make-server-5b5a13ea/bookmarks \
    -H "Authorization: Bearer <your-key>" \
    -H "Content-Type: application/json" \
    -d "{\"url\": \"https://example.com/$i\", \"title\": \"Test $i\"}" &
done
wait
```

## 📝 Test Reporting

### Create Test Report

1. Go through all checklist items
2. Document any failures
3. Note performance metrics
4. Record error messages
5. Include screenshots of issues

### Example Test Report Format

```
Test Date: 2026-03-19
Tester: [Your Name]
Environment: Development

PASSED (38/40):
- Dashboard loading ✓
- Bookmark creation ✓
- AI analysis ✓
[...]

FAILED (2/40):
- Issue 1: Search case-sensitive
- Issue 2: Category color not persisting

PERFORMANCE:
- Page load: 1.2s
- Search: 45ms
- AI analysis (bulk): 12.3s

NOTES:
- System stable
- No critical bugs
- Ready for demo
```

---

**Testing Tips**:
- Test in different browsers (Chrome, Firefox, Safari)
- Test on mobile devices
- Clear browser cache if issues occur
- Check browser console for detailed errors
- Monitor network tab for failed requests

Happy Testing! 🧪✨
