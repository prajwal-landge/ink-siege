# 🎨 Ink Siege — Premium Tactical Duel

Ink Siege is a fast-paced, premium, tactical territory-control duel between the player (Neon Blue/Custom Skin) and an aggressive AI Bot (Molten Lava/Custom Skin). It features real-time organic ink expansion, gooey blending filters, procedural audio synthesis, and dynamic gameplay modifiers.

Playable smoothly on both mobile touch devices and desktop web browsers.

---

## 🎮 Core Concept & Rules

Two ink sources compete for control of a shared grid arena by spreading expanding, organic ink streams across the map in real time. 

* **The Spreading**: Your core constantly generates pressure. By aiming your core's pointer, you paint a dynamic "ink river" along the direction of your choice, which diffuses outwards.
* **Border Warfare**: When your ink collides with enemy ink, they clash. Boundary cells will decay based on pressure differentials. 
* **The 30% Survival Threshold Rule**: The match is run on a strict countdown timer. When the timer hits zero, **whoever controls less than 30% of the map instantly loses** (mutual elimination is possible if both collapse!). If both are above 30%, the player with the higher percentage wins.

---

## 🕹️ Controls Guide

Ink Siege supports three optimized control schemes:

### 1. 🖱️ Mouse Dragging (Desktop)
* Click and hold your core, then drag to reposition it.
* Repositioning is constrained to your own healthy ink territory.
* Use your cursor position to aim the ink stream direction.
* **Ink Burst**: Press the `SPACEBAR` or click the **INK BURST** button in the HUD to launch a projectile that explodes on impact, painting a large circle of territory.

### 2. ⌨️ Keyboard Movement (Desktop)
* Use `WASD` or `Arrow Keys` to move your core smoothly within your territory. Core movement is normalized for diagonal speed consistency.
* Use your mouse cursor to point the direction of your ink stream.
* Press `SPACEBAR` to fire your **Ink Burst**.

### 3. 📱 Mobile Touch Controls
* Touch and slide the core to glide it across your territory.
* Drag your finger away from the core to set the stream direction (aim vector guide).
* Tap the **INK BURST** button to fire your projectile.
* Native browser scrolling and zoom gestures are automatically intercepted to keep your focus on the board.

---

## ⚡ Dynamic Grid Power-Ups

Power-ups spawn periodically on the board every 9–14 seconds (max 3 concurrently). Claim them by spreading ink over their cells or moving your core near them:

| Power-Up | Color | Effect |
| :--- | :--- | :--- |
| **⚡ Speed Boost** | Yellow | Multiplies ink spread speed by **2.2x** for 5.5 seconds. |
| **🌀 Burst Overload** | Cyan | Resets Burst cooldown immediately and boosts cooldown recovery by **2.5x** for 6.5 seconds. |
| **❄️ Freeze** | Blue | Freezes the opponent's core in place and disables their ink stream vector for 4.5 seconds. |
| **🛡️ Core Shield** | Fiery Orange | Reduces enemy border decay rates to **0.1x** (making your ink territory virtually immune to dry-up clashes) for 6.5 seconds. |

*Active power-up states are represented by colored pulsing neon rings around the core, rising text alerts, and specific arpeggio chime sweeps.*

---

## 🧠 AI Bot Difficulty & Personalities

You can configure the match to face different levels of AI:
* **Easy**: Slow movement, high decision delay, rarely uses ink bursts.
* **Medium**: Balanced expansion and target prioritization.
* **Hard**: Rapid territorial cutoffs and strategic bursts.
* **Insane**: Bounding-box optimized high-frequency ticks, highly aggressive target tracking.

### Bot Styles:
* **Aggressive**: Steers directly towards your core and high-density borders.
* **Defensive**: Captures strategic bottlenecks and fills neutral gaps.
* **Unpredictable**: Dynamically shifts between styles mid-match.
* **Power-up Hunters**: The bot AI will actively aim at and steer towards nearby spawned power-ups to steal them from you!

---

## 🚀 Vercel Deployment

Ink Siege deploys cleanly on Vercel with zero manual configuration, database requirements, or env vars:

1. **Import the repository**: Connect your GitHub, GitLab, or BitBucket repository to Vercel.
2. **Framework Auto-detect**: Vercel automatically detects `Vite` as the build tool.
3. **Build Settings**: The default parameters are pre-configured:
   * **Build Command**: `npm run build` (runs `node build.js` to compile asset links)
   * **Output Directory**: `dist`
4. **Deploy**: Click **Deploy** and your game is live!

---

## 💻 Local Development

To run the project locally:

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the hot-reloading dev server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.
