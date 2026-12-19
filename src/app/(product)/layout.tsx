import Link from 'next/link';
import { Sidebar } from '@/components/sidebar';
import { FloatingThemeToggle } from '@/components/theme-toggle';

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-420 flex-col gap-4 p-3 sm:p-6 md:flex-row md:gap-6">
      <Sidebar />
      <main className="flex flex-1 flex-col gap-6 md:[zoom:0.88]">
        {children}
        <footer className="mt-auto pt-6 text-center text-xs text-ink-soft">
          Creado por Julio César Martín y Cristina Vega ·{' '}
          <Link
            href="/creditos"
            className="font-semibold underline decoration-transparent transition-colors hover:decoration-current"
          >
            Créditos
          </Link>
        </footer>
      </main>
      <FloatingThemeToggle />
    </div>
  );
}
