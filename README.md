# MYTH: The Fallen Lords — Web Prototype

A first playable foundation for a modern browser-based tactical battlefield.

## Run
- Install Node.js 20+
- `npm install`
- `npm run dev`
- Open the local URL printed by Vite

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
- Three.js WebGPURenderer with automatic WebGL 2 fallback
- Rapier world initialized with a terrain collider and kinematic unit colliders
- Procedural terrain dressing, tactical camera, roster, selection, orders, basic hostile approach behavior
- Modular project layout ready for dedicated navigation, combat, animation, and campaign systems

This is an original prototype, not a redistribution of Bungie or Project Magma assets. Character geometry is placeholder geometry. The first pass prioritizes the interaction loop and engine foundation.