import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#0B1F3A] text-white dark:bg-[#2563EB]",
        secondary:
          "border-transparent bg-surface-muted text-foreground",
        blue: "border-[#2563EB]/20 bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA]",
        positive:
          "border-[#10B981]/25 bg-[#10B981]/10 text-[#059669] dark:text-[#34D399]",
        negative:
          "border-[#DC2626]/25 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#F87171]",
        outline: "border-border text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
