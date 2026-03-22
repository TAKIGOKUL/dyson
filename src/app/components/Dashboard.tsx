import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { 
  Bookmark as BookmarkIcon, 
  Search, 
  Filter, 
  Plus, 
  Sparkles, 
  Download,
  Linkedin,
  Instagram,
  TrendingUp,
  Tag,
  FolderOpen,
  Trash2,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { toast } from 'sonner';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Checkbox } from './ui/checkbox';
import { bookmarksAPI, categoriesAPI, extractionAPI, statsAPI, type Bookmark, type Category, type Stats } from '../lib/api';

export function Dashboard() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [bookmarkToDelete, setBookmarkToDelete] = useState<string | null>(null);
  const [attemptedAnalyses] = useState<Set<string>>(new Set());
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());
  const [extractUrl, setExtractUrl] = useState('');
  const [extractingUrl, setExtractingUrl] = useState(false);
  const [extractingPreview, setExtractingPreview] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = useState(false);
  const [openDescId, setOpenDescId] = useState<string | null>(null);
  const [expandedDescId, setExpandedDescId] = useState<string | null>(null); // full detail modal
  const [mobileExpandedIds, setMobileExpandedIds] = useState<Set<string>>(new Set()); // mobile card expand

  // New bookmark form state
  const [newBookmark, setNewBookmark] = useState({
    url: '',
    title: '',
    description: '',
  });

  const [isShareReminderOpen, setIsShareReminderOpen] = useState(false);
  const [reminderDate, setReminderDate] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'shared') {
      const req = indexedDB.open('SmartBookmarksShared', 1);
      req.onsuccess = (e: any) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('shares')) return;
        const tx = db.transaction('shares', 'readonly');
        const store = tx.objectStore('shares');
        const getReq = store.get('latest_share');
        getReq.onsuccess = async () => {
          if (getReq.result) {
            const data = getReq.result;
            const hasFiles = data.files && data.files.length > 0;
            
            let finalUrl = data.url || '';
            let finalTitle = data.title || 'Shared via Application';
            let finalDesc = data.text || '';

            // Many mobile share intents dump mixed captions+URLs directly into data.url or data.text
            const fullTextContext = [finalUrl, finalTitle, finalDesc].join(' ');
            const urlRegex = /(https?:\/\/[^\s"'<>\n]+)/;
            const match = fullTextContext.match(urlRegex);
            
            if (match) {
              const extractedUrl = match[0];
              finalUrl = extractedUrl;
              finalDesc = `${data.title || ''}\n${data.text || ''}`.replace(extractedUrl, '').trim();
              finalTitle = 'Shared via Application';
            }
            
            if (hasFiles) {
              const file = data.files[0];
              // First set basic details and open modal
              setNewBookmark({ 
                url: finalUrl, 
                title: finalTitle, 
                description: finalDesc + `\n[Processing attached file: ${file.name}...]` 
              });
              setIsShareReminderOpen(true);
              
              try {
                toast.info('Analyzing shared media locally...');
                const reader = new FileReader();
                reader.readAsDataURL(file);
                await new Promise((resolve, reject) => {
                  reader.onload = resolve;
                  reader.onerror = reject;
                });
                
                const base64Data = (reader.result as string).split(',')[1];
                const mimeType = file.type || 'image/jpeg';
                
                const parts = [
                  { text: 'Analyze this shared file. Extract any relevant details such as title, description, or URL. Output ONLY JSON strictly as { "title": "...", "description": "...", "url": "..." }' },
                  { inlineData: { mimeType, data: base64Data } }
                ];

                // Reference the env variable instead of exposing the raw key
                const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
                if (!apiKey) {
                   toast.error('Local AI processing failed: Gemini API key is not configured in .env');
                   return;
                }
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ contents: [{ parts }]})
                });
                
                if (!response.ok) throw new Error('Local AI processing failed');
                
                const resJson = await response.json();
                let text = resJson.candidates?.[0]?.content?.parts?.[0]?.text || '';
                
                let extractedTitle = finalTitle;
                let extractedDesc = finalDesc;
                
                try {
                  let jsonText = text.trim();
                  if (jsonText.startsWith('```')) {
                    jsonText = jsonText.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim();
                  }
                  if (!jsonText.startsWith('{')) {
                     const match = jsonText.match(/\{[\s\S]*\}/);
                     if (match) jsonText = match[0];
                  }
                  const payload = JSON.parse(jsonText);
                  if (payload.title) extractedTitle = payload.title;
                  if (payload.description) extractedDesc += '\n' + payload.description;
                  if (payload.url && !finalUrl) finalUrl = payload.url;
                } catch(e) {
                  extractedDesc += '\nAI Extracted:\n' + text;
                }

                setNewBookmark({
                  url: finalUrl,
                  title: extractedTitle,
                  description: extractedDesc
                });
                toast.success('Media processed locally via AI!');

              } catch(e) {
                console.error('Local Gemini error:', e);
                toast.error('Failed to process file directly. Added as manual entry.');
                setNewBookmark({ 
                  url: finalUrl, 
                  title: finalTitle, 
                  description: finalDesc + `\n[Attached file: ${file.name}]` 
                });
              }
              
            } else {
              setNewBookmark({
                url: finalUrl,
                title: finalTitle,
                description: finalDesc
              });
              setIsShareReminderOpen(true);
            }
            
            window.history.replaceState({}, document.title, '/');
          }
        };
      };
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [sourceFilter, categoryFilter, searchQuery]);

  useEffect(() => {
    const unanalyzed = bookmarks.filter(b => !b.aiAnalysis && !attemptedAnalyses.has(b.id));
    if (unanalyzed.length > 0) {
      unanalyzed.forEach(b => attemptedAnalyses.add(b.id));
      setAnalyzingIds(prev => {
        const next = new Set(prev);
        unanalyzed.forEach(b => next.add(b.id));
        return next;
      });
      
      const processUnanalyzed = async () => {
        let anySuccess = false;
        for (const item of unanalyzed) {
          try {
            await bookmarksAPI.analyze(item.id);
            anySuccess = true;
          } catch (error) {
            console.error('Auto-analysis failed for:', item.id, error);
          } finally {
            setAnalyzingIds(prev => {
              const next = new Set(prev);
              next.delete(item.id);
              return next;
            });
          }
        }
        if (anySuccess) {
          loadData();
        }
      };
      processUnanalyzed();
    }
  }, [bookmarks, attemptedAnalyses]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [bookmarksData, statsData] = await Promise.all([
        bookmarksAPI.getAll({ 
          source: sourceFilter !== 'all' ? sourceFilter : undefined,
          category: categoryFilter !== 'all' ? categoryFilter : undefined,
          search: searchQuery || undefined
        }),
        statsAPI.get(),
      ]);

      setBookmarks(bookmarksData.bookmarks || []);
      setStats(statsData);
      // Load real categories from the API (server seeds defaults if KV is empty)
      try {
        const categoriesData = await categoriesAPI.getAll();
        setCategories(categoriesData.categories || []);
      } catch {
        // Fall back to defaults if categories endpoint fails
        setCategories([
          { id: '1', name: 'Event',      color: '#3b82f6', description: 'Upcoming events and webinars', createdAt: new Date().toISOString() },
          { id: '2', name: 'Internship', color: '#10b981', description: 'Internship opportunities',     createdAt: new Date().toISOString() },
          { id: '3', name: 'Job',        color: '#f59e0b', description: 'Full-time and part-time jobs',  createdAt: new Date().toISOString() },
          { id: '4', name: 'Resources',  color: '#8b5cf6', description: 'Helpful tools and articles',   createdAt: new Date().toISOString() }
        ]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleExtractFromUrl = async () => {
    if (!extractUrl) return;
    try {
      setExtractingUrl(true);
      toast.info('Scraping and analyzing URL...');
      await extractionAPI.fromUrl(extractUrl);
      toast.success('Extracted and analyzed successfully!');
      setExtractUrl('');
      await loadData();
    } catch (error) {
      toast.error('Failed to extract URL');
    } finally {
      setExtractingUrl(false);
    }
  };

  const handleAddBookmark = async () => {
    try {
      if (!newBookmark.url || !newBookmark.title) {
        toast.error('URL and title are required');
        return;
      }

      await bookmarksAPI.create(newBookmark);
      
      toast.success('Bookmark added successfully!');
      setIsAddDialogOpen(false);
      setNewBookmark({ url: '', title: '', description: '' });
      await loadData();
    } catch (error) {
      console.error('Error adding bookmark:', error);
      toast.error('Failed to add bookmark');
    }
  };

  const handleDeleteBookmark = (id: string) => {
    setBookmarkToDelete(id);
  };

  const handleDeleteBookmarkConfirm = async (id: string) => {
    try {
      await bookmarksAPI.delete(id);
      toast.success('Bookmark deleted successfully!');
      setBookmarkToDelete(null);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      await loadData();
    } catch (error) {
      console.error('Error deleting bookmark:', error);
      toast.error('Failed to delete bookmark');
      setBookmarkToDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    try {
      const ids = Array.from(selectedIds);
      await Promise.all(ids.map(id => bookmarksAPI.delete(id)));
      toast.success(`Deleted ${ids.length} bookmarks ${ids.length === 1 ? 'successfully!' : 'successfully!'}`);
      setSelectedIds(new Set());
      setIsBulkDeleteDialogOpen(false);
      await loadData();
    } catch (error) {
      console.error('Error bulk deleting bookmarks:', error);
      toast.error('Failed to delete some bookmarks');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === bookmarks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(bookmarks.map(b => b.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAnalyzeBookmark = async (id: string) => {
    try {
      setAnalyzingIds(prev => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      toast.info('Analyzing bookmark with AI...');
      await bookmarksAPI.analyze(id);
      toast.success('Analysis completed!');
      await loadData();
    } catch (error) {
      console.error('Error analyzing bookmark:', error);
      toast.error('Failed to analyze bookmark');
    } finally {
      setAnalyzingIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Smart Bookmarks logo"
                className="size-12 rounded-xl shadow-md object-cover"
              />
              <div>
                <h1 className="text-2xl font-bold">Smart Bookmarks</h1>
                <p className="text-sm text-muted-foreground">AI-Powered Bookmark Manager</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/categories">
                <Button variant="outline" size="sm" className="px-2 md:px-3">
                  <FolderOpen className="size-4 md:mr-2" />
                  <span className="hidden md:inline">Categories</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Bookmarks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats?.totalBookmarks || 0}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats?.totalCategories || 0}</div>
            </CardContent>
          </Card>
          

          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">AI Analyzed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats?.analysisProgress || 0}%</div>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-6">
          <Dialog open={!!bookmarkToDelete} onOpenChange={(open) => !open && setBookmarkToDelete(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Bookmark</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete this bookmark? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setBookmarkToDelete(null)}>
                  Cancel
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => {
                    if (bookmarkToDelete) {
                      handleDeleteBookmarkConfirm(bookmarkToDelete);
                    }
                  }}
                >
                  Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isBulkDeleteDialogOpen} onOpenChange={setIsBulkDeleteDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Bulk Delete Bookmarks</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete {selectedIds.size} selected bookmarks? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsBulkDeleteDialogOpen(false)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={handleBulkDelete}>
                  Delete Selected
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isShareReminderOpen} onOpenChange={setIsShareReminderOpen}>
            <DialogContent className="flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden sm:max-w-lg">
              <DialogHeader className="px-6 pt-6 pb-2 flex-shrink-0">
                <DialogTitle>Handle Shared Content</DialogTitle>
                <DialogDescription>
                  You just forwarded links, files, or messages to the dashboard.
                </DialogDescription>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 min-w-0">
                <div className="space-y-2">
                  <Label htmlFor="s_url">URL</Label>
                  <div className="flex gap-2">
                    <Input
                      id="s_url"
                      className="w-full"
                      value={newBookmark.url}
                      onChange={(e) => setNewBookmark({ ...newBookmark, url: e.target.value })}
                    />
                    <Button 
                      variant="secondary" 
                      disabled={!newBookmark.url || extractingPreview}
                      onClick={async () => {
                        try {
                          setExtractingPreview(true);
                          const res: any = await extractionAPI.extractPreview(newBookmark.url);
                          setNewBookmark(prev => ({
                            ...prev,
                            title: res.bookmark?.title || prev.title,
                            description: res.bookmark?.description || prev.description,
                            ...(res.bookmark?.aiAnalysis && { aiAnalysis: res.bookmark.aiAnalysis }),
                          }));
                          toast.success('Extracted info from URL!');
                        } catch (err) {
                          toast.error('Failed to extract info.');
                        } finally {
                          setExtractingPreview(false);
                        }
                      }}
                    >
                      {extractingPreview ? <div className="size-4 animate-spin rounded-full border-b-2 border-primary" /> : <Sparkles className="size-4" />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="s_title">Title / Name</Label>
                  <Input
                    id="s_title"
                    className="w-full"
                    value={newBookmark.title}
                    onChange={(e) => setNewBookmark({ ...newBookmark, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="s_description">Captions / Files attached</Label>
                  <Textarea
                    id="s_description"
                    className="w-full"
                    value={newBookmark.description}
                    onChange={(e) => setNewBookmark({ ...newBookmark, description: e.target.value })}
                    rows={5}
                    style={{ resize: 'none', overflowY: 'auto' }}
                  />
                </div>
                <div className="space-y-2 border-t pt-4">
                  <Label className="text-primary font-bold">⏰ Set a Reminder Alert (Optional)</Label>
                  <Input 
                    type="datetime-local" 
                    value={reminderDate} 
                    onChange={(e) => setReminderDate(e.target.value)} 
                    className="w-full bg-primary/5"
                  />
                </div>
              </div>
              <div className="flex-shrink-0 border-t bg-background px-6 py-4">
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsShareReminderOpen(false)}>
                    Cancel
                  </Button>
                  <Button id="share-save-btn" onClick={async (e) => {
                     const btn = e.currentTarget as HTMLButtonElement;
                     btn.disabled = true;
                     const origLabel = btn.textContent;
                     btn.textContent = 'Saving…';
                     try {
                       const hasUrl = !!newBookmark.url?.trim();
                       const payload: any = { ...newBookmark, source: 'manual' };
                       if (reminderDate) {
                         payload.aiAnalysis = { 
                           ...(payload.aiAnalysis || {}), 
                           deadline: new Date(reminderDate).toLocaleString() 
                         };
                       }

                       // If they haven't run the preview generator but have a URL, run the background extractor 
                       // otherwise save the populated form fields directly
                       if (hasUrl && !(newBookmark as any).aiAnalysis) {
                         await extractionAPI.fromUrl(newBookmark.url.trim(), newBookmark.title, newBookmark.description);
                         toast.success('Saved! AI is analyzing in the background.');
                       } else {
                         await bookmarksAPI.create(payload);
                         toast.success(reminderDate ? 'Saved with reminder!' : 'Shared item saved!');
                       }

                       setIsShareReminderOpen(false);
                       setReminderDate('');
                       await loadData();
                     } catch(err) {
                       toast.error('Failed to save shared item.');
                       btn.disabled = false;
                       btn.textContent = origLabel;
                     }
                  }}>Process &amp; Save</Button>
                </DialogFooter>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4 mr-2" />
                Add Bookmark
              </Button>
            </DialogTrigger>
            <DialogContent className="flex flex-col max-h-[90vh] p-0 gap-0 overflow-hidden sm:max-w-lg">
              <DialogHeader className="px-6 pt-6 pb-2 flex-shrink-0">
                <DialogTitle>Add New Bookmark</DialogTitle>
                <DialogDescription>
                  Manually add a bookmark to your collection
                </DialogDescription>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 min-w-0">
                <div className="space-y-2">
                  <Label htmlFor="url">URL *</Label>
                  <Input
                    id="url"
                    className="w-full"
                    placeholder="https://example.com"
                    value={newBookmark.url}
                    onChange={(e) => setNewBookmark({ ...newBookmark, url: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    className="w-full"
                    placeholder="Bookmark title"
                    value={newBookmark.title}
                    onChange={(e) => setNewBookmark({ ...newBookmark, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    className="w-full"
                    placeholder="Optional description"
                    value={newBookmark.description}
                    onChange={(e) => setNewBookmark({ ...newBookmark, description: e.target.value })}
                    rows={5}
                    style={{ resize: 'none', overflowY: 'auto' }}
                  />
                </div>
              </div>
              <div className="flex-shrink-0 border-t bg-background px-6 py-4">
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddBookmark}>Add Bookmark</Button>
                </DialogFooter>
              </div>
            </DialogContent>
          </Dialog>

          <div className="flex items-center gap-2 flex-1 max-w-sm">
            <Input 
              placeholder="Paste URL to extract..." 
              value={extractUrl} 
              onChange={e => setExtractUrl(e.target.value)} 
            />
            <Button disabled={extractingUrl} onClick={handleExtractFromUrl} variant="secondary">
              {extractingUrl ? (
                 <div className="size-4 mr-2 animate-spin rounded-full border-b-2 border-primary"></div>
              ) : (
                 <Download className="size-4 mr-2" />
              )}
              {extractingUrl ? 'Processing...' : 'Extract'}
            </Button>
          </div>
        </div>

        {/* ── Full Description Detail Modal ── */}
        {expandedDescId && (() => {
          const bm = bookmarks.find(b => b.id === expandedDescId);
          if (!bm) return null;
          const fullText = bm.description === 'AI analysis temporarily unavailable' ? '' : bm.description;
          const cats = (bm.categories.length > 0 ? bm.categories : (bm.aiAnalysis?.suggestedCategories || []));
          return (
            <Dialog open={true} onOpenChange={() => setExpandedDescId(null)}>
              <DialogContent className="flex flex-col max-h-[85vh] p-0 gap-0 overflow-hidden sm:max-w-2xl">
                <DialogHeader className="px-6 pt-6 pb-3 flex-shrink-0 border-b">
                  <DialogTitle className="text-base leading-snug pr-4">
                    {bm.title}
                  </DialogTitle>
                  {(bm.aiAnalysis?.company || bm.aiAnalysis?.deadline) && (
                    <DialogDescription className="text-sm font-medium text-foreground/70 mt-1 flex items-center gap-2 flex-wrap">
                      {bm.aiAnalysis?.company}
                      {bm.aiAnalysis?.deadline && (
                        <Badge variant="destructive" className="text-[11px]">{bm.aiAnalysis.deadline}</Badge>
                      )}
                    </DialogDescription>
                  )}
                </DialogHeader>
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                  {fullText && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">Description</p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">{fullText}</p>
                    </div>
                  )}
                  {cats.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">Categories</p>
                      <div className="flex flex-wrap gap-2">
                        {cats.map((c, i) => <Badge key={i} variant="secondary">{c}</Badge>)}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">URL</p>
                    <a href={bm.url} target="_blank" rel="noreferrer"
                       className="text-sm text-primary break-all underline underline-offset-2 hover:opacity-80">
                      {bm.url}
                    </a>
                  </div>
                </div>
                <div className="flex-shrink-0 border-t px-6 py-4 flex gap-3">
                  <Button className="flex-1" onClick={() => window.open(bm.url, '_blank')}>
                    <ExternalLink className="size-4 mr-2" /> Open Link
                  </Button>
                  <Button variant="outline" onClick={() => setExpandedDescId(null)}>Close</Button>
                </div>
              </DialogContent>
            </Dialog>
          );
        })()}

        {selectedIds.size > 0 && (
          <div className="mb-4 p-4 bg-muted/50 rounded-lg flex items-center justify-between border">
            <span className="text-sm font-medium">{selectedIds.size} bookmarks selected</span>
            <Button variant="destructive" size="sm" onClick={() => setIsBulkDeleteDialogOpen(true)}>
              Bulk Delete
            </Button>
          </div>
        )}

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Search bookmarks..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="manual">Manual</SelectItem>
                </SelectContent>
              </Select>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Bookmarks Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground">Loading bookmarks...</p>
          </div>
        ) : bookmarks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <BookmarkIcon className="size-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No bookmarks yet</h3>
              <p className="text-muted-foreground mb-4">
                Add your first bookmark or extract from social media to get started
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="size-4 mr-2" />
                Add Bookmark
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:hidden p-4">
              {bookmarks.map((bookmark) => (
                <Card key={bookmark.id} className={selectedIds.has(bookmark.id) ? "border-primary" : ""}>
                   <CardContent className="p-4 flex flex-col gap-3">
                     
                     {/* Header: Select, Title, Company & Icon Actions */}
                     <div className="flex items-start justify-between gap-3">
                       <div className="flex items-start gap-3 flex-1 overflow-hidden">
                         <Checkbox 
                           checked={selectedIds.has(bookmark.id)}
                           onCheckedChange={() => toggleSelect(bookmark.id)}
                           aria-label={`Select ${bookmark.title}`}
                           className="mt-1 flex-shrink-0"
                         />
                         <div className="flex flex-col px-1 overflow-hidden">
                           <div className="flex items-center gap-2 mb-1">
                             {bookmark.source === 'linkedin' && <Linkedin className="size-4 text-blue-600 flex-shrink-0" />}
                             {bookmark.source === 'instagram' && <Instagram className="size-4 text-pink-600 flex-shrink-0" />}
                             {bookmark.source === 'manual' && <BookmarkIcon className="size-4 text-gray-500 flex-shrink-0" />}
                             <span className="font-semibold text-base line-clamp-1 leading-tight break-words">
                               {bookmark.title}
                             </span>
                           </div>
                           <span className="text-sm text-muted-foreground font-medium truncate flex items-center gap-2">
                             {bookmark.aiAnalysis?.company || (bookmark.source.charAt(0).toUpperCase() + bookmark.source.slice(1))}
                             
                             {bookmark.aiAnalysis?.deadline && (
                               <Badge variant="destructive" className="font-semibold text-[10px] px-1.5 py-0 h-4">
                                 {bookmark.aiAnalysis.deadline}
                               </Badge>
                             )}
                           </span>
                         </div>
                       </div>
                       
                       <div className="flex items-center gap-1">
                          {(!bookmark.aiAnalysis || bookmark.aiAnalysis.summary === 'AI analysis temporarily unavailable') && (
                            <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" onClick={() => handleAnalyzeBookmark(bookmark.id)} disabled={analyzingIds.has(bookmark.id)}>
                              {analyzingIds.has(bookmark.id) ? <div className="size-4 animate-spin rounded-full border-b-2 border-primary" /> : <Sparkles className="size-5 text-primary" />}
                            </Button>
                          )}
                         <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10" onClick={() => handleDeleteBookmark(bookmark.id)}>
                           <Trash2 className="size-5" />
                         </Button>
                       </div>
                     </div>

                      {/* Content Summary — expandable per card */}
                      {(() => {
                        const text = bookmark.description === 'AI analysis temporarily unavailable' ? '' : bookmark.description;
                        if (!text) return null;
                        const isExpanded = mobileExpandedIds.has(bookmark.id);
                        return (
                          <div className="ml-8">
                            <div className={`text-sm text-foreground/90 leading-relaxed ${isExpanded ? '' : 'line-clamp-3'}`}>
                              {text}
                            </div>
                            {text.length > 120 && (
                              <button
                                className="text-xs text-primary mt-1 font-medium"
                                onClick={() => setMobileExpandedIds(prev => {
                                  const next = new Set(prev);
                                  isExpanded ? next.delete(bookmark.id) : next.add(bookmark.id);
                                  return next;
                                })}
                              >
                                {isExpanded ? '▲ Show less' : '▼ Show more'}
                              </button>
                            )}
                          </div>
                        );
                      })()}

                     {/* Categories & Tags */}
                     {(bookmark.categories.length > 0 || (bookmark.aiAnalysis?.suggestedCategories?.length ?? 0) > 0) && (
                       <div className="flex flex-wrap gap-2 ml-8 mt-1">
                         {(bookmark.categories.length > 0 ? bookmark.categories : (bookmark.aiAnalysis?.suggestedCategories || [])).slice(0, 3).map((cat, idx) => (
                           <Badge key={idx} variant="secondary" className="px-2 py-0.5 text-xs font-normal">
                             {cat}
                           </Badge>
                         ))}
                       </div>
                     )}

                       {/* Actions: View Details + Open Link */}
                      <div className="mt-2 ml-8 flex gap-2">
                        <Button
                          variant="outline"
                          className="flex-1 h-12 text-sm font-semibold active:scale-95 transition-transform"
                          onClick={() => setExpandedDescId(bookmark.id)}
                        >
                          View Details
                        </Button>
                        <Button
                          variant="default"
                          className="flex-1 h-12 text-base font-semibold shadow-md active:scale-95 transition-transform"
                          onClick={() => window.open(bookmark.url, '_blank')}
                        >
                          Open Link
                          <ExternalLink className="size-4 ml-2 opacity-80" />
                        </Button>
                     </div>

                   </CardContent>
                </Card>
              ))}
            </div>
            <div className="hidden md:block rounded-md border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">
                    <Checkbox 
                      checked={bookmarks.length > 0 && selectedIds.size === bookmarks.length}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all"
                    />
                  </TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Title & Summary</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead>Categories</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookmarks.map((bookmark) => (
                  <TableRow key={bookmark.id} data-state={selectedIds.has(bookmark.id) ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox 
                        checked={selectedIds.has(bookmark.id)}
                        onCheckedChange={() => toggleSelect(bookmark.id)}
                        aria-label={`Select ${bookmark.title}`}
                      />
                    </TableCell>
                    <TableCell>
                      {bookmark.source === 'linkedin' && <Linkedin className="size-5 text-blue-600" />}
                      {bookmark.source === 'instagram' && <Instagram className="size-5 text-pink-600" />}
                      {bookmark.source === 'manual' && <BookmarkIcon className="size-5 text-gray-600" />}
                    </TableCell>
                    <TableCell className="max-w-[300px] align-top">
                       <Collapsible
                         open={openDescId === bookmark.id}
                         onOpenChange={(o) => setOpenDescId(o ? bookmark.id : null)}
                       >
                         <div className="flex items-start justify-between gap-2">
                           <div className="font-semibold line-clamp-1">{bookmark.title}</div>
                           <CollapsibleTrigger asChild>
                             <Button
                               variant="ghost" size="sm"
                               className="h-6 w-6 p-0 rounded-full flex-shrink-0"
                               title="Expand description"
                             >
                               {openDescId === bookmark.id
                                 ? <ChevronUp className="h-4 w-4" />
                                 : <ChevronDown className="h-4 w-4" />}
                               <span className="sr-only">Toggle summary</span>
                             </Button>
                           </CollapsibleTrigger>
                         </div>
                         <CollapsibleContent>
                           <div className="text-xs text-muted-foreground mt-2 bg-muted/50 p-2 rounded-md whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                             {bookmark.description === 'AI analysis temporarily unavailable' ? '' : bookmark.description}
                           </div>
                           {/* Full detail link */}
                           <button
                             className="text-[11px] text-primary mt-1.5 font-medium underline-offset-2 hover:underline"
                             onClick={() => setExpandedDescId(bookmark.id)}
                           >
                             View full details ↗
                           </button>
                         </CollapsibleContent>
                       </Collapsible>
                     </TableCell>
                    <TableCell>
                      {bookmark.aiAnalysis?.company || (bookmark.source.charAt(0).toUpperCase() + bookmark.source.slice(1))}
                    </TableCell>
                    <TableCell>
                      {bookmark.aiAnalysis?.deadline ? (
                        <Badge variant="destructive" className="font-semibold text-xs">
                          {bookmark.aiAnalysis.deadline}
                        </Badge>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      {(bookmark.categories.length > 0 || (bookmark.aiAnalysis?.suggestedCategories?.length ?? 0) > 0) && (
                        <div className="flex flex-wrap gap-1">
                          {(bookmark.categories.length > 0 ? bookmark.categories : (bookmark.aiAnalysis?.suggestedCategories || [])).slice(0, 3).map((cat, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {cat}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="mr-2"
                        onClick={() => window.open(bookmark.url, '_blank')}
                      >
                        Visit
                      </Button>
                      {(!bookmark.aiAnalysis || bookmark.aiAnalysis.summary === 'AI analysis temporarily unavailable') && (
                        <Button 
                          size="sm" 
                          variant="secondary"
                          className="mr-2 p-2"
                          disabled={analyzingIds.has(bookmark.id)}
                          onClick={() => handleAnalyzeBookmark(bookmark.id)}
                        >
                          {analyzingIds.has(bookmark.id) ? (
                              <div className="size-4 animate-spin rounded-full border-b-2 border-primary"></div>
                          ) : (
                              <Sparkles className="size-4" />
                          )}
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => handleDeleteBookmark(bookmark.id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
