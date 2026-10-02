import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app/AppHeader";
import { getSessionUser, homeFor } from "@/lib/auth";
import { getSearchIndex } from "@/lib/data";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in?next=/admin/modules");
  if (user.role !== "admin") redirect(homeFor(user));
  return (
    <div className="min-h-screen bg-bg text-ink">
      <AppHeader variant="admin" user={user} searchIndex={getSearchIndex()} />
      {children}
    </div>
  );
}
