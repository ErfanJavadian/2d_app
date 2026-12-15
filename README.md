# MotionForge 2D

A browser-based starting point for an independent 2D animation studio.

## Current prototype

- Canvas drawing tools: select, pencil, rectangle, ellipse, line, and text
- Fill and stroke colors, stroke width, and opacity controls
- Undo and redo
- Frame timeline with playhead, frame stepping, and FPS setting
- Basic playback preview timeline
- Export the current canvas as PNG
- Save and reopen projects as JSON files

## Run locally

No build step or package installation is required.

1. Clone or download this repository.
2. Open `index.html` in a modern browser.

For a local development server, run:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Current scope and next milestones

This is an early functional prototype, not yet a production animation engine. The timeline currently provides frame navigation and playback timing; it does not yet interpolate animated properties or export video/GIF.

Planned development:
1. Object model, selection transforms, and robust editing history
2. Real per-layer tracks and keyframe interpolation
3. Scene and asset management
4. Onion skinning, rigging, and reusable character assets
5. GIF/video rendering and export pipeline
6. Automated tests, accessibility, and desktop packaging

## Project format

Projects are JSON files with the `MotionForge2D` format identifier. The format is versioned to support future migrations.
