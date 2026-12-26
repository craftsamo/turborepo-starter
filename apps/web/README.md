# Web Application

## Overview

A modern web application built with Next.js. Features state management with
Redux, styling with Tailwind CSS, and comprehensive testing framework to
ensure code quality.

## 📁 Project Structure

```
src/
├── app/                     # Next.js App Router (pages and layouts)
│   ├── (app)/               # Main route group — app shell chrome
│   │   ├── (wallet)/        # Routes that use an EVM wallet
│   │   ├── layout.tsx       # h-svh frame: Toolbar + page content + BottomNav
│   │   └── page.tsx         # Screen + mode-aware Section(s) + Footer
│   ├── api/                 # Route handlers
│   ├── global-not-found.tsx # 404 document (self-contained)
│   └── layout.tsx           # Root layout (slim: Providers + Toaster)
├── components/              # Shared server-safe primitives + chrome
│   ├── Center / Stack       # Layout primitives (VStack/HStack presets)
│   ├── Container / Screen   # Page width + mode-aware scroll region
│   ├── Navigation / Footer  # App chrome (Toolbar + BottomNav; destinations in items.tsx)
│   ├── Providers/           # State management & theme providers
│   └── Wallet/              # EVM wallet connection and transactions
├── config/                  # App-wide choices, such as the EVM chain
├── contracts/               # Addresses and ABIs of the contracts the app calls
├── lib/                     # Utility functions
├── middlewares/             # Next.js middleware
├── server/                  # Server-only code: chain reads, rate limit, log redaction
├── store/                   # Redux store configuration
├── tests/                   # Test files
├── types/                   # TypeScript type definitions
└── proxy.ts                 # Proxy configuration
```

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18 or higher
- **Yarn**: v1.22 or higher (package manager)
- **Git**: For version control

### Installation

1. **Install dependencies**

```bash
pnpm install
```

2. **Set up environment file**

Copy `.env.example` to `.env` and configure the required environment variables:

```bash
cp .env.example .env
```

3. **Start the development server**

```bash
nps dev.web
```

The server will start at `http://localhost:3000`.

## 🔧 Environment Variables

| Variable       | Default            | Description                                                      |
| -------------- | ------------------ | ---------------------------------------------------------------- |
| `WEB_BASE_URL` | `http://localhost` | Base URL used for absolute links, sitemap, robots, and API calls |
| `WEB_RPC_URL`  | chain public node  | RPC endpoint of the app's chain, read on the server only         |

## 📚 Available Commands

For more details, see [package-scripts](../../package-scripts.js).

## 🔗 EVM Wallets and Contracts

How to choose the chain and the wallets, call your own contract, and what to do
before production: [docs/evm.md](../../docs/evm.md).

## 📖 Code Style & Guidelines

For detailed code style guidelines, naming conventions, and component architecture, see:

- [AGENTS.md](AGENTS.md)
