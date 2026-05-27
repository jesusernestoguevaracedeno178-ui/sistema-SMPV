import { forwardRef, type ButtonHTMLAttributes } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "gradient";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", loading = false, children, className = "", disabled, ...props }, ref) => {
    const isDisabled = disabled || loading;

    const variants: Record<string, string> = {
      primary: "bg-blue-600 text-text-primary hover:bg-blue-700 focus:ring-blue-500",
      secondary: "bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600 focus:ring-gray-400",
      ghost: "bg-transparent text-foreground hover:bg-gray-100 dark:hover:bg-gray-800 focus:ring-gray-400",
      gradient: `
        bg-gradient-to-r from-blue-600 to-blue-500
        text-text-primary font-semibold
        shadow-lg shadow-blue-500/25
        hover:shadow-xl hover:shadow-blue-500/30 hover:brightness-110
        active:scale-[0.98]
        rounded-xl
      `,
    };

    return (
      <button
        ref={ref}
        className={`
          inline-flex items-center justify-center gap-2
          px-6 py-3 text-sm font-medium
          transition-all duration-300
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100
          ${variants[variant]}
          ${className}
        `}
        disabled={isDisabled}
        {...props}
      >
        {loading && (
          <svg
            className="h-4 w-4 animate-spin"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
