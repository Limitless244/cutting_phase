import type {
  CreateCuttingJobOrderInput,
  ListJobsQuery,
  UpdateCuttingJobOrderInput,
} from "./schemas";

const PREFIX = "CUT";

export interface CuttingJobItemDTO {
  id: string;
  cuttingSize: string;
  sizeTolerance: string;
  pieces: number;
}

export interface CuttingJobEventDTO {
  id: string;
  eventType: "CREATED" | "UPDATED" | "VOUCHER_ISSUED" | "VOUCHER_REOPENED";
  note: string;
  createdAt: string;
}

export interface CuttingJobOrderDTO {
  jobOrderNo: string;
  piNo: string;
  orderDate: string;
  completionDate: string;
  articleNo: string;
  colour: string;
  teamName: string;
  contactNo: string;
  address: string;
  fabricQuality: string;
  fabricWidth: number | null;
  endCondition: string;
  rows: CuttingJobItemDTO[];
  pcsRate: number;
  totalPcs: number;
  totalAmount: number;
  status: "pending" | "confirmed";
  voucherIssuedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CuttingJobOrderDetailDTO extends CuttingJobOrderDTO {
  events: CuttingJobEventDTO[];
  stitchingHandoffUrl: string;
}

export interface CuttingFacetsDTO {
  piNos: string[];
  articleNos: string[];
  colours: string[];
  teamNames: string[];
  fabricQualities: string[];
}

export interface CuttingSummaryDTO {
  date: string;
  totalJobs: number;
  todaysOrders: number;
  pendingCount: number;
  confirmedCount: number;
  totalPieces: number;
  totalAmount: number;
  todaysJobs: CuttingJobOrderDTO[];
}

interface OrderRow {
  job_order_no: string;
  pi_no: string;
  order_date: string;
  completion_date: string;
  article_no: string;
  colour: string;
  team_name: string;
  contact_no: string;
  address: string;
  fabric_quality: string;
  fabric_width: number | null;
  end_condition: string;
  pcs_rate: number;
  total_pcs: number;
  total_amount: number;
  status: "pending" | "confirmed";
  voucher_issued_at: string | null;
  created_at: string;
  updated_at: string;
}

interface ItemRow {
  id: string;
  job_order_no: string;
  sort_order: number;
  cutting_size: string;
  size_tolerance: string;
  pieces: number;
}

interface EventRow {
  id: string;
  job_order_no: string;
  event_type: "CREATED" | "UPDATED" | "VOUCHER_ISSUED" | "VOUCHER_REOPENED";
  note: string;
  created_at: string;
}

export function getTodayIST(): string {
  // Karur, India (IST = UTC+5:30)
  const istMs = Date.now() + 5.5 * 60 * 60 * 1000;
  const d = new Date(istMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function formatJobOrderNo(year: number, seq: number): string {
  return `${PREFIX}-${year}-${String(seq).padStart(4, "0")}`;
}

export function buildStitchingHandoffUrl(order: {
  jobOrderNo: string;
  piNo: string;
  articleNo: string;
  colour: string;
  totalPcs: number;
  completionDate: string;
}): string {
  const params = new URLSearchParams({
    section: "voucher",
    jobOrder: order.jobOrderNo,
    pi: order.piNo,
    article: order.articleNo,
    colour: order.colour,
    pcs: String(order.totalPcs),
    completionDate: order.completionDate,
  });
  return `/stitching?${params.toString()}`;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeTotals(
  rows: Array<{ pieces: number }>,
  pcsRate: number
): { totalPcs: number; totalAmount: number } {
  const totalPcs = rows.reduce((sum, r) => sum + r.pieces, 0);
  const totalAmount = roundCurrency(totalPcs * pcsRate);
  return { totalPcs, totalAmount };
}

function mapOrder(row: OrderRow, items: CuttingJobItemDTO[]): CuttingJobOrderDTO {
  return {
    jobOrderNo: row.job_order_no,
    piNo: row.pi_no,
    orderDate: row.order_date,
    completionDate: row.completion_date,
    articleNo: row.article_no,
    colour: row.colour,
    teamName: row.team_name,
    contactNo: row.contact_no,
    address: row.address,
    fabricQuality: row.fabric_quality,
    fabricWidth: row.fabric_width,
    endCondition: row.end_condition,
    rows: items,
    pcsRate: row.pcs_rate,
    totalPcs: row.total_pcs,
    totalAmount: row.total_amount,
    status: row.status,
    voucherIssuedAt: row.voucher_issued_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function fetchItemsMap(
  db: D1Database,
  jobOrderNos: string[]
): Promise<Map<string, CuttingJobItemDTO[]>> {
  const map = new Map<string, CuttingJobItemDTO[]>();
  if (jobOrderNos.length === 0) return map;

  const placeholders = jobOrderNos.map(() => "?").join(", ");
  const result = await db
    .prepare(
      `SELECT id, job_order_no, sort_order, cutting_size, size_tolerance, pieces
       FROM cutting_job_items
       WHERE job_order_no IN (${placeholders})
       ORDER BY sort_order ASC, id ASC`
    )
    .bind(...jobOrderNos)
    .all<ItemRow>();

  for (const item of result.results) {
    const existing = map.get(item.job_order_no) ?? [];
    existing.push({
      id: item.id,
      cuttingSize: item.cutting_size,
      sizeTolerance: item.size_tolerance,
      pieces: item.pieces,
    });
    map.set(item.job_order_no, existing);
  }
  return map;
}

function parseMaxSeqForYear(orderNos: string[], year: number): number {
  const regex = new RegExp(`^${PREFIX}-${year}-(\\d+)$`);
  let max = 0;
  for (const no of orderNos) {
    const match = regex.exec(no);
    if (match) {
      max = Math.max(max, Number.parseInt(match[1], 10));
    }
  }
  return max;
}

export async function peekNextJobOrderNo(
  db: D1Database,
  year: number = Number(getTodayIST().slice(0, 4))
): Promise<string> {
  const seqRow = await db
    .prepare(`SELECT last_seq FROM job_order_sequences WHERE year = ?`)
    .bind(year)
    .first<{ last_seq: number }>();

  const existing = await db
    .prepare(
      `SELECT job_order_no FROM cutting_job_orders WHERE job_order_no LIKE ?`
    )
    .bind(`${PREFIX}-${year}-%`)
    .all<{ job_order_no: string }>();

  const maxExisting = parseMaxSeqForYear(
    existing.results.map((r) => r.job_order_no),
    year
  );
  const nextSeq = Math.max(seqRow?.last_seq ?? 0, maxExisting) + 1;
  return formatJobOrderNo(year, nextSeq);
}

async function allocateNextJobOrderNo(
  db: D1Database,
  year: number
): Promise<string> {
  // Sync sequence table with any existing rows first, then atomically increment
  const existing = await db
    .prepare(
      `SELECT job_order_no FROM cutting_job_orders WHERE job_order_no LIKE ?`
    )
    .bind(`${PREFIX}-${year}-%`)
    .all<{ job_order_no: string }>();
  const maxExisting = parseMaxSeqForYear(
    existing.results.map((r) => r.job_order_no),
    year
  );

  const allocated = await db
    .prepare(
      `INSERT INTO job_order_sequences (year, last_seq)
       VALUES (?, ?)
       ON CONFLICT(year) DO UPDATE SET
         last_seq = MAX(job_order_sequences.last_seq, ?) + 1
       RETURNING last_seq`
    )
    .bind(year, maxExisting + 1, maxExisting)
    .first<{ last_seq: number }>();

  if (!allocated) {
    throw new Error("Failed to allocate next Job Order number.");
  }
  return formatJobOrderNo(year, allocated.last_seq);
}

export async function createJobOrder(
  db: D1Database,
  input: CreateCuttingJobOrderInput
): Promise<CuttingJobOrderDetailDTO> {
  const year = Number(input.orderDate.slice(0, 4));
  const jobOrderNo = await allocateNextJobOrderNo(db, year);
  const now = new Date().toISOString();
  const { totalPcs, totalAmount } = computeTotals(input.rows, input.pcsRate);

  const normalizedItems = input.rows.map((row, idx) => ({
    id: crypto.randomUUID(),
    sortOrder: idx,
    cuttingSize: row.cuttingSize,
    sizeTolerance: row.sizeTolerance ?? "",
    pieces: row.pieces,
  }));

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO cutting_job_orders (
          job_order_no, pi_no, order_date, completion_date, article_no, colour,
          team_name, contact_no, address, fabric_quality, fabric_width, end_condition,
          pcs_rate, total_pcs, total_amount, status, voucher_issued_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?, ?)`
      )
      .bind(
        jobOrderNo,
        input.piNo,
        input.orderDate,
        input.completionDate,
        input.articleNo,
        input.colour,
        input.teamName,
        input.contactNo,
        input.address ?? "",
        input.fabricQuality,
        input.fabricWidth ?? null,
        input.endCondition ?? "",
        roundCurrency(input.pcsRate),
        totalPcs,
        totalAmount,
        now,
        now
      ),
    ...normalizedItems.map((item) =>
      db
        .prepare(
          `INSERT INTO cutting_job_items (id, job_order_no, sort_order, cutting_size, size_tolerance, pieces)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          item.id,
          jobOrderNo,
          item.sortOrder,
          item.cuttingSize,
          item.sizeTolerance,
          item.pieces
        )
    ),
    db
      .prepare(
        `INSERT INTO cutting_job_events (id, job_order_no, event_type, note, created_at)
         VALUES (?, ?, 'CREATED', ?, ?)`
      )
      .bind(
        crypto.randomUUID(),
        jobOrderNo,
        `Created cutting job order for PI ${input.piNo}`,
        now
      ),
  ];

  await db.batch(statements);

  const created = await getJobOrderByNo(db, jobOrderNo);
  if (!created) {
    throw new Error("Created job order could not be retrieved.");
  }
  return created;
}

export async function updateJobOrder(
  db: D1Database,
  jobOrderNo: string,
  input: UpdateCuttingJobOrderInput
): Promise<CuttingJobOrderDetailDTO | null> {
  const existing = await db
    .prepare(`SELECT job_order_no FROM cutting_job_orders WHERE job_order_no = ?`)
    .bind(jobOrderNo)
    .first<{ job_order_no: string }>();

  if (!existing) return null;

  const now = new Date().toISOString();
  const { totalPcs, totalAmount } = computeTotals(input.rows, input.pcsRate);

  const normalizedItems = input.rows.map((row, idx) => ({
    id: crypto.randomUUID(),
    sortOrder: idx,
    cuttingSize: row.cuttingSize,
    sizeTolerance: row.sizeTolerance ?? "",
    pieces: row.pieces,
  }));

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `UPDATE cutting_job_orders
         SET pi_no = ?, order_date = ?, completion_date = ?, article_no = ?, colour = ?,
             team_name = ?, contact_no = ?, address = ?, fabric_quality = ?, fabric_width = ?,
             end_condition = ?, pcs_rate = ?, total_pcs = ?, total_amount = ?, updated_at = ?
         WHERE job_order_no = ?`
      )
      .bind(
        input.piNo,
        input.orderDate,
        input.completionDate,
        input.articleNo,
        input.colour,
        input.teamName,
        input.contactNo,
        input.address ?? "",
        input.fabricQuality,
        input.fabricWidth ?? null,
        input.endCondition ?? "",
        roundCurrency(input.pcsRate),
        totalPcs,
        totalAmount,
        now,
        jobOrderNo
      ),
    db
      .prepare(`DELETE FROM cutting_job_items WHERE job_order_no = ?`)
      .bind(jobOrderNo),
    ...normalizedItems.map((item) =>
      db
        .prepare(
          `INSERT INTO cutting_job_items (id, job_order_no, sort_order, cutting_size, size_tolerance, pieces)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          item.id,
          jobOrderNo,
          item.sortOrder,
          item.cuttingSize,
          item.sizeTolerance,
          item.pieces
        )
    ),
    db
      .prepare(
        `INSERT INTO cutting_job_events (id, job_order_no, event_type, note, created_at)
         VALUES (?, ?, 'UPDATED', ?, ?)`
      )
      .bind(
        crypto.randomUUID(),
        jobOrderNo,
        `Updated cutting job order details`,
        now
      ),
  ];

  await db.batch(statements);
  return getJobOrderByNo(db, jobOrderNo);
}

export async function getJobOrderByNo(
  db: D1Database,
  jobOrderNo: string
): Promise<CuttingJobOrderDetailDTO | null> {
  const row = await db
    .prepare(`SELECT * FROM cutting_job_orders WHERE job_order_no = ?`)
    .bind(jobOrderNo)
    .first<OrderRow>();

  if (!row) return null;

  const [itemsMap, eventsResult] = await Promise.all([
    fetchItemsMap(db, [jobOrderNo]),
    db
      .prepare(
        `SELECT id, job_order_no, event_type, note, created_at
         FROM cutting_job_events
         WHERE job_order_no = ?
         ORDER BY created_at DESC`
      )
      .bind(jobOrderNo)
      .all<EventRow>(),
  ]);

  const dto = mapOrder(row, itemsMap.get(jobOrderNo) ?? []);
  return {
    ...dto,
    events: eventsResult.results.map((e) => ({
      id: e.id,
      eventType: e.event_type,
      note: e.note,
      createdAt: e.created_at,
    })),
    stitchingHandoffUrl: buildStitchingHandoffUrl(dto),
  };
}

export async function getFacets(db: D1Database): Promise<CuttingFacetsDTO> {
  const [piRes, artRes, colRes, teamRes, qualRes] = await Promise.all([
    db
      .prepare(
        `SELECT DISTINCT pi_no AS value FROM cutting_job_orders WHERE length(trim(pi_no)) > 0 ORDER BY value ASC`
      )
      .all<{ value: string }>(),
    db
      .prepare(
        `SELECT DISTINCT article_no AS value FROM cutting_job_orders WHERE length(trim(article_no)) > 0 ORDER BY value ASC`
      )
      .all<{ value: string }>(),
    db
      .prepare(
        `SELECT DISTINCT colour AS value FROM cutting_job_orders WHERE length(trim(colour)) > 0 ORDER BY value ASC`
      )
      .all<{ value: string }>(),
    db
      .prepare(
        `SELECT DISTINCT team_name AS value FROM cutting_job_orders WHERE length(trim(team_name)) > 0 ORDER BY value ASC`
      )
      .all<{ value: string }>(),
    db
      .prepare(
        `SELECT DISTINCT fabric_quality AS value FROM cutting_job_orders WHERE length(trim(fabric_quality)) > 0 ORDER BY value ASC`
      )
      .all<{ value: string }>(),
  ]);

  return {
    piNos: piRes.results.map((r) => r.value),
    articleNos: artRes.results.map((r) => r.value),
    colours: colRes.results.map((r) => r.value),
    teamNames: teamRes.results.map((r) => r.value),
    fabricQualities: qualRes.results.map((r) => r.value),
  };
}

export async function listJobOrders(
  db: D1Database,
  query: ListJobsQuery
): Promise<{
  items: CuttingJobOrderDTO[];
  total: number;
  limit: number;
  offset: number;
  facets: CuttingFacetsDTO;
}> {
  const whereClauses: string[] = [];
  const params: Array<string | number> = [];

  if (query.status !== "all") {
    whereClauses.push("status = ?");
    params.push(query.status);
  }
  if (query.orderDate) {
    whereClauses.push("order_date = ?");
    params.push(query.orderDate);
  }
  if (query.piNo) {
    const like = `%${query.piNo.toLowerCase()}%`;
    whereClauses.push("(LOWER(pi_no) LIKE ? OR LOWER(job_order_no) LIKE ?)");
    params.push(like, like);
  }
  if (query.articleNo) {
    whereClauses.push("LOWER(article_no) LIKE ?");
    params.push(`%${query.articleNo.toLowerCase()}%`);
  }
  if (query.colour) {
    whereClauses.push("LOWER(colour) LIKE ?");
    params.push(`%${query.colour.toLowerCase()}%`);
  }
  if (query.q) {
    const like = `%${query.q.toLowerCase()}%`;
    whereClauses.push(
      `(LOWER(job_order_no) LIKE ? OR LOWER(pi_no) LIKE ? OR LOWER(article_no) LIKE ? OR LOWER(colour) LIKE ? OR LOWER(team_name) LIKE ? OR LOWER(contact_no) LIKE ? OR LOWER(fabric_quality) LIKE ? OR EXISTS (SELECT 1 FROM cutting_job_items i WHERE i.job_order_no = cutting_job_orders.job_order_no AND LOWER(i.cutting_size) LIKE ?))`
    );
    params.push(like, like, like, like, like, like, like, like);
  }

  const whereSql =
    whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  const [countRow, rowsResult, facets] = await Promise.all([
    db
      .prepare(`SELECT COUNT(*) AS count FROM cutting_job_orders ${whereSql}`)
      .bind(...params)
      .first<{ count: number }>(),
    db
      .prepare(
        `SELECT * FROM cutting_job_orders ${whereSql}
         ORDER BY updated_at DESC, job_order_no DESC
         LIMIT ? OFFSET ?`
      )
      .bind(...params, query.limit, query.offset)
      .all<OrderRow>(),
    getFacets(db),
  ]);

  const itemsMap = await fetchItemsMap(
    db,
    rowsResult.results.map((r) => r.job_order_no)
  );

  return {
    items: rowsResult.results.map((r) =>
      mapOrder(r, itemsMap.get(r.job_order_no) ?? [])
    ),
    total: countRow?.count ?? 0,
    limit: query.limit,
    offset: query.offset,
    facets,
  };
}

export async function getSummary(
  db: D1Database,
  date: string = getTodayIST()
): Promise<CuttingSummaryDTO> {
  const [aggRow, todaysResult] = await Promise.all([
    db
      .prepare(
        `SELECT
           COUNT(*) AS total_jobs,
           SUM(CASE WHEN order_date = ? THEN 1 ELSE 0 END) AS todays_orders,
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
           SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_count,
           COALESCE(SUM(total_pcs), 0) AS total_pieces,
           COALESCE(SUM(total_amount), 0) AS total_amount
         FROM cutting_job_orders`
      )
      .bind(date)
      .first<{
        total_jobs: number;
        todays_orders: number | null;
        pending_count: number | null;
        confirmed_count: number | null;
        total_pieces: number;
        total_amount: number;
      }>(),
    db
      .prepare(
        `SELECT * FROM cutting_job_orders
         WHERE order_date = ?
         ORDER BY updated_at DESC, job_order_no DESC`
      )
      .bind(date)
      .all<OrderRow>(),
  ]);

  const itemsMap = await fetchItemsMap(
    db,
    todaysResult.results.map((r) => r.job_order_no)
  );

  return {
    date,
    totalJobs: aggRow?.total_jobs ?? 0,
    todaysOrders: aggRow?.todays_orders ?? 0,
    pendingCount: aggRow?.pending_count ?? 0,
    confirmedCount: aggRow?.confirmed_count ?? 0,
    totalPieces: aggRow?.total_pieces ?? 0,
    totalAmount: roundCurrency(aggRow?.total_amount ?? 0),
    todaysJobs: todaysResult.results.map((r) =>
      mapOrder(r, itemsMap.get(r.job_order_no) ?? [])
    ),
  };
}

export async function issueVoucher(
  db: D1Database,
  jobOrderNo: string,
  note: string = ""
): Promise<CuttingJobOrderDetailDTO | null> {
  const existing = await db
    .prepare(
      `SELECT job_order_no, status, voucher_issued_at FROM cutting_job_orders WHERE job_order_no = ?`
    )
    .bind(jobOrderNo)
    .first<{
      job_order_no: string;
      status: "pending" | "confirmed";
      voucher_issued_at: string | null;
    }>();

  if (!existing) return null;

  if (existing.status === "confirmed" && existing.voucher_issued_at) {
    return getJobOrderByNo(db, jobOrderNo);
  }

  const now = new Date().toISOString();
  await db.batch([
    db
      .prepare(
        `UPDATE cutting_job_orders
         SET status = 'confirmed', voucher_issued_at = ?, updated_at = ?
         WHERE job_order_no = ?`
      )
      .bind(now, now, jobOrderNo),
    db
      .prepare(
        `INSERT INTO cutting_job_events (id, job_order_no, event_type, note, created_at)
         VALUES (?, ?, 'VOUCHER_ISSUED', ?, ?)`
      )
      .bind(
        crypto.randomUUID(),
        jobOrderNo,
        note || "Cutting voucher confirmed and issued",
        now
      ),
  ]);

  return getJobOrderByNo(db, jobOrderNo);
}

export async function reopenVoucher(
  db: D1Database,
  jobOrderNo: string,
  note: string = ""
): Promise<CuttingJobOrderDetailDTO | null> {
  const existing = await db
    .prepare(
      `SELECT job_order_no, status FROM cutting_job_orders WHERE job_order_no = ?`
    )
    .bind(jobOrderNo)
    .first<{ job_order_no: string; status: "pending" | "confirmed" }>();

  if (!existing) return null;

  if (existing.status === "pending") {
    return getJobOrderByNo(db, jobOrderNo);
  }

  const now = new Date().toISOString();
  await db.batch([
    db
      .prepare(
        `UPDATE cutting_job_orders
         SET status = 'pending', voucher_issued_at = NULL, updated_at = ?
         WHERE job_order_no = ?`
      )
      .bind(now, jobOrderNo),
    db
      .prepare(
        `INSERT INTO cutting_job_events (id, job_order_no, event_type, note, created_at)
         VALUES (?, ?, 'VOUCHER_REOPENED', ?, ?)`
      )
      .bind(
        crypto.randomUUID(),
        jobOrderNo,
        note || "Voucher reopened to pending",
        now
      ),
  ]);

  return getJobOrderByNo(db, jobOrderNo);
}

export async function deleteJobOrder(
  db: D1Database,
  jobOrderNo: string
): Promise<boolean> {
  const result = await db
    .prepare(`DELETE FROM cutting_job_orders WHERE job_order_no = ?`)
    .bind(jobOrderNo)
    .run();

  return (result.meta?.changes ?? 0) > 0;
}
