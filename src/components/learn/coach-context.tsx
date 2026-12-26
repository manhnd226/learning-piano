"use client";
import { createContext } from "react";
export const CoachContext = createContext({
	partition: "",
	disabled: "Live chưa được cấu hình.",
});
