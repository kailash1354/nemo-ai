# Nemo AI — Humanity Founders Assignment

AI-powered personal finance companion built with React Native + Expo by Kailash Aghav.

## Features
- Auth (email/password prototype, profile stored on-device)
- Onboarding: name, age, income, rent/food/travel/bills/fun/other expenses, savings goal + timeline
- Dashboard: money left, savings rate, safe daily spend, expense breakdown bars
- Personalised insights computed from the user's real numbers (tap to hear Nemo speak)
- AI chat with full financial context (saving, goal affordability, daily budget, cuts, investing basics)
- Voice: speech recognition on web build, text-to-speech replies on all platforms
- Plan: goal tracker, 50/30/20 check, emergency-fund target

## Run
```bash
npm install
npx expo start        # scan QR with Expo Go (Android/iOS)
npx expo start --web  # web build with voice input
```

## APK
```bash
npm i -g eas-cli
eas login
eas build -p android --profile preview
```
(`eas.json` preview profile produces an installable APK.)

## Honest notes
- Chat brain is a context-aware rule engine over the user's profile (no API key needed, works offline); swapping in Gemini/OpenAI is a one-function change in `src/finance.ts` (`nemoReply`).
- Auth is a local prototype, not a production backend.
