import { AppHeader } from "@/components/app/AppHeader";
import { requireAdmin } from "@/lib/auth";
import { getSearchIndex } from "@/lib/data";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireAdmin();
  return (
    <div className="min-h-screen bg-bg text-ink">
      <AppHeader variant="admin" user={user} searchIndex={getSearchIndex()} />
      {children}
    </div>
  );
}
