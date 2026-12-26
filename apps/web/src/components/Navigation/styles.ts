import { cva } from 'class-variance-authority';

/**
 * Defines, on the element it is applied to (the `<body>`), how much room to
 * leave at the end of the page and for toasts:
 *
 * - `--bottom-nav-clearance`: what lies over the end of the page. Below `sm` that
 *   is a floating bottom bar: its buttons 2.75rem + 0.5rem gap (not when `bare`)
 *   + tabs 3.5rem (icons over labels) or 2.75rem (`compact`, only one of them) +
 *   0.5rem padding + 2px border + 1rem offset, plus a 0.625rem gap. Up to `xl` it
 *   is the tools in the corner: 2.75rem + 1rem offset + 0.5rem gap. From there on
 *   the corner is beside the page, for a tool with a text (`wide`) from `2xl` on.
 * - `--toast-clearance`: the rest of what a toast would come up over. That is the
 *   tools in the corner, also where they are beside the page, and below `sm` a
 *   docked bar: 3rem + 1rem gap.
 *
 * Unset otherwise, so consumers read them with `0px` as the fallback.
 */
export const bottomNavClearance = [
  'max-sm:has-[[data-slot=bottom-bar][data-variant=floating]]:[--bottom-nav-clearance:calc(9rem+env(safe-area-inset-bottom))]',
  'max-sm:has-[[data-slot=bottom-bar][data-variant=floating][data-compact]]:[--bottom-nav-clearance:calc(8.25rem+env(safe-area-inset-bottom))]',
  'max-sm:has-[[data-slot=bottom-bar][data-variant=floating][data-bare]]:[--bottom-nav-clearance:calc(5.75rem+env(safe-area-inset-bottom))]',
  'max-sm:has-[[data-slot=bottom-bar][data-variant=floating][data-compact][data-bare]]:[--bottom-nav-clearance:calc(5rem+env(safe-area-inset-bottom))]',
  'sm:max-xl:has-[[data-slot=nav-tools]]:[--bottom-nav-clearance:calc(4.25rem+env(safe-area-inset-bottom))]',
  'sm:max-2xl:has-[[data-slot=nav-tools][data-wide]]:[--bottom-nav-clearance:calc(4.25rem+env(safe-area-inset-bottom))]',
  'sm:has-[[data-slot=nav-tools]]:[--toast-clearance:calc(4.25rem+env(safe-area-inset-bottom))]',
  'max-sm:has-[[data-slot=bottom-bar][data-variant=docked]]:[--toast-clearance:calc(4rem+env(safe-area-inset-bottom))]',
].join(' ');

/**
 * Defines `--top-nav-clearance` on the element it is applied to (the `<body>`)
 * while a floating top bar lies over the page: its 1rem offset and its 3.5rem
 * height. Below `sm` that bar is docked, so it is unset there.
 */
export const topNavClearance =
  'sm:has-[[data-slot=toolbar][data-variant=floating]]:[--top-nav-clearance:calc(4.5rem+env(safe-area-inset-top))]';

/**
 * Takes the room for the bars back, on the element it is applied to (the `<body>`),
 * where a `SidebarShell` shows its sidebar instead of them. It names two attributes
 * to weigh as much as the selectors it has to win over.
 */
export const sidebarClearance = [
  'lg:has-[[data-slot=sidebar][data-variant]]:[--bottom-nav-clearance:0px]',
  'lg:has-[[data-slot=sidebar][data-variant]]:[--top-nav-clearance:0px]',
  'lg:has-[[data-slot=sidebar][data-variant]]:[--toast-clearance:0px]',
].join(' ');

/**
 * The timing of what grows or moves: quick to start, long to settle, like the
 * sheets of iOS.
 */
export const timing =
  'duration-350 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none';

/**
 * Sets `--spring`, the timing of what pops out: it goes a fifth too far, swings back and
 * settles. An older browser, without `linear()`, only goes too far.
 */
export const spring =
  '[--spring:cubic-bezier(0.34,1.56,0.64,1)] supports-[transition-timing-function:linear(0,1)]:[--spring:linear(0,0.113,0.371,0.664,0.919,1.096,1.186,1.204,1.172,1.116,1.057,1.007,0.975,0.96,0.959,0.967,0.979,0.991,1,1.006,1.009,1.008,1.006,1.004,1)]';

/** The fill under a current tab or row. */
export const currentFill = 'bg-foreground/[0.07] dark:bg-primary/25';

/** The text on that fill. */
export const currentText = 'text-primary dark:text-foreground';

/** A tab or row that is not current. */
export const restingText = 'text-foreground/80 hover:text-foreground';

/**
 * Hides the frame of a `badge` that has nothing to show: it turned out empty, or is
 * still on its way, where the server left a `<template>` in its place.
 */
export const hideEmpty = 'empty:hidden has-[>template]:hidden';

/**
 * Shared surface treatment so the top and bottom chrome stay visually aligned.
 *
 * `glass` follows the system glass of iOS and macOS: a thin translucent fill
 * of the theme surface over a strong blur that also lifts the colors behind
 * it, one bright rim along the edge with a highlight on the top, and a soft
 * neutral shadow. Where `backdrop-filter` is unsupported it falls back to the
 * opaque fill so text behind it never shows through unblurred.
 */
export const navigationSurfaceVariants = cva('', {
  variants: {
    variant: {
      docked: 'border-border',
      floating: 'border',
    },
    surface: {
      solid: '',
      glass: 'backdrop-blur-2xl backdrop-saturate-[1.8]',
    },
  },
  compoundVariants: [
    { variant: 'docked', surface: 'solid', className: 'bg-background' },
    {
      variant: 'docked',
      surface: 'glass',
      className: 'bg-background supports-[backdrop-filter]:bg-background/80',
    },
    {
      variant: 'floating',
      surface: 'solid',
      className:
        'bg-card shadow-[0_8px_24px_rgb(0_0_0/0.10)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_8px_24px_rgb(0_0_0/0.5)]',
    },
    {
      variant: 'floating',
      surface: 'glass',
      className:
        'border-white/60 bg-card supports-[backdrop-filter]:bg-card/45 shadow-[inset_0_1px_0_rgb(255_255_255/0.8),0_8px_32px_rgb(0_0_0/0.12)] dark:border-white/[0.12] dark:supports-[backdrop-filter]:bg-card/40 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_8px_32px_rgb(0_0_0/0.5)]',
    },
  ],
  defaultVariants: {
    variant: 'docked',
    surface: 'solid',
  },
});
