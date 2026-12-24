# ♟ Move Theory

**Understand the opening. Master the game.**

Move Theory is a chess opening trainer designed to help players study, practice, and improve their opening knowledge. Explore established chess openings, learn their variations, and build stronger opening habits through structured practice.

## ✨ Features

- **Opening Library** — Explore a collection of chess openings for both White and Black.
- **Opening Training** — Practice opening variations move by move.
- **Custom Openings** — Work with your own opening lines.
- **Opening Review** — Review and revise previously studied openings.
- **User Authentication** — Sign up and log in using Supabase authentication.
- **Progress Tracking** — Keep track of your learning progress and practice streaks.

## 🛠️ Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/nitinpurohit412/Move-Theory
```

### 2. Navigate to the project

```bash
cd Move-Theory
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the root directory.

Add your Supabase Project URL and Publishable Key using the exact environment variable names referenced in `lib/supabase.ts`.

Never commit your `.env.local` file or Supabase secret keys.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```text
move-theory/
├── app/
│   ├── custom/
│   ├── login/
│   ├── review/
│   ├── signup/
│   ├── train/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
├── data/
├── lib/
├── public/
├── package.json
└── README.md
```

## 🎯 Project Goal

Move Theory aims to make learning chess openings more organized, interactive, and accessible.

The goal is not just to memorize moves, but to understand the ideas behind them.

---

**Move Theory — Every move has a theory.**
