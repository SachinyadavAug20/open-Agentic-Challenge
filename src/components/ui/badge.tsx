import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#2c3345] bg-[#1a1f2b] text-zinc-200",
        success: "border-emerald-500/40 bg-emerald-500/12 text-emerald-300",
        warning: "border-amber-500/40 bg-amber-500/12 text-amber-300",
        destructive: "border-rose-500/40 bg-rose-500/15 text-rose-300",
        info: "border-indigo-500/40 bg-indigo-500/12 text-indigo-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
