# Smart Bookmarks Extension ◝(ᵔᵕᵔ)◜

A Pocket/Mendeley-style Chrome extension that saves, tags, and AI-analyzes any web page, connected to your Smart Bookmarks app.

## Installation (Load Unpacked)

1. Open Chrome/Brave/Edge and go to `chrome://extensions`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `extension/` folder: `/home/taki/Desktop/dyson/extension`
5. Click the extension icon in your toolbar — you're live!

## Features

| Feature | How |
|---|---|
| **Save current page** | Click the toolbar icon → Save 💾 |
| **AI Extract & Analyze** | Click → 🔍 Extract & Analyze (uses Gemini + og:image) |
| **Quick save** | Press **Alt+B** anywhere on a page |
| **Right-click save** | Right-click any link, image, or page → "Save to Smart Bookmarks" |
| **Recent bookmarks** | Click the 📚 Recent tab — searchable |
| **Category tagging** | Pick Event / Internship / Job / Resources before saving |
| **Open dashboard** | Click ↗ in the extension popup |

## Files

```
extension/
├── manifest.json      # Extension config (MV3)
├── background.js      # Service worker: context menus, API calls, routing
├── content.js         # Injected into pages: reads og: meta, Alt+B shortcut, toast
├── popup.html         # Main popup UI
├── popup.js           # Popup logic
├── options.html       # Settings page
└── icons/             # Extension icons (16, 32, 48, 128px)
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```

## Customizing the Dashboard URL

1. Click the ⚙ icon in the popup header
2. Enter your deployed app URL (e.g. `https://your-app.netlify.app`)
3. Click Save Settings
