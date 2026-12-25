import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNumber } from "@/lib/utils";
import type {
  CuttingDetailRow,
  RowValidationError,
} from "@/types/cuttingJobOrder";

interface CuttingDetailsTableProps {
  row: CuttingDetailRow;
  totalPcs: number;
  error?: RowValidationError;
  onUpdateRow: (
    id: string,
    field: keyof Omit<CuttingDetailRow, "id">,
    value: string
  ) => void;
}

export function CuttingDetailsTable({
  row,
  totalPcs,
  error = {},
  onUpdateRow,
}: CuttingDetailsTableProps) {
  return (
    <section className="voucher-card overflow-hidden">
      <CardHeader>
        <CardTitle>Cutting Details</CardTitle>
        <CardDescription>
          Enter cutting size, size tolerance, and total pieces for this order.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="cuttingSize">
              Cutting Size <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cuttingSize"
              value={row.cuttingSize}
              onChange={(e) =>
                onUpdateRow(row.id, "cuttingSize", e.target.value)
              }
              placeholder="e.g. 40 x 60 cm or XL"
              aria-invalid={Boolean(error.cuttingSize)}
            />
            {error.cuttingSize && (
              <p className="text-xs text-destructive" role="alert">
                {error.cuttingSize}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sizeTolerance">Size Tolerance (±)</Label>
            <Input
              id="sizeTolerance"
              value={row.sizeTolerance}
              onChange={(e) =>
                onUpdateRow(row.id, "sizeTolerance", e.target.value)
              }
              placeholder="e.g. ±0.5 inch"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pieces">
              Pieces <span className="text-destructive">*</span>
            </Label>
            <Input
              id="pieces"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={row.pieces}
              onChange={(e) => onUpdateRow(row.id, "pieces", e.target.value)}
              placeholder="0"
              className="tabular-nums"
              aria-invalid={Boolean(error.pieces)}
            />
            {error.pieces && (
              <p className="text-xs text-destructive" role="alert">
                {error.pieces}
              </p>
            )}
          </div>
        </div>
      </CardContent>

      <div className="flex items-center justify-between border-t border-border bg-muted px-5 py-3.5 text-sm font-bold sm:px-6">
        <span>Total PCS</span>
        <span className="text-base tabular-nums text-primary">
          {formatNumber(totalPcs)}
        </span>
      </div>
    </section>
  );
}
