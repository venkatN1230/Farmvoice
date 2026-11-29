# FarmVoice

**FarmVoice** is a multilingual, voice-first AI agricultural machinery assistant built for Indian farmers. It combines spoken and text-based guidance across six languages with specialist AI chat, real-time bidirectional voice streaming, visual media creation, interactive 3D machinery inspection, and a 3D irrigation game.

---

## Core Features

### 1. Multilingual Voice Assistant (`HomeView` & `ConversationView`)
- **6 Supported Languages**: Malayalam (`ml`), Tamil (`ta`), Telugu (`te`), Kannada (`kn`), Hindi (`hi`), and English (`en`).
- **Speech-to-Text & Text-to-Speech**: Microphone capture transcribed server-side (`gemini-3.5-transcribe`), conversational replies via Gemini (`gemini-4-hydrogen` with automatic fallback to `gemini-3.1-flash-lite`), and spoken responses (`gemini-3.8-flash-lite-tts`) with browser speech fallbacks.
- **Dedicated Advisory Modes**:
  - **Equipment Advisor**: Guides machinery selection (pumps, power tillers, sprayers, tractors) one simple question at a time, presenting structured specification, pros/cons, and estimated price range cards.
  - **Understand My Machine**: Explains horsepower, engine types, and components using everyday farm analogies.
  - **Operation & Maintenance**: Step-by-step operating controls and safety-first maintenance checks.
- **Offline Quick Tips**: Static agricultural machinery safety and care cards available immediately in the farmer's selected language.

### 2. Specialist AI Chatbot (`SpecialistChatbotView`)
- **Selectable Specialist Roles**:
  - Crop & Soil Agronomist
  - Machinery Diagnostics Engineer
  - Irrigation & Pump Planner
  - Quick Farm Companion
- **Selectable Gemini Models**: `gemini-4-hydrogen` (default), `gemini-3.1-flash-lite`, `gemini-4-neon`, and `gemini-4-carbon`.
- **Thread Management**: Local session persistence with automatic Firestore sync when signed in.

### 3. Real-Time Live Voice Stream (`LiveVoiceView`)
- **Bidirectional WebSocket Audio (`/live`)**: Powered by `gemini-3.8-live`.
- Streams `16kHz` PCM microphone input and plays gapless `24kHz` PCM responses with barge-in interruption support, voice selection (`Zephyr`, `Kore`, `Puck`, `Charon`, `Fenrir`), and live transcripts.

### 4. FarmVisual Media Studio (`MediaStudioView`)
- **Image Creation & Editing**: Generate new agricultural visuals or edit uploaded photos with `gemini-nano-banana-2.1` via the `@google/genai` Interactions API (`1:1`, `16:9`, `9:16`, `4:3` at `1K`/`2K`).
- **Image-to-Video Animation**: Animate uploaded farm machinery or crop photos into `5s` or `10s` (`16:9` / `9:16`) video clips using `gemini-omni-1.2-flash`.

### 5. Interactive 3D Equipment Inspector (`Scene3DView`)
- Built with **Three.js** (`RoomEnvironment`, `ACESFilmicToneMapping`, damped `OrbitControls`, and software-WebGL fallback handling).
- Orbit and click components on procedural multi-part 3D models: **Compact 35 HP Utility Tractor**, **Centrifugal Surface Irrigation Pump**, and **Wind-Assisted Borewell & Cistern**.

### 6. Harvest Run 3D (`HarvestGameView`)
- Full-viewport 3D tractor and irrigation valley game built in Three.js.
- Drive with `WASD`/Arrow keys (or touch controls), spray water with `Space` to hydrate parched crop plots, refill at the central windmill well, and evade three hazard types (`chaser`, `patrol`, `orbiter`).
- Supports `?view=game3d&autostart=1`, `Esc`/`P` pause menu, `M` mute toggle, procedural Web Audio SFX, and Firestore leaderboard submission for signed-in users.

### 7. Accounts & Persistence (Firebase Auth & Firestore)
- Google Sign-In (`signInWithPopup`) synced to Firestore (`/users/{userId}`, saved conversations/messages, studio asset metadata logs, and game leaderboard scores), validated by `firestore.rules` and `firebase-blueprint.json`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion |
| **3D & Audio** | Three.js (`OrbitControls`, `RoomEnvironment`, `InstancedMesh`), Web Audio API |
| **Backend** | Node.js, Express 4, `ws` WebSockets, `tsx` |
| **AI SDK** | `@google/genai` (`generateContent`, `interactions.create`, `live.connect`) |
| **Auth & Database** | Firebase Authentication (Google Sign-In), Cloud Firestore |

---

## Project Structure

```text
├── server.ts                  # Express server, Vite middleware, REST endpoints & /live WebSocket bridge
├── Dockerfile                 # Multi-stage/production container build for FarmVoice
├── docker-compose.yml         # One-command container startup on port 3000
├── .dockerignore              # Excludes node_modules, build outputs, and local secrets
├── index.html                 # App entry HTML & metadata
├── metadata.json              # App title, description, microphone permissions & capabilities
├── firebase-blueprint.json    # Firestore data schema & entity definitions
├── firestore.rules            # Firestore security rules
├── eslint.config.mjs          # ESLint config for Firestore security rules
├── .env.example               # Environment variable template (optional)
└── src/
    ├── App.tsx                # Workspace router, FarmVoice state & FirebaseProvider integration
    ├── main.tsx               # React root wrapped with ErrorBoundary
    ├── types.ts               # Shared TypeScript interfaces and view types
    ├── components/
    │   ├── TopBar.tsx         # Primary navigation, language selector & Google Sign-In menu
    │   ├── HomeView.tsx       # Voice hero, Quick Tips, module & Studio/3D Lab launchers
    │   ├── ConversationView.tsx
    │   ├── EquipmentCard.tsx
    │   ├── SpecialistChatbotView.tsx
    │   ├── LiveVoiceView.tsx
    │   ├── MediaStudioView.tsx
    │   ├── Scene3DView.tsx
    │   ├── HarvestGameView.tsx
    │   └── ErrorBoundary.tsx
    ├── contexts/
    │   └── FirebaseContext.tsx
    ├── hooks/
    │   └── useVoiceEngine.ts
    ├── lib/
    │   └── firebase.ts        # Firebase SDK init & Firestore persistence helpers
    ├── three/
    │   └── farmModels.ts      # Procedural Three.js models & WebGL environment helpers
    └── utils/
        ├── farmvoice.ts       # Multilingual strings, system instructions & storage helpers
        ├── chatbotModels.ts   # Specialist roles & Gemini model registry
        ├── harvestGameLogic.ts# Deterministic game physics, crop & hazard simulation
        ├── soundFx.ts         # Web Audio synthesizer
        └── *.test.ts          # Node test runner unit tests
```

---

## Getting Started

### Quick Start with Docker (Recommended)
Start FarmVoice with one command—no `.env` file or secret keys required to open and explore the app:

```bash
docker compose up --build
```

Then open **http://localhost:3000** in your browser.
- The main screen, 6-language interface, offline **Quick Tips**, **3D Machinery Inspector**, and **Harvest Run 3D** game run out of the box without any API keys.
- To enable Gemini AI chat, live voice, and media studio features, optionally pass `GEMINI_API_KEY`:
  ```bash
  GEMINI_API_KEY="YOUR_GEMINI_API_KEY" docker compose up --build
  ```

### Run Without Docker (Node.js)
#### Prerequisites
- **Node.js** 20+
- *(Optional)* A **Gemini API key** (`GEMINI_API_KEY`) for AI endpoints (if unset, the app boots normally and displays a `"GEMINI_API_KEY is not set"` notice when an AI feature is triggered).

#### 1. Install Dependencies
```bash
npm install
```

#### 2. Configure Environment Variables (Optional)
Copy `.env.example` to `.env` if you want to provide a Gemini API key:
```bash
cp .env.example .env
```

```env
PORT="3000"
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

> **Note on Paid-Tier Models**: Features powered by `gemini-nano-banana-2.1` (Media Studio image creation/editing), `gemini-omni-1.2-flash` (image-to-video animation), `gemini-4-neon`, and `gemini-4-carbon` require a billing-enabled Gemini API key with sufficient quota. Standard chat (`gemini-4-hydrogen` / `gemini-3.1-flash-lite`) works with standard keys.

#### 3. Run Locally (Development)
```bash
npm run dev
```
The Express + Vite server listens on `http://localhost:3000` (including the `/live` WebSocket endpoint).

#### 4. Build & Run in Production
```bash
npm run build
npm start
```

---

## Backend API & WebSocket Endpoints

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Health check and API key presence check |
| `/api/chat` | `POST` | Structured multilingual machinery assistant chat |
| `/api/specialist-chat` | `POST` | Multi-role specialist chat with selectable Gemini model |
| `/api/transcribe` | `POST` | Speech-to-text audio transcription (`gemini-3.5-transcribe`) |
| `/api/tts` | `POST` | Multilingual text-to-speech synthesis (`gemini-3.8-flash-lite-tts`) |
| `/api/images` | `POST` | Image creation and photo editing (`gemini-nano-banana-2.1`) |
| `/api/videos` | `POST` | Image-to-video animation (`gemini-omni-1.2-flash`) |
| `/live` | `WS` | Real-time bidirectional PCM audio & text stream (`gemini-3.8-live`) |

---

## Testing & Verification

Run TypeScript type-checking:
```bash
npm run lint
```

Run unit tests (multilingual config, specialist model registry, and Harvest Run 3D game logic):
```bash
npx --yes tsx --test src/utils/*.test.ts
```

Validate Firestore security rules with ESLint:
```bash
npx eslint firestore.rules
```

---

## Security Notes
- `GEMINI_API_KEY` is read exclusively on the backend (`server.ts`) and never exposed to client bundles.
- Review `firestore.rules` before deploying broadly to confirm the access boundaries and schema rules match your production setup.
