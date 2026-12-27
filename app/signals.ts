import { createContext } from "react";
export type Live = { url: string; key: string; actor: string };
export const LiveContext = createContext<Live | null>(null);
