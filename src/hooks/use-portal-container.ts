import { useEffect, useState } from "react";

/**
 * In fullscreen the browser only paints what is inside the fullscreen element.
 * Menus normally attach to <body>, which would make them invisible there.
 */
export function usePortalContainer(): HTMLElement | undefined {
  const [el, setEl] = useState<HTMLElement | undefined>(undefined);
  useEffect(() => {
    const update = () => setEl((document.fullscreenElement as HTMLElement | null) ?? undefined);
    update();
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  return el;
}
