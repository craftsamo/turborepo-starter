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
    layout.tsx              # root layout — slim: Providers + Toaster + body lock only
    global-not-found.tsx    # 404 document (self-contained: Container + Heading + Text + inline back link)
    (app)/                  # main route group — owns page chrome (app shell)
      layout.tsx            # h-svh frame: Toolbar (logo; tabs sm+) + page-owned Screen + BottomNav (tabs + menu xs; tools)
      page.tsx              # home page — composes Screen + Section(s) + Footer
    dashboard/              # beside the (app) group, with a frame of its own
      layout.tsx            # SidebarShell; items.tsx says where it leads
      page.tsx              # overview; the others: orders/ (list + order in two Screens), settings/
  components/               # app-wide shared components (server-safe primitives + chrome)
    index.ts                # barrel: Center, Container, Heading, Screen, Section, Stack, Text (server-safe only)
    Container.tsx           # page width + horizontal padding (single source)
    Heading.tsx             # canonical heading scale (as prop for semantics)
    Text.tsx                # body text tone variants (body/muted/lead)
    Screen.tsx              # page scroll region (mode: flow/full/snap; smooth/hideScrollbar)
    Section.tsx             # semantic page section; follows parent Screen mode
    Center.tsx              # centering frame (axis + min: none/screen); asChild
    Stack.tsx               # flex stack primitive + VStack/HStack presets (gap/align/justify/wrap/collapse); asChild
    Navigation/             # chrome: Toolbar + BottomNav, SidebarShell (both + a sidebar); items.tsx (destinations), useNavTools.tsx (theme toggle etc.)
    Footer/                 # app footer (minimal, slim)
    Providers/              # client providers (ReduxTool, NextTheme) — 'use client'
  lib/                      # helpers of the whole app (env.ts, logger.ts, groupBy.ts)
  server/                   # server-only: who is signed in, and what the dashboard reads and changes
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
- **Browser support**: what runs in the browser has to run in Chrome 111 and
  Safari 16.4, the oldest that Next.js supports. Neither Next.js nor TypeScript
  helps with what came later, and one call of it breaks every page it is on:
  `Map.groupBy` (use `lib/groupBy.ts`), `URLSearchParams.size`,
  `checkVisibility`.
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
  (see `app/layout.tsx`). `ThemeProvider` dynamically imports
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
  root layout, as an app shell. The `(app)` group's `layout.tsx` is a
  fixed-height flex column (`h-svh`, `overflow-hidden`) that never scrolls: the
  `Toolbar` is at the top on every viewport (mobile: logo only) and the
  `BottomNav` at the bottom. Each page (or nested route-group layout)
  places a `Screen` (`<main>`, `flex-1`) between them, chooses `mode` (`flow`
  default / `full` / `snap`), composes one or more `Section` children, and
  places `Footer` explicitly when wanted. `Section` reads its parent Screen
  mode: `flow` keeps natural height, `full` fills the visible region, and
  `snap` also adds snap points. Because the chrome sits outside `Screen`, it
  stays put while only page content scrolls.
  The root layout locks `<body>` (`overflow-hidden`) and sets
  `viewport-fit=cover` for the bottom nav's safe-area inset. Add `smooth` /
  `hideScrollbar` to Screen as needed. The shared `globals.css` intentionally
  does not own app-level scroll/snap rules.
- **Clearance**: what overlays the page sets the room it needs on `<body>` (the
  root layout adds `bottomNavClearance` and `topNavClearance` from
  `@/components/Navigation`): `--bottom-nav-clearance` for the end of the page
  (a floating bottom bar below `sm`, the tools in the corner up to `xl`),
  `--top-nav-clearance` for its beginning (a floating top bar from `sm` up) and
  `--toast-clearance` for toasts, which come up in the corner of the tools.
  `sidebarClearance` takes all three back from `lg` up, where a `SidebarShell`
  has its sidebar instead of the bars. Read them with `0px` as the fallback.
  `Screen` ends with a spacer of the first (a snap stop in snap mode) unless its
  last child is the shared `Footer` (`data-slot='footer'`), which pads its bottom
  by it instead, and in `flow` mode begins with a spacer of the second; in `full`
  and `snap` mode the top padding of a `Section` keeps its content clear. Never
  hard-code the size of a bar elsewhere.
- **Navigation content**: `Navigation/items.tsx` (`navItems`) says where the
  navigation leads, and the `(app)` layout gives it to both bars; another layout
  can give them items of its own, as that of `dashboard/` does. `group` puts an
  item under a heading in the sidebar and in the menu of a phone, and `badge`
  shows what waits there, such as a count, in every form.
  `Navigation/useNavTools.tsx` has the buttons that lead nowhere: the theme
  toggle, and what a project adds, such as a language switch. They are not
  destinations, so they stay outside the `<nav>` landmarks.
- **Navigation by viewport**: below `sm` the `BottomNav` is a bar like the iOS
  tab bar, with a tab for the items marked `primary` (at most four; the first
  four when none is marked), the tools and a menu button; the bar itself grows
  into the menu, which has every item, and the button shows only when that is
  more than the tabs or there is a `menuHeader`. The `Toolbar` has only the logo
  there. From `sm` up the `Toolbar` has a tab for every item but home, where the
  logo leads, and they scroll sideways past `visibleTabs` (3 by default, and a
  part of the next one); the `BottomNav` is then only the tools, in the lower
  right corner. A single tool is there itself; several are stowed behind one
  button.
- **Navigation props**: both bars take `variant` (`docked`, the default, is
  attached to the screen edge in the app-shell flow; `floating` is a capsule
  overlaying the page), `surface` (`solid`, the default, is opaque; `glass` is
  iOS/macOS system glass, opaque where `backdrop-filter` is unsupported),
  `labels` and `icons` (`visible` by default; hidden labels stay as accessible
  names) and `hideOnScroll` (on by default). The `Toolbar` adds `visibleTabs`
  and `end`; the `BottomNav` adds `menuHeader`, `toolLabels` (`hidden` by
  default) and `toolsHideOnScroll` (off by default). The `(app)` layout gives
  both one `look`, floating glass with icons and labels; they need not share it.
  Shared styles live in `Navigation/styles.ts` (`navigationSurfaceVariants`).
- **Navigation behavior**: a floating bar slides away while the Screen scrolls
  down and returns on scroll up, near either end of the page and when focus
  enters it (`useHideOnScroll`); a docked bar never hides, and the `Toolbar` is
  always docked below `sm`. A pressed tab is marked at once and not when its
  page has come (`useActivePath`), and the pill under it slides there
  (`CurrentPill`, tied to the tab by CSS anchor positioning; a browser without
  that shows it without sliding). The menu and the stowed tools are disclosures
  and no dialogs (`useDisclosure`). With reduced motion nothing slides or grows.
- **Sidebar**: `SidebarShell` is the app shell for more items than a bar can
  show, used by the `dashboard/` layout. From `lg` up they are in a sidebar
  (`NavSidebar`, on the `Sidebar` of `@workspace/ui`) with the tools and the
  account at its foot. The button in its first row, or Ctrl+B, makes it
  compact: only the logo and the icons stay, exactly where they were, tooltips
  name the icons, and the headings turn into lines. The button pops out
  (`spring`) and floats over the left padding of the page, which is a
  `Container`'s, so keep that free. Below `lg` there are only the bars, and on a
  phone no top bar. The layout reads the cookie that remembers the choice
  (`isSidebarOpen`), so the first paint is right. Import it from
  `@/components/Navigation/SidebarShell` and keep it out of the barrel, whose
  client components every page loads.
- **Dashboard**: all of it is in `app/dashboard/`. Import within it by relative
  paths, so that a project can move it to the root by renaming it to
  `(dashboard)`. A page renders `DashboardPage` with a `PageHeading`, whose title
  is a sentence and not the name of the page: what its data says
  (`_utils/describe.ts`), or what the page is for. Keep what a reader chooses in
  the search parameters, with `ParamSwitch` or `useHrefWith`. Several scroll
  regions on one page are `Screen`s with `as='section'` in one `<main>`
  (`orders/_components/OrdersPanes.tsx`). Put pages together from the shadcn/ui
  components in `@workspace/ui` before writing one, and load a large one such as
  the chart with `next/dynamic` and a `loading`, so that the rest does not wait
  for it (`_components/SalesReport/`). See `docs/dashboard.md` at the repository
  root.
- **Server data**: a page reads and changes data only through the functions in
  `server/`, whose files import `server-only`; client components take the types
  from `types/`. Each of them that touches data calls `requireUser()` first,
  since a layout does not run again on every navigation. Anyone can call a
  Server Function with anything, so it checks its arguments itself.
- **Middleware**: compose with `chain([...factories])` in `proxy.ts`. Each
  factory is `(proxy: NextProxy) => NextProxy`. Add new middleware in
  `middlewares/`, export from `middlewares/index.ts`, then register in the
  `chain([...])` array (top-to-bottom execution order). `ratelimit` is
  available but commented out by default.
- **404**: `global-not-found.tsx` renders its own HTML document and composes its
  layout inline (`<main>` + `Container`) with the shared `Heading` / `Text`
  primitives from `@/components` and an inline back-home `Button` + `Link`. Do
  not add a top-level `not-found.tsx`; extend the 404 document itself instead.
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
- `cd apps/web && pnpm test path/to/test.test.tsx` - Single test file

Test utilities:

- `src/tests/testUtils.tsx` exports `customRender` (re-exported as `render`)
  that wraps components in `RouterContext` + `ReduxToolProvider` +
  `ThemeProvider`. Use it instead of raw `@testing-library/react` `render`.
- `src/tests/vitest.setup.js` mocks `matchMedia`, `IntersectionObserver`,
  `ResizeObserver`, `scrollBy`, `next/router`, `next/headers` (a jar of cookies
  for each test file), `server-only` and the logo image. Add global mocks here.
- Server components are async — `await` the component before rendering:
  `render(await RootPage())`, wrapped in `act`/`waitFor` as needed.
- Local Playwright runs own `WEB_E2E_PORT` (3100 by default) and never reuse an
  existing server. `nps test.web.live` instead requires `PLAYWRIGHT_BASE_URL`
  and never starts a local server. Keep every future browser app on a distinct
  default port so Turbo can run E2E tasks concurrently.
