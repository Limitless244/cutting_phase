import { useMemo } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FilePlus2,
  FileText,
  PackageCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CuttingShell } from "@/components/cutting/CuttingShell";
import { loadCuttingJobOrders } from "@/lib/cuttingJobOrderStorage";
import { navigate } from "@/lib/router";
import { formatDisplayDate, formatNumber, getTodayISO } from "@/lib/utils";

export function CuttingHomePage() {
  const orders = useMemo(() => loadCuttingJobOrders(), []);
  const totalPcs = useMemo(
    () => orders.reduce((sum, order) => sum + (order.totalPcs || 0), 0),
    [orders]
  );
  const todayISO = useMemo(() => getTodayISO(), []);
  const pendingCount = useMemo(
    () => orders.filter((order) => !order.voucherIssuedAt).length,
    [orders]
  );
  const todaysOrders = useMemo(
    () => orders.filter((order) => order.orderDate === todayISO),
    [orders, todayISO]
  );

  return (
    <CuttingShell
      title="Cutting Overview"
      description="Create cutting job orders, search saved jobs, and print issued vouchers."
    >
      {/* Quick Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <section className="voucher-card flex items-center justify-between p-5 sm:p-6">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Saved Cutting Jobs
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-primary">
              {formatNumber(orders.length)}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </div>
        </section>

        <section className="voucher-card flex items-center justify-between p-5 sm:p-6">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Today&rsquo;s Orders
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-primary">
              {formatNumber(todaysOrders.length)}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
            <CalendarDays className="h-6 w-6" aria-hidden="true" />
          </div>
        </section>

        <section
          className="voucher-card flex cursor-pointer items-center justify-between p-5 sm:p-6 transition-shadow hover:shadow-md"
          onClick={() => navigate("/jobs")}
        >
          <div>
            <p className="text-xs font-medium text-muted-foreground">Pending</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-amber-600">
              {formatNumber(pendingCount)}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
        </section>

        <section className="voucher-card flex items-center justify-between p-5 sm:p-6">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Total Pieces Issued
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-foreground">
              {formatNumber(totalPcs)}{" "}
              <span className="text-sm font-medium text-muted-foreground">
                PCS
              </span>
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
            <PackageCheck className="h-6 w-6" aria-hidden="true" />
          </div>
        </section>
      </div>

      {/* Today's Cutting Jobs */}
      <section className="voucher-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-primary">
                  Today&rsquo;s Cutting Jobs
                </h2>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  {formatDisplayDate(todayISO)}
                </span>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-primary">
                  {todaysOrders.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Jobs with order date {formatDisplayDate(todayISO)}.
              </p>
            </div>
          </div>
          {orders.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => navigate("/jobs")}
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>

        {todaysOrders.length === 0 ? (
          <div className="border-t border-border px-5 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              No cutting jobs recorded for today ({formatDisplayDate(todayISO)}).
            </p>
            <Button
              type="button"
              className="mt-4"
              onClick={() => navigate("/create")}
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Create cutting job
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border border-t border-border">
            {todaysOrders.map((order) => {
              const isConfirmed = Boolean(order.voucherIssuedAt);
              return (
                <div
                  key={order.jobOrderNo}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-primary">
                        {order.jobOrderNo}
                      </span>
                      {order.piNo && (
                        <span className="text-xs text-muted-foreground">
                          PI: {order.piNo}
                        </span>
                      )}
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary">
                        {formatNumber(order.totalPcs)} PCS
                      </span>
                      <span
                        className={
                          isConfirmed
                            ? "inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                            : "inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700"
                        }
                      >
                        {isConfirmed ? (
                          <>
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Confirmed
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Pending
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {order.articleNo} &bull; {order.teamName} &bull;{" "}
                      {order.colour} &bull; Due{" "}
                      {formatDisplayDate(order.completionDate)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        navigate(
                          `/jobs?jobOrder=${encodeURIComponent(
                            order.jobOrderNo
                          )}`
                        )
                      }
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(
                          `/voucher?jobOrder=${encodeURIComponent(
                            order.jobOrderNo
                          )}`
                        )
                      }
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Voucher
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </CuttingShell>
  );
}
