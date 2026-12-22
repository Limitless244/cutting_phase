import { ArrowRight, FolderOpen, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDisplayDate, formatNumber } from "@/lib/utils";
import type { CuttingJobOrder } from "@/types/cuttingJobOrder";

interface SavedOrdersPanelProps {
  orders: CuttingJobOrder[];
  activeJobOrderNo: string;
  onLoadOrder: (order: CuttingJobOrder) => void;
  onDeleteOrder: (jobOrderNo: string) => void;
  onClose: () => void;
}

export function SavedOrdersPanel({
  orders,
  activeJobOrderNo,
  onLoadOrder,
  onDeleteOrder,
  onClose,
}: SavedOrdersPanelProps) {
  return (
    <section className="voucher-card overflow-hidden print:hidden">
      <div className="flex items-center justify-between px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-primary-glow">
            Saved Cutting Job Orders
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Stored locally in this browser. Load any order to edit or reprint.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close saved orders panel"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {orders.length === 0 ? (
        <div className="border-t border-border px-5 py-8 text-center text-sm text-muted-foreground">
          No saved Cutting Job Orders yet.
        </div>
      ) : (
        <div className="divide-y divide-border border-t border-border">
          {orders.map((order) => {
            const isActive = order.jobOrderNo === activeJobOrderNo;
            const stitchingHref = `/stitching?section=voucher&jobOrder=${encodeURIComponent(
              order.jobOrderNo
            )}`;
            return (
              <div
                key={order.jobOrderNo}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {order.jobOrderNo}
                    </span>
                    {isActive && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary-glow">
                        Open
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {formatDisplayDate(order.orderDate)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {order.piNo ? `PI: ${order.piNo} • ` : ""}
                    {order.articleNo} &bull; {order.teamName} &bull;{" "}
                    {order.fabricQuality} ({order.colour}) &bull;{" "}
                    <strong className="text-foreground">
                      {formatNumber(order.totalPcs)} PCS
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => onLoadOrder(order)}
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Load
                  </Button>
                  <Button type="button" size="sm" variant="outline" asChild>
                    <a href={stitchingHref}>
                      Stitching
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => onDeleteOrder(order.jobOrderNo)}
                    aria-label={`Delete ${order.jobOrderNo}`}
                    className="h-9 w-9 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
