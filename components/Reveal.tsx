// Claude Touch This: shows a block the first time it scrolls into view
"use client";

import { type ComponentProps, useCallback, useState } from "react";

type RevealProps = Omit<ComponentProps<"section">, "ref"> & { as?: "section" | "div" };

/** The hiding rule lives in globals.css, so without JavaScript the block stays visible. */
export function Reveal({ as: Tag = "section", className, ...props }: RevealProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  const observe = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setIsRevealed(true);
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const classes = ["reveal", isRevealed && "in", className].filter(Boolean).join(" ");

  return <Tag {...props} ref={observe} className={classes} />;
}
