import {
	Select,
	SelectValue,
	SelectTrigger,
	SelectContent,
	SelectItem,
} from "./select";
export function Choice<K extends string>({
	title,
	options,
	value,
	choose,
}: {
	title: string;
	options: Record<K, string>;
	value: K;
	choose: (v: K) => void;
}) {
	return (
		<Select value={value} onValueChange={(v) => choose(v as K)}>
			<SelectTrigger size="sm" aria-label={title}>
				<SelectValue />
			</SelectTrigger>
			<SelectContent position="popper" sideOffset={5}>
				{Object.entries<string>(options).map(([k, v]) => (
					<SelectItem key={k} value={k}>
						{v}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
