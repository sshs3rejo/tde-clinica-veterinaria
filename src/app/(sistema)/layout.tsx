import { AppShell } from "@/components/app-shell";
import { ToastProvider } from "@/components/ui";

export default function SistemaLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AppShell>{children}</AppShell>
    </ToastProvider>
  );
}
