# College DocVerify — Frontend

Premium AI Document Intelligence & Verification Platform built with React, TypeScript, Vite, Tailwind CSS, Three.js (React Three Fiber + Drei), Framer Motion, Recharts, PDF.js, and Axios.

Integrates directly with the Spring Boot backend in `nandakumar78568-pixel/FreeBuff_BackEnd`. See [BACKEND_API_MAPPING.md](./BACKEND_API_MAPPING.md) for the complete endpoint mapping and documented backend gaps.

## Features

- **3D Interactive Landing Page** — Floating digital document layers, animated teal scanning beam, extruded 3D verification shield, particle field, mouse parallax, and reduced-motion fallback.
- **Role-Aware Authentication** — Applicant OTP login, Staff email + password + TOTP login, TOTP authenticator enrollment, in-memory JWT access tokens, and HttpOnly refresh cookie rotation (`PUT`/`DELETE /api/v1/auth/session`).
- **Real-Data Overview Dashboard** — Animated KPIs, processing trend area chart, status distribution donut, finding severity bar chart, recent activity, and validation job progress.
- **Document Workspace & Upload** — Drag-and-drop uploader matching backend `FileIntake` MIME/size rules (max 5 MB, magic bytes, image-only for `PHOTO`/`SIGNATURE`), automatic version replacement, DigiLocker consent initiation, signed download links, search, and filters.
- **Split-Screen Document Analysis** — Client-side PDF.js page viewer with zoom controls and bounding-box overlays tied to `FindingView.evidence[]`, inline validation runs with polling, verifier finding dispositions, and human decision recording.
- **Findings Intelligence** — Dedicated investigation workspace covering `OPEN`, `CONFIRMED`, `DISMISSED`, and a transparent `SUPERSEDED` tab noting the current backend enum limitation.
- **Validation Reports & Manual Queue** — Rule-by-rule compliance summaries, manual DigiLocker/QR verification queue resolution, and approved certificate codes.
- **Public Certificate Verification** — Unauthenticated lookup via `GET /api/v1/public/certificates/{code}`.
- **Settings & Governance** — Dark/light theme toggle, password change, applicant privacy consents, admin compliance rules, user directory, one-time AI `SERVICE` token issuance, and insert-only audit trail.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

By default, Vite serves on `http://localhost:5173` (matching `docverify.security.allowed-origins` in `application.yml`) and proxies `/api` requests to `http://localhost:8080`.

## Scripts

- `npm run dev` — Start Vite dev server
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run build` — Production build to `dist/`
- `npm run preview` — Preview production bundle locally

## Architecture

```text
src/
  animations/     Framer Motion variants
  components/
    analysis/     PDF.js & image DocumentViewer with bounding boxes
    common/       LogoMark, StatusBadge, AnimatedNumber, ConfirmDialog, Feedback
    landing/      Three.js / R3F DocVerifyScene
    layout/       AppShell collapsible sidebar & topbar
  contexts/       AuthContext, ThemeContext, ToastContext
  hooks/          useApplicationsData (RBAC-aware backend aggregator)
  pages/          Lazy-loaded route views
  services/api/   Centralized Axios client & modular API services
  types/          OpenAPI-aligned TypeScript DTOs & enums
  utils/          Formatting, validation & role helpers
```
