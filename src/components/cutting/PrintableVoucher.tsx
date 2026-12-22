import { formatDisplayDate, formatNumber } from "@/lib/utils";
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
  const jobNo = form.jobOrderNo.trim();
  const piNo = (form.piNo ?? "").trim();

  return (
    <div
      className={
        preview
          ? "block print-exact bg-white text-neutral-900 font-sans"
          : "hidden print:block print-exact bg-white text-neutral-900 font-sans"
      }
    >
      <div className="border border-neutral-300 rounded-md overflow-hidden break-inside-avoid">
        {/* Letterhead matching the screen header */}
        <div className="bg-[#173A8A] text-white px-6 py-5 text-center print-exact">
          <h1 className="text-2xl font-bold tracking-tight">
            Aarupadai Exports
          </h1>
          <p className="text-xs tracking-[0.22em] mt-1 opacity-95">
            Cutting
          </p>
          <div className="mx-auto my-2 h-[3px] w-16 rounded-full bg-white" />
          <p className="text-[11px] uppercase tracking-[0.16em] opacity-90">
            Cutting Job Order Voucher &bull; Karur
          </p>
        </div>

        {/* Job No, PI No & Completion Date bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 bg-neutral-100 px-6 py-2.5 text-xs print-exact">
          <span className="font-semibold text-neutral-800">
            Job No:{" "}
            <span className="text-[#173A8A] font-bold">{jobNo || "—"}</span>
          </span>
          <span className="font-semibold text-neutral-800">
            PI No:{" "}
            <span className="text-neutral-900 font-bold">{piNo || "—"}</span>
          </span>
          <span className="font-semibold text-neutral-800">
            Completion Date:{" "}
            <span className="text-[#173A8A] font-bold">
              {formatDisplayDate(form.completionDate)}
            </span>
          </span>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Order & Cutting Team */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] p-3.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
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

            <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] p-3.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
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
                  <dd className="font-medium text-neutral-900 text-right">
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
          <div className="rounded border border-neutral-300 border-t-[3px] border-t-[#173A8A] p-3.5">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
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
                  {form.fabricWidth.trim() ? `${form.fabricWidth.trim()} in` : "—"}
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
            <div className="p-3.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#173A8A] mb-2">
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
                    {detail?.pieces.trim()
                      ? formatNumber(Number(detail.pieces))
                      : "0"}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-neutral-300 bg-neutral-100 px-3.5 py-2 text-xs font-bold print-exact">
              <span className="text-neutral-900">Total PCS</span>
              <span className="text-sm tabular-nums text-[#173A8A]">
                {formatNumber(totalPcs)}
              </span>
            </div>
          </div>

          {/* Signature Lines */}
          <div className="pt-12 pb-2 grid grid-cols-2 gap-12">
            <div className="text-center">
              <div className="border-t border-neutral-700 pt-2">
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
              <div className="border-t border-neutral-700 pt-2">
                <p className="text-xs font-semibold text-neutral-900">
                  Supervisor Signature
                </p>
                <p className="text-[10px] text-neutral-500 mt-0.5">
                  Authorised Signatory &bull; Date: ____/____/______
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
