import { AdminAuthProvider } from "@/src/features/admin/AdminAuthProvider";
import { AdminShell } from "@/src/features/admin/components/AdminShell";

export const metadata = {
  title: "Admin Workspace | Agrivive",
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthProvider>
      <AdminShell>{children}</AdminShell>
    </AdminAuthProvider>
  );
}
