import { projectId, publicAnonKey } from '/utils/supabase/info';

const BASE_URL = `https://${projectId}.supabase.co/functions/v1/server`;

export interface Bookmark {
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

export interface Category {
  id: string;
  name: string;
  color: string;
  description?: string;
  createdAt: string;
}

export interface Stats {
  totalBookmarks: number;
  totalCategories: number;
  totalTags: number;
  analyzedBookmarks: number;
  sourceStats: {
    linkedin: number;
    instagram: number;
    manual: number;
  };
  analysisProgress: number;
}

async function fetchAPI(endpoint: string, options?: RequestInit) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${publicAnonKey}`,
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// Bookmarks API
export const bookmarksAPI = {
  getAll: async (filters?: { source?: string; category?: string; search?: string }) => {
    const params = new URLSearchParams();
    if (filters?.source) params.append('source', filters.source);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.search) params.append('search', filters.search);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return fetchAPI(`/bookmarks${query}`);
  },

  getById: async (id: string) => {
    return fetchAPI(`/bookmarks/${id}`);
  },

  create: async (bookmark: Partial<Bookmark>) => {
    return fetchAPI('/bookmarks', {
      method: 'POST',
      body: JSON.stringify(bookmark),
    });
  },

  update: async (id: string, bookmark: Partial<Bookmark>) => {
    return fetchAPI(`/bookmarks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(bookmark),
    });
  },

  delete: async (id: string) => {
    return fetchAPI(`/bookmarks/${id}`, {
      method: 'DELETE',
    });
  },

  analyze: async (id: string) => {
    return fetchAPI(`/bookmarks/${id}/analyze`, {
      method: 'POST',
    });
  },

  bulkAnalyze: async () => {
    return fetchAPI('/bookmarks/bulk-analyze', {
      method: 'POST',
    });
  },
};

// Categories API
export const categoriesAPI = {
  getAll: async () => {
    return fetchAPI('/categories');
  },

  create: async (category: Partial<Category>) => {
    return fetchAPI('/categories', {
      method: 'POST',
      body: JSON.stringify(category),
    });
  },

  update: async (id: string, category: Partial<Category>) => {
    return fetchAPI(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(category),
    });
  },

  delete: async (id: string) => {
    return fetchAPI(`/categories/${id}`, {
      method: 'DELETE',
    });
  },
};

// Extraction API
export const extractionAPI = {
  linkedin: async () => {
    return fetchAPI('/extract/linkedin', {
      method: 'POST',
    });
  },

  instagram: async () => {
    return fetchAPI('/extract/instagram', {
      method: 'POST',
    });
  },

  all: async () => {
    return fetchAPI('/extract/all', {
      method: 'POST',
    });
  },

  fromUrl: async (url: string, title?: string, description?: string) => {
    return fetchAPI('/extract/url', {
      method: 'POST',
      body: JSON.stringify({ url, title, description }),
    });
  },

  extractPreview: async (url: string, title?: string, description?: string) => {
    return fetchAPI('/extract/preview', {
      method: 'POST',
      body: JSON.stringify({ url, title, description }),
    });
  },
};

// Stats API
export const statsAPI = {
  get: async (): Promise<Stats> => {
    return fetchAPI('/stats');
  },
};
