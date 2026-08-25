import { cn } from "../lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-surface-border/80 bg-surface-card/90 p-5 shadow-lg shadow-black/20 backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "accent" | "warn" | "muted";
  className?: string;
}) {
  const variants = {
    default: "bg-surface-border text-gray-300",
    accent: "bg-accent/15 text-accent border border-accent/30",
    warn: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
    muted: "bg-gray-800 text-gray-400",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = "default",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "accent" | "ghost" | "outline";
  size?: "sm" | "md";
}) {
  const variants = {
    default: "bg-surface-border text-gray-200 hover:bg-gray-700",
    accent: "bg-accent/20 text-accent border border-accent/40 hover:bg-accent/30",
    ghost: "text-gray-400 hover:bg-surface-border hover:text-gray-200",
    outline: "border border-surface-border text-gray-300 hover:border-accent/50 hover:text-accent",
  };
  const sizes = {
    sm: "px-2.5 py-1 text-xs",
    md: "px-3 py-1.5 text-sm",
  };
  return (
    <button
      type="button"
      className={cn(
        "rounded-md font-medium transition-colors disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="space-y-3 border-b border-surface-border/60 pb-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-50 lg:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-400">
              {subtitle}
            </p>
          )}
        </div>
        {children}
      </div>
    </header>
  );
}

export function Callout({
  title,
  children,
  variant = "info",
}: {
  title?: string;
  children: React.ReactNode;
  variant?: "info" | "warn" | "success";
}) {
  const styles = {
    info: "border-accent/30 bg-accent/5",
    warn: "border-amber-500/30 bg-amber-500/5",
    success: "border-emerald-500/30 bg-emerald-500/5",
  };
  return (
    <div
      className={cn(
        "rounded-lg border px-4 py-3 text-sm text-gray-300",
        styles[variant],
      )}
    >
      {title && <p className="mb-1 font-medium text-gray-100">{title}</p>}
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <Card className={accent ? "border-accent/25 bg-gradient-to-br from-accent/10 to-transparent" : ""}>
      <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tabular-nums",
          accent ? "text-accent" : "text-gray-100",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </Card>
  );
}
