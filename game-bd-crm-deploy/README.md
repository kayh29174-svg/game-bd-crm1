# Game BD CRM System

Internal web system for overseas game business development.

## Features

- **Dashboard**: Overview of key metrics and quick actions
- **Developer Database**: Manage game developers with full CRUD operations
- **Game Database**: Track games with genre, platform, and status
- **Channel Database**: Manage distribution channels
- **Follow-up Records**: Timeline of communications with developers
- **Contract Management**: Upload and manage contracts
- **Excel Import**: Import weekly Excel files with duplicate detection
- **Responsive Design**: Works on desktop and mobile

## Tech Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS v3, shadcn/ui
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **Deployment**: Vercel

## Getting Started

### 1. Prerequisites

- Node.js 18+ installed
- Supabase account (free tier is sufficient)

### 2. Install Dependencies

```bash
cd game-bd-crm
npm install
```

### 3. Set Up Supabase

1. Create a new Supabase project at https://supabase.com
2. Run the SQL schema in `database-schema.sql` in the Supabase SQL Editor
3. Copy your Supabase URL and anon key from Project Settings > API

### 4. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
game-bd-crm/
├── src/
│   ├── app/
│   │   ├── (dashboard)/     # All dashboard pages
│   │   │   ├── page.tsx     # Dashboard
│   │   │   ├── developers/  # Developers list
│   │   │   ├── games/       # Games list
│   │   │   ├── channels/    # Channels list
│   │   │   ├── follow-ups/  # Follow-up records
│   │   │   ├── contracts/   # Contracts management
│   │   │   ├── import/      # Excel import
│   │   │   └── settings/    # Settings page
│   │   ├── layout.tsx       # Root layout
│   │   └── globals.css      # Global styles
│   ├── components/
│   │   ├── layout/          # Layout components
│   │   │   ├── sidebar.tsx
│   │   │   └── dashboard-layout.tsx
│   │   └── ui/              # shadcn/ui components
│   ├── lib/
│   │   ├── utils.ts         # Utility functions
│   │   └── supabase.ts      # Supabase client
│   └── types/
│       └── index.ts         # TypeScript types
├── database-schema.sql     # Supabase database schema
├── .env.local.example       # Environment variables example
├── next.config.js           # Next.js configuration
├── tailwind.config.js       # Tailwind CSS configuration
└── package.json             # Project dependencies
```

## Next Steps

To complete the CRM system, you need to:

1. **Connect to Supabase**: Update the page components to fetch data from Supabase
2. **Implement CRUD operations**: Add forms and dialogs for creating, editing, and deleting records
3. **Add authentication**: Set up Supabase Auth for user login
4. **Implement Excel import**: Parse Excel files and upsert data to Supabase
5. **Add charts**: Use Recharts to display statistics on the Dashboard
6. **Implement file upload**: Use Supabase Storage for contract PDF uploads

## License

MIT
