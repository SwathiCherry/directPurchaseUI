import type {
  AIInvoiceExtractionService,
  ExtractionRequest,
  InvoiceExtractionResult,
  ExtractedField,
  ExtractedLineItem,
  TaxDetail,
  ColumnMappingSummary,
} from '../../types/ai';
import { mapColumns, normalizeRow } from './SemanticColumnMapper';

// Mock implementation that simulates an AI document understanding service.
// To exercise the semantic column-mapping layer, the service generates a raw
// invoice table using a vendor-specific column vocabulary (different headings
// and column order per vendor), then normalizes it through SemanticColumnMapper
// into the application's canonical line-item model before matching.
// Replace with a real provider by implementing AIInvoiceExtractionService.

const field = <T,>(value: T, confidence: number, box?: ExtractedField['boundingBox']): ExtractedField<T> => ({
  value,
  confidence,
  ...(box ? { boundingBox: box } : {}),
});

const box = (page: number, x: number, y: number, w: number, h: number) => ({ page, x, y, width: w, height: h });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface MockLineDef {
  material: string;
  product: string;
  desc: string;
  qty: number;
  unit: string;
  price: number;
}

// 39 line items simulating a full multi-page marine parts invoice.
const MOCK_LINES: MockLineDef[] = [
  { material: '150101', product: 'P-001', desc: 'Hydraulic Pump Seal Kit', qty: 2, unit: 'SET', price: 145.5 },
  { material: '232415', product: 'P-003', desc: 'Marine Grade Lubricant 20L', qty: 40, unit: 'LTR', price: 12.75 },
  { material: '470201', product: 'P-004', desc: 'Safety Goggles Anti Fog', qty: 15, unit: 'PCS', price: 8.25 },
  { material: '550100', product: 'P-005', desc: 'Stainless Steel Bolts M12', qty: 50, unit: 'PCS', price: 3.2 },
  { material: '150202', product: 'P-002', desc: 'Brake Pad Set Heavy Duty', qty: 8, unit: 'SET', price: 62.0 },
  { material: '320100', product: 'P-006', desc: 'Anchor Chain Grade 70 12mm', qty: 25, unit: 'MTR', price: 18.4 },
  { material: '320205', product: 'P-007', desc: 'Mooring Rope Polyester 32mm', qty: 12, unit: 'MTR', price: 22.5 },
  { material: '410300', product: 'P-008', desc: 'LED Navigation Light 24V', qty: 6, unit: 'PCS', price: 85.0 },
  { material: '410305', product: 'P-009', desc: 'Masthead Light LED Waterproof', qty: 4, unit: 'PCS', price: 110.0 },
  { material: '520400', product: 'P-010', desc: 'Fire Extinguisher CO2 5kg', qty: 10, unit: 'PCS', price: 95.0 },
  { material: '520405', product: 'P-011', desc: 'Fire Hose Reel 25mm x 20m', qty: 3, unit: 'SET', price: 240.0 },
  { material: '630100', product: 'P-012', desc: 'Galvanized Shackles 1 Ton', qty: 40, unit: 'PCS', price: 4.5 },
  { material: '630200', product: 'P-013', desc: 'Wire Rope Sling 10mm', qty: 18, unit: 'PCS', price: 35.0 },
  { material: '150301', product: 'P-014', desc: 'Oil Filter Spin-On Element', qty: 24, unit: 'PCS', price: 14.8 },
  { material: '150302', product: 'P-015', desc: 'Air Filter Compressor Grade', qty: 12, unit: 'PCS', price: 28.5 },
  { material: '230400', product: 'P-016', desc: 'Coolant Concentrate 5L', qty: 16, unit: 'LTR', price: 16.0 },
  { material: '230405', product: 'P-017', desc: 'Hydraulic Oil ISO 68 20L', qty: 20, unit: 'LTR', price: 19.5 },
  { material: '440500', product: 'P-018', desc: 'Battery 12V 200Ah Marine', qty: 5, unit: 'PCS', price: 320.0 },
  { material: '440505', product: 'P-019', desc: 'Battery Charger 24V 30A', qty: 2, unit: 'PCS', price: 450.0 },
  { material: '550200', product: 'P-020', desc: 'Hex Nut M16 Galvanized', qty: 100, unit: 'PCS', price: 0.85 },
  { material: '550201', product: 'P-021', desc: 'Flat Washer M16 A4 Steel', qty: 100, unit: 'PCS', price: 0.45 },
  { material: '550300', product: 'P-022', desc: 'Threaded Rod M10 1m', qty: 30, unit: 'PCS', price: 4.2 },
  { material: '640600', product: 'P-023', desc: 'Welding Electrodes 3.2mm 5kg', qty: 14, unit: 'BOX', price: 38.0 },
  { material: '640605', product: 'P-024', desc: 'Welding Mask Auto Darkening', qty: 4, unit: 'PCS', price: 125.0 },
  { material: '720700', product: 'P-025', desc: 'Paint Primer Anti-Corrosive 4L', qty: 18, unit: 'LTR', price: 24.0 },
  { material: '720705', product: 'P-026', desc: 'Topcoat Marine Blue 4L', qty: 22, unit: 'LTR', price: 32.0 },
  { material: '720710', product: 'P-027', desc: 'Thinners Standard 5L', qty: 10, unit: 'LTR', price: 11.5 },
  { material: '810800', product: 'P-028', desc: 'Cable Marine Grade 2.5mm 100m', qty: 3, unit: 'ROLL', price: 180.0 },
  { material: '810805', product: 'P-029', desc: 'Cable Gland Waterproof M20', qty: 50, unit: 'PCS', price: 2.8 },
  { material: '810810', product: 'P-030', desc: 'Terminal Block 12 Way Din Rail', qty: 8, unit: 'PCS', price: 12.5 },
  { material: '920900', product: 'P-031', desc: 'First Aid Kit Industrial 50pc', qty: 6, unit: 'SET', price: 75.0 },
  { material: '920905', product: 'P-032', desc: 'Safety Harness Full Body', qty: 8, unit: 'PCS', price: 145.0 },
  { material: '920910', product: 'P-033', desc: 'Lifebuoy 30 Inch SOLAS', qty: 6, unit: 'PCS', price: 88.0 },
  { material: '150401', product: 'P-034', desc: 'Bearing Roller 6205 2RS', qty: 16, unit: 'PCS', price: 9.5 },
  { material: '150402', product: 'P-035', desc: 'V Belt A42 Industrial', qty: 10, unit: 'PCS', price: 15.0 },
  { material: '150403', product: 'P-036', desc: 'Coupling Spider Jaw Type', qty: 4, unit: 'PCS', price: 38.0 },
  { material: '330100', product: 'P-037', desc: 'Chain Block 3 Ton 5m Lift', qty: 2, unit: 'PCS', price: 410.0 },
  { material: '330105', product: 'P-038', desc: 'Lever Hoist 1.5 Ton', qty: 3, unit: 'PCS', price: 285.0 },
  { material: '470202', product: 'P-039', desc: 'Safety Goggles Anti Fog', qty: 20, unit: 'PCS', price: 8.25 },
];

const ITEMS_PER_PAGE = 13;

// Vendor-specific raw column vocabularies. Each vendor uses different headings
// and a different column order — proving the semantic mapping layer works
// regardless of the invoice layout.
const VENDOR_COLUMNS: string[][] = [
  // Vendor A — standard marine supplier
  ['Item Code', 'Product', 'Description', 'UOM', 'Qty Ordered', 'Unit Price', 'Net Amount'],
  // Vendor B — industrial parts, different order + wording
  ['Part No', 'Description', 'Quantity', 'Unit of Measure', 'Unit Cost', 'Line Amount', 'Tax', 'Total Amount'],
  // Vendor C — compact format, missing product code column
  ['Material Number', 'Item Description', 'Qty', 'UOM', 'Price', 'Amount'],
];

export class MockAIInvoiceExtractionService implements AIInvoiceExtractionService {
  readonly providerName = 'Mock AI Document Intelligence';
  supportedMimeTypes = ['application/pdf', 'image/png', 'image/jpeg'];

  async extractInvoice(request: ExtractionRequest): Promise<InvoiceExtractionResult> {
    const { onProgress } = request;
    const pageCount = Math.ceil(MOCK_LINES.length / ITEMS_PER_PAGE);
    const stages = [
      { p: 8, s: 'Uploading document...' },
      { p: 20, s: 'Analyzing document structure...' },
      { p: 35, s: 'Identifying invoice header fields...' },
      { p: 45, s: 'Detecting line-item column headers...' },
    ];
    for (let pg = 1; pg <= pageCount; pg++) {
      stages.push({ p: 45 + pg * (40 / pageCount), s: `Reading page ${pg} of ${pageCount}...` });
    }
    stages.push({ p: 90, s: 'Normalizing columns to canonical fields...' });
    stages.push({ p: 95, s: 'Computing confidence scores...' });
    stages.push({ p: 100, s: 'Extraction complete.' });

    for (const stage of stages) {
      onProgress?.(stage.p, stage.s);
      await sleep(160);
    }

    return this.buildResult();
  }

  private buildResult(): InvoiceExtractionResult {
    // Pick a vendor column profile deterministically (rotates per call is not
    // needed for a mock; use Vendor B which exercises order differences + tax).
    const vendorIdx = 1;
    const headers = VENDOR_COLUMNS[vendorIdx];
    const columnMapping: ColumnMappingSummary = mapColumns(headers);

    // Build raw rows in the vendor's column vocabulary, then normalize.
    const lineItems: ExtractedLineItem[] = MOCK_LINES.map((def, idx) => {
      const page = Math.floor(idx / ITEMS_PER_PAGE) + 1;
      const rowOnPage = idx % ITEMS_PER_PAGE;
      const yBase = 0.3 + rowOnPage * 0.04;
      const lineAmt = def.qty * def.price;
      const tax = +(lineAmt * 0.09).toFixed(2);
      const total = +(lineAmt + tax).toFixed(2);

      const rawRow = this.buildRawRow(headers, def, lineAmt, tax, total);
      const norm = normalizeRow(rawRow, columnMapping);

      const conf = 0.55 + ((idx * 7) % 45) / 100;
      const descConf = 0.62 + ((idx * 11) % 38) / 100;

      return {
        itemNumber: field(idx + 1, Math.min(0.99, conf + 0.1), box(page, 0.04, yBase, 0.04, 0.025)),
        materialNumber: field(norm.materialNumber ?? '', conf, box(page, 0.08, yBase, 0.08, 0.025)),
        productCode: field(norm.productCode ?? '', conf - 0.05, box(page, 0.17, yBase, 0.07, 0.025)),
        description: field(norm.description ?? '', descConf, box(page, 0.25, yBase, 0.3, 0.025)),
        quantity: field(Number(norm.quantity) || def.qty, Math.min(0.99, conf + 0.12), box(page, 0.56, yBase, 0.06, 0.025)),
        unit: field(norm.unit ?? def.unit, Math.min(0.98, conf + 0.08), box(page, 0.63, yBase, 0.05, 0.025)),
        unitPrice: field(Number(norm.unitPrice) || def.price, Math.min(0.97, conf + 0.06), box(page, 0.69, yBase, 0.08, 0.025)),
        lineAmount: field(Number(norm.lineAmount) || lineAmt, Math.min(0.96, conf + 0.04), box(page, 0.78, yBase, 0.09, 0.025)),
        tax: field(Number(norm.tax) || tax, conf - 0.08, box(page, 0.88, yBase, 0.06, 0.025)),
        totalAmount: field(Number(norm.totalAmount) || total, conf - 0.03, box(page, 0.95, yBase, 0.04, 0.025)),
        boundingBox: box(page, 0.03, yBase - 0.005, 0.96, 0.03),
      };
    });

    const taxDetails: TaxDetail[] = [
      { label: 'GST', rate: field(9, 0.97, box(3, 0.7, 0.88, 0.08, 0.02)), amount: field(2347.83, 0.95, box(3, 0.85, 0.88, 0.1, 0.02)) },
    ];

    return {
      supplierName: field('Marine Parts Co.', 0.94, box(1, 0.08, 0.08, 0.4, 0.03)),
      supplierAddress: field('45 Harbour Front Road, Singapore 099253', 0.86, box(1, 0.08, 0.11, 0.5, 0.04)),
      invoiceNumber: field('INV-2026-0487', 0.96, box(1, 0.7, 0.08, 0.22, 0.02)),
      supplierInvoiceNumber: field('SINV-2026-0487', 0.91, box(1, 0.7, 0.09, 0.22, 0.02)),
      jobReferenceNumber: field('JOB-REF-78945', 0.82, box(1, 0.7, 0.1, 0.22, 0.02)),
      invoiceDate: field('2026-06-15', 0.92, box(1, 0.7, 0.11, 0.22, 0.02)),
      dueDate: field('2026-07-15', 0.88, box(1, 0.7, 0.14, 0.22, 0.02)),
      purchaseOrderNumber: field('PO-2026-0312', 0.79, box(1, 0.7, 0.17, 0.22, 0.02)),
      currency: field('SGD', 0.98, box(1, 0.08, 0.2, 0.08, 0.02)),
      paymentTerms: field('Net 30', 0.84, box(1, 0.7, 0.2, 0.22, 0.02)),
      invoiceTotal: field(28394.5, 0.93, box(3, 0.85, 0.9, 0.1, 0.02)),
      taxAmount: field(2347.83, 0.91, box(3, 0.85, 0.88, 0.1, 0.02)),
      discount: field(580.0, 0.72, box(3, 0.85, 0.86, 0.1, 0.02)),
      shippingCharges: field(120.0, 0.68, box(3, 0.85, 0.84, 0.1, 0.02)),
      lineItems,
      taxDetails,
      columnMapping,
      pageCount: Math.ceil(MOCK_LINES.length / ITEMS_PER_PAGE),
    };
  }

  // Build a raw vendor row using the vendor's own column names/order.
  private buildRawRow(headers: string[], def: MockLineDef, lineAmt: number, tax: number, total: number): Record<string, string> {
    const row: Record<string, string> = {};
    for (const h of headers) {
      switch (h) {
        case 'Item Code':
        case 'Part No':
        case 'Material Number':
          row[h] = def.material; break;
        case 'Product':
          row[h] = def.product; break;
        case 'Description':
        case 'Item Description':
          row[h] = def.desc; break;
        case 'Qty Ordered':
        case 'Quantity':
        case 'Qty':
          row[h] = String(def.qty); break;
        case 'UOM':
        case 'Unit of Measure':
          row[h] = def.unit; break;
        case 'Unit Price':
        case 'Unit Cost':
        case 'Price':
          row[h] = String(def.price); break;
        case 'Net Amount':
        case 'Line Amount':
        case 'Amount':
          row[h] = lineAmt.toFixed(2); break;
        case 'Tax':
          row[h] = tax.toFixed(2); break;
        case 'Total Amount':
          row[h] = total.toFixed(2); break;
        default:
          row[h] = '';
      }
    }
    return row;
  }
}
