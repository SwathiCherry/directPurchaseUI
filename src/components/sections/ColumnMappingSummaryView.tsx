import { ArrowRight, AlertCircle, CheckCircle2, Columns3 } from 'lucide-react';
import type { ColumnMappingSummary } from '../../types/ai';

interface ColumnMappingSummaryViewProps {
  mapping: ColumnMappingSummary;
}

const FIELD_LABELS: Record<string, string> = {
  materialNumber: 'Material Number',
  productCode: 'Product Code',
  description: 'Description',
  quantity: 'Quantity',
  unit: 'Unit of Measure',
  unitPrice: 'Unit Price',
  lineAmount: 'Line Amount',
  tax: 'Tax',
  totalAmount: 'Total Amount',
};

export function ColumnMappingSummaryView({ mapping }: ColumnMappingSummaryViewProps) {
  return (
    <div className="p-3 space-y-3 text-xs overflow-auto h-full">
      <div className="flex items-center gap-1.5 text-gray-700 font-semibold">
        <Columns3 size={13} className="text-blue-500" />
        <span>Column Mapping Summary</span>
      </div>
      <p className="text-[11px] text-gray-500 leading-snug">
        Invoice column headers are mapped to the application's fields by meaning, not by name. This works across vendors that use different headings or column orders.
      </p>

      {/* Detected → mapped */}
      <div className="border border-gray-200 rounded-md overflow-hidden">
        <div className="px-2 py-1.5 bg-gray-50 border-b border-gray-200 text-[10px] font-semibold text-gray-600 uppercase tracking-wide">
          Detected Columns ({mapping.detectedColumns.length})
        </div>
        <div className="divide-y divide-gray-100">
          {mapping.detectedColumns.map((e, idx) => (
            <div key={idx} className="flex items-center gap-2 px-2 py-1.5">
              <span className="inline-flex w-32 shrink-0 truncate text-gray-700" title={e.invoiceColumn}>{e.invoiceColumn}</span>
              <ArrowRight size={11} className="text-gray-400 shrink-0" />
              {e.canonicalField ? (
                <span className="inline-flex items-center gap-1 text-gray-800">
                  <CheckCircle2 size={11} className="text-green-500" />
                  {FIELD_LABELS[e.canonicalField] ?? e.canonicalField}
                  <span className="text-[10px] text-gray-400">({Math.round(e.confidence * 100)}%)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-600">
                  <AlertCircle size={11} />
                  Unmapped
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Unmapped columns */}
      {mapping.unmappedColumns.length > 0 && (
        <div className="border border-amber-200 rounded-md bg-amber-50/50 p-2">
          <div className="flex items-center gap-1.5 text-amber-700 font-medium mb-1">
            <AlertCircle size={12} />
            Invoice Columns Not Mapped ({mapping.unmappedColumns.length})
          </div>
          <div className="flex flex-wrap gap-1">
            {mapping.unmappedColumns.map((c, i) => (
              <span key={i} className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-200 text-[10px] text-amber-800">{c}</span>
            ))}
          </div>
        </div>
      )}

      {/* Screen fields not populated */}
      {mapping.unpopulatedFields.length > 0 && (
        <div className="border border-gray-200 rounded-md bg-gray-50/50 p-2">
          <div className="flex items-center gap-1.5 text-gray-600 font-medium mb-1">
            <AlertCircle size={12} />
            Screen Fields Not Populated ({mapping.unpopulatedFields.length})
          </div>
          <div className="flex flex-wrap gap-1">
            {mapping.unpopulatedFields.map((f, i) => (
              <span key={i} className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-[10px] text-gray-600">{FIELD_LABELS[f] ?? f}</span>
            ))}
          </div>
        </div>
      )}

      {mapping.unmappedColumns.length === 0 && mapping.unpopulatedFields.length === 0 && (
        <div className="flex items-center gap-1.5 text-green-600 text-[11px]">
          <CheckCircle2 size={12} />
          All invoice columns mapped and all screen fields populated.
        </div>
      )}
    </div>
  );
}
