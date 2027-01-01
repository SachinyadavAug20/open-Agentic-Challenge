import { createContext, useContext } from "react";

export type CanvasLayoutDir = "LR" | "TB";

export const LayoutDirContext = createContext<CanvasLayoutDir>("LR");

export function useCanvasLayoutDir(): CanvasLayoutDir {
  return useContext(LayoutDirContext);
}
