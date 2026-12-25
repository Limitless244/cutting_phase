import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  Pencil,
  Printer,
  RefreshCw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CuttingShell } from "@/components/cutting/CuttingShell";
import { PrintableVoucher } from "@/components/cutting/PrintableVoucher";
import {
  fetchCuttingJobs,
  issueCuttingVoucherApi,
} from "@/lib/cuttingApi";
import { orderToFormData } from "@/lib/cuttingJobOrderValidation";
import { navigate, useAppRoute } from "@/lib/router";
import {
  buildStitchingHandoffUrl,
  cn,
  formatDisplayDate,
  formatINR,
  formatNumber,
} from "@/lib/utils";
import type { CuttingJobOrder } from "@/types/cuttingJobOrder";

type VoucherTab = "pending" | "confirmed";

export function CuttingIssuedVoucherPage() {
  const route = useAppRoute();
  const requestedJobNo = route.params.get("jobOrder") ?? "";

  const [orders, setOrders] = useState<CuttingJobOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<VoucherTab>("pending");
  const [printJobNo, setPrintJobNo] = useState<string>("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCuttingJobs();
      setOrders(data.items);
      if (requestedJobNo) {
        const target = data.items.find((o) => o.jobOrderNo === requestedJobNo);
        if (target) {
          setActiveTab(target.voucherIssuedAt ? "confirmed" : "pending");
          setPrintJobNo(target.jobOrderNo);
          return;
        }
      }
      setActiveTab((prev) => {
        if (
          prev === "pending" &&
          !data.items.some((o) => !o.voucherIssuedAt) &&
          data.items.some((o) => Boolean(o.voucherIssuedAt))
        ) {
          return "confirmed";
        }
        return prev;
      });
      setPrintJobNo((prev) => prev || data.items[0]?.jobOrderNo || "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load cutting vouchers from the API."
      );
    } finally {
      setLoading(false);
    }
  }, [requestedJobNo]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const pendingOrders = useMemo(
    () => orders.filter((o) => !o.voucherIssuedAt),
    [orders]
  );

  const confirmedOrders = useMemo(
    () => orders.filter((o) => Boolean(o.voucherIssuedAt)),
    [orders]
  );

  const visibleOrders =
    activeTab === "pending" ? pendingOrders : confirmedOrders;

  const printOrder = useMemo(
    () =>
      orders.find((o) => o.jobOrderNo === printJobNo) ??
      visibleOrders[0] ??
      null,
    [orders, printJobNo, visibleOrders]
  );

  const printForm = useMemo(
    () => (printOrder ? orderToFormData(printOrder) : null),
    [printOrder]
  );

  async function handleConfirmIssue(jobNo: string) {
    setError(null);
    try {
      await issueCuttingVoucherApi(jobNo);
      const data = await fetchCuttingJobs();
      setOrders(data.items);
      setActiveTab("confirmed");
      setPrintJobNo(jobNo);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to confirm voucher."
      );
    }
  }

  function handlePrintOrder(jobNo: string) {
    setPrintJobNo(jobNo);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.print();
      });
    });
  }

  return (
    <CuttingShell
      title="Cutting Issued Voucher"
      description="Confirm issued material and print the voucher against its job order."
      bannerActions={
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => navigate("/jobs")}
          className="border-white/30 bg-white text-primary hover:bg-white/90"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          View job
        </Button>
      }
    >
      <p className="text-center text-xs text-muted-foreground print:hidden">
        Vouchers and issue status are persisted in Cloudflare D1.
      </p>

      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive print:hidden"
          role="alert"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void loadOrders()}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {loading && orders.length === 0 ? (
        <section className="voucher-card px-5 py-12 text-center text-sm text-muted-foreground print:hidden">
          Loading cutting vouchers…
        </section>
      ) : orders.length === 0 ? (
        <section className="voucher-card px-5 py-12 text-center print:hidden">
          <h2 className="text-lg font-semibold text-primary">
            No Cutting Vouchers Yet
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Save a cutting job order first to confirm and print its issued
            voucher.
          </p>
          <Button
            type="button"
            className="mt-5"
            onClick={() => navigate("/create")}
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Create cutting job
          </Button>
        </section>
      ) : (
        <section className="voucher-card overflow-hidden print:hidden">
          {/* Tab Bar */}
          <div
            role="tablist"
            aria-label="Voucher status sections"
            className="grid grid-cols-2 gap-1.5 border-b border-border bg-muted/60 p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "pending"}
              onClick={() => setActiveTab("pending")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                activeTab === "pending"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground hover:bg-white"
              )}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>Pending</span>
              <span
                className={cn(
                  "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-semibold leading-none tabular-nums",
                  activeTab === "pending"
                    ? "bg-white/20 text-white"
                    : "border border-amber-200 bg-amber-50 text-amber-700"
                )}
              >
                {pendingOrders.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "confirmed"}
              onClick={() => setActiveTab("confirmed")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                activeTab === "confirmed"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground hover:bg-white"
              )}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Confirmed</span>
              <span
                className={cn(
                  "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-semibold leading-none tabular-nums",
                  activeTab === "confirmed"
                    ? "bg-white/20 text-white"
                    : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                )}
              >
                {confirmedOrders.length}
              </span>
            </button>
          </div>

          {/* Active Tab Orders List */}
          <div role="tabpanel">
            {visibleOrders.length === 0 ? (
              <div className="p-5 sm:p-6">
                <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  {activeTab === "pending"
                    ? "No pending vouchers. All job orders have been confirmed."
                    : "No confirmed vouchers yet. Switch to Pending and click Confirm & Issue."}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {visibleOrders.map((order) => {
                  const isConfirmed = Boolean(order.voucherIssuedAt);
                  return (
                    <div
                      key={order.jobOrderNo}
                      className="space-y-4 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-base sm:text-lg font-semibold text-primary">
                            {order.jobOrderNo}
                          </h2>
                          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                            {order.piNo ? `PI: ${order.piNo} • ` : ""}
                            {order.articleNo} &bull; {order.colour} &bull;{" "}
                            {formatNumber(order.totalPcs)} PCS
                            {order.totalAmount !== undefined
                              ? ` • ${formatINR(order.totalAmount)}`
                              : ""}{" "}
                            &bull; Completion{" "}
                            {formatDisplayDate(order.completionDate)}
                          </p>
                        </div>

                        <span
                          className={
                            isConfirmed
                              ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
                              : "inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700"
                          }
                        >
                          {isConfirmed ? (
                            <>
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Confirmed
                            </>
                          ) : (
                            <>
                              <Clock
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Pending
                            </>
                          )}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isConfirmed && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              void handleConfirmIssue(order.jobOrderNo)
                            }
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Confirm &amp; Issue
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant={isConfirmed ? "default" : "outline"}
                          onClick={() => handlePrintOrder(order.jobOrderNo)}
                        >
                          <Printer
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Print / PDF Voucher
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            navigate(
                              `/create?edit=${encodeURIComponent(
                                order.jobOrderNo
                              )}`
                            )
                          }
                        >
                          <Pencil
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Edit Job
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          asChild
                        >
                          <a href={buildStitchingHandoffUrl(order)}>
                            Send to Stitching
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Print-only A4 Voucher (opened via Print / PDF Voucher) */}
      {printForm && printOrder && (
        <PrintableVoucher form={printForm} totalPcs={printOrder.totalPcs} />
      )}
    </CuttingShell>
  );
}
