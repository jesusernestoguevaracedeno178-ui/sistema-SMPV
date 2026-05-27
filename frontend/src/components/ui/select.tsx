import { forwardRef, type SelectHTMLAttributes } from "react";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className = "", children, id, ...props }, ref) => {
    const selectId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, "-")}` : undefined);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="text-sm font-medium text-blue-100"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={`
            w-full rounded-xl bg-bg-elevated backdrop-blur-xl
            border border-border text-text-primary px-4 py-4 text-sm
            focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
            hover:border-border transition-all duration-300
            disabled:opacity-50 disabled:cursor-not-allowed
            [&>option]:bg-[#0d111f] [&>option]:text-text-primary
            ${error ? "border-red-400/70 focus:ring-red-500/50" : ""}
            ${className}
          `}
          {...props}
        >
          {children}
        </select>
        {error && (
          <p className="text-xs text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);

Select.displayName = "Select";
