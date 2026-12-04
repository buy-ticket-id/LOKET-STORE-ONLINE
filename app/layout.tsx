import type { Metadata } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = {
  title: 'LOKET STORE — Platform Tiket Event',
  description: 'Temukan event, beli tiket, dan kelola acara bersama LOKET STORE.',
  icons: { icon: '/loket-store-logo.webp' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><SiteHeader />{children}</body></html>;
}
