import { useMemo } from 'react';
import type { BoundingBox } from '../../types/ai';

interface InvoicePreviewProps {
  file: File;
  highlightedBox?: BoundingBox | null;
  onFieldClick?: (box: BoundingBox) => void;
  fieldBoxes: { label: string; box: BoundingBox; confidence: number }[];
}

export function InvoicePreview({ file, highlightedBox, onFieldClick, fieldBoxes }: InvoicePreviewProps) {
  const fileUrl = useMemo(() => URL.createObjectURL(file), [file]);
  const isImage = file.type.startsWith('image/');

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50">
        <h3 className="text-xs font-semibold text-gray-700">Invoice Preview</h3>
      </div>
      <div className="flex flex-1 overflow-hidden">
        {/* Document preview */}
        <div className="flex-1 overflow-auto bg-gray-200 p-4 flex justify-center">
          <div className="relative bg-white shadow-lg" style={{ width: '100%', maxWidth: 480, aspectRatio: '1 / 1.414' }}>
            {isImage ? (
              <img src={fileUrl} alt="Invoice" className="w-full h-full object-contain" />
            ) : (
              <iframe src={fileUrl} title="Invoice preview" className="w-full h-full border-0" />
            )}
            {/* AI field overlay boxes */}
            {fieldBoxes.map((f, idx) => {
              const isActive = highlightedBox &&
                highlightedBox.x === f.box.x &&
                highlightedBox.y === f.box.y;
              return (
                <button
                  key={idx}
                  onClick={() => onFieldClick?.(f.box)}
                  className={`absolute border-2 rounded-sm transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'border-blue-600 bg-blue-400/30 z-20'
                      : 'border-blue-400/60 bg-blue-300/10 hover:bg-blue-300/25 z-10'
                  }`}
                  style={{
                    left: `${f.box.x * 100}%`,
                    top: `${f.box.y * 100}%`,
                    width: `${f.box.width * 100}%`,
                    height: `${f.box.height * 100}%`,
                  }}
                  title={`${f.label} (${Math.round(f.confidence * 100)}%)`}
                />
              );
            })}
          </div>
        </div>
        {/* Field list */}
        <div className="w-48 border-l border-gray-200 overflow-auto bg-white">
          <div className="px-2 py-1.5 text-[10px] font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">
            Detected Fields
          </div>
          {fieldBoxes.map((f, idx) => {
            const isActive = highlightedBox &&
              highlightedBox.x === f.box.x &&
              highlightedBox.y === f.box.y;
            return (
              <button
                key={idx}
                onClick={() => onFieldClick?.(f.box)}
                className={`w-full text-left px-2 py-1.5 border-b border-gray-50 hover:bg-blue-50/50 transition-colors ${
                  isActive ? 'bg-blue-50' : ''
                }`}
              >
                <div className="text-[11px] text-gray-700 font-medium">{f.label}</div>
                <div className="text-[10px] text-gray-400">{Math.round(f.confidence * 100)}% confidence</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
