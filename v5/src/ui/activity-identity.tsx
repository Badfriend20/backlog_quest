import { useState, type ReactNode } from "react";
import { coverSource } from "./cover-field";

type CoverState = "loading" | "loaded" | "error";

function CoverFrame({ source }: { source?: string }) {
  const [state, setState] = useState<CoverState>("loading");
  return (
    <div className="activity-cover" data-state={source ? state : "missing"} aria-hidden="true">
      {state !== "loaded" && <span>▦</span>}
      {source && state !== "error" && (
        <img
          src={source}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setState("loaded")}
          onError={() => setState("error")}
        />
      )}
    </div>
  );
}

/** Decorative cover: the adjacent title supplies the accessible name. */
export function ActivityCover({ cover }: { cover?: string }) {
  const source = coverSource(cover);
  // Changing the image resets a failed or loaded preview without affecting its layout.
  return <CoverFrame key={source ?? ""} source={source} />;
}

/** Game/activity identity with an optional caller-owned accessory; no business actions. */
export function ActivityIdentity({
  title,
  cover,
  subtitle,
  accessory,
}: {
  title: string;
  cover?: string;
  subtitle?: string;
  accessory?: ReactNode;
}) {
  return (
    <div className={`activity-identity${accessory ? " activity-identity--with-accessory" : ""}`}>
      <ActivityCover cover={cover} />
      <div className="activity-identity-copy">
        <strong>{title}</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
      {accessory && <div className="activity-identity-accessory">{accessory}</div>}
    </div>
  );
}
