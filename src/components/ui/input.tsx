import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-sm text-black transition-[color,box-shadow,border-color] outline-none selection:bg-[#155dfc] selection:text-white file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[#aaabb9] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:border-[#155dfc] focus-visible:ring-[3px] focus-visible:ring-[#155dfc]/15",
        "aria-invalid:border-[#e7000b] aria-invalid:ring-[#e7000b]/15",
        className
      )}
      {...props}
    />
  )
}

export { Input }
