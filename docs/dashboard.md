# Dashboard

This branch gives the web app a second kind of frame, with a sidebar, for a
project that has more pages than a bar can lead to. Three pages of order
management show how to fill it. They read a sample on the server, so nothing has
to be set up, and there is no sign-in.

## Try It

```sh
nps dev.web   # http://localhost:3000/dashboard
```

Orders can be shipped and the name of the store can be changed. A cookie keeps
that until the browser closes, so everyone has the sample to themselves.

## What a Person Sees

The width of the window decides the form of the navigation:

| Window          | Navigation                                                                                | Theme button                    |
| --------------- | ----------------------------------------------------------------------------------------- | ------------------------------- |
| Up to 639px     | A bar at the bottom with up to four tabs, and a menu with every page and who is signed in | Above the bar, at its right end |
| 640px to 1023px | A bar at the top with a tab for every page                                                | In the lower right corner       |
| From 1024px     | A sidebar with every page in groups and who is signed in                                  | At the foot of the sidebar      |

The button in the first row of the sidebar, or Ctrl+B (⌘B on a Mac), makes it
compact: only the logo and the icons stay, where they were, and the names of the
icons come up beside them. Each heading turns into a line, and the button pops
out and floats beside the sidebar. A cookie remembers the form for a week, so
the first response already has the right one.

| Page                            | Shows                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Overview, `/dashboard`          | How the last 7, 30 or 90 days went against as many before them, for one of three metrics, and the orders that have waited the longest      |
| Orders, `/dashboard/orders`     | All orders by day, to search and to filter, beside the one that is open; on a phone one of the two at a time. An open order can be shipped |
| Settings, `/dashboard/settings` | The name and the message of the store, beside a receipt that shows them while they are typed                                               |

The heading of a page is a sentence instead of its name: what its data says,
such as "24 orders are waiting to ship.", or what the page is for. The period,
the search, the filter and the open order are in the address, so a reload or a
shared link shows the same.

## What It Is Built From

The parts are components of [shadcn/ui](https://ui.shadcn.com), kept in
`packages/ui/src/components/`:

| Part                                               | Components                      |
| -------------------------------------------------- | ------------------------------- |
| The sidebar, and the names beside its icons        | `Sidebar`, `Tooltip`            |
| The counts in the navigation, and who is signed in | `Badge`, `Avatar`               |
| The metrics and their chart                        | `Tabs`, `Chart` (with Recharts) |
| The orders in a list                               | `Item`                          |
| The search                                         | `InputGroup`, `Spinner`         |
| The receipt                                        | `Card`                          |
| The form in the settings                           | `Field`, `Input`, `Textarea`    |
| What a list says when nothing is in it             | `Empty`                         |

The bars at the top and at the bottom are the app's own, the same as on its other
pages.

## Where to Keep It

All of it is in one folder, `apps/web/src/app/dashboard/`, with a layout of its
own. Beside a site in `app/(app)/` it can stay as it is.

When the app is nothing but the dashboard, move it to the root. Under
`apps/web/`:

1. Delete `src/app/(app)/`, the home page and the showcase, with their tests in
   `src/tests/app/` and `e2e/`.
2. Rename `src/app/dashboard/` to `src/app/(dashboard)/`. A name in parentheses
   is not part of an address, so the pages are at `/`, `/orders` and
   `/settings`. No import in the folder changes.
3. Take `/dashboard` out of the links, which `grep -rn "/dashboard" src e2e`
   finds, and the group `Website` out of `items.tsx`.
4. In `src/tests/app/dashboard/`, import from `app/(dashboard)/`.

On a tablet the overview then has no tab, since the logo leads there.

## Make It Yours

Paths are under `apps/web/src/`.

| To change                                          | Edit                                                                                                                 |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Where the navigation leads                         | `app/dashboard/items.tsx`                                                                                            |
| The look of the bars                               | The props of `SidebarShell` in `app/dashboard/layout.tsx`                                                            |
| The buttons beside the theme, such as a language   | `components/Navigation/useNavTools.tsx`                                                                              |
| The logo and the name of the app                   | `components/Navigation/Brand.tsx`; a longer name is cut off in the sidebar unless you widen it in `SidebarShell.tsx` |
| The colors                                         | `packages/ui/src/styles/globals.css` at the root of the repository                                                   |
| The sentences                                      | `app/dashboard/_utils/describe.ts`                                                                                   |
| The currency, the language of dates, the time zone | `app/dashboard/_utils/format.ts`; `getSales` cuts the days, so change it there too                                   |

In `items.tsx`, `group` is the heading an item stands under, `primary` gives it
a tab on a phone, and `badge` is a count that waits for the reader there.

## Use Your Own Data

The pages know only the functions in `server/`. Replace their bodies one by one
and leave the pages as they are.

1. **Who is signed in**: `requireUser` in `server/session.ts` always returns the
   same person. Check the session there, and send anyone without one to the
   sign-in page with `redirect()`. Every query calls it first, since a layout
   does not run again on every navigation: a check in the layout alone would
   miss some.
2. **Orders**: `server/orders/index.ts`. `getNow` returns the moment the sample
   stands still at; return `new Date()` instead. Then delete `sample.ts`.
3. **The store**: `server/store.ts`. When orders and the store are saved for
   real, delete `server/changes.ts`, which keeps the changes in the cookie.

## Add a Page

1. Create `app/dashboard/<name>/page.tsx`:

```tsx
export default async function CustomersPage() {
  const count = await countCustomers();

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Customers / All"
        title={`${formatCount(count)} people have ordered so far.`}
      />
      {/* … */}
    </DashboardPage>
  );
}
```

2. Read its data with a function in `server/` that calls `requireUser` first.
3. Give it an item in `items.tsx`.
4. Keep what a reader chooses in its search parameters. `ParamSwitch` switches
   between a few options, and `useHrefWith` makes the addresses for links of
   your own.
5. Add it to the lists in `e2e/layout.spec.ts`, `e2e/a11y.spec.ts` and
   `e2e/vrt.spec.ts`.

For a list beside what is open, follow `orders/_components/OrdersPanes.tsx`: two
`Screen`s in one `<main>`, each with `as='section'`.

## Before Production

- **Anyone can open the dashboard** until `requireUser` checks a session. The
  `noindex` in the layout only keeps it out of search results.
- **Anyone can call a Server Function**, with any arguments. Check there what
  the page does not offer, as `orders/actions.ts` does, and that the order
  belongs to the person who asks.
- **A search asks the server on every key.** That is no matter for a sample. For
  a slow query, wait for a pause in the typing.

## Limits

- The chart is drawn in the browser, by code that comes after the rest of the
  page. Until then, and without JavaScript, its place is empty; the figures above
  and below it are there from the start.
- The list grows to 500 orders. What lies further back is found by searching.
- Sales leave out refunded orders, and nothing on the pages refunds one.

## Tests

`e2e/dashboard.spec.ts` goes through the pages, and `e2e/layout.spec.ts` checks
where things are at each size. The sample is the same on every run and its clock
stands still, so screenshots change only when the code does. In the unit tests
`next/headers` is a jar of cookies in memory (`src/tests/vitest.setup.js`).

## Remove the Example

To keep only the frame, delete these under `apps/web/`:

- `orders/`, `settings/` and `page.tsx` in `src/app/dashboard/`, with a page of
  your own in place of the last
- in its `_components/` the folder `SalesReport/` and the files `OrderRow.tsx`,
  `OrdersToShip.tsx` and `Receipt.tsx`, and in its `_utils/` all but `href.ts`,
  with their exports in the `index.ts` beside them
- the items of the example in its `items.tsx`
- `src/server/orders/`, `src/server/store.ts`, `src/server/changes.ts`,
  `src/types/order.ts` and `src/types/store.ts`
- `src/app/(app)/showcase/_components/DashboardSection.tsx`, its export in the
  `index.ts` beside it, its use in `showcase/page.tsx` and its link in
  `src/tests/app/showcase/page.test.tsx`
- `src/tests/app/dashboard/` and `src/tests/server/`
- `recharts` in `package.json`, here and in `packages/ui/`, with
  `packages/ui/src/components/chart.tsx`
- in `e2e/`, the tests of the example in `dashboard.spec.ts`, the orders in
  `layout.spec.ts`, and what names one of the three pages in `layout.spec.ts`,
  `a11y.spec.ts` and `vrt.spec.ts`, with their baselines

The frame stays, and so do its tests: in `dashboard.spec.ts` those of the
navigation, in `layout.spec.ts` those of the sidebar. Point them at pages of
your own.
