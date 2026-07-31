import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "ghost";
  size?: "default" | "icon";
};

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "focus-visible:ring-completion-ring inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50",
        variant === "default" &&
          "bg-foreground text-background hover:opacity-90",
        variant === "ghost" &&
          "text-secondary hover:bg-elevated hover:text-foreground",
        size === "default" && "h-10 px-4 py-2",
        size === "icon" && "size-10",
        className,
      )}
      {...props}
    />
  );
}
