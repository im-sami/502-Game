# 502 Card Arena

A mobile implementation of the **502** shedding card game built with **React Native**, **Expo**, and **TypeScript** — featuring a Studio Ivory & Terracotta tabletop UI, **Reanimated 4** + **Lottie** animations, **Play vs AI (1–5 bots)** and **Local Pass & Play (2–6 players)** modes, and optional **Firebase Firestore** match history sync.

![React Native](https://img.shields.io/badge/React%20Native-0.88-20232A?style=flat-square&logo=react)
![Expo](https://img.shields.io/badge/Expo-58-000020?style=flat-square&logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript)
![Reanimated](https://img.shields.io/badge/Reanimated-4.7-6E40C9?style=flat-square)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=flat-square&logo=firebase)

---

## Screenshots

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/01_home_screen.png" alt="Home Setup Screen" width="100%" /></td>
    <td width="25%"><img src="docs/screenshots/03_gameplay_table.png" alt="Tabletop Gameplay" width="100%" /></td>
    <td width="25%"><img src="docs/screenshots/04_scoreboard_modal.png" alt="Live Scoreboard Modal" width="100%" /></td>
    <td width="25%"><img src="docs/screenshots/05_gameplay_in_progress.png" alt="Gameplay in Progress" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Match Setup</b><br/>Play vs AI or Pass &amp; Play</sub></td>
    <td align="center"><sub><b>Tabletop Arena</b><br/>Custom cards &amp; stack badges</sub></td>
    <td align="center"><sub><b>Live Scoreboard</b><br/>502 elimination standings</sub></td>
    <td align="center"><sub><b>Turn Action</b><br/>Reanimated hand choreography</sub></td>
  </tr>
</table>

---

## Key Features

- **Play vs AI & Pass-and-Play:** Compete solo against **1–5 strategic AI opponents** (`src/engine/ai.ts`) or pass the device locally with **2–6 human players** using a turn-privacy veil (`PassDeviceOverlay.tsx`).
- **Complete 502 Rules Engine (`src/engine/rules.ts`):** Pure, immutable game state verified by automated unit and 50-match stress tests (`rules.test.ts`):
  - **Match any suit or rank** on the discard pile, with a neutral start card check.
  - **`7♥`** — Instant round win.
  - **`A♠`** — Forces the next player to pass (`5`-card counter).
  - **`2`** — Draw-two penalty (stackable).
  - **`8`** — Skips the next player (counterable).
  - **`Jack`** — Wild card with interactive 4-suit selector (`SuitPickerModal.tsx`).
  - **502 Point Elimination & Winner Immunity:** Cards left in hand add to each player's total (`7♥` / `A♠` = 100, `2` / `8` / `J` = 30, other Aces = 20, `10` / `Q` / `K` = 10, others = 5) until a player crosses 502 points.
- **UI-Thread Animations & Haptics:**
  - `react-native-reanimated` springs, playable card lift, invalid-tap shake, layout transitions, and floating turn announcements.
  - `@animatereactnative/stagger` entrance choreography across setup and summary modals.
  - `lottie-react-native` confetti celebrations and radial card sparkle bursts.
- **Offline-First Match History:** Saves completed match records locally via `AsyncStorage` and syncs to **Cloud Firestore** when Firebase environment variables are configured.

---

## Quick Start

### Prerequisites

- **Node.js** 20+ and **npm**
- **Expo Go** (iOS / Android), Android Emulator, or Xcode iOS Simulator

### Installation & Run

```bash
git clone https://github.com/im-sami/502-Game.git
cd 502-Game
npm install
npx expo start
```

Scan the QR code in **Expo Go** or press `a` (Android), `i` (iOS), or `w` (Web).

### Run Automated Tests & Typecheck

```bash
# Rules edge-case suite + 50 simulated multi-player AI matches
npx tsx --test src/engine/rules.test.ts

# TypeScript check
npx tsc --noEmit
```

---

## Optional: Cloud Firestore Match History Sync

Without Firebase config, match history works locally via `AsyncStorage`. To enable cloud sync:

1. Create a Firebase project and enable **Cloud Firestore**.
2. Copy `.env.example` to `.env` in the repository root and fill in your Firebase Web App credentials:
   ```bash
   cp .env.example .env
   ```
   Variables: `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`.
3. Configure Firestore security rules for the `matchHistory` collection, then restart Expo (`npx expo start -c`).

---

## Project Architecture

```text
502-Game/
├── App.tsx                       # Root navigation between Home, Tabletop & Match History
├── assets/                       # App icons, splash & Lottie JSON effects (confetti, sparkle)
├── docs/screenshots/             # Mobile UI captures
└── src/
    ├── engine/
    │   ├── types.ts              # Core card, player & GameState interfaces
    │   ├── deck.ts               # 52-card deck, Fisher-Yates shuffle & scoring values
    │   ├── rules.ts              # Immutable 502 rules engine (stacking, wilds, elimination)
    │   ├── ai.ts                 # Multi-bot tactical AI opponent
    │   └── rules.test.ts         # Engine unit tests & 50-match simulation suite
    ├── screens/                  # HomeScreen, GameScreen, HistoryScreen
    ├── components/               # PlayingCard, OpponentSeat, modals, GameAnnouncements & LottieEffect
    ├── config/firebase.ts        # Safe Firebase v13 initialization
    ├── services/historyService.ts# Firestore + AsyncStorage persistence layer
    └── theme/theme.ts            # Studio Ivory & Terracotta design tokens
```

---

## License

MIT
