"use client";

import { useEffect, useRef, useState } from "react";

export default function LoadingBar() {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const start = () => {
      if (timer.current) clearTimeout(timer.current);
      setState("loading");
      timer.current = setTimeout(() => setState("idle"), 10000);
    };
    const finish = () => {
      if (timer.current) clearTimeout(timer.current);
      setState("done");
      timer.current = setTimeout(() => setState("idle"), 400);
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;
      start();
    };
    document.addEventListener("click", onClick);
    window.addEventListener("pageshow", finish);
    window.addEventListener("pagehide", finish);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("pageshow", finish);
      window.removeEventListener("pagehide", finish);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return <div className={`top-progress ${state}`} role="progressbar" aria-label="Page loading"><span /></div>;
}
