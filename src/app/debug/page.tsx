import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Debugger } from './debugger';
import { isReachable } from './local-only';

export const metadata: Metadata = {
  title: 'Vilabia — Debugger visemas',
  robots: { index: false, follow: false },
};

export default async function DebugPage() {
  if (!isReachable((await headers()).get('host'), process.env.NODE_ENV)) notFound();
  return <Debugger />;
}
