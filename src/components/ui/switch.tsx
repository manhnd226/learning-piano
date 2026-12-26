"use client";

import type * as React from "react";
import { cn } from "@/lib/utils";
import { Switch as SwitchPrimitive } from "radix-ui";

function Switch({
	className,
	size = "default",
	...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
	size?: "sm" | "default";
}) {
	return (
		<SwitchPrimitive.Root
			data-slot="switch"
			data-size={size}
			className={cn(
				"group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-1 before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 disabled:opacity-50 data-[size=default]:w-11 data-[size=sm]:w-10 data-[state=checked]:bg-primary data-[state=unchecked]:bg-border",
				className,
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				className={cn(
					"pointer-events-none block rounded-full bg-foreground transition-transform group-data-[size=default]/switch:size-5 group-data-[size=sm]/switch:size-4 data-[state=checked]:translate-x-4 data-[state=checked]:bg-background",
				)}
			/>
		</SwitchPrimitive.Root>
	);
}

export { Switch };
