import { AlertTriangle, Check, Link2, Unlink, Plus, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { ConfidenceBadge } from '../ui/ConfidenceBadge';
import { confidenceLevel } from '../../types/ai';
import type { LineItemMatch } from '../../services/ai/LineItemMatcher';

interface LineItemsComparisonProps {
  matches: LineItemMatch[];
  onHoverBox?: (box: BoundingBoxLike | null) => void;
}

interface BoundingBoxLike {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function LineItemsComparison({ matches, onHoverBox }: LineItemsComparisonProps) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const matched = matches.filter((m) => m.matchType === 'exact');
  const partial = matches.filter((m) => m.matchType === 'partial');
  const unmatched = matches.filter((m) => m.matchType === 'none');
  const lowConfCount = matches.filter((m) => confidenceLevel(m.confidence) === 'low').length;

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex items-center gap-2 flex-wrap">
        <h3 className="text-xs font-semibold text-gray-700">Line Items Mapping</h3>
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-700 border border-green-200">
          <Check size={10} /> {matched.length} matched
        </span>
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-cyan-100 text-cyan-700 border border-cyan-200">
          <Link2 size={10} /> {partial.length} partial
        </span>
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
          <Unlink size={10} /> {unmatched.length} new
        </span>
        {lowConfCount > 0 && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-700 border border-red-200">
            {lowConfCount} low confidence
          </span>
        )}
      </div>

      <div className="overflow-auto flex-1">
        <table className="w-full text-xs border-collapse">
          <thead className="sticky top-0">
            <tr className="bg-gray-100 text-gray-600 border-b border-gray-200">
              <th className="px-1.5 py-1.5 text-left font-semibold w-6"></th>
              <th className="px-2 py-1.5 text-left font-semibold">#</th>
              <th className="px-2 py-1.5 text-left font-semibold">Material</th>
              <th className="px-2 py-1.5 text-left font-semibold">Product</th>
              <th className="px-2 py-1.5 text-left font-semibold min-w-[140px]">Description</th>
              <th className="px-2 py-1.5 text-right font-semibold">Qty</th>
              <th className="px-2 py-1.5 text-left font-semibold">UOM</th>
              <th className="px-2 py-1.5 text-right font-semibold">Unit Price</th>
              <th className="px-2 py-1.5 text-right font-semibold">Line Amt</th>
              <th className="px-2 py-1.5 text-right font-semibold">Tax</th>
              <th className="px-2 py-1.5 text-right font-semibold">Total</th>
              <th className="px-2 py-1.5 text-center font-semibold">Match</th>
              <th className="px-2 py-1.5 text-center font-semibold">Conf.</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m, i) => {
              const ext = m.extracted;
              const level = confidenceLevel(m.confidence);
              const isLow = level === 'low';
              const isUnmatched = m.matchType === 'none';
              const isPartial = m.matchType === 'partial';
              const isOpen = expanded === i;
              return (
                <>
                  <tr
                    key={i}
                    onMouseEnter={() => ext.boundingBox && onHoverBox?.(ext.boundingBox)}
                    onMouseLeave={() => onHoverBox?.(null)}
                    onClick={() => setExpanded(isOpen ? null : i)}
                    className={`border-b border-gray-50 cursor-pointer transition-colors ${
                      isLow ? 'bg-red-50/40' : isUnmatched ? 'bg-amber-50/30' : isPartial ? 'bg-cyan-50/30' : ''
                    } hover:bg-blue-50/40`}
                  >
                    <td className="px-1.5 py-1.5 text-gray-400">
                      {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                    </td>
                    <td className="px-2 py-1.5 text-gray-500">
                      {isUnmatched ? <Plus size={12} className="text-amber-500" /> : ext.itemNumber.value}
                    </td>
                    <td className="px-2 py-1.5 text-gray-700 font-mono text-[11px]">
                      {String(ext.materialNumber.value)}
                      {confidenceLevel(ext.materialNumber.confidence) === 'low' && (
                        <AlertTriangle size={10} className="inline ml-1 text-red-400" />
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-gray-700 font-mono text-[11px]">{String(ext.productCode.value)}</td>
                    <td className="px-2 py-1.5 text-gray-800">{String(ext.description.value)}</td>
                    <td className="px-2 py-1.5 text-right text-gray-700">{ext.quantity.value}</td>
                    <td className="px-2 py-1.5 text-gray-700">{ext.unit.value}</td>
                    <td className="px-2 py-1.5 text-right text-gray-700">{fmt(ext.unitPrice.value)}</td>
                    <td className="px-2 py-1.5 text-right text-gray-700">{fmt(ext.lineAmount.value)}</td>
                    <td className="px-2 py-1.5 text-right text-gray-700">{fmt(ext.tax.value)}</td>
                    <td className="px-2 py-1.5 text-right text-gray-800 font-medium">{fmt(ext.totalAmount.value)}</td>
                    <td className="px-2 py-1.5 text-center">
                      {isUnmatched ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 font-medium">
                          <Unlink size={10} /> New
                        </span>
                      ) : isPartial ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-cyan-600 font-medium">
                          <Link2 size={10} /> Partial
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-green-600 font-medium">
                          <Check size={10} /> Match
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-center"><ConfidenceBadge confidence={m.confidence} /></td>
                  </tr>
                  {isOpen && (
                    <tr key={`${i}-detail`} className="bg-gray-50 border-b border-gray-100">
                      <td colSpan={13} className="px-4 py-2">
                        <div className="text-[10px] text-gray-600 space-y-1">
                          <div><span className="font-semibold text-gray-700">Match type:</span> {m.matchType} via {m.matchReason}</div>
                          <div><span className="font-semibold text-gray-700">Confidence:</span> {Math.round(m.confidence * 100)}%</div>
                          <div className="grid grid-cols-3 gap-x-6 gap-y-0.5 mt-1">
                            <span>Material: {m.scores.material.toFixed(2)}</span>
                            <span>Product code: {m.scores.productCode.toFixed(2)}</span>
                            <span>Description: {m.scores.description.toFixed(2)}</span>
                            <span>Quantity: {m.scores.quantity.toFixed(2)}</span>
                            <span>Unit price: {m.scores.unitPrice.toFixed(2)}</span>
                            <span>Amount: {m.scores.amount.toFixed(2)}</span>
                          </div>
                          {m.existing ? (
                            <div><span className="font-semibold text-gray-700">Matched screen item:</span> #{m.existing.serialNo} {m.existing.description} (IMPA: {m.existing.impaCode}, Part: {m.existing.partNo})</div>
                          ) : (
                            <div className="text-amber-600"><span className="font-semibold">No match reason:</span> {m.nonMatchReason}</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
