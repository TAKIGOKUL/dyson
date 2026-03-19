import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { ArrowLeft, ExternalLink, Sparkles, Calendar, User, ThumbsUp, MessageCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { bookmarksAPI, type Bookmark } from '../lib/api';

export function BookmarkDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [bookmark, setBookmark] = useState<Bookmark | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBookmark();
  }, [id]);

  const loadBookmark = async () => {
    try {
      setLoading(true);
      const data = await bookmarksAPI.getById(id!);
      setBookmark(data.bookmark);
    } catch (error) {
      console.error('Error loading bookmark:', error);
      toast.error('Failed to load bookmark');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!bookmark) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Bookmark not found</h2>
          <Button onClick={() => navigate('/')}>Go back to dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <Button variant="ghost" onClick={() => navigate('/')} className="mb-6">
          <ArrowLeft className="size-4 mr-2" />
          Back to Dashboard
        </Button>

        <Card>
          {bookmark.metadata?.imageUrl && (
            <div className="h-96 overflow-hidden rounded-t-lg">
              <img 
                src={bookmark.metadata.imageUrl} 
                alt={bookmark.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <CardTitle className="text-3xl">{bookmark.title}</CardTitle>
              <Badge variant="secondary">{bookmark.source}</Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* URL */}
            <div>
              <a 
                href={bookmark.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:underline flex items-center gap-2"
              >
                {bookmark.url}
                <ExternalLink className="size-4" />
              </a>
            </div>

            {/* Description */}
            {bookmark.description && (
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground">{bookmark.description}</p>
              </div>
            )}

            {/* Metadata */}
            {bookmark.metadata && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                {bookmark.metadata.author && (
                  <div className="flex items-center gap-2">
                    <User className="size-4 text-muted-foreground" />
                    <span className="text-sm">{bookmark.metadata.author}</span>
                  </div>
                )}
                {bookmark.metadata.postDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="size-4 text-muted-foreground" />
                    <span className="text-sm">
                      {new Date(bookmark.metadata.postDate).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {bookmark.metadata.likes !== undefined && (
                  <div className="flex items-center gap-2">
                    <ThumbsUp className="size-4 text-muted-foreground" />
                    <span className="text-sm">{bookmark.metadata.likes} likes</span>
                  </div>
                )}
                {bookmark.metadata.comments !== undefined && (
                  <div className="flex items-center gap-2">
                    <MessageCircle className="size-4 text-muted-foreground" />
                    <span className="text-sm">{bookmark.metadata.comments} comments</span>
                  </div>
                )}
              </div>
            )}

            {/* AI Analysis */}
            {bookmark.aiAnalysis && (
              <div className="border-2 border-primary/20 rounded-lg p-6 bg-primary/5">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="size-5 text-primary" />
                  <h3 className="font-semibold text-lg">AI Analysis</h3>
                </div>

                {bookmark.aiAnalysis.summary && (
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Summary</h4>
                    <p className="text-muted-foreground">{bookmark.aiAnalysis.summary}</p>
                  </div>
                )}

                {bookmark.aiAnalysis.sentiment && (
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Sentiment</h4>
                    <Badge>{bookmark.aiAnalysis.sentiment}</Badge>
                  </div>
                )}

                {bookmark.aiAnalysis.topics && bookmark.aiAnalysis.topics.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Topics</h4>
                    <div className="flex flex-wrap gap-2">
                      {bookmark.aiAnalysis.topics.map((topic, idx) => (
                        <Badge key={idx} variant="outline">{topic}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {bookmark.aiAnalysis.suggestedCategories && bookmark.aiAnalysis.suggestedCategories.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Suggested Categories</h4>
                    <div className="flex flex-wrap gap-2">
                      {bookmark.aiAnalysis.suggestedCategories.map((cat, idx) => (
                        <Badge key={idx} variant="secondary">{cat}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {bookmark.aiAnalysis.suggestedTags && bookmark.aiAnalysis.suggestedTags.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Suggested Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      {bookmark.aiAnalysis.suggestedTags.map((tag, idx) => (
                        <Badge key={idx} variant="outline">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Categories */}
            {bookmark.categories.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {bookmark.categories.map((cat, idx) => (
                    <Badge key={idx} variant="secondary">{cat}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {bookmark.tags.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {bookmark.tags.map((tag, idx) => (
                    <Badge key={idx} variant="outline">{tag}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Timestamps */}
            <div className="pt-4 border-t text-sm text-muted-foreground">
              <p>Created: {new Date(bookmark.createdAt).toLocaleString()}</p>
              <p>Updated: {new Date(bookmark.updatedAt).toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
