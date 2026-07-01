import type { InvoiceExtractionResult, ExtractedField } from '../types/ai';
import type { DirectPurchaseForm } from '../types';

// Maps AI-extracted invoice header fields to DirectPurchaseForm fields.
// formField is optional — entries without one are display-only in the
// comparison table and cannot be applied to the form.

export type FormFieldKey = keyof DirectPurchaseForm;

export interface FieldMapping {
  formField?: FormFieldKey;
  label: string;
  extracted: ExtractedField | ExtractedField<number>;
  transform?: (v: unknown) => string;
}

export function buildFieldMappings(result: InvoiceExtractionResult): FieldMapping[] {
  const num = (v: unknown) => (typeof v === 'number' ? v.toFixed(2) : String(v));
  return [
    { formField: 'vendor', label: 'Supplier Name', extracted: result.supplierName },
    { formField: 'supplierInvoiceNo', label: 'Supplier Invoice Number', extracted: result.supplierInvoiceNumber },
    { formField: 'jobReferenceNo', label: 'Job Reference Number', extracted: result.jobReferenceNumber },
    { label: 'Invoice Number', extracted: result.invoiceNumber },
    { formField: 'accountDate', label: 'Invoice Date', extracted: result.invoiceDate },
    { formField: 'deliveredDate', label: 'Due Date', extracted: result.dueDate },
    { label: 'Purchase Order Number', extracted: result.purchaseOrderNumber },
    { formField: 'currency', label: 'Currency', extracted: result.currency },
    { formField: 'supplierInvoiceAmt', label: 'Total Amount', extracted: result.invoiceTotal, transform: num },
    { label: 'Tax Amount', extracted: result.taxAmount, transform: num },
    { label: 'Payment Terms', extracted: result.paymentTerms },
  ];
}

export function computeDifference(existing: string, aiValue: string): string {
  if (!existing && !aiValue) return '';
  if (existing === aiValue) return 'No change';
  if (!existing) return 'New value';
  if (!aiValue) return 'Removed';
  return 'Different';
}
