import { useState, type ReactNode } from "react";
import {
  FilePlus2,
  LayoutGrid,
  Menu,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import { navigate, useAppRoute } from "@/lib/router";
import { cn } from "@/lib/utils";

interface NavItem {
  path: string;
  label: string;
  description: string;
  icon: typeof LayoutGrid;
}

const NAV_ITEMS: NavItem[] = [
  {
    path: "/",
    label: "Overview",
    description: "Orders and activity",
    icon: LayoutGrid,
  },
  {
    path: "/create",
    label: "Create cutting job",
    description: "New job order",
    icon: FilePlus2,
  },
  {
    path: "/jobs",
    label: "View job",
    description: "Search and view details",
    icon: Search,
  },
  {
    path: "/voucher",
    label: "Cutting issued voucher",
    description: "Preview and print PDF",
    icon: PackageCheck,
  },
];

interface CuttingShellProps {
  title: string;
  description: string;
  bannerActions?: ReactNode;
  children: ReactNode;
}

export function CuttingShell({
  title,
  description,
  bannerActions,
  children,
}: CuttingShellProps) {
  const { pathname } = useAppRoute();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col print:min-h-0 print:bg-white">
      {/* Top Application Bar matching Stitching UI */}
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-white px-4 sm:px-6 print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-primary hover:bg-secondary md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleNav("/")}
            className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-sm">
              AE
            </span>
            <span className="text-lg font-bold tracking-tight text-primary">
              Aarupadai Exports
            </span>
          </button>
        </div>

        <span className="hidden sm:inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
          Cutting
        </span>
      </header>

      {/* Body with Sidebar + Content */}
      <div className="flex flex-1 min-h-0 print:block">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden md:flex shrink-0 flex-col border-r border-border bg-white transition-[width] duration-200 print:hidden",
            collapsed ? "w-[76px]" : "w-[252px]"
          )}
        >
          <div className="flex items-center justify-center border-b border-border/60 py-3">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>

          <nav aria-label="Cutting navigation" className="flex-1 space-y-2 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    collapsed && "justify-center px-0",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0",
                      isActive ? "text-white" : "text-primary/80"
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed && (
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-sm font-semibold leading-tight",
                          isActive ? "text-white" : "text-primary"
                        )}
                      >
                        {item.label}
                      </span>
                      {!isActive && (
                        <span className="mt-0.5 block truncate text-xs leading-tight text-muted-foreground">
                          {item.description}
                        </span>
                      )}
                    </span>
                  )}
                </a>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden print:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-[270px] max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    AE
                  </span>
                  <span className="text-base font-bold text-primary">
                    Aarupadai Exports
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav
                aria-label="Cutting mobile navigation"
                className="flex-1 space-y-2 p-3"
              >
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.path;
                  return (
                    <a
                      key={item.path}
                      href={item.path}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(item.path);
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-5 w-5 shrink-0",
                          isActive ? "text-white" : "text-primary/80"
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-sm font-semibold leading-tight",
                            isActive ? "text-white" : "text-primary"
                          )}
                        >
                          {item.label}
                        </span>
                        {!isActive && (
                          <span className="mt-0.5 block truncate text-xs leading-tight text-muted-foreground">
                            {item.description}
                          </span>
                        )}
                      </span>
                    </a>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 px-4 py-5 sm:px-8 sm:py-7 lg:px-10 print:p-0 print:m-0">
          <div className="mx-auto max-w-5xl space-y-5 print:max-w-none print:space-y-0">
            {/* Stitching-style Hero Banner */}
            <section className="rounded-xl bg-primary px-6 py-6 sm:px-8 sm:py-7 text-primary-foreground shadow-sm print:hidden">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    {title}
                  </h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-white/90">
                    {description}
                  </p>
                </div>

                {bannerActions && (
                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    {bannerActions}
                  </div>
                )}
              </div>
            </section>

            {children}

            <footer className="pb-4 pt-1 text-center text-[11px] text-muted-foreground print:hidden">
              Aarupadai Exports &bull; Karur Textile ERP &bull; Cutting
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
