import { Check, AlertTriangle, CheckCheck } from 'lucide-react';
import { ConfidenceBadge } from '../ui/ConfidenceBadge';
import { confidenceLevel } from '../../types/ai';
import { computeDifference } from '../../utils/fieldMapping';
import type { FieldMapping } from '../../utils/fieldMapping';

export interface ComparisonRow extends FieldMapping {
  rowKey: string;
  existingValue: string;
  aiValue: string;
  selected: 'existing' | 'ai' | 'none';
}

interface ComparisonTableProps {
  rows: ComparisonRow[];
  onToggle: (rowKey: string) => void;
  onAcceptAll: () => void;
}

export function ComparisonTable({ rows, onToggle, onAcceptAll }: ComparisonTableProps) {
  const lowConfCount = rows.filter((r) => confidenceLevel(r.extracted.confidence) === 'low').length;
  const diffCount = rows.filter((r) => computeDifference(r.existingValue, r.aiValue) === 'Different').length;

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold text-gray-700">AI vs Existing Comparison</h3>
          {diffCount > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
              <AlertTriangle size={10} /> {diffCount} discrepancy{diffCount !== 1 ? 's' : ''}
            </span>
          )}
          {lowConfCount > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-700 border border-red-200">
              {lowConfCount} low confidence
            </span>
          )}
        </div>
        <button
          onClick={onAcceptAll}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
        >
          <CheckCheck size={12} /> Accept All AI
        </button>
      </div>
      <div className="overflow-auto flex-1">
        <table className="w-full text-xs border-collapse">
          <thead className="sticky top-0">
            <tr className="bg-gray-100 text-gray-600 border-b border-gray-200">
              <th className="px-2 py-1.5 text-left font-semibold">Field</th>
              <th className="px-2 py-1.5 text-left font-semibold">Existing</th>
              <th className="px-2 py-1.5 text-left font-semibold">AI Extracted</th>
              <th className="px-2 py-1.5 text-center font-semibold">Conf.</th>
              <th className="px-2 py-1.5 text-center font-semibold">Diff</th>
              <th className="px-2 py-1.5 text-center font-semibold">Use</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const diff = computeDifference(row.existingValue, row.aiValue);
              const level = confidenceLevel(row.extracted.confidence);
              const isLow = level === 'low';
              const isDiff = diff === 'Different' || diff === 'New value';
              const canApply = !!row.formField;
              return (
                <tr
                  key={row.rowKey}
                  className={`border-b border-gray-50 ${isLow ? 'bg-red-50/40' : ''} ${row.selected === 'ai' ? 'bg-blue-50/40' : ''}`}
                >
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1">
                      <span className="text-gray-700 font-medium">{row.label}</span>
                      {isLow && <AlertTriangle size={11} className="text-red-500" />}
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-gray-600">{row.existingValue || <span className="text-gray-300">—</span>}</td>
                  <td className="px-2 py-1.5 text-gray-800 font-medium">{row.aiValue || <span className="text-gray-300">—</span>}</td>
                  <td className="px-2 py-1.5 text-center"><ConfidenceBadge confidence={row.extracted.confidence} /></td>
                  <td className="px-2 py-1.5 text-center">
                    {diff === 'No change' ? (
                      <Check size={12} className="text-green-500 inline" />
                    ) : (
                      <span className={`text-[10px] font-medium ${isDiff ? 'text-amber-600' : 'text-gray-400'}`}>{diff}</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    {canApply ? (
                      <div className="inline-flex rounded border border-gray-200 overflow-hidden">
                        <button
                          onClick={() => onToggle(row.rowKey)}
                          className={`px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                            row.selected === 'existing' ? 'bg-gray-600 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          Existing
                        </button>
                        <button
                          onClick={() => onToggle(row.rowKey)}
                          className={`px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                            row.selected === 'ai' ? 'bg-blue-600 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          AI
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-gray-400">view only</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
