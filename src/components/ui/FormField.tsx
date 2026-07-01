import React from 'react';

export type FieldTag = 'ai' | 'modified' | 'none';

interface FormFieldProps {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
  highlight?: boolean;
  tag?: FieldTag;
}

export function FormField({ label, required, children, className = '', highlight = false, tag = 'none' }: FormFieldProps) {
  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      <label className="text-[11px] text-gray-600 flex items-center gap-1">
        {required && <span className="text-red-500">*</span>}
        {label}
        {tag === 'ai' && (
          <span className="inline-flex items-center gap-0.5 px-1 py-px rounded text-[9px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            AI
          </span>
        )}
        {tag === 'modified' && (
          <span className="inline-flex items-center gap-0.5 px-1 py-px rounded text-[9px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
            Modified
          </span>
        )}
      </label>
      <div className={`rounded transition-all duration-500 ${highlight ? 'ring-2 ring-blue-400 ring-offset-0 bg-blue-50/60 animate-pulse' : ''}`}>
        {children}
      </div>
    </div>
  );
}
