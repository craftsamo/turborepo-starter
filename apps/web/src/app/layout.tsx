import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import type { LayoutProps } from '@workspace/types/web';
import { Toaster } from '@workspace/ui/components/sonner';
import { cn } from '@workspace/ui/lib/utils';
import '@workspace/ui/globals.css';
import { bottomNavClearance, sidebarClearance, topNavClearance } from '@/components/Navigation';
import { ReduxToolProvider, ThemeProvider } from '@/components/Providers';
import { getBaseUrl } from '@/lib/env';

const SITE_NAME = 'Turborepo Starter';
const SITE_DESCRIPTION = 'This is the Turborepo Starter web application.';

const fontSans = Geist({
  subsets: ['latin'],
  variable: '--font-sans',
});

const fontMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

// `viewport-fit=cover` lets the mobile bottom nav honor the safe-area inset on
// notched devices.
export const viewport: Viewport = {
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  applicationName: SITE_NAME,
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  other: {
    repository: 'https://github.com/craftsamo/turborepo-starter',
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
};

/**
 * The root layout component for the application.
 * @param {LayoutProps} props - The layout properties.
 */
export default async function RootLayout(props: LayoutProps) {
  return (
    <html lang='en' suppressHydrationWarning>
      <body
        className={cn(
          fontSans.variable,
          fontMono.variable,
          'font-sans antialiased overflow-hidden',
          bottomNavClearance,
          topNavClearance,
          sidebarClearance,
        )}
      >
        <ReduxToolProvider>
          <ThemeProvider attribute='class' defaultTheme='system' enableSystem>
            {props.children}
            <NextTopLoader color='var(--primary)' height={2} shadow={false} showSpinner={false} />
            <Toaster
              offset={{
                bottom: 'max(24px, var(--bottom-nav-clearance, 0px), var(--toast-clearance, 0px))',
              }}
              mobileOffset={{
                bottom:
                  'max(calc(5rem + env(safe-area-inset-bottom)), var(--bottom-nav-clearance, 0px))',
              }}
            />
          </ThemeProvider>
        </ReduxToolProvider>
      </body>
    </html>
  );
}
