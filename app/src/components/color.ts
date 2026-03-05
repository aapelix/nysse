import { useEffect, useState } from "preact/hooks";

export function useColorScheme() {
  const [scheme, setScheme] = useState<"dark" | "light">(
    window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light",
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const listener = (e: MediaQueryListEvent) =>
      setScheme(e.matches ? "dark" : "light");
    media.addEventListener("change", listener);

    return () => media.removeEventListener("change", listener);
  }, []);

  return scheme;
}
