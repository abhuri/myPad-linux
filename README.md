# myPad Linux

myPad Linux is a local-first scratchpad for Ubuntu/Linux, built with Tauri,
React, TypeScript, Vite, and CodeMirror.

Debian package name: `my-pad`  
Target version: `0.1.0`

## Features

- In-app note tabs with automatic session restore.
- Plain-text editing with Markdown helpers.
- Save / Save As for `.txt`, `.md`, and `.markdown` files.
- Light/dark theme, font controls, word wrap, line numbers, and zoom.
- Local-only storage. No telemetry, sync, or server.

## Requirements

- Ubuntu 22.04 or newer.
- Node.js 20 or newer.
- Rust stable.
- Tauri Linux build dependencies:

```bash
sudo apt-get update
sudo apt-get install -y \
  build-essential curl file libayatana-appindicator3-dev librsvg2-dev \
  libssl-dev libwebkit2gtk-4.1-dev patchelf wget
```

## Development

Install dependencies:

```bash
npm ci
```

Run the web UI only:

```bash
npm run dev
```

Run the Tauri app:

```bash
npm run tauri:dev
```

Run tests and frontend build:

```bash
npm test
npm run build
```

Build Linux packages:

```bash
npm run tauri:build
```

Expected release artifacts are written under:

```text
src-tauri/target/release/bundle/
```

## Install

After a Tauri build, install the newest Debian package:

```bash
./scripts/install-deb.sh
```

The target Debian package is `my-pad` version `0.1.0`; generated `.deb`
files are written to `src-tauri/target/release/bundle/deb/`.

To uninstall:

```bash
sudo apt remove my-pad
```

## Local Data

Tauri builds store the session JSON at:

```text
$XDG_DATA_HOME/myPad/session.json
```

If `XDG_DATA_HOME` is not set, the fallback path is:

```text
~/.local/share/myPad/session.json
```

Browser-only development uses `localStorage` key `mypad.session` instead.

## Repository Notes

- `src/` contains the React editor UI, session model, and tests.
- `src-tauri/` contains the Tauri shell and Rust commands for session/file IO.
- `dist/`, `node_modules/`, Tauri build outputs, and generated schemas are not
  source files and should not be committed.

## License

MIT License. See `LICENSE`.
