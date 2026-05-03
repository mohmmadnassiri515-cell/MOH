# PRD — نبض الحياة (Pulse of Life)

## Vision
Emergency medical monitoring app that connects a patient's wearable (smartwatch) to their phone, detects vital-sign deterioration, and dispatches an immediate alert with full medical context + GPS location to a user-designated emergency contact.

## Core Flows (MVP)
1. **Auth** — Register (name/email/phone/password) → JWT token stored in Keychain/Keystore (expo-secure-store) with AsyncStorage fallback.
2. **Medical setup** (post-register) — Blood type, allergies, medications, chronic conditions, height/weight, DOB, gender, home address, emergency contact (name + phone). Thresholds (BPM min/max, SpO₂ min, temp max).
3. **Live vitals stream** — Frontend simulates connected smartwatch pushing readings every 2.5s (BPM / SpO₂ / temperature / steps). Backend stores each reading and evaluates thresholds.
4. **Auto-alert** — When any reading breaches thresholds, backend creates a critical alert, flags emergency contact as notified, and frontend shows high-priority alert popup.
5. **Manual SOS** — Tab-centered big red button with 3-second haptic countdown; on fire, attaches current vitals + GPS + medical contact and records an alert.
6. **Profile view** — Shows full medical file + recent alerts history; edit button routes back to medical setup.
7. **Settings** — Toggle live stream, view encryption/privacy badges, logout.

## Screens
- Splash (`/`)
- Auth: `/auth/login`, `/auth/register`, `/auth/medical-setup`
- Tabs: `/tabs/home` · `/tabs/vitals` · `/tabs/sos` · `/tabs/profile` · `/tabs/settings`

## Tech
- **Frontend**: Expo Router, React Native 0.81, Reanimated 4, expo-location, expo-secure-store, expo-haptics, react-native-svg, axios
- **Backend**: FastAPI + Motor (MongoDB), bcrypt, PyJWT, cryptography (AES-256-GCM)
- **RTL Arabic** throughout, dark medical-tech theme (deep blue + cyan + red SOS)

## Security & Privacy
- **Passwords**: bcrypt + unique salt per user
- **Session tokens**: JWT (HS256, 30-day) stored in iOS Keychain / Android Keystore
- **Sensitive PHI fields** (emergency contact name/phone, blood type, allergies, medications, chronic conditions, home address) are **encrypted at rest with AES-256-GCM** (HKDF-derived key) in MongoDB — equivalent protection to SQLCipher for our NoSQL store. Raw values never leave the backend process after decrypt.
- All traffic over HTTPS via the ingress
- Device permissions declared in app.json (Location, Motion, Health) with Arabic user-benefit descriptions.

## Out of scope for MVP
- Real Bluetooth pairing with physical watches (requires native build; Expo Go cannot pair)
- Real SMS/call dispatch (needs Twilio — hook is ready, just plug creds in)
- Hospital dashboard (separate app in Phase 2)
- HealthKit / Google Fit native integration (requires dev client)

## Test user
See `/app/memory/test_credentials.md`.
