import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  variant?: "default" | "premium";
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, variant = "default", className = "", id, leftIcon, rightIcon, ...props }, ref) => {
    const inputId = id || `input-${label.toLowerCase().replace(/\s+/g, "-")}`;

    const baseStyles =
      "w-full rounded-xl px-4 py-3 text-sm transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed";

    const variantStyles = {
      default: `
        rounded-lg border px-3 py-2
        bg-background text-foreground
        placeholder:text-muted-foreground
        focus:ring-2 focus:ring-blue-500 focus:border-transparent
        ${error ? "border-red-500 focus:ring-red-500" : "border-gray-300 dark:border-gray-600"}
      `,
      premium: `
        bg-bg-elevated backdrop-blur-xl
        border border-border
        text-text-primary placeholder:text-text-dim
        focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/30
        hover:border-border
        ${error ? "border-red-400/70 focus:ring-red-500/50" : ""}
      `,
    };

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className={`text-sm font-medium ${variant === "premium" ? "text-text-muted" : "text-foreground"}`}
        >
          {label}
        </label>
        <div className="relative">
          {leftIcon && (
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-dim">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`${baseStyles} ${variantStyles[variant]} ${leftIcon ? "pl-10" : ""} ${rightIcon ? "pr-10" : ""} ${leftIcon && !rightIcon ? "pr-10" : ""} ${className}`}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-text-dim transition-colors hover:text-blue-300 pointer-events-none">
              <div className="pointer-events-auto">
                {rightIcon}
              </div>
            </div>
          )}
          {error && (
            <p className="absolute left-0 right-0 top-full pt-1 text-xs text-red-400" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }
);

Input.displayName = "Input";
