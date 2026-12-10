import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { cn } from "@/lib/utils";

/** Blocky slider: sunken slot track with a bevelled block thumb. */
const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn("relative flex w-full touch-none select-none items-center py-1", className)}
    {...props}
  >
    <SliderPrimitive.Track className="slot relative h-3 w-full grow overflow-hidden">
      <SliderPrimitive.Range className="absolute h-full bg-grass" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb className="bevel block h-6 w-3.5 cursor-grab bg-stone transition-colors hover:bg-diamond focus-visible:bg-diamond focus-visible:outline-none active:cursor-grabbing disabled:pointer-events-none disabled:opacity-50" />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
