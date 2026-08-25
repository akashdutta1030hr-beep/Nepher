import { Link, useLocation } from "react-router-dom";
import { RefreshBar } from "./RefreshBar";
import { cn, formatTs } from "../lib/utils";

const NAV = [
  { to: "/", label: "Home", icon: "◉" },
  { to: "/tournaments", label: "Tournaments", icon: "⚡" },
  { to: "/miners", label: "Miners", icon: "◎" },
  { to: "/private-eval", label: "Private eval", icon: "◐" },
  { to: "/security", label: "Security", icon: "⛊" },
  { to: "/learn", label: "Learn", icon: "◈" },
  { to: "/scoring", label: "Scoring", icon: "◆" },
];

export function Layout({
  healthStatus,
  fetchedAt,
  onRefresh,
  loading,
  children,
}: {
  healthStatus?: string;
  fetchedAt?: number | null;
  onRefresh?: () => void;
  loading?: boolean;
  children: React.ReactNode;
}) {
  const location = useLocation();

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r border-surface-border/80 bg-surface-card/50 p-5 backdrop-blur-md">
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-widest text-accent/80">
            Nepher
          </p>
          <h1 className="mt-1 text-xl font-bold text-gray-50">SN49 Miner</h1>
          <p className="text-xs text-gray-500">Mining dashboard</p>
        </div>
        <nav className="space-y-1">
          {NAV.map((item) => {
            const active =
              location.pathname === item.to ||
              (item.to !== "/" && location.pathname.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all",
                  active
                    ? "bg-accent/15 text-accent shadow-inner shadow-accent/5"
                    : "text-gray-400 hover:bg-white/5 hover:text-gray-200",
                )}
              >
                <span className="text-base opacity-70">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-8 space-y-3 rounded-lg border border-surface-border/60 bg-black/20 p-3 text-xs">
          <p className="text-gray-500">
            API{" "}
            <span
              className={
                healthStatus === "ok" ? "text-accent font-medium" : "text-amber-400"
              }
            >
              {healthStatus ?? "…"}
            </span>
          </p>
          {fetchedAt && (
            <p className="text-gray-600">
              Sync {formatTs(Math.floor(fetchedAt / 1000))}
            </p>
          )}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-surface-border/60 bg-surface-card/30 px-6 py-3 backdrop-blur-md lg:px-8">
          <RefreshBar
            fetchedAt={fetchedAt}
            loading={loading}
            onRefresh={onRefresh}
          />
        </div>
        <main className="flex-1 overflow-auto p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
