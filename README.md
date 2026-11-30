# Schoolhouse frontend

Frontend foundation for the School Management Platform. The current implementation follows `SCHOOL_PLATFORM_FRONTEND_BUILD_SPEC.md`; `SCHOOL_PLATFORM_ARCHITECTURE_v2.md` remains the long-term product and backend reference.

## Requirements

- Node.js 22.12 or newer
- npm 10 or newer

## Start the app

```sh
npm install
npm run dev
```

The app runs in local mock mode by default and does not make backend requests. Copy `.env.example` to `.env.local` only when you want to change its explicit data-mode configuration. API mode currently shows an explicit unavailable-provider message; it does not fall back to demo data or guess a sign-in endpoint.

## Quality commands

```sh
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run test:e2e
npm run build
```

Vitest is configured with jsdom and Testing Library setup. Playwright covers principal reports, platform tenant editing, parent-linked child scope, the simulated payment/receipt flow, and a phone-width overflow check.

## Current phase

Phase 0 establishes the app shell, navigation, route handling, responsive layouts, design tokens, shared UI primitives, and toolchain. Phase 1 adds fictional relational seed data, simulated demo sign-in, account switching, tenant branding, role permissions, module and mobile feature manifests, and reset. Phase 2 adds role-specific dashboards, searchable platform tenant listing, notifications, editable demo profile, and local password-change preview. Phase 3 adds searchable academic directories, student/teacher create and edit forms, scoped student/teacher profile hubs, and validated mock persistence. Phase 4 adds teacher attendance drafts/submission, principal summaries/locking/correction preview, student/parent history, and scoped syllabus progress updates. Phase 5 adds exam scheduling, paper metadata, marks entry, principal publishing, publication-filtered family views, and teacher activity notes/timeline. Phase 6 adds versioned fee structures, invoice and receipt history, simulated cash payments, and linked-child parent views for attendance, exams, syllabus, and fees. Phase 7 adds platform tenant status, demo plan, module and branding controls, plus school-scoped Student 360, teacher activity and fee collection reports. Phase 8 adds critical browser flows and phone-width navigation/layout checks. Plans, tenant settings and payments persist only in the local demo store; no subscription billing or real payments are connected.
