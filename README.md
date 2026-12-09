# Sitimbang Cempo

Aplikasi web berbasis [Next.js](https://nextjs.org) 16 dengan App Router, React 19, TypeScript, dan Tailwind CSS 4. Dilengkapi autentikasi, database PostgreSQL melalui Drizzle ORM, dan fitur export Excel.

## Tech Stack

- **Framework:** Next.js 16.5.1 (App Router, Turbopack)
- **UI:** React 19.3.1, React DOM 19.3.1
- **Styling:** Tailwind CSS 4.3.3
- **Bahasa:** TypeScript 5
- **Database:** PostgreSQL (`pg`) + [Drizzle ORM](https://orm.drizzle.team) / [Drizzle Kit](https://github.com/drizzle-team/drizzle-orm)
- **Autentikasi & Keamanan:** `bcryptjs` (hashing password), `jose` (JWT/JWA)
- **Validasi:** [Zod](https://zod.dev)
- **Export Excel:** [ExcelJS](https://github.com/exceljs/exceljs)
- **Lainnya:** `dotenv` (environment variables)

## Struktur Folder

```
sitimbang_cempo/
├── src/
│   └── app/
│       ├── layout.tsx
│       ├── page.tsx
│       └── globals.css
├── public/
│   ├── next.svg
│   ├── vercel.svg
│   ├── globe.svg
│   ├── window.svg
│   └── file.svg
├── .gitignore
├── .env.local (contoh, tidak di-commit)
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
├── next-env.d.ts
└── README.md
```

## Getting Started

### Prasyarat

- [Node.js](https://nodejs.org/) (disarankan v20 ke atas)
- [PostgreSQL](https://www.postgresql.org/) database
- [npm](https://www.npmjs.com/) / [yarn] / [pnpm] / [bun]

### Instalasi

1. Clone repository ini:

```bash
git clone https://github.com/ardianx0/sitimbang_cempo.git
cd sitimbang_cempo
```

2. Install dependencies:

```bash
npm install
# atau
yarn install
# atau
pnpm install
# atau
bun install
```

3. Salin file environment:

```bash
cp .env.example .env.local
# atau buat .env.local secara manual
```

4. Isi variabel environment di `.env.local`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/sitimbang_cempo"
NEXTAUTH_SECRET="ganti-dengan-secret-yang-acak"
NEXTAUTH_URL="http://localhost:3000"
```

> Catatan: File `.env.*` **tidak di-commit** (sudah diatur di `.gitignore`).

5. Jalankan database migration (sesuai setup Drizzle yang Anda gunakan), contoh:

```bash
npx drizzle-kit push
# atau
npx drizzle-kit migrate
```

6. Jalankan development server:

```bash
npm run dev
# atau
yarn dev
# atau
pnpm dev
# atau
bun dev
```

Buka [http://localhost:3000](http://localhost:3000) dengan browser Anda.

## Available Scripts

| Perintah | Keterangan |
|----------|------------|
| `npm run dev` | Menjalankan server development dengan Turbopack |
| `npm run build` | Build aplikasi untuk production |
| `npm run start` | Menjalankan server production setelah build |
| `npm run lint` | Menjalankan ESLint |

## Deployment

Cara termudah untuk deploy adalah menggunakan [Vercel](https://vercel.com) dari pembuat Next.js.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/ardianx0/sitimbang_cempo)

Baca dokumentasi [Next.js deployment](https://nextjs.org/docs/app/building-your-application/deploying) untuk detailnya.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Learn Next.js](https://nextjs.org/learn)
- [Drizzle ORM Documentation](https://orm.drizzle.team)
- [Tailwind CSS Documentation](https://tailwindcss.com)

## Lisensi

Private project.
