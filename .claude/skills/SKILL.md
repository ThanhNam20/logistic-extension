---
name: browser-extension-react
description: >
  Build production-grade Chrome/Firefox browser extensions using React, TypeScript,
  and Manifest V3. Use this skill whenever the user wants to create, scaffold, extend,
  or debug a browser extension — even if they just say "Chrome plugin", "browser addon",
  "content script", "popup UI", or "extension background worker". Also trigger when the
  user wants to add React or TypeScript to an existing extension, migrate from Manifest V2
  to V3, or set up extension permissions, storage, or messaging. Always use this skill
  for any browser extension task — never scaffold one from memory alone.
---

# Browser Extension with React — Skill

This skill produces **Manifest V3** browser extensions using **React + TypeScript + Vite**.
The output is clean, maintainable, and ready for Chrome Web Store submission.

## Quick Decision Guide

| User says… | Go to |
|---|---|
| "scaffold / create a new extension" | [→ Scaffold](#1-scaffold-the-project) |
| "add a popup / options page" | [→ UI Pages](#3-ui-pages-popup--options) |
| "content script / inject into page" | [→ Content Scripts](#4-content-scripts) |
| "background / service worker" | [→ Background](#5-background-service-worker) |
| "store data / sync settings" | [→ Storage](#6-storage) |
| "pass messages between parts" | [→ Messaging](#7-messaging) |
| "permissions / manifest" | [→ Manifest](#2-manifest-v3) |
| "publish / pack the extension" | [→ Build & Publish](#8-build--publish) |

Read only the sections you need — each is self-contained.

---

## Canonical Folder Structure

```
my-extension/
├── public/
│   └── icons/                  # 16, 32, 48, 128 px PNGs
├── src/
│   ├── background/
│   │   └── index.ts            # Service worker entry point
│   ├── content/
│   │   ├── index.tsx           # Content script entry (injected into pages)
│   │   └── content.css         # Isolated styles for content script
│   ├── popup/
│   │   ├── index.html          # Popup HTML shell
│   │   ├── main.tsx            # React root for popup
│   │   ├── App.tsx             # Popup root component
│   │   └── components/         # Popup-only components
│   ├── options/
│   │   ├── index.html          # Options page HTML shell
│   │   ├── main.tsx            # React root for options
│   │   ├── App.tsx             # Options root component
│   │   └── components/         # Options-only components
│   ├── shared/
│   │   ├── components/         # Shared UI components
│   │   ├── hooks/              # Shared custom hooks
│   │   ├── types/              # Shared TypeScript types
│   │   │   └── index.ts
│   │   ├── utils/              # Pure utility functions
│   │   │   └── index.ts
│   │   └── constants.ts        # Extension-wide constants
│   └── assets/                 # Images, fonts imported by JS
├── manifest.json               # MV3 manifest
├── vite.config.ts
├── tsconfig.json
├── package.json
└── .gitignore
```

> **Rule**: Never import from `popup/` inside `content/` or `background/`. One-way dependency: `shared/` ← everything else.

---

## 1. Scaffold the Project

### Commands

```bash
npm create vite@latest my-extension -- --template react-ts
cd my-extension
npm install
npm install -D @crxjs/vite-plugin @types/chrome
```

### `vite.config.ts`

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import manifest from './manifest.json'

export default defineConfig({
  plugins: [
    react(),
    crx({ manifest }),          // Handles HMR, asset injection, MV3 quirks
  ],
  build: {
    rollupOptions: {
      input: {
        popup: 'src/popup/index.html',
        options: 'src/options/index.html',
      },
    },
  },
})
```

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@shared/*": ["src/shared/*"],
      "@popup/*": ["src/popup/*"],
      "@options/*": ["src/options/*"],
      "@content/*": ["src/content/*"],
      "@background/*": ["src/background/*"]
    },
    "types": ["chrome"]
  },
  "include": ["src"]
}
```

Path aliases (`@shared/`, `@popup/` etc.) make imports clean and refactor-safe.

---

## 2. Manifest V3

### Template `manifest.json`

```json
{
  "manifest_version": 3,
  "name": "My Extension",
  "version": "1.0.0",
  "description": "What this extension does.",

  "action": {
    "default_popup": "src/popup/index.html",
    "default_icon": {
      "16":  "public/icons/icon16.png",
      "32":  "public/icons/icon32.png",
      "48":  "public/icons/icon48.png",
      "128": "public/icons/icon128.png"
    }
  },

  "background": {
    "service_worker": "src/background/index.ts",
    "type": "module"
  },

  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["src/content/index.tsx"],
      "css": ["src/content/content.css"],
      "run_at": "document_idle"
    }
  ],

  "options_ui": {
    "page": "src/options/index.html",
    "open_in_tab": true
  },

  "permissions": ["storage", "activeTab", "scripting"],
  "host_permissions": ["<all_urls>"],

  "icons": {
    "16":  "public/icons/icon16.png",
    "48":  "public/icons/icon48.png",
    "128": "public/icons/icon128.png"
  }
}
```

**Permission hygiene**: Only declare what you need. Reviewers reject over-permissioned extensions.

| Need | Permission |
|---|---|
| Store local data | `"storage"` |
| Read current tab URL | `"activeTab"` |
| Execute scripts programmatically | `"scripting"` |
| Read all tabs | `"tabs"` |
| Show notifications | `"notifications"` |

---

## 3. UI Pages (Popup & Options)

### HTML Shell (same pattern for popup and options)

```html
<!-- src/popup/index.html -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Extension Popup</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./main.tsx"></script>
</body>
</html>
```

### React Entry (`main.tsx`)

```tsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'   // scoped to this page

const root = document.getElementById('root')!
createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

### Popup App (`App.tsx`)

```tsx
import { useState, useEffect } from 'react'
import { useExtensionStorage } from '@shared/hooks/useExtensionStorage'

export default function App() {
  const [enabled, setEnabled] = useExtensionStorage<boolean>('enabled', false)

  return (
    <div className="popup-container">
      <h1>My Extension</h1>
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        Enable on this site
      </label>
    </div>
  )
}
```

**Popup sizing**: Set explicit `width` and `min-height` in CSS — Chrome does not auto-size.

```css
/* src/popup/styles.css */
.popup-container {
  width: 320px;
  min-height: 200px;
  padding: 16px;
}
```

---

## 4. Content Scripts

Content scripts run in the **page context** — they can read/modify the DOM but share nothing with the popup or background by default.

```tsx
// src/content/index.tsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import Overlay from './Overlay'

// Mount a React component into the host page
function mount() {
  const existing = document.getElementById('my-ext-root')
  if (existing) return  // guard against double injection

  const container = document.createElement('div')
  container.id = 'my-ext-root'
  // Use shadow DOM for style isolation
  const shadow = container.attachShadow({ mode: 'open' })
  document.body.appendChild(container)

  const mountPoint = document.createElement('div')
  shadow.appendChild(mountPoint)

  createRoot(mountPoint).render(
    <React.StrictMode>
      <Overlay />
    </React.StrictMode>
  )
}

mount()
```

**Shadow DOM** is the right default — it prevents host-page styles from leaking in and your styles from leaking out.

---

## 5. Background Service Worker

MV3 uses a **service worker** — it has **no DOM**, **no persistent state**, and can be terminated at any time.

```ts
// src/background/index.ts

// ✅ Listen for install / update
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.storage.local.set({ enabled: false })
  }
})

// ✅ Listen for messages from popup or content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_DATA') {
    fetchData().then(sendResponse)
    return true   // keep channel open for async response
  }
})

// ✅ Alarm for periodic tasks (replaces setInterval)
chrome.alarms.create('sync', { periodInMinutes: 5 })
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'sync') syncData()
})

async function fetchData() { /* ... */ }
async function syncData() { /* ... */ }
```

**Do not** use `setTimeout`/`setInterval` in the service worker — use `chrome.alarms`.
**Do not** store state in module-level variables — use `chrome.storage`.

---

## 6. Storage

### Shared hook (`src/shared/hooks/useExtensionStorage.ts`)

```ts
import { useState, useEffect } from 'react'

export function useExtensionStorage<T>(
  key: string,
  defaultValue: T
): [T, (value: T) => Promise<void>] {
  const [value, setValue] = useState<T>(defaultValue)

  useEffect(() => {
    chrome.storage.local.get(key, (result) => {
      if (result[key] !== undefined) setValue(result[key] as T)
    })

    const listener = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes[key]) setValue(changes[key].newValue as T)
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [key])

  const set = async (newValue: T) => {
    await chrome.storage.local.set({ [key]: newValue })
    setValue(newValue)
  }

  return [value, set]
}
```

Use `chrome.storage.sync` instead of `local` when the data should follow the user across devices (settings, preferences). Use `local` for large or tab-specific data.

---

## 7. Messaging

Centralize all message types to avoid stringly-typed bugs.

### `src/shared/types/messages.ts`

```ts
export type Message =
  | { type: 'TOGGLE_FEATURE'; payload: boolean }
  | { type: 'GET_PAGE_INFO' }
  | { type: 'PAGE_INFO_RESPONSE'; payload: { title: string; url: string } }
```

### Sending (from popup)

```ts
import type { Message } from '@shared/types/messages'

async function sendToContent(msg: Message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab.id) return
  return chrome.tabs.sendMessage(tab.id, msg)
}
```

### Receiving (in content script)

```ts
import type { Message } from '@shared/types/messages'

chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse) => {
    if (message.type === 'GET_PAGE_INFO') {
      sendResponse({
        type: 'PAGE_INFO_RESPONSE',
        payload: { title: document.title, url: location.href }
      })
    }
  }
)
```

---

## 8. Build & Publish

```bash
# Development — hot reload via CRXJS
npm run dev
# Load `dist/` as unpacked extension in chrome://extensions

# Production build
npm run build
# Output in dist/ — zip it for the Chrome Web Store
zip -r extension.zip dist/
```

### Pre-publish checklist

- [ ] All icons present (16, 32, 48, 128 px)
- [ ] `manifest.json` has correct `version` and `description`
- [ ] No unused permissions declared
- [ ] `content_security_policy` not overly relaxed (no `unsafe-eval`)
- [ ] Test in Chrome and Firefox (use `browser-polyfill` for cross-browser)
- [ ] Privacy policy URL set in manifest if using remote data

---

## Common Pitfalls

| Pitfall | Fix |
|---|---|
| Service worker killed mid-task | Use `chrome.alarms`, not `setInterval` |
| Popup styles leaking into page | Use Shadow DOM in content scripts |
| `chrome` is not defined in tests | Mock with `jest-chrome` |
| `sendMessage` response is undefined | Return `true` in listener for async |
| Vite HMR breaks in extension | Use `@crxjs/vite-plugin` — it handles this |
| Options page not found | Check `open_in_tab: true` in manifest |
| Content script runs twice | Guard with element ID check before mounting |

---

<!-- ## Reference Files

For deeper topics, read the relevant reference file before proceeding:

| Topic | File |
|---|---|
| Cross-browser (Firefox support) | `references/cross-browser.md` |
| Testing strategy (unit + e2e) | `references/testing.md` |
| Authentication & OAuth | `references/auth.md` |
| Advanced storage patterns | `references/storage-patterns.md` | -->

---

## Output Quality Bar

Every generated extension must:
1. Use **TypeScript strict mode** — no `any` unless unavoidable
2. Use **path aliases** (`@shared/`, `@popup/` etc.)
3. Keep **shared/**, **popup/**, **content/**, **background/** strictly separated
4. Have typed **message interfaces** — no untyped `chrome.runtime.sendMessage({type: 'string'})`
5. Use `useExtensionStorage` hook for all React ↔ storage bindings
6. Mount content scripts via **Shadow DOM**
7. Never use `setInterval` / persistent state in service worker
