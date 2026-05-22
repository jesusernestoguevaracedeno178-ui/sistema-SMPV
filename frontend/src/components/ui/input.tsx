import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  variant?: "default" | "premium";
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, variant = "default", className = "", id, ...props }, ref) => {
    const inputId = id || `input-${label.toLowerCase().replace(/\s+/g, "-")}`;

    const baseStyles =
      "rounded-xl px-4 py-3 text-sm transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed";

    const variantStyles = {
      default: `
        rounded-lg border px-3 py-2
        bg-background text-foreground
        placeholder:text-muted-foreground
        focus:ring-2 focus:ring-blue-500 focus:border-transparent
        ${error ? "border-red-500 focus:ring-red-500" : "border-gray-300 dark:border-gray-600"}
      `,
      premium: `
        bg-white/5 backdrop-blur-xl
        border border-white/10
        text-white placeholder:text-blue-200/50
        focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/30
        hover:border-white/20
        ${error ? "border-red-400/70 focus:ring-red-500/50" : ""}
      `,
    };

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className={`text-sm font-medium ${variant === "premium" ? "text-blue-100" : "text-foreground"}`}
        >
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={`${baseStyles} ${variantStyles[variant]} ${className}`}
          {...props}
        />
        {error && (
          <p className="text-xs text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
