import type { LineItem } from '../../types';
import type { ExtractedLineItem } from '../../types/ai';

// Dedicated line-item matching engine.
// Matches AI-extracted invoice line items to existing screen line items using
// multiple identifiers (material number, product code, description) and value
// similarity (quantity, unit price, amount) — NOT row position.
// Works across varying invoice layouts and column orders.
// Every extracted line item is evaluated; none are skipped.

export type MatchType = 'exact' | 'partial' | 'none';
export type MatchReason = 'material' | 'product_code' | 'description' | 'value' | 'no_match_found';

export interface LineItemMatch {
  extracted: ExtractedLineItem;
  existing: LineItem | null;
  matchType: MatchType;
  matchReason: MatchReason;
  confidence: number;
  scores: {
    material: number;
    productCode: number;
    description: number;
    quantity: number;
    unitPrice: number;
    amount: number;
    overall: number;
  };
  nonMatchReason?: string;
}

export interface LineItemMatchResult {
  matches: LineItemMatch[];
  unmatched: ExtractedLineItem[];
  newItems: ExtractedLineItem[];
  summary: {
    extractedCount: number;
    screenCount: number;
    matched: number;
    partial: number;
    unmatched: number;
  };
}

const normalize = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

const stringScore = (a: string, b: string): number => {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.85;
  const ta = new Set(na.split(/\s+/));
  const tb = new Set(nb.split(/\s+/));
  let common = 0;
  ta.forEach((t) => { if (tb.has(t)) common++; });
  return common / Math.max(ta.size, tb.size);
};

const numScore = (a: number, b: number): number => {
  if (a === b) return 1;
  const diff = Math.abs(a - b);
  const max = Math.max(Math.abs(a), Math.abs(b));
  if (max === 0) return 1;
  return Math.max(0, 1 - diff / max);
};

interface CandidateScore {
  item: LineItem;
  scores: LineItemMatch['scores'];
  primaryId: number;
  reason: MatchReason;
}

function scoreAgainst(ext: ExtractedLineItem, item: LineItem): LineItemMatch['scores'] {
  const material = Math.max(
    stringScore(String(ext.materialNumber.value), item.impaCode),
    stringScore(String(ext.materialNumber.value), item.partNo),
  );
  const productCode = stringScore(String(ext.productCode.value), item.partNo);
  const description = stringScore(String(ext.description.value), item.description);
  const quantity = numScore(ext.quantity.value, item.qty);
  const unitPrice = numScore(ext.unitPrice.value, item.unitPrice);
  const amount = numScore(ext.lineAmount.value, item.amt);
  const idScores = [material, productCode, description];
  const valueScores = [quantity, unitPrice, amount];
  const overall = Math.max(...idScores) * 0.7 + Math.max(...valueScores) * 0.3;
  return { material, productCode, description, quantity, unitPrice, amount, overall };
}

export function matchLineItems(
  extracted: ExtractedLineItem[],
  existing: LineItem[],
): LineItemMatchResult {
  const usedExisting = new Set<string>();
  const matches: LineItemMatch[] = [];
  const newItems: ExtractedLineItem[] = [];

  for (const ext of extracted) {
    const candidates: CandidateScore[] = [];

    for (const item of existing) {
      if (usedExisting.has(item.id)) continue;
      const scores = scoreAgainst(ext, item);
      let primaryId = scores.material;
      let reason: MatchReason = 'material';
      if (scores.productCode > primaryId) { primaryId = scores.productCode; reason = 'product_code'; }
      if (scores.description > primaryId) { primaryId = scores.description; reason = 'description'; }
      // Value-only support if identifiers weak but values match well
      if (primaryId < 0.6 && Math.max(scores.quantity, scores.unitPrice, scores.amount) >= 0.9) {
        primaryId = Math.max(scores.quantity, scores.unitPrice, scores.amount) * 0.6;
        reason = 'value';
      }
      if (primaryId > 0) {
        candidates.push({ item, scores, primaryId, reason });
      }
    }

    candidates.sort((a, b) => b.primaryId - a.primaryId);
    const best = candidates[0];

    if (best && best.primaryId >= 0.6) {
      usedExisting.add(best.item.id);
      const matchType: MatchType = best.primaryId >= 0.85 ? 'exact' : 'partial';
      matches.push({
        extracted: ext,
        existing: best.item,
        matchType,
        matchReason: best.reason,
        confidence: Math.min(1, best.primaryId * Math.min(ext.materialNumber.confidence, ext.description.confidence)),
        scores: best.scores,
      });
    } else {
      const nonMatchReason = best
        ? `Best candidate "${best.item.description}" scored ${best.primaryId.toFixed(2)} (below 0.60 threshold)`
        : 'No screen items available to match against';
      matches.push({
        extracted: ext,
        existing: null,
        matchType: 'none',
        matchReason: 'no_match_found',
        confidence: ext.description.confidence,
        scores: { material: 0, productCode: 0, description: 0, quantity: 0, unitPrice: 0, amount: 0, overall: 0 },
        nonMatchReason,
      });
      newItems.push(ext);
    }
  }

  const unmatched = matches.filter((m) => m.matchType === 'none').map((m) => m.extracted);
  const matched = matches.filter((m) => m.matchType === 'exact').length;
  const partial = matches.filter((m) => m.matchType === 'partial').length;

  return {
    matches,
    unmatched,
    newItems,
    summary: {
      extractedCount: extracted.length,
      screenCount: existing.length,
      matched,
      partial,
      unmatched: unmatched.length,
    },
  };
}

// Build a LineItem from an extracted line item (for new rows).
export function buildLineItemFromExtracted(
  ext: ExtractedLineItem,
  serialNo: number,
): LineItem {
  const qty = ext.quantity.value;
  const unitPrice = ext.unitPrice.value;
  const amt = qty * unitPrice;
  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    serialNo,
    impaCode: String(ext.materialNumber.value),
    partNo: String(ext.productCode.value || ext.materialNumber.value),
    description: String(ext.description.value),
    glCode: '',
    uom: String(ext.unit.value || 'PCS'),
    qty,
    unitPrice,
    amt,
    discPct: 0,
    discountAmt: 0,
    amtAftDisc: amt,
    remarks: '',
  };
}

// Merge an extracted line item into an existing line item, returning updates.
export function mergeExtractedIntoLineItem(ext: ExtractedLineItem): Partial<LineItem> {
  const updates: Partial<LineItem> = {};
  if (ext.materialNumber.confidence >= 0.5) {
    updates.impaCode = String(ext.materialNumber.value);
  }
  if (ext.productCode.confidence >= 0.5) {
    updates.partNo = String(ext.productCode.value);
  }
  if (ext.description.confidence >= 0.5) {
    updates.description = String(ext.description.value);
  }
  if (ext.unit.confidence >= 0.5) {
    updates.uom = String(ext.unit.value);
  }
  if (ext.quantity.confidence >= 0.5) updates.qty = ext.quantity.value;
  if (ext.unitPrice.confidence >= 0.5) updates.unitPrice = ext.unitPrice.value;
  const amt = ext.quantity.value * ext.unitPrice.value;
  updates.amt = amt;
  updates.amtAftDisc = amt;
  return updates;
}
