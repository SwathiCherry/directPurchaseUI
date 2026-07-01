import { useState, useRef, useCallback, useMemo } from 'react';
import { X, Upload, FileText, Loader2, Sparkles, AlertCircle, Check } from 'lucide-react';
import { InvoicePreview } from './InvoicePreview';
import { ComparisonTable, type ComparisonRow } from './ComparisonTable';
import { LineItemsComparison } from './LineItemsComparison';
import { MatchingSummary } from './MatchingSummary';
import { ColumnMappingSummaryView } from './ColumnMappingSummaryView';
import { DebugPanel } from './DebugPanel';
import { Button } from '../ui/Button';
import { getAIInvoiceExtractionService } from '../../services/ai';
import { matchLineItems, buildLineItemFromExtracted, mergeExtractedIntoLineItem, type LineItemMatch, type LineItemMatchResult } from '../../services/ai/LineItemMatcher';
import { buildFieldMappings, computeDifference } from '../../utils/fieldMapping';
import type { InvoiceExtractionResult, BoundingBox } from '../../types/ai';
import type { DirectPurchaseForm, LineItem } from '../../types';

interface InvoiceUploadModalProps {
  open: boolean;
  onClose: () => void;
  form: DirectPurchaseForm;
  items: LineItem[];
  onApply: (updates: Partial<DirectPurchaseForm>, updatedFields: string[]) => void;
  onApplyLineItems: (updates: { id: string; changes: Partial<LineItem> }[], newItems: LineItem[]) => void;
}

type Phase = 'idle' | 'uploading' | 'analyzing' | 'review' | 'error';

const ACCEPTED = '.pdf,.png,.jpg,.jpeg';

export function InvoiceUploadModal({ open, onClose, form, items, onApply, onApplyLineItems }: InvoiceUploadModalProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<InvoiceExtractionResult | null>(null);
  const [error, setError] = useState('');
  const [selections, setSelections] = useState<Record<string, 'existing' | 'ai' | 'none'>>({});
  const [highlightedBox, setHighlightedBox] = useState<BoundingBox | null>(null);
  const [lineItemMatches, setLineItemMatches] = useState<LineItemMatch[]>([]);
  const [matchSummary, setMatchSummary] = useState<LineItemMatchResult['summary'] | null>(null);
  const [activeTab, setActiveTab] = useState<'header' | 'lineitems' | 'columns'>('header');
  const inputRef = useRef<HTMLInputElement>(null);

  const service = useMemo(() => getAIInvoiceExtractionService(), []);

  const reset = useCallback(() => {
    setPhase('idle');
    setProgress(0);
    setStage('');
    setFile(null);
    setResult(null);
    setError('');
    setSelections({});
    setHighlightedBox(null);
    setLineItemMatches([]);
    setMatchSummary(null);
    setActiveTab('header');
  }, []);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileSelect = async (selected: File) => {
    const valid = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
    if (!valid.includes(selected.type) && !/\.(pdf|png|jpe?g)$/i.test(selected.name)) {
      setError('Please upload a PDF, PNG, JPG, or JPEG file.');
      setPhase('error');
      return;
    }
    setFile(selected);
    setPhase('analyzing');
    setProgress(0);
    try {
      const res = await service.extractInvoice({
        file: selected,
        onProgress: (p, s) => {
          setProgress(p);
          setStage(s);
        },
      });
      setResult(res);
      const mappings = buildFieldMappings(res);
      const initSel: Record<string, 'existing' | 'ai' | 'none'> = {};
      mappings.forEach((m, idx) => {
        const key = m.formField ?? `display-${idx}`;
        if (!m.formField) { initSel[key] = 'none'; return; }
        const aiVal = m.transform ? m.transform(m.extracted.value) : String(m.extracted.value);
        initSel[key] = computeDifference(form[m.formField], aiVal) === 'No change' ? 'existing' : 'ai';
      });
      setSelections(initSel);
      const matchResult = matchLineItems(res.lineItems, items);
      setLineItemMatches(matchResult.matches);
      setMatchSummary(matchResult.summary);
      setPhase('review');
    } catch {
      setError('Failed to analyze the invoice. Please try again.');
      setPhase('error');
    }
  };

  const comparisonRows: ComparisonRow[] = useMemo(() => {
    if (!result) return [];
    return buildFieldMappings(result).map((m, idx) => {
      const rowKey = m.formField ?? `display-${idx}`;
      const aiVal = m.transform ? m.transform(m.extracted.value) : String(m.extracted.value);
      const existingVal = m.formField ? form[m.formField] : '';
      return {
        ...m,
        rowKey,
        existingValue: existingVal,
        aiValue: aiVal,
        selected: selections[rowKey] ?? 'existing',
      };
    });
  }, [result, form, selections]);

  const fieldBoxes = useMemo(() => {
    if (!result) return [];
    const boxes: { label: string; box: BoundingBox; confidence: number }[] = [];
    const add = (label: string, f: { confidence: number; boundingBox?: BoundingBox }) => {
      if (f.boundingBox) boxes.push({ label, box: f.boundingBox, confidence: f.confidence });
    };
    add('Supplier Name', result.supplierName);
    add('Supplier Address', result.supplierAddress);
    add('Invoice Number', result.invoiceNumber);
    add('Supplier Invoice No', result.supplierInvoiceNumber);
    add('Job Reference No', result.jobReferenceNumber);
    add('Invoice Date', result.invoiceDate);
    add('Due Date', result.dueDate);
    add('PO Number', result.purchaseOrderNumber);
    add('Currency', result.currency);
    add('Payment Terms', result.paymentTerms);
    add('Invoice Total', result.invoiceTotal);
    add('Tax Amount', result.taxAmount);
    add('Discount', result.discount);
    add('Shipping', result.shippingCharges);
    result.lineItems.forEach((li, i) => add(`Line ${i + 1}`, { confidence: li.description.confidence, boundingBox: li.boundingBox }));
    return boxes;
  }, [result]);

  const handleToggle = (rowKey: string) => {
    setSelections((prev) => {
      const cur = prev[rowKey] ?? 'existing';
      if (cur === 'none') return prev;
      return { ...prev, [rowKey]: cur === 'ai' ? 'existing' : 'ai' };
    });
  };

  const handleAcceptAll = () => {
    if (!result) return;
    const mappings = buildFieldMappings(result);
    const initSel: Record<string, 'existing' | 'ai' | 'none'> = {};
    mappings.forEach((m, idx) => {
      const key = m.formField ?? `display-${idx}`;
      initSel[key] = m.formField ? 'ai' : 'none';
    });
    setSelections(initSel);
  };

  const handleApply = () => {
    if (!result) return;
    const updates: Partial<DirectPurchaseForm> = {};
    const updatedFields: string[] = [];
    buildFieldMappings(result).forEach((m, idx) => {
      if (!m.formField) return;
      const key = m.formField ?? `display-${idx}`;
      if (selections[key] === 'ai') {
        const val = m.transform ? m.transform(m.extracted.value) : String(m.extracted.value);
        updates[m.formField] = val;
        updatedFields.push(m.formField);
      }
    });
    // Line items: merge into matched, build new for unmatched
    const itemUpdates: { id: string; changes: Partial<LineItem> }[] = [];
    const newItems: LineItem[] = [];
    let nextSerial = items.length > 0 ? Math.max(...items.map((i) => i.serialNo)) + 1 : 1;
    lineItemMatches.forEach((m) => {
      if (m.existing) {
        itemUpdates.push({ id: m.existing.id, changes: mergeExtractedIntoLineItem(m.extracted) });
      } else {
        newItems.push(buildLineItemFromExtracted(m.extracted, nextSerial));
        nextSerial++;
      }
    });
    onApply(updates, updatedFields);
    onApplyLineItems(itemUpdates, newItems);
    handleClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-800">AI Invoice Upload</h2>
              <p className="text-[11px] text-gray-500">{service.providerName}</p>
            </div>
          </div>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden">
          {phase === 'idle' && (
            <div className="h-full flex items-center justify-center p-8">
              <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files[0];
                  if (f) handleFileSelect(f);
                }}
                className="flex flex-col items-center justify-center gap-3 w-full max-w-md h-64 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-colors"
              >
                <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center">
                  <Upload size={24} className="text-blue-500" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-700">Click to upload or drag & drop</p>
                  <p className="text-xs text-gray-400 mt-1">PDF, PNG, JPG, JPEG</p>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                />
              </div>
            </div>
          )}

          {phase === 'analyzing' && (
            <div className="h-full flex items-center justify-center p-8">
              <div className="flex flex-col items-center gap-4 w-full max-w-md">
                <div className="relative">
                  {file?.type.startsWith('image/') ? (
                    <img src={URL.createObjectURL(file)} alt="Invoice" className="w-32 h-32 object-cover rounded-lg opacity-60" />
                  ) : (
                    <div className="w-32 h-32 rounded-lg bg-gray-100 flex items-center justify-center">
                      <FileText size={48} className="text-gray-400" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 size={28} className="text-blue-500 animate-spin" />
                  </div>
                </div>
                <div className="w-full">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{stage}</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-300 rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-400 text-center">
                  AI is understanding the document structure, identifying fields, and extracting values...
                </p>
              </div>
            </div>
          )}

          {phase === 'error' && (
            <div className="h-full flex items-center justify-center p-8">
              <div className="flex flex-col items-center gap-3 text-center">
                <AlertCircle size={40} className="text-red-400" />
                <p className="text-sm text-gray-700">{error}</p>
                <Button variant="primary" onClick={reset}>Try Again</Button>
              </div>
            </div>
          )}

          {phase === 'review' && result && file && (
            <div className="h-full flex flex-col">
              {matchSummary && <MatchingSummary summary={matchSummary} />}
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Left: preview */}
                <div className="w-full md:w-2/5 border-r border-gray-200 overflow-hidden">
                  <InvoicePreview
                    file={file}
                    highlightedBox={highlightedBox}
                    onFieldClick={(box) => setHighlightedBox(box)}
                    fieldBoxes={fieldBoxes}
                  />
                </div>
                {/* Right: comparison with tabs */}
                <div className="w-full md:w-3/5 flex flex-col overflow-hidden">
                  <div className="flex border-b border-gray-200 bg-gray-50">
                    <button
                      onClick={() => setActiveTab('header')}
                      className={`px-3 py-2 text-xs font-medium transition-colors ${
                        activeTab === 'header'
                          ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Header Fields
                    </button>
                    <button
                      onClick={() => setActiveTab('lineitems')}
                      className={`px-3 py-2 text-xs font-medium transition-colors ${
                        activeTab === 'lineitems'
                          ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Line Items ({lineItemMatches.length})
                    </button>
                    <button
                      onClick={() => setActiveTab('columns')}
                      className={`px-3 py-2 text-xs font-medium transition-colors ${
                        activeTab === 'columns'
                          ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Column Mapping
                    </button>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    {activeTab === 'header' ? (
                      <ComparisonTable
                        rows={comparisonRows}
                        onToggle={handleToggle}
                        onAcceptAll={handleAcceptAll}
                      />
                    ) : activeTab === 'lineitems' ? (
                      <LineItemsComparison
                        matches={lineItemMatches}
                        onHoverBox={(box) => setHighlightedBox(box)}
                      />
                    ) : result.columnMapping ? (
                      <ColumnMappingSummaryView mapping={result.columnMapping} />
                    ) : (
                      <div className="p-4 text-xs text-gray-500">No column mapping information available.</div>
                    )}
                  </div>
                </div>
              </div>
              <DebugPanel result={result} matches={lineItemMatches} />
            </div>
          )}
        </div>

        {/* Footer */}
        {phase === 'review' && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <p className="text-[11px] text-gray-500">
              Click a field in the comparison to highlight its source in the preview. Toggle Existing/AI to choose values.
            </p>
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" onClick={handleClose}>Cancel</Button>
              <Button variant="primary" onClick={handleApply}>
                <Check size={13} /> Apply Selected
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
