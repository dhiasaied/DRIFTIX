<div align="center">

# DRIFTIX

**A cardboard kart racer that runs in the browser.**

![React](https://img.shields.io/badge/React-19-2b2119?logo=react)
![Three.js](https://img.shields.io/badge/Three.js-0.170-2b2119?logo=threedotjs)
![Vite](https://img.shields.io/badge/Vite-6-2b2119?logo=vite)
![GSAP](https://img.shields.io/badge/GSAP-3-2b2119?logo=greensock)

![DRIFTIX start line](docs/screenshots/hero.jpg)

</div>

## Table of Contents

- [Project Name](#project-name)
- [Overview](#overview)
- [Project Objectives](#project-objectives)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [UI/UX Design](#uiux-design)
- [Project Architecture](#project-architecture)
- [Installation](#installation)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Screenshots & Preview](#screenshots--preview)
- [Video Presentation](#video-presentation)
- [Performance & Optimization](#performance--optimization)
- [Responsive Design](#responsive-design)
- [Security](#security)
- [Future Improvements](#future-improvements)
- [Author](#author)
- [License](#license)

## Project Name

**DRIFTIX**, a 3D cardboard kart racing game for the web.

## Overview

DRIFTIX turns a craft workbench into a racetrack. Eight cardboard karts race over corrugated roads, bridges and vertical loops, between foam blocks, paper trees and oversized stationery.

The project has two connected parts that share one 3D scene:

1. **A scroll-driven landing page.** The camera travels through the workshop as the visitor scrolls, from the start line to the garage, the track overview, a live chase and the item crates.
2. **A complete racing game.** It includes a drift-and-boost driving model, computer opponents, items, three game modes and a full race HUD.

The visual direction was inspired by [a cardboard racing game shared by David Ronai](https://www.linkedin.com/posts/davidronai_threejs-gamedev-browsergame-ugcPost-7530916624543961088-096c/). DRIFTIX is an independent implementation: its models, textures, tracks, sounds and code were created for this project, and the repository contains no imported 3D models, texture images or audio files.

## Project Objectives

- Deliver a polished 3D game that runs directly in the browser, with nothing for the player to install.
- Build a convincing handmade world entirely from code.
- Make drifting easy to start and rewarding to master.
- Keep the experience usable on desktop, tablet and phone, including integrated graphics.
- Maintain a clear separation between game logic, 3D rendering and user interface.

## Features

### Racing

| Feature | Description |
| --- | --- |
| Drift charging | Hold a drift to build three levels of charge, shown by blue, orange and pink sparks. Release to receive a boost. |
| Rocket start | Press the accelerator during the last second of the countdown for a faster launch. |
| Computer opponents | Seven rivals follow a racing line, avoid obstacles, drift, use items and adapt slightly to the player's position. |
| Collisions | Karts push each other according to their weight, and rails slow them down on impact. |
| Boost pads and buttons | Pads give a burst of speed. Collected sewing buttons raise top speed, up to ten. |
| Moving hazards | A tape roll, a thread spool or marbles roll across the road, depending on the track. |

### Tracks

| Track | Difficulty | Character |
| --- | --- | --- |
| Matboard Run | Easy | Daylight, a bridge, a vertical loop and a fast straight |
| Parcel Heights | Medium | Golden hour, a raised section and stacks of shoeboxes |
| Lamplight Eight | Hard | Night, a figure of eight with a bridge and a loop, lit by bulbs |

### Karts

| Kart | Speed | Acceleration | Drift | Weight |
| --- | :---: | :---: | :---: | :---: |
| Flatpack | 3 | 3 | 3 | 3 |
| Courier | 5 | 2 | 2 | 5 |
| Foldwing | 3 | 3 | 5 | 2 |
| Rollo | 2 | 5 | 4 | 1 |

Every kart is available in eight paint colours.

### Items

| Item | Effect |
| --- | --- |
| Rubber band | A 1.5-second speed boost |
| Sticky tape | A trap dropped behind the kart that spins whoever hits it |
| Paper plane | Follows the track towards the kart in front |
| Bubble wrap | Six seconds of protection, removed by the first hit |

### Game modes

- **Quick race:** eight karts and three laps on the selected track.
- **Cardboard Cup:** all three tracks in sequence, with points and overall standings.
- **Time trial:** a solo run against the clock with one rubber band.

### Experience

- Interactive garage with a turntable that can be dragged and a kart that reacts to clicks
- Live track switching, including lighting and scenery
- HUD with race order, minimap, lap timer, speedometer, drift charge, drift points and item slot
- Synthesised engine, effects and music, with a sound toggle
- Keyboard, gamepad and touch controls
- Best race and lap times, kart, paint and sound preference saved locally
- Automatic pause when the browser tab is hidden

## Technologies Used

| Technology | Role |
| --- | --- |
| [React 19](https://react.dev/) | User interface and scene composition |
| [Vite 6](https://vite.dev/) | Development server and production build |
| [Three.js](https://threejs.org/) | WebGL rendering, geometry, materials and shadows |
| [React Three Fiber](https://r3f.docs.pmnd.rs/) | React renderer for Three.js |
| [Drei](https://drei.docs.pmnd.rs/) | Environment lighting and performance monitoring |
| [React Postprocessing](https://react-postprocessing.docs.pmnd.rs/) and `postprocessing` | Bloom, vignette and tone mapping on the high quality tier |
| [GSAP](https://gsap.com/) with ScrollTrigger | Interface animation, scene transitions and HUD updates |
| [Lenis](https://lenis.darkroom.engineering/) | Smooth scrolling |
| [Zustand](https://zustand.docs.pmnd.rs/) | Application state |
| [Fontsource](https://fontsource.org/) | Self-hosted Londrina Solid and Patrick Hand fonts |
| Web Audio API | Real-time sound synthesis |
| Canvas 2D API | Procedural textures |

## UI/UX Design

The interface looks like it was made on the same table as the karts.

- **Materials:** corrugated card, torn edges, packing tape and paper notes replace conventional panels.
- **Typography:** Londrina Solid resembles cut-out lettering and is used for titles and numbers. Patrick Hand is used for notes and body text.
- **Colour:** kraft brown and cream form the base, with red, blue, yellow and teal taken from the foam blocks.
- **Motion:** two cardboard flaps cover each change between the landing page and a race. Boosts widen the field of view and add speed lines.
- **Feedback:** charge level is communicated through spark colour, tyre trails, a progress bar and sound.
- **Accessibility:** semantic landmarks, labelled controls, visible keyboard focus, focus trapping in dialogs and support for `prefers-reduced-motion`.

### Controls

| Action | Keyboard | Gamepad (standard layout) | Touch |
| --- | --- | --- | --- |
| Accelerate | `W` or `↑` | Bottom face button or right trigger | Automatic |
| Brake and reverse | `S` or `↓` | Right face button or left trigger | Brake button |
| Steer | `A` `D` or `←` `→` | Left stick | Steering slider |
| Drift | `Space` | Right bumper | Drift button |
| Use item | `E`, `Shift` or `Enter` | Left face button or left bumper | Item button |
| Pause | `Esc` or `P` | Menu button | Pause button |

## Project Architecture

Game logic, rendering and interface are independent layers. The engine is plain JavaScript holding mutable data, so a race never triggers a React render on every frame.

```mermaid
flowchart LR
    Input[Keyboard, gamepad, touch] --> Engine
    Data[Tracks, karts, items] --> Engine
    Engine[Game engine<br/>60 steps per second] --> Scene[React Three Fiber scene]
    Engine --> HUD[Race HUD]
    Engine -- events --> Audio[Web Audio]
    Engine -- events --> Effects[Particles and camera]
    Store[Zustand store] --> Scene
    Store --> UI[Landing page and dialogs]
    UI --> Flow[Race flow] --> Engine
    Flow --> Store
```

**Track space.** Each track is converted into evenly spaced frames containing a position, direction, up vector and curvature. Karts are simulated by their distance along the lap and their offset from the centre line. As a result, bridges, banked corners and loops use the same driving code as flat road.

**Fixed time step.** The simulation advances in steps of 1/60 second, independent of the display frame rate.

**Single source of truth.** The road mesh, rails, scenery placement, minimap and track cards are all generated from the same track definition.

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) 18, 20, or 22 and later, as required by Vite 6
- npm, included with Node.js
- A browser with WebGL 2 support

### Steps

From the project root, install the dependencies:

```bash
npm install
```

## Getting Started

Start the development server:

```bash
npm run dev
```

The application is served at `http://localhost:5224`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server with hot reloading |
| `npm run build` | Create an optimised production build in `dist/` |
| `npm run preview` | Serve the production build locally on port 5224 |

## Project Structure

```text
driftix/
├── docs/
│   └── screenshots/        Images used in this document
├── public/
│   └── favicon.svg
├── src/
│   ├── data/               Tracks, themes, karts, items, palette, camera shots
│   ├── game/               Engine, physics, opponents, track builder, input
│   ├── lib/                Audio, textures, geometry builder, quality, utilities
│   ├── store/              Application state and race flow
│   ├── styles/             Base, landing page and race styles
│   ├── three/              3D scene components, kart models, materials, camera
│   ├── ui/                 Landing page, HUD, dialogs, loader, icons
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

## Configuration

No environment variables or API keys are required.

| What to change | Where |
| --- | --- |
| Development and preview port | `scripts` in `package.json` |
| Track layout, pads, hazards and scenery density | `src/data/tracks.js` |
| Lighting and atmosphere of each track | `THEMES` in `src/data/tracks.js` |
| Karts, statistics, paints and rivals | `src/data/karts.js` |
| Items and their probabilities | `src/data/items.js` |
| Driving model and drift levels | `src/game/physics.js` |
| Landing page camera positions | `src/data/shots.js` |
| Quality tiers | `src/lib/quality.js` |

The quality tier is detected automatically. It can be forced with a URL parameter:

```text
http://localhost:5224/?quality=low
http://localhost:5224/?quality=medium
http://localhost:5224/?quality=high
```

## Screenshots & Preview

| Garage | Track selection |
| --- | --- |
| ![Kart on the garage turntable](docs/screenshots/garage.jpg) | ![Track selection above the table](docs/screenshots/tracks.jpg) |

| Vertical loop | Lamplight Eight |
| --- | --- |
| ![Kart entering the loop](docs/screenshots/race-loop.jpg) | ![Night race](docs/screenshots/race-night.jpg) |

| Game modes | Cup standings |
| --- | --- |
| ![Game mode selection](docs/screenshots/modes.jpg) | ![Results after the cup](docs/screenshots/results.jpg) |

<div align="center">

**Mobile race view**

<img src="docs/screenshots/mobile.jpg" alt="DRIFTIX on a phone with touch controls" width="280">

</div>

## Video Presentation

A video presentation is not included in the repository at this time.

## Performance & Optimization

- **Instancing:** foam blocks, rails, supports, spectators, crates, buttons and particles are drawn with instanced meshes.
- **Merged geometry:** each kart body, the workshop and the scenery are baked into single vertex-coloured meshes.
- **Quality tiers:** low, medium and high tiers adjust resolution, shadow size, texture filtering, crowd size and airborne dust. Post-processing is reserved for the high tier.
- **Adaptive resolution:** rendering resolution decreases when the frame rate drops.
- **Material scaling:** low and medium tiers use lighter Lambert shading for cardboard surfaces, while the high tier uses physically based materials.
- **Focused shadows:** the shadow area follows the action to keep detail where it is visible.
- **Direct HUD updates:** frequently changing values are written to the DOM without React renders.
- **Code splitting:** Three.js, React Three Fiber and animation libraries are separate chunks. Post-processing is loaded only on the high tier.
- **No downloaded media:** textures, models and audio are generated on the device.

## Responsive Design

| Context | Adaptation |
| --- | --- |
| Desktop | Full navigation, side-by-side content and the complete HUD |
| Tablet and portrait screens | Cards move to the lower part of the screen and the camera reframes the scene above them |
| Phone, portrait | Stacked cards, compact HUD, wider field of view and touch controls |
| Phone, landscape | Reduced card spacing and a dedicated HUD arrangement |

Touch controls appear on touch-capable devices, and safe-area insets are respected on screens with notches.

## Security

- The application is fully client-side. It has no backend, user accounts, forms, analytics or third-party API calls.
- Fonts are bundled with the application, so no external font service is contacted.
- Only preferences and best times are stored, using the browser's `localStorage`. The saved kart and paint are validated before use, and corrupted data falls back to defaults.
- Interface content is rendered through React, without raw HTML injection.
- The repository contains no secrets or credentials.

## Future Improvements

- Two-player split screen
- Ghost replays in time trial
- Additional tracks, karts and items
- Selectable difficulty levels
- Remappable controls
- Automated tests for physics and race logic

## Author

Dhia Eddine Saied - Full Stack Developer and UI/UX Designer

* GitHub: [@dhiasaied](https://github.com/dhiasaied)
* LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia)
* TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
