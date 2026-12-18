import { ChevronDown, Menu } from "lucide-react";

import logoMark from "@/assets/logo-mark.png";

import { useAuth } from "@/hooks/useAuth.js";
import { Breadcrumbs } from "./Breadcrumbs.js";
import { SidebarCollapseButton } from "./AppSidebar.js";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";

export function AppHeader({
  collapsed,
  onToggle,
  onOpenMobile,
}: {
  collapsed: boolean;
  onToggle: () => void;
  onOpenMobile: () => void;
}) {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex h-15 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-sm lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMobile}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </Button>
      <div className="lg:hidden">
        <img
          src={logoMark}
          alt="ReleaseProof"
          className="h-7 w-7 shrink-0 rounded-md object-cover"
        />
      </div>
      <SidebarCollapseButton collapsed={collapsed} onToggle={onToggle} />
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="max-w-48 justify-end px-2" aria-label="Open user menu">
            <span className="hidden truncate text-sm sm:inline">{user?.name}</span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => void logout()}>Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
