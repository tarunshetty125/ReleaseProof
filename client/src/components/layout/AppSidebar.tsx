import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  PlusCircle,
} from "lucide-react";
import { Link, NavLink } from "react-router-dom";

import { BrandMark } from "@/components/common/BrandMark.js";
import { Avatar, AvatarFallback } from "@/components/ui/avatar.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Separator } from "@/components/ui/separator.js";
import { Tooltip } from "@/components/ui/tooltip.js";
import { useAuth } from "@/hooks/useAuth.js";
import { cn } from "@/lib/utils.js";

const primaryNavigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/releases", label: "Releases", icon: PackageCheck },
  { to: "/services", label: "Services", icon: Boxes },
] as const;

const quickActions = [
  { to: "/releases/new", label: "New release", icon: PlusCircle },
  { to: "/services/new", label: "New service", icon: FolderPlus },
] as const;

function getInitials(name: string | undefined): string {
  if (name === undefined || name.trim() === "") return "RP";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? "";
  return `${first}${second}`.toUpperCase() || "RP";
}

export function NavigationItems({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        {!collapsed && (
          <p className="mb-1.5 px-3 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Workspace
          </p>
        )}
        <nav aria-label="Main navigation" className="space-y-1">
          {primaryNavigation.map(({ to, label, icon: Icon }) => {
            const link = (
              <NavLink
                to={to}
                end={to === "/"}
                {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
                className={({ isActive }) =>
                  cn(
                    "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                    collapsed && "justify-center px-0",
                    isActive
                      ? "bg-primary-subtle text-primary-text shadow-2xs"
                      : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{label}</span>}
              </NavLink>
            );
            return collapsed ? (
              <div key={to}>
                <Tooltip label={label}>{link}</Tooltip>
              </div>
            ) : (
              <div key={to}>{link}</div>
            );
          })}
        </nav>
      </div>

      <div>
        {!collapsed && (
          <p className="mb-1.5 px-3 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Quick actions
          </p>
        )}
        <div className="space-y-1">
          {quickActions.map(({ to, label, icon: Icon }) => {
            const actionLink = (
              <Link
                to={to}
                {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
                aria-label={collapsed ? label : undefined}
                className={cn(
                  "flex h-9 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                  collapsed && "justify-center px-0",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{label}</span>}
              </Link>
            );
            return collapsed ? (
              <div key={to}>
                <Tooltip label={label}>{actionLink}</Tooltip>
              </div>
            ) : (
              <div key={to}>{actionLink}</div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AppSidebar({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <NavigationItems collapsed={collapsed} {...(onNavigate === undefined ? {} : { onNavigate })} />
  );
}

export function SidebarFrame({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { user, logout } = useAuth();
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface px-3 py-4 transition-[width] duration-200 lg:flex",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <div
        className={cn(
          "mb-4 flex items-center justify-between gap-2 px-1",
          collapsed && "justify-center px-0",
        )}
      >
        <Link
          to="/"
          className="min-w-0 rounded-md focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          aria-label="ReleaseProof overview"
        >
          <BrandMark size="md" collapsed={collapsed} showTagline={!collapsed} />
        </Link>
      </div>

      {!collapsed && (
        <div className="mb-4 px-1">
          <Badge variant="default" className="w-full justify-between px-2.5 py-1 text-[11px]">
            <span>Readiness Platform</span>
            <span className="font-mono text-[10px] text-primary-text">v1</span>
          </Badge>
        </div>
      )}

      <Separator className="mb-4" />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <AppSidebar collapsed={collapsed} {...(onNavigate === undefined ? {} : { onNavigate })} />
      </div>

      <div className="mt-4 space-y-2.5 border-t border-border pt-3">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground",
            collapsed && "justify-center px-0",
          )}
        >
          <Avatar>
            <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">{user?.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
            </div>
          )}
        </div>
        {collapsed ? (
          <Tooltip label="Log out">
            <Button
              variant="ghost"
              size="icon"
              className="w-full"
              onClick={() => void logout()}
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Tooltip>
        ) : (
          <Button
            variant="ghost"
            className="w-full justify-start px-2.5"
            onClick={() => void logout()}
            aria-label="Log out"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </Button>
        )}
      </div>
    </aside>
  );
}

export function SidebarCollapseButton({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <Tooltip label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
      <Button
        variant="ghost"
        size="icon"
        className="hidden lg:inline-flex"
        onClick={onToggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        )}
      </Button>
    </Tooltip>
  );
}
