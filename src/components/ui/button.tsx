import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const variants = cva(
	"inline-flex items-center justify-center gap-3 min-h-11 px-5 rounded-md font-medium text-sm cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
	{
		variants: {
			variant: {
				default: "bg-primary text-background hover:bg-foreground",
				outline: "border border-border hover:bg-card text-foreground",
				ghost: "text-muted hover:text-primary",
			},
		},
		defaultVariants: { variant: "default" },
	},
);
export function Button({
	className,
	variant,
	type = "button",
	...props
}: ComponentProps<"button"> & VariantProps<typeof variants>) {
	return (
		<button
			type={type}
			data-slot="button"
			className={cn(variants({ variant }), className)}
			{...props}
		/>
	);
}
