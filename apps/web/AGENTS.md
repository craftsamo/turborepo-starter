## Web App Guidelines

For general rules and code style guidelines, see @AGENTS.md.

### Stack

- **Next.js 16** App Router + **React 19** + **Redux Toolkit** + **react-redux**.
- Next.js changes between releases: before writing Next.js code, read the
  guide for the installed version in `node_modules/next/dist/docs/` at the
  repository root (`nodeLinker: hoisted` installs `next` there) and heed its
  deprecation notices.
- `next-themes` for theming, `sonner` for toasts (via `@workspace/ui`).
- UI primitives from `@workspace/ui/components/*`; shared types from
  `@workspace/types/web`.

### Layout

```
src/
  app/
    global-not-found.tsx    # 404 document (self-contained: Container + Heading + Text + inline back link)
    [locale]/               # locale root — html lang + providers + localized metadata
      layout.tsx            # root document: Providers + Toaster + body lock
      (app)/                # main route group — owns page chrome (app shell)
        layout.tsx          # h-svh frame: Toolbar (logo; nav sm+) + page-owned Screen + BottomNav (xs)
        page.tsx            # home page — composes Screen + Section(s) + Footer
  components/               # app-wide shared components (server-safe primitives + chrome)
    index.ts                # barrel: Center, Container, Heading, Screen, Section, Stack, Text (server-safe only)
    Container.tsx           # page width + horizontal padding (single source)
    Heading.tsx             # canonical heading scale (as prop for semantics)
    Text.tsx                # body text tone variants (body/muted/lead)
    Screen.tsx              # page scroll region (mode: flow/full/snap; smooth/hideScrollbar)
    Section.tsx             # semantic page section; follows parent Screen mode
    Center.tsx              # centering frame (axis + min: none/screen); asChild
    Stack.tsx               # flex stack primitive + VStack/HStack presets (gap/align/justify/wrap/collapse); asChild
    Navigation/             # chrome: Toolbar (every viewport; nav sm+) + BottomNav (xs); variant docked/floating × surface solid/glass
    Footer/                 # app footer (minimal, slim)
    Providers/              # client providers (ReduxTool, NextTheme) — 'use client'
  store/
    index.ts                # configureStore + typed hooks (useAppDispatch/useAppSelector)
    slices/                 # createSlice reducers (default-exported)
  middlewares/
    index.ts                # barrel
    ratelimit.ts            # ratelimit() NextProxy wrapper (uses @workspace/constants)
  proxy.ts                  # chain() + config matcher + default export
  tests/                    # Vitest + jsdom (see Testing below)
  types/                    # app-local types (cross-package types go in @workspace/types)
```

### Conventions

- **Server Components by default.** Mark `'use client'` only for components
  that need browser APIs, hooks, context, or providers. See
  `components/Providers/*.tsx` for the pattern.
- Page/layout props come from `@workspace/types/web` (`PageProps`,
  `LayoutProps`). `params` and `searchParams` are `Promise<...>` — always
  `await` them in server components.
- Import UI via subpaths: `@workspace/ui/components/<name>`,
  `@workspace/ui/lib/utils` (for `cn`), `@workspace/ui/hooks/<name>`. Never
  deep-import via relative paths.
- **Redux Toolkit**: create slices in `store/slices/<name>.ts` with
  `createSlice`, default-export the reducer, named-export the actions. Register
  the reducer in `store/index.ts`. Use the typed hooks
  `useAppDispatch` / `useAppSelector` from `@/store` — never raw
  `useDispatch`/`useSelector`.
- **Providers**: wrap the app in `ReduxToolProvider` then `ThemeProvider`
  (see `app/[locale]/layout.tsx`). `ThemeProvider` dynamically imports
  `next-themes`' `ThemeProvider` with `ssr: true`.
- **Shared primitives**: import `Center` / `Container` / `Heading` / `Screen` /
  `Section` / `Stack` (+ `VStack` / `HStack`) / `Text` from `@/components` (the
  root barrel is server-safe — never add a `'use client'` component to it;
  client providers stay under `@/components/Providers`, and the chrome
  (`Navigation` / `Footer`) is imported via `@/components/Navigation` /
  `@/components/Footer`). These
  own width, type scale, body tone, scrolling, centering, and stacking so routes
  compose them instead of re-deriving Tailwind classes.
- **Layout primitives**: reach for `VStack` / `HStack` (the `Stack` presets) for
  gapped columns/rows and `Center` for centering (a `flex-1` child fills the
  scroll region between the chrome). Drop to `Stack` directly only to drive
  `direction` yourself. They are cva wrappers with `asChild` (Radix `Slot`) —
  project the layout onto a semantic element (`<Center asChild><section>`,
  `<HStack asChild><nav>`) instead of adding a wrapper. Compose these instead
  of hand-writing `flex … gap-*`; `Container` still owns width and `Screen`
  scrolling.
- **App shell & scrolling**: page chrome lives in a route-group layout, not the
  locale root layout, as an app shell. The `[locale]/(app)` group's `layout.tsx` is a
  fixed-height flex column (`h-svh`, `overflow-hidden`) that never scrolls: the
  `Toolbar` is pinned at the top on every viewport (mobile: logo only) and the
  `BottomNav` (mobile) at the bottom. Each page (or nested route-group layout)
  places a `Screen` (`<main>`, `flex-1`) between them, chooses `mode` (`flow`
  default / `full` / `snap`), composes one or more `Section` children, and
  places `Footer` explicitly when wanted. `Section` reads its parent Screen
  mode: `flow` keeps natural height, `full` fills the visible region, and
  `snap` also adds snap points. Because the chrome sits outside `Screen`, it
  stays put while only page content scrolls.
  The locale root layout locks `<body>` (`overflow-hidden`) and sets
  `viewport-fit=cover` for the bottom nav's safe-area inset. Add `smooth` /
  `hideScrollbar` to Screen as needed. The shared `globals.css` intentionally
  does not own app-level scroll/snap rules.
- **Bottom-bar clearance**: `--bottom-nav-clearance` is defined on `<body>`
  (the locale root layout adds `bottomNavClearance` from
  `@/components/Navigation`) only while a floating bottom bar is rendered
  below `sm` (sized per `labels` mode); read it as
  `var(--bottom-nav-clearance, 0px)`. `Screen` ends with a spacer of that
  height (a snap stop in snap mode) unless its last child is the shared `Footer`
  (`data-slot='footer'`), which pads its bottom by it instead; the Toaster
  offsets read it too. Never hard-code the bar's height elsewhere.
- **Navigation style**: `Toolbar` (every viewport: logo only on mobile; from
  `sm` also the primary links in `<nav aria-label='Primary'>` and the language
  switch and theme toggle outside the nav; 48px tall, 64px from `sm`) and
  `BottomNav` (below `sm`) take two independent props. `NavigationVariant`:
  `docked` is attached to the screen edge in the app-shell flow, `floating` is
  an inset capsule overlaying the page. `NavigationSurface`: `solid` (default)
  is opaque, `glass` is iOS/macOS system glass (thin translucent theme-surface
  fill over a strong, color-lifting blur, one bright rim with a top highlight,
  soft neutral shadow; opaque where `backdrop-filter` is unsupported). Shared
  styles live in `Navigation/styles.ts` (`navigationSurfaceVariants`). Set them
  in the `(app)` layout (`toolbarVariant = 'docked'`,
  `bottomNavVariant = 'floating'`, `bottomNavSurface = 'glass'`); the two
  components need not share a variant.
  The `BottomNav` is a `div[data-slot='bottom-bar']` whose `<nav>` holds only
  destination tabs, icons over visible labels like the iOS tab bar; when
  floating, the current tab sits on a neutral inset pill with a primary-color
  label. `labels` (`visible` default / `hidden`) picks whether the tabs show
  their text; hidden labels stay as accessible names and the floating bar turns
  compact. The language switch and the theme toggle stay outside the nav:
  above the bar when floating (the language as a glass pill naming the other
  language in its own script, the theme as a round button), at the end of the
  row when docked. A floating bar slides away while the Screen scrolls down and
  returns on scroll up, near either end of the page and when focus enters it
  (`useHideOnScroll`), and stays on screen while focus is inside it; with
  reduced motion it does not slide, and a docked bar never hides.
- **Middleware**: compose with `chain([...factories])` in `proxy.ts`. Each
  factory is `(proxy: NextProxy) => NextProxy`. Add new middleware in
  `middlewares/`, export from `middlewares/index.ts`, then register in the
  `chain([...])` array (top-to-bottom execution order). `ratelimit` is
  available but commented out by default.
- **404**: `global-not-found.tsx` renders its own HTML document and composes its
  layout inline (`<main>` + `Container`) with the shared `Heading` / `Text`
  primitives from `@/components` and an inline back-home `Button` + `Link`. Do
  not add a top-level `not-found.tsx`; extend the 404 document itself instead.
- **Locale switching**: `[locale]/layout.tsx` owns `<html>` + Providers so the
  pages statically generate (SSG); `useLocaleSwitch` switches with a full reload
  (`window.location.replace`). To switch to SPA soft navigation (no reload, no
  `next-themes` script warning) at the cost of dynamic rendering, follow the
  `locale-spa-switch` skill — do not hand-roll it.
- **Route-local colocation**: keep route-specific pieces in `_components/`
  (Next.js private folder — the underscore excludes it from routing) next to the
  route that uses them: `app/(app)/_components/` for the main group,
  `app/<route>/_components/` for nested routes. Export them through an
  `index.ts` barrel. Promote to `@workspace/ui` only when a second consumer
  appears.
- **Component folders**: a component with parts becomes a folder with a named
  entry (`index.tsx`) plus its sibling parts, or a barrel (`index.ts`) grouping
  related components (as `Navigation/` does with `Toolbar` + `BottomNav`);
  colocate a streaming `Skeleton.tsx`, a `'use server'` `actions.ts`, and a
  local `types.ts` in the same folder when the component needs them.
- **Non-component route helpers** (pagination, filtering, formatting) live in a
  route-local `_utils/` folder (also a private folder), exported via its own
  `index.ts` barrel.
- Import shared constants from `@workspace/constants` (e.g.
  `rateLimitConfigs`, `RateLimitConfig`); never duplicate them locally.

### Testing

Tests are located in `src/tests/**/*.test.tsx` using Vitest + jsdom.

Four layers with distinct responsibilities (see the root AGENTS.md "Test
Layer Responsibilities"): Vitest/jsdom for semantics and behavior (never
layout), `e2e/layout.spec.ts` for geometry invariants via the
`@workspace/playwright` helpers, `e2e/a11y.spec.ts` for axe's `color-contrast`
rule (WCAG AA text contrast), and `e2e/vrt.spec.ts` for visual regression
against Linux-rendered baselines (skipped locally on other platforms; bring in
the baselines CI rendered with `nps vrt.accept`). New routes must be added to
the route lists in `e2e/layout.spec.ts`, `e2e/a11y.spec.ts` and
`e2e/vrt.spec.ts` — the `add-e2e-test` skill covers the workflow.

Run tests with:

- `nps test.web` / `nps test.web.unit` - Run Vitest unit/component tests
- `nps test.web.e2e.desktop` - Run Playwright in desktop Chromium
- `nps test.web.e2e.tablet` - Run Playwright in tablet Chromium
- `nps test.web.e2e.mobile` - Run Playwright in mobile Chromium
- `nps test.web.e2e.all` - Run all Playwright viewport projects
- `PLAYWRIGHT_BASE_URL=https://staging.example.com nps test.web.live` - Run the
  same Playwright smoke test against an external deployment
- `nps test.watch` - Watch mode
- `cd apps/web && pnpm test -- path/to/test.test.tsx` - Single test file

Test utilities:

- `src/tests/testUtils.tsx` exports `customRender` (re-exported as `render`)
  that wraps components in `RouterContext` + `ReduxToolProvider` +
  `ThemeProvider`. Use it instead of raw `@testing-library/react` `render`.
- `src/tests/vitest.setup.js` mocks `matchMedia`, `IntersectionObserver`, and
  `next/router`. Add global mocks here.
- Server components are async — `await` the component before rendering:
  `render(await RootPage())`, wrapped in `act`/`waitFor` as needed.
- Local Playwright runs own `WEB_E2E_PORT` (3100 by default) and never reuse an
  existing server. `nps test.web.live` instead requires `PLAYWRIGHT_BASE_URL`
  and never starts a local server. Keep every future browser app on a distinct
  default port so Turbo can run E2E tasks concurrently.
