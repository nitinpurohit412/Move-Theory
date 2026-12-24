import './globals.css';
import { Suspense } from 'react';
import { Instrument_Sans, DM_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { AuthProvider } from '@/components/AuthProvider';
import AuthGate from '@/components/AuthGate';
import KnightLogo from '@/components/KnightLogo';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
});

const dmMono = DM_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-dm-mono',
  display: 'swap',
});

export const metadata = {
  title: 'Move Theory',
  description: 'Practice chess openings with spaced repetition.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${instrumentSans.variable} ${dmMono.variable} flex min-h-screen flex-col bg-[#F6F4EE] text-[#303A34] antialiased`}
        style={{
          fontFamily:
            'var(--font-instrument), ui-sans-serif, system-ui, -apple-system, sans-serif',
        }}
      >
        <AuthProvider>
          <Suspense fallback={<NavbarFallback />}>
            <Navbar />
          </Suspense>

          <div className="flex flex-1 flex-col">
            <Suspense
              fallback={
                <div className="mx-auto max-w-[1160px] px-3 py-7 text-[#707970] sm:px-6 sm:py-9">
                  Loading…
                </div>
              }
            >
              <AuthGate>{children}</AuthGate>
            </Suspense>
          </div>
        </AuthProvider>

        <Suspense fallback={null}>
          <Footer />
        </Suspense>

        <Toaster
          theme="light"
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#FFFFFF',
              border: '1px solid #E3E0D7',
              color: '#303A34',
              boxShadow: '0 4px 16px rgba(48, 58, 52, 0.08)',
            },
          }}
        />
      </body>
    </html>
  );
}

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E3E0D7] bg-[#F6F4EE]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
        <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#303A34]">
          <KnightLogo size={34} />
          <span className="hidden sm:inline">Move Theory</span>
        </div>
      </div>
    </header>
  );
}