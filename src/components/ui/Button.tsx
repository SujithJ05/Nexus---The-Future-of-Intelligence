import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium",
    "transition-[transform,box-shadow,background-color,border-color] duration-300 ease-cinematic",
    "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-brand-gradient text-white shadow-glow-blue hover:shadow-glow-violet hover:-translate-y-0.5",
        light:
          "bg-foreground text-night shadow-[0_0_0_1px_rgb(255_255_255/0.25),0_12px_40px_-12px_rgb(139_92_246/0.55)] hover:bg-white hover:-translate-y-0.5",
        glass: "glass text-foreground hover:border-line-strong hover:-translate-y-0.5",
        ghost: "text-muted hover:text-foreground",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-6 text-sm",
        lg: "h-14 px-8 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

type ButtonAsButton = ComponentProps<"button"> & ButtonVariantProps & { href?: undefined };
type ButtonAsLink = Omit<ComponentProps<typeof Link>, "href"> &
  ButtonVariantProps & { href: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

/** Renders a `<button>`, or a Next.js `<Link>` when `href` is provided. */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, size, className, ...rest } = props;
    return (
      <Link className={cn(buttonVariants({ variant, size }), className)} {...rest} />
    );
  }

  const { variant, size, className, type = "button", ...rest } = props;
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...rest}
    />
  );
}
