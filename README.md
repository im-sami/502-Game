# 502 Card Arena (React Native / Expo)

A mobile implementation of the **502** card game built with **React Native**, **Expo**, and **TypeScript**, featuring an original **Studio Ivory & Terracotta** tabletop UI, **React Native Reanimated** + **Lottie** animations, **Play vs AI (1–5 bots)** and **Local Pass & Play** modes, and **Firebase Firestore** match score history (with automatic local AsyncStorage fallback).

---

## 1. Quick Start

```bash
npm install
npx expo start
```

Scan the QR code in **Expo Go** (iOS / Android) or press `a` / `w` for Android Emulator / Web.

### Run Engine Unit & AI Stress Tests
```bash
npx tsx --test src/engine/rules.test.ts
```

### Run TypeScript Check
```bash
npx tsc --noEmit
```

---

## 2. Animation Libraries Integrated (`package.json`)
- **`@animatereactnative/stagger`** (from [AnimateReactNative.com](https://www.animatereactnative.com/)): Cascading entrance choreography on the Home setup sections (`HomeScreen.tsx`) and end-of-round player score breakdowns (`RoundSummaryModal.tsx`).
- **`react-native-reanimated` & `react-native-worklets`**: UI-thread `WigglySpringConfig` press feedback, playable card lift, invalid-tap shake, `LinearTransition` hand card reordering (`GameScreen.tsx`), and custom entering/exiting callouts adapted from AnimateReactNative's *Announcements* pattern (`src/components/GameAnnouncements.tsx`).
- **`lottie-react-native`**: Bundled vector celebration confetti (`assets/animations/trophy-confetti.json`) on Round Win & Match Victory modals, plus radial sparkle bursts (`assets/animations/card-sparkle.json`) on special card plays (`7♥`, `A♠`, `2`, `8`, `Jack`).

---

## 3. Firebase Firestore Bonus Task Setup

Match results are always saved locally via `@react-native-async-storage/async-storage` and automatically synced to Cloud Firestore when Firebase environment variables are set.

1. Create a Firebase project and enable **Cloud Firestore**.
2. Create a `.env` file in the project root with your Web App config:
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
   ```
3. Add Firestore rules allowing read/write on the `matchHistory` collection for testing/demo:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /matchHistory/{docId} {
         allow read, write: if true;
       }
     }
   }
   ```
4. Restart Expo (`npx expo start -c`). Completed matches will show **"Saved to Firebase Firestore"** and appear in **Match Score History**.

---

## 4. File-by-File Viva Guide

| File | Purpose |
|---|---|
| `App.tsx` | Root component wrapping the app in `GestureHandlerRootView` and `SafeAreaProvider`, switching cleanly between `HomeScreen`, `GameScreen`, and `HistoryScreen`. |
| `index.ts` | Entry point importing `react-native-gesture-handler` and registering `App` with Expo. |
| `src/engine/types.ts` | TypeScript interfaces for cards, players, pending penalties, round summaries, match records, and overall `GameState`. |
| `src/engine/deck.ts` | 52-card deck creation, Fisher-Yates shuffle, Neutral Start Card check, official 502 card point values (`7♥`/`A♠`=100, `2`/`8`/`J`=30, other `A`=20, `10`/`Q`/`K`=10, others=5), and hand sorting. |
| `src/engine/rules.ts` | Pure, immutable 502 game rules engine: dealing, suit/rank matching, Jack suit demand, `7♥` instant win, `2` stacking, `A♠` fixed-5 pass, `8` auto-skip & counter, final-card penalty draw, `502` elimination with Winner Immunity, and lowest-score round starter. |
| `src/engine/ai.ts` | Strategic AI opponent decision maker (evaluates safe counters, `7♥` timing, high-point shedding, and optimal Jack suit selection). |
| `src/engine/rules.test.ts` | Automated test suite verifying every rule edge case plus 50 full simulated multi-player AI matches. |
| `src/theme/theme.ts` | Original Studio Ivory & Terracotta color palette, radii, spacing, and shadows. |
| `src/config/firebase.ts` | Modular Firebase v13 initialization (`getFirestore`) with safe unconfigured-state detection. |
| `src/services/historyService.ts` | Saves and fetches `MatchRecord` entries using Cloud Firestore + AsyncStorage offline cache. |
| `src/components/LottieEffect.tsx` | Wrapper around `lottie-react-native` for bundled JSON animations (with Web fallback). |
| `src/components/GameAnnouncements.tsx` | Floating special-card announcement pills adapted from AnimateReactNative's custom Reanimated layout animation. |
| `src/components/PlayingCard.tsx` | Animated playing card component with face-down card back, special badges, lift/spring/shake Reanimated transitions, and haptics. |
| `src/components/OpponentSeat.tsx` | Compact opponent card showing name, card count, pulsing active turn indicator, and `score / 502` progress bar. |
| `src/components/SuitPickerModal.tsx` | 4-suit selector modal opened when playing a Jack. |
| `src/components/ScoreboardModal.tsx` | Live standings and round-by-round score history sheet accessible mid-match. |
| `src/components/RoundSummaryModal.tsx` | End-of-round breakdown showing each player's remaining cards, points added, eliminations, and Winner Immunity. |
| `src/components/MatchOverModal.tsx` | Match champion celebration modal with Lottie confetti, final rankings, Firestore sync status, and replay buttons. |
| `src/components/PassDeviceOverlay.tsx` | Privacy screen between turns in Pass & Play mode. |
| `src/screens/HomeScreen.tsx` | Match setup screen for selecting Play vs AI (1–5 bots) or Pass & Play (2–6 players). |
| `src/screens/GameScreen.tsx` | Main interactive tabletop screen managing turns, AI scheduling, animations, modals, and match persistence. |
| `src/screens/HistoryScreen.tsx` | Score History screen loading past matches from Firestore / local storage with pull-to-refresh. |
