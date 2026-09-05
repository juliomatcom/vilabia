import type { Metadata } from 'next';
import { Debugger } from './debugger';

export const metadata: Metadata = {
  title: 'Vilabia — viseme debug',
};

export default function DebugPage() {
  return <Debugger />;
}
