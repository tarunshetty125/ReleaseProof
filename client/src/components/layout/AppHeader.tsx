import { ChevronDown, LogOut, Menu, Moon, PlusCircle, Sun } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { BrandMark } from "@/components/common/BrandMark.js";
import { ThemeToggle } from "@/components/common/ThemeToggle.js";
import { Avatar, AvatarFallback } from "@/components/ui/avatar.js";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useAuth } from "@/hooks/useAuth.js";
import { useTheme } from "@/hooks/useTheme.js";
import { SidebarCollapseButton } from "./AppSidebar.js";
import { Breadcrumbs } from "./Breadcrumbs.js";

function getInitials(name: string | undefined): string {
  if (name === undefined || name.trim() === "") return "RP";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? "";
  return `${first}${second}`.toUpperCase() || "RP";
}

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
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-sm lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMobile}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </Button>
      <Link to="/" className="shrink-0 lg:hidden" aria-label="ReleaseProof overview">
        <BrandMark size="sm" collapsed />
      </Link>
      <SidebarCollapseButton collapsed={collapsed} onToggle={onToggle} />
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="max-w-52 justify-end gap-2 px-2"
              aria-label="Open user menu"
            >
              <Avatar className="h-6 w-6 text-[11px]">
                <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
              </Avatar>
              <span className="hidden truncate text-sm text-foreground sm:inline">
                {user?.name}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <p className="truncate font-medium text-foreground">{user?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/releases/new")}>
              <PlusCircle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              New release
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={toggleTheme}>
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              )}
              {theme === "dark" ? "Light theme" : "Dark theme"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void logout()}>
              <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
