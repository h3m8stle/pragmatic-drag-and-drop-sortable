import { useEffect, useState } from "react";

export const FpsCounter = () => {
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    let count = 0;
    let since = performance.now();
    const update = (now: number) => {
      count++;
      if (now - since >= 1000) {
        setFps(Math.round((count * 1000) / (now - since)));
        count = 0;
        since = now;
      }
      frame = requestAnimationFrame(update);
    };
    let frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <span className="fps">{fps ?? "–"} fps</span>;
};
