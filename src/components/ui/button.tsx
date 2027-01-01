import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none",
  {
    variants: {
      variant: {
        default:
          "bg-emerald-500 text-zinc-950 border border-emerald-400/80 hover:bg-emerald-400 font-semibold shadow-sm shadow-emerald-950/50",
        purple:
          "bg-indigo-500/90 text-white border border-indigo-400/60 hover:bg-indigo-400 font-medium shadow-sm shadow-indigo-950/50",
        secondary:
          "bg-[#1a1f2b] text-zinc-100 border border-[#2c3345] hover:border-[#3e4861] hover:bg-[#222838]",
        outline:
          "border border-[#2c3345] bg-transparent text-zinc-200 hover:bg-[#1a1f2b] hover:border-[#3e4861]",
        ghost: "text-zinc-300 hover:bg-[#1e2433] hover:text-zinc-100",
        destructive:
          "bg-rose-500/90 text-white border border-rose-400/60 hover:bg-rose-400 shadow-sm",
      },
      size: {
        default: "h-8 px-3 py-1.5",
        sm: "h-7 px-2.5 text-[11px] rounded-md",
        icon: "h-8 w-8 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
