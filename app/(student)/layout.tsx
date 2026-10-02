import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app/AppHeader";
import { getSessionUser, homeFor } from "@/lib/auth";
import { getSearchIndex } from "@/lib/data";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  if (homeFor(user) !== "/dashboard") redirect(homeFor(user));
  return (
    <div className="min-h-screen bg-bg text-ink">
      <AppHeader variant="student" user={user} searchIndex={getSearchIndex()} />
      {children}
    </div>
  );
}
