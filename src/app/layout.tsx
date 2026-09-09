import type { Metadata, Viewport } from 'next';
import { VoiceWarmup } from '@/components/voice';
import './globals.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://vilabia.com';
const SITE_NAME = 'Vilabia';
const DESCRIPTION =
  'Vilabia es una plataforma de logopedia online con ejercicios de lectura labial gratuitos. Practica reconocer palabras leyendo los labios de un avatar animado: ideal como apoyo de un logopeda infantil o de adultos, y para personas con pérdida auditiva o hipoacusia.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Vilabia — Logopeda online: ejercicios de lectura labial gratis',
    template: `%s | ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  keywords: [
    'logopeda online',
    'ejercicios de logopedia',
    'ejercicios logopeda',
    'logopeda infantil',
    'lectura labial',
    'leer los labios',
    'entrenamiento auditivo',
    'pérdida auditiva',
    'hipoacusia',
    'terapia del habla online',
  ],
  authors: [{ name: SITE_NAME }],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    siteName: SITE_NAME,
    title: 'Vilabia — Logopeda online: ejercicios de lectura labial gratis',
    description: DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    card: 'summary',
    title: 'Vilabia — Logopeda online: ejercicios de lectura labial gratis',
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#4eafb2',
  colorScheme: 'light',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <VoiceWarmup />
        {children}
      </body>
    </html>
  );
}
