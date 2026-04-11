import { Literata, Inter, Inconsolata } from 'next/font/google';
import { Metadata } from 'next';
import { StreamingCoordinatorProvider } from '@/features/streaming';
import '@/styles/base.css';

export const metadata: Metadata = {
  icons: {
    icon: '/favicon.png',
  },
};

const literata = Literata({
  subsets: ['latin'],
  variable: '--font-literata',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const inconsolata = Inconsolata({
  subsets: ['latin'],
  variable: '--font-inconsolata',
  display: 'swap',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${literata.variable} ${inter.variable} ${inconsolata.variable}`}>
      <body>
        <StreamingCoordinatorProvider>
          {children}
        </StreamingCoordinatorProvider>
      </body>
    </html>
  );
}
