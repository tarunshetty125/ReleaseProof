import { useContext } from "react";

import { ThemeContext, type ThemeContextValue } from "@/context/theme-context.js";

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === null) {
    return {
      theme: "light",
      setTheme: () => undefined,
      toggleTheme: () => undefined,
    };
  }
  return context;
}
