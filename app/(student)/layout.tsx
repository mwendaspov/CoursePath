import { AppHeader } from "@/components/app/AppHeader";
import { requireStudent } from "@/lib/auth";
import { getSearchIndex } from "@/lib/data";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStudent();
  return (
    <div className="min-h-screen bg-bg text-ink">
      <AppHeader variant="student" user={user} searchIndex={getSearchIndex()} />
      {children}
    </div>
  );
}
