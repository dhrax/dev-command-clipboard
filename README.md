# Dev Command Clipboard

Dev Command Clipboard is a personal Chromium/Brave Manifest V3 extension for storing, searching, filtering and copying development commands and code snippets.

It is built with plain TypeScript, HTML and CSS. There is no React, Vite, Webpack or bundler. TypeScript is compiled with `tsc`, and the loadable extension is produced in `dist/`.

## Features

- Compact dark popup UI.
- Default catalog of safe, generic developer snippets.
- Search by title, content, description, category and tags.
- Category and tag filters.
- Favorites, quick favorites and favorites-only filtering.
- User-defined snippet collections/workspaces.
- Copy history with recent items and history replay.
- Sorting by favorites first, newest first, recently updated or alphabetical.
- One-click copy for normal snippets.
- Placeholder support for snippets such as `{{ticket}}`, `{{port}}`, `{{profile}}` and `{{url}}`.
- Environment profiles for reusable placeholder values.
- Snippet aliases for faster search and command palette lookup.
- Secret-like content warnings for snippets and imports.
- Create from command helper using local heuristics.
- Per-snippet usage stats and copy-based sorting.
- Built-in compact cheatsheets for common developer topics.
- Create, edit and delete snippets.
- Import, export, restore missing defaults and reset to default snippets.
- Keyboard command to open the extension popup.
- Command palette search with Enter-to-copy and arrow navigation.

## Screenshots

Screenshots can be added here after loading the extension locally.

- Popup overview
- Placeholder copy form
- Import/export controls

## Installation in Brave or Chrome

1. Run the build command:

   ```bash
   npm run build
   ```

2. Open the browser extensions page:

   ```text
   brave://extensions/
   chrome://extensions/
   ```

3. Enable Developer mode.
4. Choose Load unpacked.
5. Select the `dist/` folder.

## Development Setup

Install dependencies:

```bash
npm install
```

Build the extension:

```bash
npm run build
```

After rebuilding, reload the unpacked extension from the browser extensions page.

## Release Process

1. Update source files in `src/` and `public/`.
2. Update `CHANGELOG.md`.
3. Run:

   ```bash
   npm run build
   ```

4. Test the unpacked `dist/` extension in Brave or Chrome.
5. Package the built extension if needed:

   ```powershell
   Compress-Archive -Path dist\* -DestinationPath dev-command-clipboard.zip -Force
   ```

## Default Snippet Categories

- Git
- npm / Node
- Angular
- Java / Maven
- Docker
- Linux / Bash
- Windows / PowerShell
- HTTP / curl
- GitHub Actions
- LaTeX
- Browser extension development

## Cheatsheets

The Cheatsheets view stores compact reference sheets locally and lets you copy individual items. Default sheets cover Git, npm, Docker Compose, Maven, curl, Linux search/file commands, PowerShell port/process commands and LaTeX figures/references.

## Import and Export

Use Export snippets to download all saved snippets as JSON.

Use Import snippets to select a JSON file. Imported snippets are validated, merged with existing snippets and skipped when they duplicate an existing title and content. Duplicate imported IDs are renamed so existing snippets are not overwritten.

Use Restore missing defaults to add any default snippets that are missing. Use Reset to default snippets to replace the current saved list with the built-in default catalog after confirmation.

## Collections and History

Collections group snippets by saved snippet ID without duplicating snippet content. The extension creates useful default collections on first run and lets you create, edit, delete and manage membership for your own collections.

Copy history stores the latest 50 copied items locally and shows recent copies first. Avoid copying or storing secrets, credentials or private data.

## Environment Profiles

Profiles store reusable placeholder values such as `baseUrl`, `frontendUrl`, `port`, `profile` and `url`. The active profile pre-fills matching placeholders when copying a snippet, and values can still be edited before copying.

## Security Note

Do not store secrets, tokens, passwords, credentials or private company data in snippets. Treat snippets as convenience text, not a secure secret store.
