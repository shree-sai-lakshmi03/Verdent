import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2.5 whitespace-nowrap text-sm font-medium cursor-pointer select-none transition-[filter,transform,background-color,border-color,color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 rounded-[var(--radius)]",
  {
    variants: {
      variant: {
        default:
          "bevel bg-moss/90 text-primary-foreground font-semibold hover:bg-moss hover:brightness-110 active:translate-y-0.5 active:bevel-pressed",
        destructive:
          "bevel bg-redstone text-destructive-foreground font-semibold hover:brightness-110 active:translate-y-0.5 active:bevel-pressed",
        outline: "border border-border bg-panel/60 backdrop-blur-sm text-foreground hover:bg-accent/70 hover:border-border/80",
        secondary:
          "bevel bg-secondary text-secondary-foreground hover:brightness-110 active:translate-y-0.5 active:bevel-pressed",
        ghost: "hover:bg-accent/60 hover:text-accent-foreground text-foreground/90",
        link: "text-lantern underline-offset-4 hover:underline",
        hero: "bevel bg-moss font-display text-sm font-semibold tracking-wider text-primary-foreground hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0.5 active:bevel-pressed shadow-[0_4px_16px_oklch(0.68_0.13_138/25%)]",
        stone:
          "bevel bg-stone-dark/90 text-parchment hover:bg-stone hover:brightness-110 active:translate-y-0.5 active:bevel-pressed",
        gold: "bevel bg-lantern font-display text-xs font-bold tracking-wider text-primary-foreground hover:brightness-110 active:translate-y-0.5 active:bevel-pressed shadow-[0_4px_16px_oklch(0.83_0.14_75/30%)]",
        lantern:
          "menu-btn menu-btn-primary",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-12 px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
