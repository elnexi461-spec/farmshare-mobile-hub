# FarmShare Mobile Hub

A mobile-first investment and farm-management interface built with React, TanStack Start, Vite and Supabase. It covers package browsing, manual deposits, withdrawals, balances and administrative review workflows.

## Use cases

- Register or sign in and maintain a profile.
- Browse farm investment packages.
- Submit manual deposit requests with a transaction reference.
- Review account and deposit balances.
- Request withdrawals for an approved phone number.
- Review and approve or reject deposits and withdrawals as an administrator.
- View referrals and user transaction history.

## Stack

- React 19
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS
- Supabase authentication and PostgreSQL
- Zod and React Hook Form

## Setup

```bash
cd farmshare-mobile-hub
bun install
bun run dev
```

Configure the Supabase variables used by `.env` before running account-dependent features. Do not commit a populated `.env` file.

## Build and lint

```bash
bun run build
bun run lint
```

## Project structure

```text
src/routes/             Application pages and route layout
src/components/         User, admin and shared interface components
src/lib/                Server functions and validation
src/hooks/              Application data hooks
src/integrations/       Supabase and authentication integration
supabase/               Database configuration and migrations
roadmap.md              Implementation and deployment checklist
```

## Current workflow

The repository has manual deposit review and end-to-end admin approval implemented. Deposits move from pending to credited balance only after an administrator reviews them. Withdrawal requests are reviewed through server-side functions.

Before publishing, replace demo company account details, complete Supabase deployment configuration and review financial, identity and regulatory requirements.
