"use client";
import {
	createContext,
	type Dispatch,
	type ReactNode,
	type SetStateAction,
	useContext,
	useEffect,
	useState,
} from "react";
export type Screen = {
	from?: number;
	to?: number;
	bar?: number;
	step?: number;
	// The app is making sound or judging a take.
	busy?: boolean;
	held?: boolean;
};
const Value = createContext<Screen>({});
const Change = createContext<Dispatch<SetStateAction<Screen>>>(() => {});
export function ScreenProvider({ children }: { children: ReactNode }) {
	const [screen, change] = useState<Screen>({});
	return (
		<Change.Provider value={change}>
			<Value.Provider value={screen}>{children}</Value.Provider>
		</Change.Provider>
	);
}
export const useScreen = () => useContext(Value);
export function useReportScreen(part: Screen) {
	const change = useContext(Change);
	const key = JSON.stringify(part);
	useEffect(() => {
		const fields: Screen = JSON.parse(key);
		change((old) => ({ ...old, ...fields }));
		return () =>
			change((old) => {
				const next = { ...old };
				for (const k of Object.keys(fields)) delete next[k as keyof Screen];
				return next;
			});
	}, [key, change]);
}
