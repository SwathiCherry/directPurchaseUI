import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  align?: 'left' | 'right';
}

export function Input({ className = '', align = 'left', ...props }: InputProps) {
  return (
    <input
      className={`w-full h-[26px] px-1.5 text-xs border border-gray-300 rounded text-gray-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 ${
        align === 'right' ? 'text-right' : 'text-left'
      } ${className}`}
      {...props}
    />
  );
}
