import { SettingsNav } from "./nav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <SettingsNav />
      <div className="min-w-0 max-w-[720px] flex-1 space-y-6">{children}</div>
    </div>
  );
}
