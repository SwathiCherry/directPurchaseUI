import type { CanonicalLineItemField, ColumnMappingEntry, ColumnMappingSummary } from '../../types/ai';

// Semantic, field-based column mapping.
// Maps arbitrary invoice column headers onto canonical line-item fields by
// meaning (synonyms), NOT by exact header text. Works across vendors that use
// different column names, column orders, or omit optional columns.

const SYNONYMS: Record<CanonicalLineItemField, string[]> = {
  materialNumber: [
    'material', 'materialno', 'materialnumber', 'materialcode',
    'itemcode', 'itemno', 'itemnumber', 'partno', 'partnumber',
    'productcode', 'productno', 'productnumber', 'sku', 'stockcode',
    'matl', 'matcode', 'impa', 'impacode',
  ],
  productCode: [
    'product', 'productcode', 'productno', 'productnumber',
    'part', 'partcode', 'partno', 'partnumber',
    'itemcode', 'itemno', 'suppliercode', 'supplierno',
  ],
  description: [
    'description', 'desc', 'itemdescription', 'itemdesc',
    'productdescription', 'productdesc', 'details', 'name',
    'itemname', 'productname', 'goods', 'item', 'particulars',
  ],
  quantity: [
    'qty', 'quantity', 'qtyordered', 'qtyord', 'quantityordered',
    'orderqty', 'orderedqty', 'qtyship', 'qtyshipped', 'shippedqty',
    'orderquantity', 'count', 'amount', 'units', 'num',
  ],
  unit: [
    'uom', 'unit', 'unitofmeasure', 'unitmeasure', 'measure',
    'measurement', 'unitmeasure', 'unitofmeasurement', 'um',
  ],
  unitPrice: [
    'unitprice', 'price', 'unitcost', 'cost', 'unitrate', 'rate',
    'priceperunit', 'costperunit', 'unitcostprice', 'each',
    'unitpricecurrency', 'priceeach',
  ],
  lineAmount: [
    'lineamount', 'amount', 'netamount', 'linetotal', 'total',
    'extprice', 'extendedprice', 'extendedamount', 'subtotal',
    'net', 'linevalue', 'value', 'amountnet', 'linenet',
    'amountbeforetax', 'pretaxamount',
  ],
  tax: [
    'tax', 'gst', 'vat', 'taxamount', 'taxamt', 'gstamount',
    'vatamount', 'salestax', 'taxvalue', 'taxrate',
  ],
  totalAmount: [
    'totalamount', 'total', 'grandtotal', 'linetotalamount',
    'amountincl', 'inclusivetotal', 'totalincltax', 'gross',
    'grossamount', 'totalincl', 'amountinclusive',
  ],
};

const normalizeHeader = (h: string): string =>
  h.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

// Score a single header against a canonical field's synonyms.
function scoreHeader(header: string, field: CanonicalLineItemField): number {
  const n = normalizeHeader(header);
  if (!n) return 0;
  const syns = SYNONYMS[field];
  if (syns.includes(n)) return 1.0;
  // Substring / partial match for compound headers like "Qty Ordered"
  let best = 0;
  for (const syn of syns) {
    if (n === syn) { best = 1.0; break; }
    if (n.includes(syn) || syn.includes(n)) {
      best = Math.max(best, 0.9);
    }
    // Token overlap for multi-word headers
    const hTokens = n.split(/\s+/);
    const sTokens = syn.split(/\s+/);
    const overlap = hTokens.filter((t) => sTokens.includes(t)).length;
    if (overlap > 0) {
      best = Math.max(best, 0.75 * (overlap / Math.max(hTokens.length, sTokens.length)) + 0.25);
    }
  }
  return best;
}

const ALL_FIELDS = Object.keys(SYNONYMS) as CanonicalLineItemField[];

// Resolve conflicts: when one header matches multiple fields, assign to the
// best-scoring field and let other fields claim the next-best header.
export function mapColumns(headers: string[]): ColumnMappingSummary {
  const scored = headers.map((header) => {
    const perField = ALL_FIELDS.map((field) => ({ field, score: scoreHeader(header, field) }));
    perField.sort((a, b) => b.score - a.score);
    return { header, best: perField[0] };
  });

  const entries: ColumnMappingEntry[] = [];
  const claimedFields = new Set<CanonicalLineItemField>();
  const threshold = 0.65;

  // Pass 1: assign each header to its best canonical field that isn't claimed.
  for (const s of scored) {
    let chosen = s.best;
    if (chosen.score < threshold) {
      entries.push({ invoiceColumn: s.header, canonicalField: null, confidence: chosen.score });
      continue;
    }
    // Find first candidate above threshold not yet claimed
    const candidates = ALL_FIELDS
      .map((field) => ({ field, score: scoreHeader(s.header, field) }))
      .filter((c) => c.score >= threshold && !claimedFields.has(c.field))
      .sort((a, b) => b.score - a.score);
    if (candidates.length > 0) {
      claimedFields.add(candidates[0].field);
      entries.push({ invoiceColumn: s.header, canonicalField: candidates[0].field, confidence: candidates[0].score });
    } else {
      entries.push({ invoiceColumn: s.header, canonicalField: null, confidence: s.best.score });
    }
  }

  const mappedFields = entries
    .map((e) => e.canonicalField)
    .filter((f): f is CanonicalLineItemField => f !== null);
  const unmappedColumns = entries
    .filter((e) => e.canonicalField === null)
    .map((e) => e.invoiceColumn);
  const unpopulatedFields = ALL_FIELDS.filter((f) => !claimedFields.has(f));

  return { detectedColumns: entries, mappedFields, unmappedColumns, unpopulatedFields };
}

// Given a raw invoice row (header→value) and the column mapping, produce a
// normalized record keyed by canonical field. Missing columns are undefined.
export interface NormalizedLineRow {
  materialNumber?: string;
  productCode?: string;
  description?: string;
  quantity?: string;
  unit?: string;
  unitPrice?: string;
  lineAmount?: string;
  tax?: string;
  totalAmount?: string;
}

export function normalizeRow(
  row: Record<string, string>,
  mapping: ColumnMappingSummary,
): NormalizedLineRow {
  const out: NormalizedLineRow = {};
  for (const entry of mapping.detectedColumns) {
    if (!entry.canonicalField) continue;
    const raw = row[entry.invoiceColumn];
    if (raw === undefined || raw === '') continue;
    out[entry.canonicalField] = raw;
  }
  return out;
}

// Helper for callers/tests: which canonical fields does a mapping populate?
export function getPopulatedFields(mapping: ColumnMappingSummary): CanonicalLineItemField[] {
  return mapping.detectedColumns
    .map((e) => e.canonicalField)
    .filter((f): f is CanonicalLineItemField => f !== null);
}
