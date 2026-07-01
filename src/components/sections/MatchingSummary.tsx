import { Check, Link2, Unlink, FileText, Monitor } from 'lucide-react';

interface MatchingSummaryProps {
  summary: {
    extractedCount: number;
    screenCount: number;
    matched: number;
    partial: number;
    unmatched: number;
  };
}

export function MatchingSummary({ summary }: MatchingSummaryProps) {
  const items = [
    { label: 'Invoice Items Extracted', value: summary.extractedCount, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
    { label: 'Screen Line Items', value: summary.screenCount, icon: Monitor, color: 'text-gray-600', bg: 'bg-gray-50 border-gray-200' },
    { label: 'Matched', value: summary.matched, icon: Check, color: 'text-green-600', bg: 'bg-green-50 border-green-200' },
    { label: 'Partial Match', value: summary.partial, icon: Link2, color: 'text-cyan-600', bg: 'bg-cyan-50 border-cyan-200' },
    { label: 'Unmatched', value: summary.unmatched, icon: Unlink, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  ];
  return (
    <div className="grid grid-cols-5 gap-2 p-3 bg-white border-b border-gray-200">
      {items.map((it) => (
        <div key={it.label} className={`flex flex-col items-center gap-1 p-2 rounded-md border ${it.bg}`}>
          <it.icon size={16} className={it.color} />
          <span className="text-lg font-semibold text-gray-800 leading-none">{it.value}</span>
          <span className="text-[10px] text-gray-500 text-center leading-tight">{it.label}</span>
        </div>
      ))}
    </div>
  );
}
