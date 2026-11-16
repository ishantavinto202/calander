import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { requireUser } from "@/server/current-user";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireUser();

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="bg-card fixed top-2 left-2 z-50 -translate-y-24 rounded-lg border px-4 py-3 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Sidebar />
      <main
        id="main-content"
        tabIndex={-1}
        className="pb-28 outline-none md:ml-64 md:pb-8"
      >
        <div className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </div>
      </main>
      <MobileNavigation />
    </div>
  );
}
