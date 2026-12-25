import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  Loader2,
  Printer,
  RotateCcw,
  Save,
  Search,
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
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CuttingDetailsTable } from "@/components/cutting/CuttingDetailsTable";
import { CuttingShell } from "@/components/cutting/CuttingShell";
import { PrintableVoucher } from "@/components/cutting/PrintableVoucher";
import {
  createCuttingJobApi,
  fetchCuttingJobByNo,
  fetchNextJobOrderNo,
  updateCuttingJobApi,
} from "@/lib/cuttingApi";
import {
  computeTotalAmount,
  computeTotalPcs,
  hasValidationErrors,
  orderToFormData,
  toCuttingJobOrderRecord,
  validateCuttingJobOrder,
} from "@/lib/cuttingJobOrderValidation";
import { navigate, useAppRoute } from "@/lib/router";
import {
  buildStitchingHandoffUrl,
  formatINR,
  formatNumber,
  getTodayISO,
} from "@/lib/utils";
import type {
  CuttingDetailRow,
  CuttingJobOrderFormData,
  CuttingJobOrderValidationErrors,
} from "@/types/cuttingJobOrder";

function createRowId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `row-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyRow(): CuttingDetailRow {
  return {
    id: createRowId(),
    cuttingSize: "",
    sizeTolerance: "",
    pieces: "",
  };
}

function createInitialForm(jobOrderNo = ""): CuttingJobOrderFormData {
  return {
    jobOrderNo,
    piNo: "",
    orderDate: getTodayISO(),
    articleNo: "",
    completionDate: "",
    teamName: "",
    contactNo: "",
    address: "",
    fabricQuality: "",
    colour: "",
    fabricWidth: "",
    endCondition: "",
    rows: [createEmptyRow()],
    pcsRate: "",
  };
}

export function CuttingJobOrderPage() {
  const route = useAppRoute();
  const editJobNo = route.params.get("edit") ?? "";

  const [form, setForm] = useState<CuttingJobOrderFormData>(() =>
    createInitialForm(editJobNo)
  );
  const [isEditingExisting, setIsEditingExisting] = useState(
    Boolean(editJobNo)
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasAttemptedSave, setHasAttemptedSave] = useState(false);
  const [savedJobOrderNo, setSavedJobOrderNo] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setLoadError(null);
      try {
        if (editJobNo) {
          const existing = await fetchCuttingJobByNo(editJobNo);
          if (!active) return;
          setForm(orderToFormData(existing));
          setIsEditingExisting(true);
          setSavedJobOrderNo(existing.jobOrderNo);
        } else {
          const { jobOrderNo } = await fetchNextJobOrderNo();
          if (!active) return;
          setForm(createInitialForm(jobOrderNo));
          setIsEditingExisting(false);
          setSavedJobOrderNo(null);
        }
        setHasAttemptedSave(false);
        setStatusMessage(null);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load data from the Cutting API."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [editJobNo]);

  const totalPcs = useMemo(() => computeTotalPcs(form.rows), [form.rows]);
  const totalAmount = useMemo(
    () => computeTotalAmount(totalPcs, form.pcsRate ?? ""),
    [totalPcs, form.pcsRate]
  );

  const errors: CuttingJobOrderValidationErrors = useMemo(() => {
    if (!hasAttemptedSave) return { rowErrors: {} };
    return validateCuttingJobOrder(form);
  }, [form, hasAttemptedSave]);

  const errorCount = useMemo(() => {
    let count = 0;
    const { rowErrors, ...fieldErrs } = errors;
    for (const val of Object.values(fieldErrs)) {
      if (val) count += 1;
    }
    for (const r of Object.values(rowErrors)) {
      if (r.cuttingSize) count += 1;
      if (r.pieces) count += 1;
    }
    return count;
  }, [errors]);

  function updateField<K extends keyof CuttingJobOrderFormData>(
    key: K,
    value: CuttingJobOrderFormData[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (statusMessage) setStatusMessage(null);
  }

  function handleContactChange(raw: string) {
    const digitsOnly = raw.replace(/\D/g, "").slice(0, 10);
    updateField("contactNo", digitsOnly);
  }

  function handleUpdateRow(
    id: string,
    field: keyof Omit<CuttingDetailRow, "id">,
    value: string
  ) {
    setForm((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    }));
    if (statusMessage) setStatusMessage(null);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setHasAttemptedSave(true);

    const validation = validateCuttingJobOrder(form);
    if (hasValidationErrors(validation)) {
      setStatusMessage("Please fix the highlighted errors before saving.");
      window.requestAnimationFrame(() => {
        const firstInvalid = formRef.current?.querySelector<HTMLElement>(
          '[aria-invalid="true"]'
        );
        firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid?.focus();
      });
      return;
    }

    const record = toCuttingJobOrderRecord(form);
    setSaving(true);
    setStatusMessage(null);
    setLoadError(null);
    try {
      const payload = {
        piNo: record.piNo ?? "",
        orderDate: record.orderDate,
        completionDate: record.completionDate,
        articleNo: record.articleNo,
        colour: record.colour,
        teamName: record.teamName,
        contactNo: record.contactNo,
        address: record.address,
        fabricQuality: record.fabricQuality,
        fabricWidth: record.fabricWidth,
        endCondition: record.endCondition,
        pcsRate: record.pcsRate ?? 0,
        rows: record.rows.map((r) => ({
          cuttingSize: r.cuttingSize,
          sizeTolerance: r.sizeTolerance,
          pieces: r.pieces,
        })),
      };

      const saved = isEditingExisting
        ? await updateCuttingJobApi(form.jobOrderNo, payload)
        : await createCuttingJobApi(payload);

      setForm(orderToFormData(saved));
      setIsEditingExisting(true);
      setSavedJobOrderNo(saved.jobOrderNo);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to save cutting job order."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleResetConfirm() {
    setHasAttemptedSave(false);
    setStatusMessage(null);
    setLoadError(null);
    if (isEditingExisting && form.jobOrderNo) {
      setForm(createInitialForm(form.jobOrderNo));
    } else {
      try {
        const { jobOrderNo } = await fetchNextJobOrderNo();
        setForm(createInitialForm(jobOrderNo));
      } catch {
        setForm(createInitialForm(form.jobOrderNo));
      }
      setSavedJobOrderNo(null);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleNewJobOrder() {
    setHasAttemptedSave(false);
    setSavedJobOrderNo(null);
    setStatusMessage(null);
    setLoadError(null);
    setIsEditingExisting(false);
    if (editJobNo) {
      navigate("/create", { replace: true });
    } else {
      try {
        const { jobOrderNo } = await fetchNextJobOrderNo();
        setForm(createInitialForm(jobOrderNo));
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to fetch the next Job No."
        );
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const stitchingLink = savedJobOrderNo
    ? buildStitchingHandoffUrl({
        jobOrderNo: savedJobOrderNo,
        piNo: form.piNo,
        articleNo: form.articleNo,
        colour: form.colour,
        totalPcs,
        completionDate: form.completionDate,
      })
    : null;

  return (
    <CuttingShell
      title="Cutting Job Order"
      description="Enter the job order, team, fabric, and cutting details."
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
      <div className="space-y-5 print:hidden">
        {loadError && (
          <div
            className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{loadError}</span>
          </div>
        )}

        {/* Post-Save Confirmation & Send to Stitching Link */}
        {savedJobOrderNo && stitchingLink && (
          <section
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 sm:p-6 shadow-sm"
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-sm sm:text-base font-semibold text-foreground">
                    Job No {savedJobOrderNo} saved
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                    {formatNumber(totalPcs)} PCS &bull;{" "}
                    {formatINR(totalAmount)} &bull; Saved to database and ready
                    for stitching or print.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 sm:items-center">
                <Button type="button" asChild>
                  <a href={stitchingLink}>
                    Send to Stitching
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    navigate(
                      `/voucher?jobOrder=${encodeURIComponent(savedJobOrderNo)}`
                    )
                  }
                >
                  Issued Voucher
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleNewJobOrder()}
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  New Order
                </Button>
              </div>
            </div>
          </section>
        )}

        {loading ? (
          <section className="voucher-card flex items-center justify-center gap-2 px-6 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Loading job order form…
          </section>
        ) : (
          <form
            ref={formRef}
            onSubmit={handleSave}
            noValidate
            className="space-y-5"
          >
            {/* Order */}
            <section className="voucher-card">
              <CardHeader>
                <CardTitle>Order</CardTitle>
                <CardDescription>
                  Job number, PI number, dates, article, and colour.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="jobOrderNo">Job No</Label>
                    <Input
                      id="jobOrderNo"
                      value={form.jobOrderNo}
                      readOnly
                      placeholder="Auto-assigned on save"
                      className="font-semibold tracking-wide text-primary"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Auto-generated (read-only)
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="piNo">
                      PI No <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="piNo"
                      value={form.piNo}
                      onChange={(e) => updateField("piNo", e.target.value)}
                      placeholder="e.g. PI-2026-0001"
                      aria-invalid={Boolean(errors.piNo)}
                    />
                    {errors.piNo && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.piNo}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="orderDate">
                      Order Date <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="orderDate"
                      type="date"
                      value={form.orderDate}
                      onChange={(e) => updateField("orderDate", e.target.value)}
                      aria-invalid={Boolean(errors.orderDate)}
                    />
                    {errors.orderDate && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.orderDate}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="completionDate">
                      Completion Date{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="completionDate"
                      type="date"
                      min={form.orderDate || undefined}
                      value={form.completionDate}
                      onChange={(e) =>
                        updateField("completionDate", e.target.value)
                      }
                      aria-invalid={Boolean(errors.completionDate)}
                    />
                    {errors.completionDate && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.completionDate}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="articleNo">
                      Article No <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="articleNo"
                      value={form.articleNo}
                      onChange={(e) => updateField("articleNo", e.target.value)}
                      placeholder="e.g. ART-2045"
                      aria-invalid={Boolean(errors.articleNo)}
                    />
                    {errors.articleNo && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.articleNo}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="orderColour">
                      Colour <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="orderColour"
                      value={form.colour}
                      onChange={(e) => updateField("colour", e.target.value)}
                      placeholder="e.g. Navy Blue, Natural White"
                      aria-invalid={Boolean(errors.colour)}
                    />
                    {errors.colour && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.colour}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </section>

            {/* Cutting Team */}
            <section className="voucher-card">
              <CardHeader>
                <CardTitle>Cutting Team</CardTitle>
                <CardDescription>
                  Assigned cutting unit or contractor details.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="teamName">
                      Team Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="teamName"
                      value={form.teamName}
                      onChange={(e) => updateField("teamName", e.target.value)}
                      placeholder="e.g. Murugan Cutting Unit"
                      aria-invalid={Boolean(errors.teamName)}
                    />
                    {errors.teamName && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.teamName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contactNo">
                      Contact No (10 digits){" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="contactNo"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={form.contactNo}
                      onChange={(e) => handleContactChange(e.target.value)}
                      placeholder="9876543210"
                      aria-invalid={Boolean(errors.contactNo)}
                    />
                    {errors.contactNo && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.contactNo}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      value={form.address}
                      onChange={(e) => updateField("address", e.target.value)}
                      placeholder="Unit address, street, area, Karur"
                      rows={2}
                    />
                  </div>
                </div>
              </CardContent>
            </section>

            {/* Fabric */}
            <section className="voucher-card">
              <CardHeader>
                <CardTitle>Fabric</CardTitle>
                <CardDescription>
                  Material issued from Fabric Stock for this cutting job.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="fabricQuality">
                      Fabric Quality{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="fabricQuality"
                      value={form.fabricQuality}
                      onChange={(e) =>
                        updateField("fabricQuality", e.target.value)
                      }
                      placeholder="e.g. 20s Cotton Twill, 180 GSM"
                      aria-invalid={Boolean(errors.fabricQuality)}
                    />
                    {errors.fabricQuality && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.fabricQuality}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="colour">
                      Colour <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="colour"
                      value={form.colour}
                      onChange={(e) => updateField("colour", e.target.value)}
                      placeholder="e.g. Navy Blue, Natural White"
                      aria-invalid={Boolean(errors.colour)}
                    />
                    {errors.colour && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.colour}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="fabricWidth">Fabric Width (inches)</Label>
                    <Input
                      id="fabricWidth"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.1"
                      value={form.fabricWidth}
                      onChange={(e) =>
                        updateField("fabricWidth", e.target.value)
                      }
                      placeholder="e.g. 60"
                      aria-invalid={Boolean(errors.fabricWidth)}
                    />
                    {errors.fabricWidth && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.fabricWidth}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="endCondition">End Condition</Label>
                    <Input
                      id="endCondition"
                      value={form.endCondition}
                      onChange={(e) =>
                        updateField("endCondition", e.target.value)
                      }
                      placeholder="Fabric condition at the end of the roll"
                    />
                  </div>
                </div>
              </CardContent>
            </section>

            {/* Cutting Details (Single Fixed Entry) */}
            <CuttingDetailsTable
              row={form.rows[0]}
              totalPcs={totalPcs}
              error={errors.rowErrors[form.rows[0].id]}
              onUpdateRow={handleUpdateRow}
            />

            {/* Payment */}
            <section className="voucher-card">
              <CardHeader>
                <CardTitle>Payment</CardTitle>
                <CardDescription>
                  Totals update automatically from pieces and rate.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="pcsRate" className="block">
                      PCS Rate (₹) <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="pcsRate"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      value={form.pcsRate}
                      onChange={(e) => updateField("pcsRate", e.target.value)}
                      placeholder="0.00"
                      className="tabular-nums"
                      aria-invalid={Boolean(errors.pcsRate)}
                    />
                    {errors.pcsRate && (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.pcsRate}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="block">Total PCS</Label>
                    <div className="flex h-11 items-center justify-between rounded-md border border-border bg-muted px-3.5 text-sm font-bold tabular-nums text-foreground">
                      <span>{formatNumber(totalPcs)}</span>
                      <span className="text-[11px] font-medium uppercase text-muted-foreground">
                        PCS
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="block">Total Amount</Label>
                    <div className="flex h-11 items-center justify-between rounded-md border border-primary/50 bg-accent px-3.5 text-base font-bold tabular-nums text-primary">
                      <span>{formatINR(totalAmount)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </section>

            {/* Actions Card */}
            <section className="voucher-card p-5 sm:p-6 space-y-4">
              {statusMessage && errorCount > 0 && (
                <div
                  className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs sm:text-sm text-destructive"
                  role="alert"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    {statusMessage} ({errorCount}{" "}
                    {errorCount === 1 ? "issue" : "issues"} remaining)
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="submit"
                  size="lg"
                  disabled={saving}
                  className="w-full sm:flex-1"
                >
                  {saving ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  {saving
                    ? "Saving…"
                    : isEditingExisting
                    ? "Update Job Order"
                    : "Save Job Order"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => window.print()}
                  className="w-full sm:w-auto sm:min-w-[200px] border-primary/40 text-primary hover:bg-accent hover:text-primary"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print / PDF Voucher
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="outline" size="sm">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Reset this Cutting Job Order?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        All unsaved entries in this form will be cleared.
                        Previously saved orders remain safe in the database.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => void handleResetConfirm()}>
                        Yes, reset form
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                {savedJobOrderNo && stitchingLink && (
                  <a
                    href={stitchingLink}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Send to Stitching ({savedJobOrderNo})
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </section>
          </form>
        )}
      </div>

      {/* Print / PDF Voucher Layout */}
      <PrintableVoucher form={form} totalPcs={totalPcs} />
    </CuttingShell>
  );
}
