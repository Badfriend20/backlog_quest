import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ActivityIdentity } from "./activity-identity";

type ActivityCardBaseProps = Omit<ComponentPropsWithoutRef<"article">, "title"> & {
  title: string;
  cover?: string;
  subtitle?: string;
  accessory?: ReactNode;
  contextAction?: ReactNode;
  utility?: ReactNode;
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
};

/** Shared visual shell. Every business action and optional control comes from its caller. */
export function ActivityCardBase({
  title,
  cover,
  subtitle,
  accessory,
  contextAction,
  utility,
  primaryAction,
  secondaryActions,
  children,
  className,
  ...articleProps
}: ActivityCardBaseProps) {
  return (
    <article
      {...articleProps}
      className={["activity-card-base", className].filter(Boolean).join(" ")}
    >
      <ActivityIdentity title={title} cover={cover} subtitle={subtitle} accessory={accessory} />
      {(contextAction || utility) && (
        <div className="activity-card-controls">
          {contextAction && <div className="activity-card-context">{contextAction}</div>}
          {utility && <div className="activity-card-utility">{utility}</div>}
        </div>
      )}
      {children && <div className="activity-card-body">{children}</div>}
      {(primaryAction || secondaryActions) && (
        <div className="activity-card-actions">
          {primaryAction && <div className="activity-card-primary">{primaryAction}</div>}
          {secondaryActions && <div className="activity-card-secondary">{secondaryActions}</div>}
        </div>
      )}
    </article>
  );
}
