import './globals.css';
import type { Metadata, Viewport } from 'next';
import Providers from '@/components/Providers';
import Header from '@/components/Header';

export const metadata: Metadata = { title: 'Pixel Realm', description: 'Collaborative pixel art and draw-and-guess game', manifest: '/manifest.json' };
export const viewport: Viewport = { themeColor: '#7c5cff' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      <Providers><Header />{children}</Providers>
    </body></html>
  );
}
