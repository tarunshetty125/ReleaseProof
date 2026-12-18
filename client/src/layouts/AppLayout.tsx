import { useState } from "react";
import { Outlet } from "react-router-dom";

import { AppHeader } from "@/components/layout/AppHeader.js";
import { NavigationItems, SidebarFrame } from "@/components/layout/AppSidebar.js";
import { Sheet, SheetContent } from "@/components/ui/sheet.js";

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <SidebarFrame collapsed={collapsed} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader
            collapsed={collapsed}
            onToggle={() => setCollapsed((value) => !value)}
            onOpenMobile={() => setMobileOpen(true)}
          />
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent title="ReleaseProof navigation">
          <NavigationItems collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
