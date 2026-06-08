# ZPassword

A secure, local-first password and credential manager built with Tauri v2 + Next.js 15 + shadcn/ui + SQLite.

[中文文档](README.zh.md)

![ZPassword Screenshot](public/screenshot.png)

## Features

### Core
- **Multiple Credential Types** — Password, API Key, API Secret, Private Key, Token, WiFi, Secure Note, and more
- **3-Dimension Classification** — Organize by Platform, Category/Subcategory, and Tags simultaneously
- **Contact Binding** — Link phone numbers or email addresses to credentials; reverse-lookup all accounts tied to a contact
- **Chrome Password Import** — Import directly from Chrome's exported CSV; preview before committing

### Views & Navigation
- **3 View Modes** — List + Detail panel, Table (sortable/filterable), Card grid
- **Dashboard** — At-a-glance stats: total credentials, type breakdown, priority distribution, password strength ring, top platforms, recent activity
- **Sidebar** — Quick filters by type, platform (auto-detected from URL), category, tag, contact, favorites, and archive
- **Full-text Search** — Searches across title, username, email, URL, and notes

### Editing
- **Quick Edit in Detail Panel** — Inline editing of category, priority, tags, and notes without opening a full form
- **Priority Levels** — Low / Medium / High / Critical, with color-coded badges
- **Archive** — Archive credentials out of the main list; auto-advances selection to the next item
- **Favorites** — Star important credentials for instant access

### Batch Operations
- **Multi-select** — Shift-click for range selection, Ctrl/Cmd-click for individual toggle across all 3 views
- **Batch Archive** — Archive or unarchive multiple credentials at once
- **Batch Category** — Reassign category for a selection
- **Batch Tags** — Add tags to multiple credentials in one action
- **Batch Priority** — Set priority across a selection

### Security & Privacy
- **Local SQLite Storage** — All data stored on-device; nothing leaves your machine
- **Masked Secret Fields** — All secrets hidden by default with a reveal toggle
- **Password Strength Indicator** — Automatic scoring (Weak / Average / Strong) with visual feedback
- **One-click Copy** — Copy any sensitive field to clipboard instantly

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop Shell | Tauri v2 |
| Frontend | Next.js 15 (static export) |
| UI Components | shadcn/ui + Radix UI |
| Styling | Tailwind CSS v4 |
| Database | SQLite via `@tauri-apps/plugin-sql` |
| State Management | Zustand |
| CSV Parsing | Papa Parse |

## Database Schema

```
platforms           — Platform definitions (auto-detected from URLs)
categories          — Top-level categories
subcategories       — Sub-categories linked to a category
tags                — Color-coded tags
credentials         — Main credential table (all types, archive, priority)
credential_tags     — Many-to-many: credentials ↔ tags
contacts            — Phone numbers and email addresses
credential_contacts — Many-to-many: credentials ↔ contacts
```

## Credential Types

| Type | Description |
|------|-------------|
| `password` | Standard website/app password |
| `api_key` | API key |
| `api_secret` | API key + secret pair |
| `private_key` | Private key (with optional public key & passphrase) |
| `token` | Access token (with optional type & expiry) |
| `wifi` | WiFi password (with security type) |
| `note` | Secure text note |
| `other` | Generic credential |

## Chrome Import

1. Open Chrome → Settings → Autofill → Password Manager → Settings
2. Export passwords as CSV
3. In ZPassword, click the **Upload** icon in the toolbar
4. Select your CSV file — all valid entries are previewed before import

## Development

```bash
# Install dependencies
pnpm install

# Start dev server (Tauri + Next.js)
pnpm tauri dev

# Build for production
pnpm tauri build
```

### Prerequisites

- [Rust](https://rustup.rs/) (stable)
- [Node.js](https://nodejs.org/) 18+
- [pnpm](https://pnpm.io/)

## Data Storage

All data is stored in the OS application data directory:

| OS | Path |
|----|------|
| macOS | `~/Library/Application Support/com.zpassword.dev/zpassword.db` |
| Windows | `%APPDATA%\com.zpassword.dev\zpassword.db` |
| Linux | `~/.local/share/com.zpassword.dev/zpassword.db` |

## Security Notes

- Data is stored in plaintext SQLite locally — **do not place the database on shared or cloud-synced drives**
- Secret fields are visually masked in the UI; clipboard is used for copying values
- Future versions will add at-rest encryption

## License

MIT
