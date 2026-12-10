import { useState } from "react";
import { validCover } from "../../../shared/kernel/activityTools";

export function ActivityCover({ src, className }: { src: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !validCover(src)) return null;
  return (
    <img
      src={src}
      alt=""
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
