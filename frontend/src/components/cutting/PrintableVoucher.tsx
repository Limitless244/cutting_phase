import { formatDisplayDate, formatINR, formatNumber, getTodayISO } from "@/lib/utils";
import type { CuttingJobOrderFormData } from "@/types/cuttingJobOrder";

interface PrintableVoucherProps {
  form: CuttingJobOrderFormData;
  totalPcs: number;
  preview?: boolean;
}

export function PrintableVoucher({
  form,
  totalPcs,
  preview = false,
}: PrintableVoucherProps) {
  const detail = form.rows[0];
  const jobNo = (form.jobOrderNo ?? "").trim();
  const piNo = (form.piNo ?? "").trim();
  const rateRaw = (form.pcsRate ?? "").trim();
  const rateNumber = Number(rateRaw);
  const hasRate = rateRaw !== "" && Number.isFinite(rateNumber) && rateNumber > 0;
  const totalAmount = hasRate ? Math.round(totalPcs * rateNumber * 100) / 100 : 0;
  const piecesNum = Number(detail?.pieces ?? "");
  const piecesDisplay =
    Number.isFinite(piecesNum) && piecesNum > 0 ? formatNumber(piecesNum) : "0";
  const printedOn = formatDisplayDate(getTodayISO());

  return (
    <div
      className={
        preview
          ? "block print-exact bg-white text-neutral-900 font-sans"
          : "hidden print:block print-exact bg-white text-neutral-900 font-sans"
      }
    >
      <div className="border border-neutral-300 rounded-md overflow-hidden break-inside-avoid">
        {/* Letterhead matching the Aarupadai Exports Cutting UI */}
        <div className="bg-[#173A8A] text-white px-6 py-4 text-center print-exact">
          <div className="inline-flex items-center justify-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#173A8A] print-exact">
              AE
            </span>
            <h1 className="text-2xl font-bold tracking-tight">
              Aarupadai Exports
            </h1>
          </div>
          <p className="text-xs tracking-[0.22em] mt-1 opacity-95">Cutting</p>
          <div className="mx-auto my-2 h-[2px] w-14 rounded-full bg-white" />
          <p className="text-[10px] uppercase tracking-[0.18em] opacity-90">
            Cutting Job Order Voucher &bull; Karur
          </p>
        </div>

        {/* Summary Bar: Job No, PI No & Completion Date */}
        <div className="grid grid-cols-3 items-center gap-2 border-b border-neutral-300 bg-neutral-100 px-5 py-2 text-xs print-exact">
          <div className="text-left">
            <span className="text-neutral-500">Job No: </span>
            <span className="font-bold text-[#173A8A]">{jobNo || "—"}</span>
          </div>
          <div className="text-center">
            <span className="text-neutral-500">PI No: </span>
            <span className="font-bold text-neutral-900">{piNo || "—"}</span>
          </div>
          <div className="text-right">
            <span className="text-neutral-500">Completion: </span>
            <span className="font-bold text-[#173A8A]">
              {formatDisplayDate(form.completionDate)}
            </span>
          </div>
        </div>

        <div className="p-4 space-y-3 text-xs">
          {/* Order & Cutting Team */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] p-3">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
                Order
              </h2>
              <dl className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">Job No</dt>
                  <dd className="font-bold text-[#173A8A]">{jobNo || "—"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">PI No</dt>
                  <dd className="font-semibold text-neutral-900">
                    {piNo || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">Order Date</dt>
                  <dd className="font-medium text-neutral-900">
                    {formatDisplayDate(form.orderDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">Completion Date</dt>
                  <dd className="font-semibold text-[#173A8A]">
                    {formatDisplayDate(form.completionDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">Article No</dt>
                  <dd className="font-semibold text-neutral-900">
                    {form.articleNo.trim() || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">Colour</dt>
                  <dd className="font-semibold text-neutral-900">
                    {form.colour.trim() || "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] p-3">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
                Cutting Team
              </h2>
              <dl className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500 shrink-0">Team Name</dt>
                  <dd className="font-semibold text-neutral-900 text-right">
                    {form.teamName.trim() || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500 shrink-0">Contact No</dt>
                  <dd className="font-medium text-neutral-900 text-right tabular-nums">
                    {form.contactNo.trim() || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-neutral-500 shrink-0">Address</dt>
                  <dd className="font-medium text-neutral-900 text-right whitespace-pre-line">
                    {form.address.trim() || "—"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Fabric */}
          <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] p-3">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
              Fabric
            </h2>
            <div className="grid grid-cols-4 gap-3">
              <div>
                <p className="text-neutral-500">Fabric Quality</p>
                <p className="font-semibold text-neutral-900 mt-0.5">
                  {form.fabricQuality.trim() || "—"}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Colour</p>
                <p className="font-semibold text-neutral-900 mt-0.5">
                  {form.colour.trim() || "—"}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Fabric Width (inches)</p>
                <p className="font-medium text-neutral-900 mt-0.5">
                  {form.fabricWidth.trim()
                    ? `${form.fabricWidth.trim()} in`
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">End Condition</p>
                <p className="font-medium text-neutral-900 mt-0.5">
                  {form.endCondition.trim() || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Cutting Details */}
          <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] overflow-hidden">
            <div className="p-3">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
                Cutting Details
              </h2>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-neutral-500">Cutting Size</p>
                  <p className="font-semibold text-neutral-900 mt-0.5">
                    {detail?.cuttingSize.trim() || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-500">Size Tolerance (±)</p>
                  <p className="font-medium text-neutral-900 mt-0.5">
                    {detail?.sizeTolerance.trim() || "—"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-neutral-500">Pieces</p>
                  <p className="text-sm font-semibold tabular-nums text-neutral-900 mt-0.5">
                    {piecesDisplay}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-neutral-300 bg-neutral-100 px-3 py-1.5 text-xs font-bold print-exact">
              <span className="text-neutral-900">Total PCS</span>
              <span className="text-sm tabular-nums text-[#173A8A]">
                {formatNumber(totalPcs)}
              </span>
            </div>
          </div>

          {/* Payment */}
          <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] p-3">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
              Payment
            </h2>
            <div className="grid grid-cols-3 gap-3 items-stretch">
              <div className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 print-exact">
                <p className="text-neutral-500">PCS Rate (₹)</p>
                <p className="text-sm font-semibold tabular-nums text-neutral-900 mt-0.5">
                  {hasRate ? formatINR(rateNumber) : "—"}
                </p>
              </div>
              <div className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 print-exact">
                <p className="text-neutral-500">Total PCS</p>
                <p className="text-sm font-semibold tabular-nums text-neutral-900 mt-0.5">
                  {formatNumber(totalPcs)}
                </p>
              </div>
              <div className="rounded border border-[#173A8A]/40 bg-[#EBF0FB] px-3 py-2 text-right print-exact">
                <p className="text-[#173A8A]/80 font-medium">Total Amount</p>
                <p className="text-base font-bold tabular-nums text-[#173A8A] mt-0.5">
                  {formatINR(totalAmount)}
                </p>
              </div>
            </div>
          </div>

          {/* Signature Lines */}
          <div className="pt-10 pb-1 grid grid-cols-2 gap-12">
            <div className="text-center">
              <div className="border-t border-neutral-700 pt-1.5">
                <p className="text-xs font-semibold text-neutral-900">
                  Cutting Team Signature
                </p>
                <p className="text-[10px] text-neutral-500 mt-0.5">
                  {form.teamName.trim() || "Name / Signature"} &bull; Date:
                  ____/____/______
                </p>
              </div>
            </div>
            <div className="text-center">
              <div className="border-t border-neutral-700 pt-1.5">
                <p className="text-xs font-semibold text-neutral-900">
                  Supervisor Signature
                </p>
                <p className="text-[10px] text-neutral-500 mt-0.5">
                  Authorised Signatory &bull; Date: ____/____/______
                </p>
              </div>
            </div>
          </div>

          {/* Printed Date Footer */}
          <div className="flex items-center justify-between border-t border-neutral-200 pt-2 text-[10px] text-neutral-500">
            <span>Aarupadai Exports &bull; Karur Textile ERP</span>
            <span>Printed on: {printedOn}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
