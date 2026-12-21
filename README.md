# MYTH: The Fallen Lords — Web Prototype

A first playable foundation for a modern browser-based tactical battlefield.

## Run locally
- Install Node.js 22+
- Run `npm install`
- Run `npm run dev`
- Open the local URL printed by Vite

## Deploy to GitHub Pages
This repository is configured to publish automatically to:

https://zackgort.github.io/myth-web/

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds the Vite app and publishes the `dist` directory whenever a commit is pushed to `main`.

One-time repository setup:
1. Open **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Open **Actions** and confirm the **Deploy to GitHub Pages** workflow completes successfully.

Vite is configured with the `/myth-web/` base path required by a project Pages site.

## Controls
- Left click: select a friendly unit
- Shift + left click: add/remove selection
- Drag left mouse: box select
- Right click: issue current command
- M / A / H: move / attack / hold command mode
- Space: pause/resume
- Mouse wheel: zoom
- Middle mouse drag: pan

## Current vertical slice
- Three.js WebGPURenderer initialization
- Rapier world initialized with a terrain collider and kinematic unit colliders
- Procedural terrain dressing, tactical camera, roster, selection, orders, basic hostile approach behavior
- Modular project layout ready for dedicated navigation, combat, animation, and campaign systems

WebGL 2 fallback is not currently implemented. Browser compatibility and the production build still need to be verified in the deployment workflow.

This is an original prototype, not a redistribution of Bungie or Project Magma assets. Character geometry is placeholder geometry. The first pass prioritizes the interaction loop and engine foundation.
