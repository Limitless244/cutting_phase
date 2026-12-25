import type {
  CuttingDetailRow,
  CuttingJobOrder,
  CuttingJobOrderFormData,
  CuttingJobOrderValidationErrors,
  RowValidationError,
} from "@/types/cuttingJobOrder";

export function parsePositiveWholeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

export function parsePositiveDecimal(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export function computeTotalPcs(rows: CuttingDetailRow[]): number {
  return rows.reduce((sum, row) => {
    const pcs = parsePositiveWholeNumber(row.pieces);
    return sum + (pcs ?? 0);
  }, 0);
}

export function computeTotalAmount(
  totalPcs: number,
  pcsRateRaw: string
): number {
  const rate = parsePositiveDecimal(pcsRateRaw);
  if (rate === null) return 0;
  return Math.round(totalPcs * rate * 100) / 100;
}

export function validateCuttingJobOrder(
  form: CuttingJobOrderFormData
): CuttingJobOrderValidationErrors {
  const errors: CuttingJobOrderValidationErrors = { rowErrors: {} };

  if (!form.piNo.trim()) {
    errors.piNo = "PI No is required.";
  }

  if (!form.orderDate.trim()) {
    errors.orderDate = "Order date is required.";
  }

  if (!form.articleNo.trim()) {
    errors.articleNo = "Article No is required.";
  }

  if (!form.completionDate.trim()) {
    errors.completionDate = "Completion date is required.";
  } else if (
    form.orderDate.trim() &&
    form.completionDate < form.orderDate
  ) {
    errors.completionDate = "Completion date cannot be before the order date.";
  }

  if (!form.teamName.trim()) {
    errors.teamName = "Cutting team name is required.";
  }

  const digits = form.contactNo.replace(/\D/g, "");
  if (!form.contactNo.trim()) {
    errors.contactNo = "Contact number is required.";
  } else if (digits.length !== 10 || form.contactNo.trim() !== digits) {
    errors.contactNo = "Enter a valid 10-digit contact number.";
  }

  if (!form.fabricQuality.trim()) {
    errors.fabricQuality = "Fabric quality is required.";
  }

  if (!form.colour.trim()) {
    errors.colour = "Colour is required.";
  }

  if (form.fabricWidth.trim()) {
    const width = parsePositiveDecimal(form.fabricWidth);
    if (width === null) {
      errors.fabricWidth = "Fabric width must be a positive number.";
    }
  }

  if (form.rows.length === 0) {
    errors.rows = "Add at least one cutting size row.";
  } else {
    for (const row of form.rows) {
      const rowErr: RowValidationError = {};
      if (!row.cuttingSize.trim()) {
        rowErr.cuttingSize = "Cutting size is required.";
      }
      const pcs = parsePositiveWholeNumber(row.pieces);
      if (!row.pieces.trim()) {
        rowErr.pieces = "Pieces is required.";
      } else if (pcs === null) {
        rowErr.pieces = "Enter a whole number above 0.";
      }
      if (rowErr.cuttingSize || rowErr.pieces) {
        errors.rowErrors[row.id] = rowErr;
      }
    }
  }

  const rate = parsePositiveDecimal(form.pcsRate);
  if (!form.pcsRate.trim()) {
    errors.pcsRate = "PCS rate is required.";
  } else if (rate === null) {
    errors.pcsRate = "PCS rate must be above 0.";
  }

  return errors;
}

export function hasValidationErrors(
  errors: CuttingJobOrderValidationErrors
): boolean {
  return Boolean(
    errors.piNo ||
      errors.orderDate ||
      errors.articleNo ||
      errors.completionDate ||
      errors.teamName ||
      errors.contactNo ||
      errors.fabricQuality ||
      errors.colour ||
      errors.fabricWidth ||
      errors.rows ||
      errors.pcsRate ||
      Object.keys(errors.rowErrors).length > 0
  );
}

export function toCuttingJobOrderRecord(
  form: CuttingJobOrderFormData
): Omit<CuttingJobOrder, "createdAt" | "updatedAt"> {
  const rows = form.rows.map((row) => ({
    id: row.id,
    cuttingSize: row.cuttingSize.trim(),
    sizeTolerance: row.sizeTolerance.trim(),
    pieces: parsePositiveWholeNumber(row.pieces) ?? 0,
  }));
  const totalPcs = rows.reduce((sum, r) => sum + r.pieces, 0);
  const pcsRate = parsePositiveDecimal(form.pcsRate) ?? 0;
  const totalAmount = Math.round(totalPcs * pcsRate * 100) / 100;
  const widthParsed = form.fabricWidth.trim()
    ? parsePositiveDecimal(form.fabricWidth)
    : null;

  return {
    jobOrderNo: form.jobOrderNo.trim(),
    piNo: form.piNo.trim(),
    orderDate: form.orderDate.trim(),
    articleNo: form.articleNo.trim(),
    completionDate: form.completionDate.trim(),
    teamName: form.teamName.trim(),
    contactNo: form.contactNo.trim(),
    address: form.address.trim(),
    fabricQuality: form.fabricQuality.trim(),
    colour: form.colour.trim(),
    fabricWidth: widthParsed,
    endCondition: form.endCondition.trim(),
    rows,
    pcsRate,
    totalPcs,
    totalAmount,
  };
}

export function orderToFormData(
  order: CuttingJobOrder
): CuttingJobOrderFormData {
  return {
    jobOrderNo: order.jobOrderNo,
    piNo: order.piNo ?? "",
    orderDate: order.orderDate,
    articleNo: order.articleNo,
    completionDate: order.completionDate,
    teamName: order.teamName,
    contactNo: order.contactNo,
    address: order.address,
    fabricQuality: order.fabricQuality,
    colour: order.colour,
    fabricWidth: order.fabricWidth !== null ? String(order.fabricWidth) : "",
    endCondition: order.endCondition,
    rows:
      order.rows.length > 0
        ? [
            {
              id: order.rows[0].id,
              cuttingSize: order.rows[0].cuttingSize,
              sizeTolerance: order.rows[0].sizeTolerance,
              pieces: String(order.rows[0].pieces),
            },
          ]
        : [
            {
              id: "row-default",
              cuttingSize: "",
              sizeTolerance: "",
              pieces: "",
            },
          ],
    pcsRate: order.pcsRate !== undefined ? String(order.pcsRate) : "",
  };
}
