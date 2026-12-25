import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { navigate } from "@/lib/router";

interface VoucherHeaderProps {
  subtitle?: string;
  isSaved?: boolean;
  savedCount?: number;
  onToggleSaved?: () => void;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
}

export function VoucherHeader({
  subtitle = "Cutting",
  isSaved = false,
  savedCount,
  onToggleSaved,
  backHref,
  backLabel = "Back to Cutting",
  actions,
}: VoucherHeaderProps) {
  const showUtilityBar =
    Boolean(backHref) ||
    Boolean(actions) ||
    Boolean(onToggleSaved && savedCount !== undefined) ||
    isSaved;

  return (
    <div className="space-y-3 print:hidden">
      {/* Title banner matching the attached Aarupadai Exports reference */}
      <header className="rounded-lg bg-primary px-6 py-8 sm:py-10 text-primary-foreground shadow-sm">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Aarupadai Exports
          </h1>
          <p className="mt-2.5 text-sm sm:text-base font-normal tracking-[0.22em] text-white/95">
            {subtitle}
          </p>
          <div className="mt-3 h-[3px] w-16 rounded-full bg-white" />
        </div>
      </header>

      {/* Optional navigation & utility row below the clean title banner */}
      {showUtilityBar && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <div>
            {backHref && (
              <a
                href={backHref}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(backHref);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {backLabel}
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSaved && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                Saved
              </span>
            )}
            {onToggleSaved && savedCount !== undefined && (
              <button
                type="button"
                onClick={onToggleSaved}
                className="rounded-md border border-border bg-white px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Saved Orders ({savedCount})
              </button>
            )}
            {actions}
          </div>
        </div>
      )}
    </div>
  );
}
