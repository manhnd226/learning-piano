import {
	Select,
	SelectValue,
	SelectTrigger,
	SelectContent,
	SelectItem,
} from "./select";
import { useTr } from "@/components/locale";
export function Choice<K extends string>({
	title,
	numericOrder = false,
	options,
	value,
	choose,
}: {
	title: string;
	numericOrder?: boolean;
	options: Record<K, string>;
	value: K;
	choose: (v: K) => void;
}) {
	const tr = useTr();
	const entries = Object.entries<string>(options);
	// Object.keys puts integer keys before zero-padded IDs such as "01".
	if (numericOrder)
		entries.sort(([a], [b]) => (Number(a) || 0) - (Number(b) || 0));
	return (
		<Select value={value} onValueChange={(v) => choose(v as K)}>
			<SelectTrigger size="sm" aria-label={title}>
				<SelectValue />
			</SelectTrigger>
			<SelectContent position="popper" sideOffset={5}>
				{entries.map(([k, v]) => (
					<SelectItem key={k} value={k}>
						{tr(v)}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
