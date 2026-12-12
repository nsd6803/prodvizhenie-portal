import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-xl border border-[#e5e7eb] bg-white px-3.5 py-2.5 text-sm text-black transition-[color,box-shadow,border-color] outline-none placeholder:text-[#aaabb9] focus-visible:border-[#155dfc] focus-visible:ring-[3px] focus-visible:ring-[#155dfc]/15 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[#e7000b] aria-invalid:ring-[#e7000b]/15",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
