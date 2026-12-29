# JSX Viewer

A lightweight `.jsx` file viewer for Windows with syntax highlighting and live component rendering. Ships as a standalone Electron desktop app with an NSIS installer.

## Features

- **Code View** -- Syntax-highlighted source code with line numbers (Prism.js)
- **Render View** -- Live rendered React component output in the browser
- **Code/Render Toggle** -- Switch between source and rendered views with one click
- **Dark/Light Theme** -- Toggle themes, persisted across sessions
- **Drag & Drop** -- Drop `.jsx`, `.tsx`, `.js`, or `.ts` files onto the viewer
- **Go to Line** -- `Ctrl+G` to jump to a specific line
- **Word Wrap** -- `Alt+Z` to toggle word wrap
- **CLI Launcher** -- Open files from the command line
- **Windows File Association** -- Double-click `.jsx` files to open in the viewer

### Render Mode

Render mode transpiles your JSX (or TSX) in the browser using Babel 8 and renders it with React 19. It includes:

- **Smart stubs** for common components (`Avatar`, `Button`, `LoadingSpinner`, `ErrorMessage`, etc.) that render styled placeholders
- **Auto-stubs** for any unknown component -- displays a labeled dashed-border box
- **Mock `fetch`** -- API calls return sample data so components render without a backend
- **Error boundary** -- Render errors are caught and displayed cleanly

## Usage

### Drag & Drop

Open `viewer.html` in any browser and drag a `.jsx` file onto the window. No setup required.

### CLI

```
node jsx-view.js myfile.jsx
```

Opens the file in your default browser with syntax highlighting. The server auto-shuts down after 5 minutes of inactivity.

Options:

```
node jsx-view.js --port 3000 myfile.jsx
```

### npm link (global command)

```
npm link
jsx-view myfile.jsx
```

### Desktop App (Installer)

Build and run the standalone Electron app:

```
npm install
npm start           # dev mode
npm run dist        # build NSIS installer (dist/JSX Viewer Setup 2.0.0.exe)
```

Pre-built installers are on the [Releases](https://github.com/cervezagua/jsx-viewer/releases) page. The `Windows build` GitHub Actions workflow builds the installer on every pull request and push to `main` (download it from the run's artifacts). Pushing a `v*` tag, e.g. `git tag v2.0.0 && git push origin v2.0.0`, also attaches the installer to a GitHub release for that tag.

The installer registers `.jsx` file association automatically — double-click any `.jsx` file to open it in the viewer. Uninstall via Add/Remove Programs.

### Updating React / Babel

React 19 no longer ships browser UMD builds, so `vendor/react.bundle.js` is built with esbuild. After bumping `react`, `react-dom` or `@babel/standalone` in `package.json`:

```
npm install
npm run vendor      # rebuilds vendor/react.bundle.js and copies babel.min.js
```

Commit the regenerated `vendor/` files so `viewer.html` keeps working without a build step.

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+G` | Go to line |
| `Alt+Z` | Toggle word wrap |
| `Ctrl+F` | Browser find (native) |

## Project Structure

```
jsx-viewer/
  viewer.html      Self-contained viewer (HTML + CSS + JS + Prism.js)
  main.js          Electron main process
  preload.js       Secure IPC bridge (contextBridge)
  jsx-view.js      Node.js CLI launcher (zero npm dependencies)
  vendor/          Offline React 19 bundle + Babel standalone (generated)
  scripts/         build-vendor.js: regenerates vendor/ from node_modules
  assets/          App icon
  package.json     Electron + electron-builder config
```

## Requirements

- Node.js 20+ (for development and CLI mode)
- Any modern browser (for CLI mode only — the desktop app includes its own)

## How It Works

**Code mode** uses Prism.js (embedded, ~25KB) for JSX syntax highlighting with line numbers.

**Render mode** loads the vendored React 19 bundle and Babel standalone, transpiles the JSX source (plus TypeScript for `.ts`/`.tsx` files), strips `import`/`export` statements, resolves component references via a Proxy that auto-generates placeholder stubs, and renders the result with `ReactDOM.createRoot`.

**CLI launcher** reads the target file, injects its content as JSON into `viewer.html` via a `<script>` tag, serves it on a random port, and opens the default browser.

## License

MIT
