import React from 'react';
import { twMerge } from 'tailwind-merge';

export const Label = ({ children, className = '', required = false }) => (
  <label className={twMerge("block text-sm font-bold text-foreground mb-2", className)}>
    {children}
    {required && <span className="text-danger ml-1">*</span>}
  </label>
);

export const Input = React.forwardRef(({ className = '', error, ...props }, ref) => (
  <div className="w-full">
    <input
      ref={ref}
      className={twMerge(
        "flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 transition-all",
        error && "border-danger focus-visible:ring-danger/20 focus-visible:border-danger",
        className
      )}
      {...props}
    />
    {error && <p className="mt-1.5 text-xs font-bold text-danger animate-in fade-in slide-in-from-top-1">{error}</p>}
  </div>
));

export const Select = React.forwardRef(({ className = '', error, options = [], placeholder = 'Select an option', ...props }, ref) => (
  <div className="w-full">
    <select
      ref={ref}
      className={twMerge(
        "flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 transition-all appearance-none",
        error && "border-danger focus-visible:ring-danger/20 focus-visible:border-danger",
        className
      )}
      {...props}
    >
      <option value="" disabled>{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
    {error && <p className="mt-1.5 text-xs font-bold text-danger animate-in fade-in slide-in-from-top-1">{error}</p>}
  </div>
));

export const Textarea = React.forwardRef(({ className = '', error, ...props }, ref) => (
  <div className="w-full">
    <textarea
      ref={ref}
      className={twMerge(
        "flex min-h-[100px] w-full rounded-lg border border-input bg-card px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 transition-all",
        error && "border-danger focus-visible:ring-danger/20 focus-visible:border-danger",
        className
      )}
      {...props}
    />
    {error && <p className="mt-1.5 text-xs font-bold text-danger animate-in fade-in slide-in-from-top-1">{error}</p>}
  </div>
));

export const Checkbox = React.forwardRef(({ className = '', label, ...props }, ref) => (
  <label className="flex items-center gap-2 cursor-pointer group">
    <input
      type="checkbox"
      ref={ref}
      className={twMerge(
        "h-4 w-4 rounded border-input text-primary focus:ring-primary/20 transition-all cursor-pointer",
        className
      )}
      {...props}
    />
    {label && <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">{label}</span>}
  </label>
));
