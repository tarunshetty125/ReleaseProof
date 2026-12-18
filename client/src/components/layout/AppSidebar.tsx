import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  PackageCheck,
} from "lucide-react";
import { NavLink } from "react-router-dom";

import logoMark from "@/assets/logo-mark.png";

import { useAuth } from "@/hooks/useAuth.js";
import { cn } from "@/lib/utils.js";
import { Button } from "@/components/ui/button.js";
import { Tooltip } from "@/components/ui/tooltip.js";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/releases", label: "Releases", icon: PackageCheck },
  { to: "/services", label: "Services", icon: Boxes },
];

function NavigationItems({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {navigation.map(({ to, label, icon: Icon }) => {
        const link = (
          <NavLink
            to={to}
            end={to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                collapsed && "justify-center px-0",
                isActive
                  ? "bg-primary-subtle text-primary"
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
        "hidden h-screen shrink-0 flex-col border-r border-border bg-surface px-3 py-4 transition-[width] duration-200 lg:flex",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div className={cn("mb-6 flex items-center gap-2.5 px-1", collapsed && "justify-center")}>
        <img
          src={logoMark}
          alt={collapsed ? "ReleaseProof" : ""}
          className="h-8 w-8 shrink-0 rounded-md object-cover shadow-xs"
        />
        {!collapsed && (
          <div>
            <p className="text-sm font-semibold">ReleaseProof</p>
            <p className="text-xs text-muted-foreground">Evidence before exposure.</p>
          </div>
        )}
      </div>
      <AppSidebar collapsed={collapsed} {...(onNavigate === undefined ? {} : { onNavigate })} />
      <div className="mt-auto space-y-3 border-t border-border pt-3">
        <div
          className={cn(
            "flex items-center gap-2 px-2 text-xs text-muted-foreground",
            collapsed && "justify-center",
          )}
        >
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">{user?.name}</p>
              <p className="truncate">{user?.email}</p>
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          className={cn("w-full", collapsed && "px-0")}
          onClick={() => void logout()}
          aria-label="Log out"
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && "Log out"}
        </Button>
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
    <Button
      variant="ghost"
      size="icon"
      className="hidden lg:inline-flex"
      onClick={onToggle}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
    >
      {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
    </Button>
  );
}

export { NavigationItems };
