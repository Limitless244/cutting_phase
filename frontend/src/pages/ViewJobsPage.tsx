import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Eye,
  FilePlus2,
  FileText,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CuttingShell } from "@/components/cutting/CuttingShell";
import {
  deleteCuttingJobOrder,
  loadCuttingJobOrders,
  markCuttingVoucherIssued,
} from "@/lib/cuttingJobOrderStorage";
import { navigate, useAppRoute } from "@/lib/router";
import { formatDisplayDate, formatINR, formatNumber } from "@/lib/utils";
import type { CuttingJobOrder } from "@/types/cuttingJobOrder";

export function ViewJobsPage() {
  const route = useAppRoute();
  const requestedJobNo = route.params.get("jobOrder") ?? "";

  const [orders, setOrders] = useState<CuttingJobOrder[]>(() =>
    loadCuttingJobOrders()
  );
  const [piFilter, setPiFilter] = useState("");
  const [articleFilter, setArticleFilter] = useState("");
  const [colourFilter, setColourFilter] = useState("");
  const [selectedJobNo, setSelectedJobNo] = useState<string | null>(() =>
    requestedJobNo ? requestedJobNo : null
  );

  useEffect(() => {
    if (requestedJobNo && orders.some((o) => o.jobOrderNo === requestedJobNo)) {
      setSelectedJobNo(requestedJobNo);
    }
  }, [requestedJobNo, orders]);

  // Close popup on Escape (unless a nested confirmation dialog is open) & lock background scroll
  useEffect(() => {
    if (!selectedJobNo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[role="alertdialog"]')) {
        setSelectedJobNo(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedJobNo]);

  // Unique autocomplete suggestions from saved orders
  const piOptions = useMemo(
    () =>
      Array.from(
        new Set(orders.map((o) => (o.piNo ?? "").trim()).filter(Boolean))
      ).sort(),
    [orders]
  );
  const articleOptions = useMemo(
    () =>
      Array.from(
        new Set(orders.map((o) => o.articleNo.trim()).filter(Boolean))
      ).sort(),
    [orders]
  );
  const colourOptions = useMemo(
    () =>
      Array.from(
        new Set(orders.map((o) => o.colour.trim()).filter(Boolean))
      ).sort(),
    [orders]
  );

  const hasFilters = Boolean(
    piFilter.trim() || articleFilter.trim() || colourFilter.trim()
  );

  const filteredOrders = useMemo(() => {
    const piQ = piFilter.trim().toLowerCase();
    const artQ = articleFilter.trim().toLowerCase();
    const colQ = colourFilter.trim().toLowerCase();

    return orders.filter((order) => {
      const piVal = (order.piNo ?? "").toLowerCase();
      const jobVal = order.jobOrderNo.toLowerCase();
      const artVal = order.articleNo.toLowerCase();
      const colVal = order.colour.toLowerCase();

      const matchPi = !piQ || piVal.includes(piQ) || jobVal.includes(piQ);
      const matchArt = !artQ || artVal.includes(artQ);
      const matchCol = !colQ || colVal.includes(colQ);
      return matchPi && matchArt && matchCol;
    });
  }, [orders, piFilter, articleFilter, colourFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.jobOrderNo === selectedJobNo) ?? null,
    [orders, selectedJobNo]
  );

  function handleClearFilters() {
    setPiFilter("");
    setArticleFilter("");
    setColourFilter("");
  }

  function handleIssueVoucher(jobOrderNo: string) {
    markCuttingVoucherIssued(jobOrderNo);
    setOrders(loadCuttingJobOrders());
    navigate(`/voucher?jobOrder=${encodeURIComponent(jobOrderNo)}`);
  }

  function handleDelete(jobOrderNo: string) {
    const remaining = deleteCuttingJobOrder(jobOrderNo);
    setOrders(remaining);
    if (selectedJobNo === jobOrderNo) {
      setSelectedJobNo(null);
    }
  }

  return (
    <CuttingShell
      title="View Job"
      description="Search cutting job orders and record when vouchers are issued."
      bannerActions={
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => navigate("/create")}
          className="border-white/30 bg-white text-primary hover:bg-white/90"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          Create cutting job
        </Button>
      }
    >
      {/* Search Card (matching Stitching Delivery layout) */}
      <section className="voucher-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-semibold text-primary">
            Search
          </h2>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-medium text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="search-pi" className="text-primary">
              PI No / Job No
            </Label>
            <Input
              id="search-pi"
              list="cutting-pi-options"
              value={piFilter}
              onChange={(e) => setPiFilter(e.target.value)}
              placeholder="Enter or choose a PI"
            />
            <datalist id="cutting-pi-options">
              {piOptions.map((val) => (
                <option key={val} value={val} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="search-article" className="text-primary">
              Article number
            </Label>
            <Input
              id="search-article"
              list="cutting-article-options"
              value={articleFilter}
              onChange={(e) => setArticleFilter(e.target.value)}
              placeholder="Enter or choose an article"
            />
            <datalist id="cutting-article-options">
              {articleOptions.map((val) => (
                <option key={val} value={val} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="search-colour" className="text-primary">
              Color
            </Label>
            <Input
              id="search-colour"
              list="cutting-colour-options"
              value={colourFilter}
              onChange={(e) => setColourFilter(e.target.value)}
              placeholder="Enter or choose a color"
            />
            <datalist id="cutting-colour-options">
              {colourOptions.map((val) => (
                <option key={val} value={val} />
              ))}
            </datalist>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Choose suggestions while typing or enter your own values. Leave blank
          to view all saved cutting jobs.
        </p>
      </section>

      {/* Search Results Card (matching Stitching Delivery table card) */}
      <section className="voucher-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-semibold text-primary">
            Search results
          </h2>
          <span className="text-xs font-medium text-muted-foreground">
            {filteredOrders.length}{" "}
            {filteredOrders.length === 1 ? "order" : "orders"}
          </span>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-hidden rounded-sm border border-border/60">
          <Table>
            <TableHeader>
              <TableRow className="border-0 hover:bg-transparent">
                <TableHead className="normal-case tracking-normal text-[13px]">
                  Job order number
                </TableHead>
                <TableHead className="normal-case tracking-normal text-[13px]">
                  PI / Article / Color
                </TableHead>
                <TableHead className="normal-case tracking-normal text-[13px]">
                  Cutting size / Pieces
                </TableHead>
                <TableHead className="normal-case tracking-normal text-[13px] text-right">
                  Total quantity
                </TableHead>
                <TableHead className="normal-case tracking-normal text-[13px]">
                  Issue status
                </TableHead>
                <TableHead className="normal-case tracking-normal text-[13px] text-right">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    {orders.length === 0
                      ? "No cutting jobs saved yet. Create a cutting job order first."
                      : hasFilters
                      ? "No cutting jobs match the entered PI No, article number, and color."
                      : "Enter the PI No, article number, and color above."}
                  </TableCell>
                </TableRow>
              ) : (
                filteredOrders.map((order) => {
                  const isIssued = Boolean(order.voucherIssuedAt);
                  const isSelected = order.jobOrderNo === selectedJobNo;
                  const sizeText = order.rows[0]?.cuttingSize || "—";
                  return (
                    <TableRow
                      key={order.jobOrderNo}
                      className={
                        isSelected ? "bg-accent/60" : "hover:bg-muted/60"
                      }
                    >
                      <TableCell className="align-middle font-semibold text-primary whitespace-nowrap">
                        {order.jobOrderNo}
                      </TableCell>
                      <TableCell className="align-middle text-xs sm:text-sm">
                        <span className="font-medium text-foreground">
                          {order.piNo || "—"}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {order.articleNo} &bull; {order.colour}
                        </span>
                      </TableCell>
                      <TableCell className="align-middle text-xs sm:text-sm">
                        <span className="font-medium text-foreground">
                          {sizeText}
                        </span>
                        {order.rows[0]?.sizeTolerance && (
                          <span className="block text-xs text-muted-foreground">
                            Tol: {order.rows[0].sizeTolerance}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="align-middle text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatNumber(order.totalPcs)} PCS
                      </TableCell>
                      <TableCell className="align-middle whitespace-nowrap">
                        <span
                          className={
                            isIssued
                              ? "inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                              : "inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700"
                          }
                        >
                          {isIssued ? "Issued" : "Pending"}
                        </span>
                      </TableCell>
                      <TableCell className="align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={isSelected ? "default" : "secondary"}
                            onClick={() => setSelectedJobNo(order.jobOrderNo)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleIssueVoucher(order.jobOrderNo)}
                          >
                            <FileText
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {isIssued ? "Voucher" : "Issue"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden">
          <div className="rounded-t-sm bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground">
            Job order results
          </div>
          {filteredOrders.length === 0 ? (
            <p className="border border-t-0 border-border/60 rounded-b-sm px-4 py-8 text-center text-sm text-muted-foreground">
              {orders.length === 0
                ? "No cutting jobs saved yet."
                : "No cutting jobs match your search."}
            </p>
          ) : (
            <div className="divide-y divide-border border border-t-0 border-border/60 rounded-b-sm">
              {filteredOrders.map((order) => {
                const isIssued = Boolean(order.voucherIssuedAt);
                return (
                  <div key={order.jobOrderNo} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-primary">
                          {order.jobOrderNo}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {order.piNo ? `PI: ${order.piNo} • ` : ""}
                          {order.articleNo} &bull; {order.colour}
                        </p>
                      </div>
                      <span
                        className={
                          isIssued
                            ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                            : "rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700"
                        }
                      >
                        {isIssued ? "Issued" : "Pending"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {order.rows[0]?.cuttingSize || "—"} &bull;{" "}
                        {formatNumber(order.totalPcs)} PCS
                      </span>
                      <span>
                        Due {formatDisplayDate(order.completionDate)}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        onClick={() => setSelectedJobNo(order.jobOrderNo)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleIssueVoucher(order.jobOrderNo)}
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        {isIssued ? "Voucher" : "Issue"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Issue a job order to open its voucher. Saved orders and issue status are
        stored locally in this browser.
      </p>

      {/* Selected Job Details Popup Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${selectedOrder.jobOrderNo}`}
        >
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setSelectedJobNo(null)}
            aria-hidden="true"
          />

          <section className="voucher-card relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-muted px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Cutting Job Details
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-primary">
                    {selectedOrder.jobOrderNo}
                  </h2>
                  {selectedOrder.piNo && (
                    <span className="text-sm font-medium text-muted-foreground">
                      PI: {selectedOrder.piNo}
                    </span>
                  )}
                  <span
                    className={
                      selectedOrder.voucherIssuedAt
                        ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                        : "rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700"
                    }
                  >
                    {selectedOrder.voucherIssuedAt ? "Issued" : "Pending"}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedJobNo(null)}
                aria-label="Close job details"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6 space-y-5 text-sm">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
                  Order
                </h3>
                <dl className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Job No</dt>
                    <dd className="font-semibold text-primary">
                      {selectedOrder.jobOrderNo}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">PI No</dt>
                    <dd className="font-medium">
                      {selectedOrder.piNo || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Order Date</dt>
                    <dd className="font-medium">
                      {formatDisplayDate(selectedOrder.orderDate)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Completion Date</dt>
                    <dd className="font-semibold text-primary">
                      {formatDisplayDate(selectedOrder.completionDate)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Article No</dt>
                    <dd className="font-medium">{selectedOrder.articleNo}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Colour</dt>
                    <dd className="font-medium">{selectedOrder.colour}</dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
                  Cutting Team
                </h3>
                <dl className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Team Name</dt>
                    <dd className="font-semibold text-right">
                      {selectedOrder.teamName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Contact No</dt>
                    <dd className="font-medium text-right">
                      {selectedOrder.contactNo}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground shrink-0">Address</dt>
                    <dd className="font-medium text-right whitespace-pre-line">
                      {selectedOrder.address || "—"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 border-t border-border pt-4 sm:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
                  Fabric
                </h3>
                <dl className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Fabric Quality</dt>
                    <dd className="font-medium text-right">
                      {selectedOrder.fabricQuality}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Colour</dt>
                    <dd className="font-medium text-right">
                      {selectedOrder.colour}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">
                      Fabric Width (inches)
                    </dt>
                    <dd className="font-medium text-right">
                      {selectedOrder.fabricWidth !== null
                        ? `${selectedOrder.fabricWidth} in`
                        : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">End Condition</dt>
                    <dd className="font-medium text-right">
                      {selectedOrder.endCondition || "—"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
                  Cutting Details
                </h3>
                <dl className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Cutting Size</dt>
                    <dd className="font-medium text-right">
                      {selectedOrder.rows[0]?.cuttingSize || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">
                      Size Tolerance (±)
                    </dt>
                    <dd className="font-medium text-right">
                      {selectedOrder.rows[0]?.sizeTolerance || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Total PCS</dt>
                    <dd className="font-bold tabular-nums text-primary text-right">
                      {formatNumber(selectedOrder.totalPcs)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
                Payment
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs sm:text-sm">
                <div className="rounded-md border border-border bg-muted px-3 py-2">
                  <p className="text-xs text-muted-foreground">PCS Rate (₹)</p>
                  <p className="font-semibold tabular-nums">
                    {selectedOrder.pcsRate !== undefined &&
                    selectedOrder.pcsRate > 0
                      ? formatINR(selectedOrder.pcsRate)
                      : "—"}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted px-3 py-2">
                  <p className="text-xs text-muted-foreground">Total PCS</p>
                  <p className="font-semibold tabular-nums">
                    {formatNumber(selectedOrder.totalPcs)}
                  </p>
                </div>
                <div className="rounded-md border border-primary/40 bg-accent px-3 py-2">
                  <p className="text-xs text-muted-foreground">Total Amount</p>
                  <p className="font-bold tabular-nums text-primary">
                    {selectedOrder.totalAmount !== undefined
                      ? formatINR(selectedOrder.totalAmount)
                      : "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <Button
                type="button"
                size="sm"
                onClick={() => handleIssueVoucher(selectedOrder.jobOrderNo)}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                {selectedOrder.voucherIssuedAt
                  ? "Open Issued Voucher"
                  : "Issue & Open Voucher"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  navigate(
                    `/create?edit=${encodeURIComponent(
                      selectedOrder.jobOrderNo
                    )}`
                  )
                }
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Job
              </Button>
              <Button type="button" size="sm" variant="outline" asChild>
                <a
                  href={`/stitching?section=voucher&jobOrder=${encodeURIComponent(
                    selectedOrder.jobOrderNo
                  )}`}
                >
                  Send to Stitching
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Delete {selectedOrder.jobOrderNo}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove the cutting job from local
                      storage.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => handleDelete(selectedOrder.jobOrderNo)}
                    >
                      Yes, delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
            </div>
          </section>
        </div>
      )}
    </CuttingShell>
  );
}
