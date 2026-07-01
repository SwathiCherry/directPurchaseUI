import { confidenceLevel } from '../../types/ai';

interface ConfidenceBadgeProps {
  confidence: number;
}

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  const level = confidenceLevel(confidence);
  const pct = Math.round(confidence * 100);
  const styles = {
    high: 'bg-green-100 text-green-700 border-green-200',
    medium: 'bg-amber-100 text-amber-700 border-amber-200',
    low: 'bg-red-100 text-red-700 border-red-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${styles[level]}`}>
      {level === 'low' && <span className="w-1.5 h-1.5 rounded-full bg-red-500" />}
      {pct}%
    </span>
  );
}
