import React from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Linkedin, Instagram, Sparkles, Database, Info } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';

export function Settings() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => navigate('/')}>
            <ArrowLeft className="size-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground">Configure your bookmark pipeline</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* System Info */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Info className="size-5 text-primary" />
                <CardTitle>System Information</CardTitle>
              </div>
              <CardDescription>Current system configuration and status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="size-4 text-muted-foreground" />
                    <span className="font-medium">Database</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Supabase KV Store</p>
                  <Badge variant="secondary" className="mt-2">Active</Badge>
                </div>

                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="size-4 text-muted-foreground" />
                    <span className="font-medium">AI Service</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Google Gemini Pro</p>
                  <Badge variant="secondary" className="mt-2">Configured</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Social Media Integration */}
          <Card>
            <CardHeader>
              <CardTitle>Social Media Integration</CardTitle>
              <CardDescription>
                Configure connections to LinkedIn and Instagram for automated bookmark extraction
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Linkedin className="size-6 text-blue-600" />
                    <div>
                      <h3 className="font-semibold">LinkedIn</h3>
                      <p className="text-sm text-muted-foreground">Extract saved posts</p>
                    </div>
                  </div>
                  <Badge variant="outline">Demo Mode</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Currently using simulated data. To connect your LinkedIn account, you'll need to:
                </p>
                <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                  <li>Register a LinkedIn API application</li>
                  <li>Implement OAuth 2.0 authentication flow</li>
                  <li>Request access to saved posts API endpoint</li>
                </ul>
              </div>

              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Instagram className="size-6 text-pink-600" />
                    <div>
                      <h3 className="font-semibold">Instagram</h3>
                      <p className="text-sm text-muted-foreground">Extract saved posts</p>
                    </div>
                  </div>
                  <Badge variant="outline">Demo Mode</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Currently using simulated data. To connect your Instagram account, you'll need to:
                </p>
                <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                  <li>Register a Facebook/Instagram API application</li>
                  <li>Implement Instagram Basic Display API</li>
                  <li>Request permissions for saved media access</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* AI Configuration */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary" />
                <CardTitle>AI Analysis Configuration</CardTitle>
              </div>
              <CardDescription>
                Gemini AI automatically analyzes bookmarks to suggest categories, tags, and provide summaries
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                <h3 className="font-semibold mb-2">Features</h3>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Automatic content summarization</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Smart category suggestions based on content analysis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Relevant tag generation for better searchability</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Sentiment analysis (positive, neutral, negative, inspirational)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>Topic extraction for content clustering</span>
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <h3 className="font-semibold mb-2">API Status</h3>
                <p className="text-sm text-muted-foreground">
                  Gemini API key is configured and ready to use. You can analyze bookmarks individually or in bulk from the dashboard.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Architecture Info */}
          <Card>
            <CardHeader>
              <CardTitle>System Architecture</CardTitle>
              <CardDescription>Overview of the serverless bookmark pipeline</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="p-3 bg-muted rounded">
                  <span className="font-semibold">Frontend:</span>
                  <span className="text-muted-foreground ml-2">React.js with TypeScript, React Router, Tailwind CSS</span>
                </div>
                <div className="p-3 bg-muted rounded">
                  <span className="font-semibold">Backend:</span>
                  <span className="text-muted-foreground ml-2">Supabase Edge Functions (Deno + Hono.js)</span>
                </div>
                <div className="p-3 bg-muted rounded">
                  <span className="font-semibold">Database:</span>
                  <span className="text-muted-foreground ml-2">Supabase KV Store (Key-Value Store)</span>
                </div>
                <div className="p-3 bg-muted rounded">
                  <span className="font-semibold">AI Service:</span>
                  <span className="text-muted-foreground ml-2">Google Gemini Pro API</span>
                </div>
                <div className="p-3 bg-muted rounded">
                  <span className="font-semibold">Deployment:</span>
                  <span className="text-muted-foreground ml-2">Serverless, zero-cost infrastructure</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Data Schema */}
          <Card>
            <CardHeader>
              <CardTitle>Data Schema</CardTitle>
              <CardDescription>Database structure and entity relationships</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border rounded-lg p-4">
                  <h3 className="font-semibold mb-2">Bookmarks</h3>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p><code className="bg-muted px-1 py-0.5 rounded">id</code> - Unique identifier</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">url</code> - Bookmark URL</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">title</code> - Content title</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">description</code> - Content description</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">source</code> - linkedin | instagram | manual</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">categories[]</code> - Array of category names</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">tags[]</code> - Array of tags</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">aiAnalysis</code> - AI-generated insights</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">metadata</code> - Source-specific metadata</p>
                  </div>
                </div>

                <div className="border rounded-lg p-4">
                  <h3 className="font-semibold mb-2">Categories</h3>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p><code className="bg-muted px-1 py-0.5 rounded">id</code> - Unique identifier</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">name</code> - Category name</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">color</code> - Hex color code</p>
                    <p><code className="bg-muted px-1 py-0.5 rounded">description</code> - Optional description</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
