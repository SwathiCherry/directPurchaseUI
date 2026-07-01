import React from 'react';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Checkbox({ label, className = '', ...props }: CheckboxProps) {
  return (
    <label className={`inline-flex items-center gap-1.5 cursor-pointer ${className}`}>
      <input
        type="checkbox"
        className="w-3.5 h-3.5 rounded border-gray-300 text-blue-600 focus:ring-1 focus:ring-blue-500"
        {...props}
      />
      {label && <span className="text-xs text-gray-700">{label}</span>}
    </label>
  );
}
