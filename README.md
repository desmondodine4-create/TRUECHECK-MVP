# TRUECHECK MVP

Product Authentication & AI-Assisted Inspection Platform.

## Features Implemented

- **Public Landing Page (`/`)**: Hero showcase, How It Works, Core Capabilities, Transparent Outcomes, and Call to Action.
- **Product Verification (`/verify`)**:
  - **QR Code Scanning**: Real browser camera & image-upload QR decoder (`jsqr`) with safe URL extraction (never auto-redirects to external domains).
  - **Manual Security Code Verification**: Server-verified code checks against hashed registry records (`REAL`, `SUSPICIOUS`, `FAKE`, `UNVERIFIED`).
  - **AI Product Photo Inspection (`/inspect` & `/verify?tab=photo`)**: Server-side Gemini (`@google/genai`, `gemini-4-hydrogen`) visual packaging inspection with strict image validation and non-definitive assessment safeguards.
- **User Accounts & History (`/login`, `/signup`, `/dashboard`, `/dashboard/history`)**: Scrypt password hashing, HMAC-signed Bearer tokens kept in memory, personal verification stats, search, and status filtering.
- **Admin Management (`/admin`)**: Protected product management, CSPRNG security code & downloadable QR PNG generation, code revocation, counterfeit flagging, and verification logs.

## Environment & Configuration

1. `GEMINI_API_KEY`: Required in server environment / Secrets for AI Product Photo Inspection.
2. `ADMIN_PASSCODE` (optional): Server-side passcode to claim administrator access on `/admin`. If left unset, `/admin` provides a one-time initial setup form for the first authenticated user.
3. **Database & Auth Storage**: Firebase provisioning was skipped during setup, so this MVP persists data in a local server-side SQLite database (`.data/truecheck.db`) with `scrypt` authentication. To migrate to Cloud Firestore and Firebase Authentication later, configure Firebase provisioning and swap the `backend/` data layer.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm start
```
