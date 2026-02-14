# Structural Load Tool (MVP)

This repository contains a browser-based MVP for calculating column tributary area and preliminary load combinations from a **scaled PDF plan view**.

## What this MVP can do

1. Import a PDF plan (first page rendered in browser).
2. Set scale by either:
   - picking a ratio (`1:20`, `1:50`, `1:100`, `1:200`), or
   - calibrating from a known distance (click two points and enter real-world distance in meters).
3. Draw one editable polygon for a tributary area.
   - vertices are shown with draggable handles,
   - region is filled with configurable color and transparency.
4. Compute enclosed area (m²).
5. Enter dead/live/snow area loads and get:
   - per-load contributions to the selected area,
   - a simple Finnish-style ULS preview (`1.15*G + 1.5*Q + 1.5*S`).

## Notes

- This is intentionally a **simple first step** (single area region, first PDF page).
- It is not a code-checking engine and does not replace structural design software.
- Combination logic is kept editable and visible so you can tune it to your National Annex requirements.

## Run

This is a static app. Open `index.html` in a browser.

For best PDF loading compatibility, serve it from a local HTTP server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Windows one-click run (.bat)

If you don't like terminals, use the included launcher:

1. Put all files in one folder (`index.html`, `app.js`, `styles.css`, `run-app-windows.bat`).
2. Double-click `run-app-windows.bat`.
3. Your browser will open automatically at `http://localhost:8080`.
4. Keep the black command window open while using the app.
5. To stop the app, close that black window.

If Windows says Python is missing, install Python and select **Add python.exe to PATH** during installation.

