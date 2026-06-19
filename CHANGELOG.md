# Changelog

All notable changes to myPad Linux will be documented in this file.

## 0.1.0 - Unreleased

- Initial Linux/Tauri repository documentation.
- Documented local build, test, package, install, and uninstall commands.
- Documented local session storage path.
- Added Ubuntu GitHub Actions workflow for frontend tests/build and Tauri build.

## 0.1.1 - 2026-06-19

- Fixed numbered-list continuation after demoting with Tab.
- Empty deeply nested numbered items now promote back to the next top-level number before exiting the list.
- Added regression coverage for numbered list demote, continue, nested demote, promote, and exit behavior.

## 0.1.2 - 2026-06-19

- Fixed Enter on the first empty demoted numbered item, so `1.1.` advances to `1.2.` instead of promoting directly to `2.`.
- Kept later empty nested numbered items promoting back to the next top-level number before exiting the list.

## 0.1.3 - 2026-06-19

- Disabled CodeMirror's built-in Markdown Enter keymap so myPad's numbered-list continuation handles Enter first.
- Raised myPad editor shortcuts above Markdown/default keymaps to prevent nested numbered lists from becoming plain indented lines.

## 0.1.4 - 2026-06-19

- Changed empty numbered subitem promotion to move up one level at a time instead of jumping directly to the top-level list.
- First empty child items such as `1.1.1.` now continue to `1.1.2.` before promoting to `1.2.` on the next empty Enter.
