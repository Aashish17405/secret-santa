# Secret Santa — Yuletide Atelier

A zero-storage Secret Santa organizer built with Next.js that draws unbiased pairings in volatile memory, validates complete inclusion and uniqueness before and after dispatch, and emails each participant only their assigned recipient directly via Gmail SMTP.

---

## Key Features

- **Strict Secrecy & Zero Storage**: Pairings exist only in server RAM during the HTTP dispatch request and are scrubbed immediately in a `finally` block (`scrubEphemeralData`). No database, filesystem write, cookie, `localStorage`, or `sessionStorage` is used, and the organizer never sees who matched with whom.
- **Unbiased Single-Cycle Draw**: Uses Node's cryptographically secure `crypto.randomInt` Fisher-Yates shuffle to build one Hamiltonian cycle of length $N \ge 3$, mathematically preventing self-assignments and mutual 2-person loops (`A -> B` and `B -> A`).
- **Pre-Send & Post-Send Integrity Audits**:
  - **Pre-Send Audit**: Blocks dispatch unless every participant has a valid name, valid email, zero duplicate emails, zero duplicate names, $N \ge 3$, and verified 1-to-1 bijection across givers and receivers.
  - **Post-Send Blind Audit**: Confirms all $N$ Gmail SMTP deliveries were accepted and that every participant was emailed once and tagged as a recipient once—returning only blind delivery receipts without receiver names.
- **Direct Gmail SMTP Delivery**: Sends personalized festive HTML and plain-text emails over `smtp.gmail.com:465` (SSL) using either `.env` credentials or session-only credentials entered in the UI.
- **Mobile-First Animated Christmas UI**: Features a multi-depth HTML5 Canvas snowfall, swaying SVG fairy-light garland, animated Yuletide cycle wreath, bulk list paste (`Name, email` / `Name <email>` / `Name | email`), sample email preview sheet, and a thumb-zone mobile action dock.

---

## Tech Stack

- **Framework**: Next.js `16.5.0` (App Router, Turbopack, Cache Components)
- **UI & Language**: React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`
- **Email Transport**: Nodemailer `10.6.3` (`smtp.gmail.com:465`, SSL)
- **Schema Validation**: Zod `4.6.7`
- **Icons & Typography**: Lucide React, `Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`
- **Testing & Formatting**: Node Test Runner via `tsx`, ESLint `10`, Prettier

---

## Prerequisites

- **Node.js** `20+` (verified with `v22.17.1`) and **npm**
- A **Gmail account** with **2-Step Verification** enabled and a **16-character Google App Password** (generated at `https://myaccount.google.com/apppasswords`)

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Gmail SMTP (Optional File Setup)

You can either configure credentials in `.env` / `.env.local` **or** leave them unconfigured and enter them directly in the browser UI for single-session use.

To configure via file, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set your Gmail address and 16-character Google App Password (spaces are stripped automatically):

```env
GMAIL_USER=your.email@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
```

> **Security Note**: `.env*` (except `.env.example`) is ignored by git in `.gitignore`. Restart `npm run dev` after editing `.env`.

### 3. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Architecture & Directory Structure

```text
├── app/
│   ├── api/
│   │   ├── send-santa/route.ts    # Validates roster, verifies SMTP, draws cycle, sends mails, scrubs RAM
│   │   ├── smtp-status/route.ts   # Reports whether .env/.env.local Gmail credentials exist (masked)
│   │   └── verify-smtp/route.ts   # Runs transporter.verify() before sending any emails
│   ├── globals.css                # Midnight pine & champagne gold tokens, animations, mobile dock styles
│   ├── layout.tsx                 # Fonts, metadata, viewport themeColor, favicon & manifest links
│   └── page.tsx                   # Main page assembling SnowfallCanvas, Garland, and Atelier UI
├── components/
│   ├── EmailPreviewModal.tsx      # Fictional sample email preview (mobile bottom sheet / desktop modal)
│   ├── FairyLightGarland.tsx      # Responsive SVG pine-and-bulb garland (5 bulbs mobile, 12 desktop)
│   ├── SecretCycleWreath.tsx      # Live animated SVG cycle ring showing N-guest loop readiness
│   ├── SecretSantaAtelier.tsx     # Main client orchestrator, roster editor, SMTP courier, audit UI
│   └── SnowfallCanvas.tsx         # 3-plane parallax canvas snowfall honoring prefers-reduced-motion
├── lib/
│   ├── email-template.ts          # HTML-escaped Gmail-compatible Secret Santa invitation generator
│   ├── gmail-smtp.ts              # Credential resolution, email masking, Nodemailer SSL transporter
│   ├── secret-santa.ts            # CSPRNG cycle draw, pre-send audit, post-send audit, memory scrub
│   └── validation.ts              # Shared participant validation & bulk list parser
├── public/
│   ├── apple-touch-icon.png       # 180x180 iOS home screen icon
│   ├── favicon-96x96.png          # 96x96 desktop PNG icon
│   ├── favicon.ico                # Multi-resolution ICO (16x16, 32x32, 48x48)
│   ├── favicon.svg                # Vector Yuletide wax-seal crest
│   ├── site.webmanifest           # Web app manifest for standalone mobile install
│   ├── web-app-manifest-192x192.png
│   └── web-app-manifest-512x512.png
├── tests/
│   └── secret-santa.test.ts       # Unit tests for validation, draws, audits, scrubbing, & templates
├── .env.example                   # Sample environment variable template
├── .prettierrc                    # Prettier formatting configuration
├── .prettierignore                # Files excluded from Prettier formatting
├── next.config.ts                 # Next.js 16 configuration (Cache Components & Turbopack CSS)
└── package.json                   # Scripts and dependencies
```

---

## How Validation & Secrecy Work

1. **Client & Server Input Validation (`lib/validation.ts`)**:
   - Enforces at least **3 participants** so pairs cannot trivially deduce each other.
   - Normalizes and validates every email format.
   - Rejects duplicate emails (case-insensitive) and duplicate display names so no person is tagged twice or confused on a gift label.
2. **Pre-Send Verification (`POST /api/send-santa`)**:
   - Verifies Gmail SMTP login (`transporter.verify()`) **before** generating or dispatching emails.
   - Generates a single random Hamiltonian cycle (`shuffled[i] -> shuffled[(i + 1) % n]`).
   - Runs `auditAssignmentsBeforeSend` to prove 100% inclusion, $N$ unique givers, $N$ unique receivers, $0$ self-matches, and $0$ mutual 2-cycles. Aborts if any invariant fails.
3. **Dispatch & Post-Send Blind Audit (`auditDispatchAfterSend`)**:
   - Sends one email per giver containing only their recipient's name.
   - Audits accepted SMTP responses to verify all $N$ givers were emailed once and all $N$ unique receivers were assigned across successful sends.
   - Scrubs all assignment strings and arrays in `finally`, returning only blind status receipts (`name`, `email`, `sent`, `messageId`) to the browser.

---

## API Reference

### `GET /api/smtp-status`

Checks if `GMAIL_USER` and `GMAIL_APP_PASSWORD` are set on the server.

**Response (`200 OK`)**

```json
{
  "envConfigured": true,
  "maskedEmail": "yo***@gmail.com"
}
```

### `POST /api/verify-smtp`

Verifies Gmail SMTP connectivity and credentials without sending emails.

**Request Body**

```json
{
  "gmailUser": "optional-override@gmail.com",
  "gmailAppPassword": "optional-16-char-app-password"
}
```

**Response (`200 OK` / `400 Bad Request`)**

```json
{
  "ok": true,
  "maskedEmail": "yo***@gmail.com",
  "source": "env"
}
```

### `POST /api/send-santa`

Validates the roster, verifies SMTP, performs the ephemeral draw, dispatches emails, and returns pre/post-send blind audits.

**Request Body**

```json
{
  "participants": [
    { "id": "guest-1", "name": "Clara Oswald", "email": "clara@example.com" },
    { "id": "guest-2", "name": "Arthur Pendelton", "email": "arthur@example.com" },
    { "id": "guest-3", "name": "Maya Lin", "email": "maya@example.com" }
  ],
  "eventTitle": "Winter Solstice Secret Santa",
  "budgetNote": "$25",
  "personalNote": "Exchange on Dec 24 at 7 PM!"
}
```

> Omit `smtp` to use `.env` / `.env.local` credentials, or include `{ "gmailUser": "...", "gmailAppPassword": "..." }` for session-only credentials.

**Response (`200 OK`)**

```json
{
  "ok": true,
  "senderMasked": "yo***@gmail.com",
  "preSendAudit": {
    "passed": true,
    "totalParticipants": 3,
    "uniqueGiversCount": 3,
    "uniqueReceiversCount": 3,
    "allParticipantsIncluded": true,
    "noDuplicateGivers": true,
    "noDuplicateReceivers": true,
    "noSelfAssignments": true,
    "noMutualPairs": true,
    "issues": []
  },
  "postSendAudit": {
    "passed": true,
    "totalParticipants": 3,
    "emailsAttempted": 3,
    "emailsAccepted": 3,
    "emailsFailed": 0,
    "everyParticipantEmailedOnce": true,
    "everyParticipantTaggedAsReceiverOnce": true,
    "zeroUnassignedOrDuplicated": true,
    "zeroStorageConfirmed": true,
    "issues": []
  },
  "statuses": [
    {
      "id": "guest-1",
      "name": "Clara Oswald",
      "email": "clara@example.com",
      "sent": true,
      "messageId": "<...>"
    }
  ],
  "dispatchedAt": "2026-12-06T10:30:00.000Z"
}
```

---

## Available Scripts

| Command                | Description                                              |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Start Next.js development server with Turbopack          |
| `npm run build`        | Build production bundle and validate TypeScript          |
| `npm run start`        | Start the production server                              |
| `npm run lint`         | Run ESLint checks                                        |
| `npm test`             | Run unit tests in `tests/secret-santa.test.ts` via `tsx` |
| `npm run format`       | Format all repository files uniformly with Prettier      |
| `npm run format:check` | Check whether all repository files match Prettier rules  |

---

## Testing

The test suite in `tests/secret-santa.test.ts` covers:

- Rejection of fewer than 3 participants
- Case- and whitespace-insensitive duplicate email and duplicate name detection
- Bulk participant parsing (comma, angle-bracket, and pipe formats)
- 200 randomized single-cycle derangement draws verifying complete inclusion and zero mutual loops
- Pre-send audit rejection when an assignment list is corrupted with a duplicate receiver
- Post-send blind audit completeness and verification that `statuses` never exposes receiver fields
- Memory scrubbing (`scrubEphemeralData`) and HTML escaping in email templates

Run the tests with:

```bash
npm test
```

---

## Production Deployment

1. Build and verify locally:

   ```bash
   npm run lint
   npm test
   npm run build
   npm run start
   ```

2. Deploy to a Node.js host (Vercel, Docker, Railway, Fly.io, etc.) ensuring outbound TCP port `465` to `smtp.gmail.com` is permitted.
3. Optionally configure `GMAIL_USER` and `GMAIL_APP_PASSWORD` in your platform's encrypted environment settings, or leave them unset so each organizer supplies their own session credentials in the UI.

---

## Troubleshooting

- **`535-5.7.8 Username and Password not accepted`**: Gmail blocks regular account passwords over SMTP. Enable **2-Step Verification** on your Google Account and generate a 16-character **Google App Password** at `https://myaccount.google.com/apppasswords`.
- **`Could not reach smtp.gmail.com on port 465`**: Check firewall, VPN, or corporate network restrictions blocking outbound SMTPS traffic on port `465`.
- **`Add at least 3 participants`**: Minimum 3 unique participants are required so nobody can deduce who drew them.
- **`Duplicate email` / `Duplicate name`**: Ensure each guest has a distinct email and unique display name (e.g., add a last initial if two guests share a first name).

Checks if `GMAIL_USER` and `GMAIL_APP_PASSWORD` are set on the server.

**Response (`200 OK`)**

```json
{
  "envConfigured": true,
  "maskedEmail": "yo***@gmail.com"
}
```

### `POST /api/verify-smtp`

Verifies Gmail SMTP connectivity and credentials without sending emails.

**Request Body**

```json
{
  "gmailUser": "optional-override@gmail.com",
  "gmailAppPassword": "optional-16-char-app-password"
}
```

**Response (`200 OK` / `400 Bad Request`)**

```json
{
  "ok": true,
  "maskedEmail": "yo***@gmail.com",
  "source": "env"
}
```

### `POST /api/send-santa`

Validates the roster, verifies SMTP, performs the ephemeral draw, dispatches emails, and returns pre/post-send blind audits.

**Request Body**

```json
{
  "participants": [
    { "id": "guest-1", "name": "Clara Oswald", "email": "clara@example.com" },
    { "id": "guest-2", "name": "Arthur Pendelton", "email": "arthur@example.com" },
    { "id": "guest-3", "name": "Maya Lin", "email": "maya@example.com" }
  ],
  "eventTitle": "Winter Solstice Secret Santa",
  "budgetNote": "$25",
  "personalNote": "Exchange on Dec 24 at 7 PM!"
}
```

> Omit `smtp` to use `.env` / `.env.local` credentials, or include `{ "gmailUser": "...", "gmailAppPassword": "..." }` for session-only credentials.

**Response (`200 OK`)**

```json
{
  "ok": true,
  "senderMasked": "yo***@gmail.com",
  "preSendAudit": {
    "passed": true,
    "totalParticipants": 3,
    "uniqueGiversCount": 3,
    "uniqueReceiversCount": 3,
    "allParticipantsIncluded": true,
    "noDuplicateGivers": true,
    "noDuplicateReceivers": true,
    "noSelfAssignments": true,
    "noMutualPairs": true,
    "issues": []
  },
  "postSendAudit": {
    "passed": true,
    "totalParticipants": 3,
    "emailsAttempted": 3,
    "emailsAccepted": 3,
    "emailsFailed": 0,
    "everyParticipantEmailedOnce": true,
    "everyParticipantTaggedAsReceiverOnce": true,
    "zeroUnassignedOrDuplicated": true,
    "zeroStorageConfirmed": true,
    "issues": []
  },
  "statuses": [
    {
      "id": "guest-1",
      "name": "Clara Oswald",
      "email": "clara@example.com",
      "sent": true,
      "messageId": "<...>"
    }
  ],
  "dispatchedAt": "2026-12-06T10:30:00.000Z"
}
```

---

## Available Scripts

| Command                | Description                                              |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Start Next.js development server with Turbopack          |
| `npm run build`        | Build production bundle and validate TypeScript          |
| `npm run start`        | Start the production server                              |
| `npm run lint`         | Run ESLint checks                                        |
| `npm test`             | Run unit tests in `tests/secret-santa.test.ts` via `tsx` |
| `npm run format`       | Format all repository files uniformly with Prettier      |
| `npm run format:check` | Check whether all repository files match Prettier rules  |

---

## Testing

The test suite in `tests/secret-santa.test.ts` covers:

- Rejection of fewer than 3 participants
- Case- and whitespace-insensitive duplicate email and duplicate name detection
- Bulk participant parsing (comma, angle-bracket, and pipe formats)
- 200 randomized single-cycle derangement draws verifying complete inclusion and zero mutual loops
- Pre-send audit rejection when an assignment list is corrupted with a duplicate receiver
- Post-send blind audit completeness and verification that `statuses` never exposes receiver fields
- Memory scrubbing (`scrubEphemeralData`) and HTML escaping in email templates

Run the tests with:

```bash
npm test
```

---

## Production Deployment

1. Build and verify locally:

   ```bash
   npm run lint
   npm test
   npm run build
   npm run start
   ```

2. Deploy to a Node.js host (Vercel, Docker, Railway, Fly.io, etc.) ensuring outbound TCP port `465` to `smtp.gmail.com` is permitted.
3. Optionally configure `GMAIL_USER` and `GMAIL_APP_PASSWORD` in your platform's encrypted environment settings, or leave them unset so each organizer supplies their own session credentials in the UI.

---

## Troubleshooting

- **`535-5.7.8 Username and Password not accepted`**: Gmail blocks regular account passwords over SMTP. Enable **2-Step Verification** on your Google Account and generate a 16-character **Google App Password** at `https://myaccount.google.com/apppasswords`.
- **`Could not reach smtp.gmail.com on port 465`**: Check firewall, VPN, or corporate network restrictions blocking outbound SMTPS traffic on port `465`.
- **`Add at least 3 participants`**: Minimum 3 unique participants are required so nobody can deduce who drew them.
- **`Duplicate email` / `Duplicate name`**: Ensure each guest has a distinct email and unique display name (e.g., add a last initial if two guests share a first name).
