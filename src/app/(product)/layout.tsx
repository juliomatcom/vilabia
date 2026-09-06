import { Sidebar } from '@/components/sidebar';
import { SettingsPill } from '@/components/settings-pill';

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-360 gap-6 bg-canvas p-6">
      <Sidebar />
      <main className="flex flex-1 flex-col gap-6">
        <SettingsPill />
        {children}
      </main>
    </div>
  );
}
