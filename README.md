# 🌾 Khetly — Farm Rental Marketplace

A full-stack monorepo marketplace where renters find farmland near them and farmers list their land with full transparency.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS |
| State | Zustand + React Query |
| Backend | Express.js + TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Auth | Phone OTP (JWT + Refresh tokens) |
| Monorepo | pnpm workspaces + Turborepo |

## Quick Setup

### Prerequisites
- Node.js v20+ → https://nodejs.org
- pnpm v9 → `npm install -g pnpm@9`
- PostgreSQL v15+ → https://postgresql.org (for API)

### Step 1 — Install dependencies
```bash
pnpm install
```

### Step 2 — Start frontend only (no DB needed)
```bash
pnpm dev:web
# → http://localhost:3000
```

### Step 3 — Setup API (needs PostgreSQL)
```bash
# Edit apps/api/.env and set your DATABASE_URL
# Then run:
pnpm db:migrate    # creates all tables
pnpm db:studio     # visual DB browser (optional)
pnpm dev:api       # → http://localhost:4000
```

### Step 4 — Run everything together
```bash
pnpm dev
```

## Project Structure

```
khetly/
├── apps/
│   ├── web/          # React frontend (port 3000)
│   └── api/          # Express backend (port 4000)
└── packages/
    ├── types/        # Shared TypeScript types
    └── utils/        # Shared utility functions
```

## Environment Variables

### Frontend (apps/web/.env)
```
VITE_API_URL=http://localhost:4000
```

### Backend (apps/api/.env)
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/khetly_dev
JWT_SECRET=your-32-char-secret-here
JWT_REFRESH_SECRET=your-32-char-refresh-secret
```

## VS Code Extensions (install these)
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- Prisma
