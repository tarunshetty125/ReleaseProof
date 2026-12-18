import { LogOut } from "lucide-react";
import { useState } from "react";
import { Outlet } from "react-router-dom";

import { BrandMark } from "@/components/common/BrandMark.js";
import { AppHeader } from "@/components/layout/AppHeader.js";
import { NavigationItems, SidebarFrame } from "@/components/layout/AppSidebar.js";
import { Button } from "@/components/ui/button.js";
import { Sheet, SheetContent } from "@/components/ui/sheet.js";
import { useAuth } from "@/hooks/useAuth.js";

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();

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
          <div className="mb-4 px-1">
            <BrandMark size="sm" showTagline />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavigationItems collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="mt-4 border-t border-border pt-3">
            <div className="mb-2 px-2 text-xs">
              <p className="truncate font-medium text-foreground">{user?.name}</p>
              <p className="truncate text-muted-foreground">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => {
                setMobileOpen(false);
                void logout();
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
