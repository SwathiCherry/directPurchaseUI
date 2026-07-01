import { useState } from 'react';
import { Bug, ChevronDown, ChevronRight } from 'lucide-react';
import type { InvoiceExtractionResult } from '../../types/ai';
import type { LineItemMatch } from '../../services/ai/LineItemMatcher';
import { confidenceLevel } from '../../types/ai';

interface DebugPanelProps {
  result: InvoiceExtractionResult;
  matches: LineItemMatch[];
}

const confColor = (c: number) => {
  const l = confidenceLevel(c);
  return l === 'high' ? 'text-green-600' : l === 'medium' ? 'text-amber-600' : 'text-red-600';
};

export function DebugPanel({ result, matches }: DebugPanelProps) {
  const [open, setOpen] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const headerFields = [
    { label: 'Supplier Name', f: result.supplierName },
    { label: 'Supplier Address', f: result.supplierAddress },
    { label: 'Invoice Number', f: result.invoiceNumber },
    { label: 'Supplier Invoice Number', f: result.supplierInvoiceNumber },
    { label: 'Job Reference Number', f: result.jobReferenceNumber },
    { label: 'Invoice Date', f: result.invoiceDate },
    { label: 'Due Date', f: result.dueDate },
    { label: 'Purchase Order Number', f: result.purchaseOrderNumber },
    { label: 'Currency', f: result.currency },
    { label: 'Payment Terms', f: result.paymentTerms },
    { label: 'Invoice Total', f: result.invoiceTotal },
    { label: 'Tax Amount', f: result.taxAmount },
    { label: 'Discount', f: result.discount },
    { label: 'Shipping Charges', f: result.shippingCharges },
  ];

  const cleanJson = JSON.stringify(result, (key, value) =>
    key === 'boundingBox' ? undefined : value, 2);

  return (
    <div className="border-t border-gray-200 bg-gray-900 text-gray-100">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-gray-800 transition-colors"
      >
        <span className="flex items-center gap-1.5 text-[11px] font-medium">
          <Bug size={12} className="text-yellow-400" />
          Debug Panel — {headerFields.length} header fields, {result.lineItems.length} line items
        </span>
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </button>

      {open && (
        <div className="px-3 pb-3 space-y-3 max-h-72 overflow-auto">
          {/* Header field confidence */}
          <div>
            <h4 className="text-[10px] font-semibold text-gray-400 uppercase mb-1">Header Field Confidence</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px]">
              {headerFields.map(({ label, f }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-gray-300">{label}</span>
                  <span className={confColor(f.confidence)}>
                    {String(f.value)} ({Math.round(f.confidence * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Line item matching detail */}
          <div>
            <h4 className="text-[10px] font-semibold text-gray-400 uppercase mb-1">Line Item Matching ({matches.length})</h4>
            <div className="space-y-0.5 text-[10px]">
              {matches.map((m, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-gray-500 w-5 shrink-0">{i + 1}</span>
                  <span className="text-gray-300 w-56 shrink-0 truncate">
                    {String(m.extracted.description.value)}
                  </span>
                  <span className={`w-16 shrink-0 ${confColor(m.confidence)}`}>
                    {m.matchType} ({Math.round(m.confidence * 100)}%)
                  </span>
                  <span className="text-gray-400 w-20 shrink-0">{m.matchReason}</span>
                  <span className="text-gray-500 flex-1">
                    {m.nonMatchReason
                      ? m.nonMatchReason
                      : `→ "${m.existing?.description}" [mat:${m.scores.material.toFixed(2)} prod:${m.scores.productCode.toFixed(2)} desc:${m.scores.description.toFixed(2)} qty:${m.scores.quantity.toFixed(2)} price:${m.scores.unitPrice.toFixed(2)} amt:${m.scores.amount.toFixed(2)}]`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Raw JSON */}
          <div>
            <button
              onClick={() => setShowJson(!showJson)}
              className="flex items-center gap-1 text-[10px] font-semibold text-gray-400 uppercase mb-1 hover:text-gray-200"
            >
              {showJson ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
              Complete Extracted JSON
            </button>
            {showJson && (
              <pre className="text-[9px] text-green-300 bg-gray-950 rounded p-2 overflow-auto max-h-40">
                {cleanJson}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
