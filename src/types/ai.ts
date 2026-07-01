// Provider-agnostic AI invoice extraction interfaces.
// Designed so any provider (Azure AI Document Intelligence, Google Document AI,
// Amazon Textract, OpenAI GPT, Anthropic Claude, etc.) can be plugged in by
// implementing AIInvoiceExtractionService.

export interface BoundingBox {
  page: number;
  x: number; // 0-1 normalized
  y: number;
  width: number;
  height: number;
}

export interface ExtractedField<T = string> {
  value: T;
  confidence: number; // 0-1
  boundingBox?: BoundingBox;
}

export interface ExtractedLineItem {
  itemNumber: ExtractedField<number>;
  materialNumber: ExtractedField;
  productCode: ExtractedField;
  description: ExtractedField;
  quantity: ExtractedField<number>;
  unit: ExtractedField;
  unitPrice: ExtractedField<number>;
  lineAmount: ExtractedField<number>;
  tax: ExtractedField<number>;
  totalAmount: ExtractedField<number>;
  boundingBox?: BoundingBox;
}

export interface TaxDetail {
  label: string;
  rate: ExtractedField<number>;
  amount: ExtractedField<number>;
}

// Canonical line-item fields the application understands, independent of any
// vendor's column naming. Invoice columns are normalized onto these fields.
export type CanonicalLineItemField =
  | 'materialNumber'
  | 'productCode'
  | 'description'
  | 'quantity'
  | 'unit'
  | 'unitPrice'
  | 'lineAmount'
  | 'tax'
  | 'totalAmount';

export interface ColumnMappingEntry {
  invoiceColumn: string;          // raw header as it appears on the invoice
  canonicalField: CanonicalLineItemField | null; // null = could not be mapped
  confidence: number;             // 0-1 match confidence
}

export interface ColumnMappingSummary {
  detectedColumns: ColumnMappingEntry[];
  mappedFields: CanonicalLineItemField[];   // canonical fields successfully populated
  unmappedColumns: string[];                // invoice columns with no canonical match
  unpopulatedFields: CanonicalLineItemField[]; // canonical fields no column mapped to
}

export interface InvoiceExtractionResult {
  supplierName: ExtractedField;
  supplierAddress: ExtractedField;
  invoiceNumber: ExtractedField;
  supplierInvoiceNumber: ExtractedField;
  jobReferenceNumber: ExtractedField;
  invoiceDate: ExtractedField;
  dueDate: ExtractedField;
  purchaseOrderNumber: ExtractedField;
  currency: ExtractedField;
  paymentTerms: ExtractedField;
  invoiceTotal: ExtractedField<number>;
  taxAmount: ExtractedField<number>;
  discount: ExtractedField<number>;
  shippingCharges: ExtractedField<number>;
  lineItems: ExtractedLineItem[];
  taxDetails: TaxDetail[];
  columnMapping?: ColumnMappingSummary;
  rawText?: string;
  pageCount: number;
}

export interface ExtractionRequest {
  file: File;
  onProgress?: (progress: number, stage: string) => void;
}

export interface AIInvoiceExtractionService {
  readonly providerName: string;
  extractInvoice(request: ExtractionRequest): Promise<InvoiceExtractionResult>;
  supportedMimeTypes: string[];
}

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export function confidenceLevel(c: number): ConfidenceLevel {
  if (c >= 0.85) return 'high';
  if (c >= 0.6) return 'medium';
  return 'low';
}
