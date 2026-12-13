import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Send,
  Users,
  LayoutTemplate,
  ClipboardList,
  BarChart3,
  Globe2,
  Settings,
  Search,
  Bell,
  Sparkles,
  Mail,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const nav = [
  { label: "Overview", to: "/", icon: LayoutDashboard },
  { label: "Campaigns", to: "/campaigns", icon: Send },
  { label: "Audiences", to: "/audiences", icon: Users },
  { label: "Templates", to: "/templates", icon: LayoutTemplate },
  { label: "Forms", to: "/forms", icon: ClipboardList },
  { label: "Analytics", to: "/analytics", icon: BarChart3 },
  { label: "Domains", to: "/domains", icon: Globe2 },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Mail className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Sajivan Mail</div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Marketing Suite
            </div>
          </div>
        </div>

        <div className="p-3">
          <Button asChild className="w-full justify-start gap-2" size="sm">
            <Link to="/campaigns/new">
              <Plus className="h-4 w-4" />
              New campaign
            </Link>
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Marketing
          </div>
          <ul className="space-y-1">
            {nav.map((item) => {
              const active =
                item.to === "/"
                  ? pathname === "/"
                  : pathname === item.to || pathname.startsWith(item.to + "/");
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors " +
                      (active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground")
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </div>
          <ul className="space-y-1">
            <li>
              <a
                href="#"
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent/60"
              >
                <Settings className="h-4 w-4" />
                Settings
              </a>
            </li>
          </ul>

          <div className="mt-6 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <div className="flex items-center gap-2 text-primary">
              <Sparkles className="h-4 w-4" />
              <span className="text-xs font-semibold">Upgrade to Pro</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Unlock 100k monthly sends and advanced automations.
            </p>
            <Button size="sm" variant="secondary" className="mt-3 h-7 w-full text-xs">
              See plans
            </Button>
          </div>
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-md px-2 py-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                DH
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-sm font-medium">Dharmik</div>
              <div className="truncate text-xs text-muted-foreground">
                dharmik@sajivan.com
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur md:px-8">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search campaigns, audiences, templates…"
              className="pl-9"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" className="gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Ask AI
            </Button>
            <Button variant="ghost" size="icon" aria-label="Notifications">
              <Bell className="h-4 w-4" />
            </Button>
            <div className="hidden items-center gap-2 rounded-lg border border-success-content/30 bg-success-bg px-3 py-1.5 lg:flex">
              <div className="h-2 w-2 shrink-0 rounded-full bg-success-content" />
              <div className="text-xs leading-tight">
                <div className="whitespace-nowrap font-semibold text-success-header">
                  Sending health: Excellent
                </div>
                <div className="whitespace-nowrap text-success-content">2 domains verified</div>
              </div>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}