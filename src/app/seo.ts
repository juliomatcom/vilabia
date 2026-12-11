import type { Metadata } from 'next';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://vilabia.es';

type PageSeo = {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly keywords?: readonly string[];
};

const OG_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'Vilabia — Logopedia online y ejercicios de lectura labial gratis',
};

export const pageSeo = ({ title, description, path, keywords }: PageSeo): Metadata => ({
  title,
  description,
  ...(keywords ? { keywords: [...keywords] } : {}),
  alternates: { canonical: path },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    siteName: 'Vilabia',
    title,
    description,
    url: path,
    images: [OG_IMAGE],
  },
  twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE.url] },
});
