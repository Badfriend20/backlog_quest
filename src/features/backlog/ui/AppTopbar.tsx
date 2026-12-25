import styled from "styled-components";
import type { ReactNode } from "react";
import type { AppView } from "../../../shared/kernel/quest";
import { Button, Eyebrow, Icon } from "../../../shared/ui";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { navigationItems } from "./NavigationItems";

const Topbar = styled.header`
  min-height: 82px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 12px;

  .workspace-shortcut {
    justify-content: flex-start;
    max-width: 100%;
    min-height: 32px;
    padding: 2px 0;
    font-size: 0.78rem;
    text-align: left;
    overflow-wrap: anywhere;
  }

  > div:first-child {
    min-width: 0;
  }

  .topbar-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
  }
  .topbar-actions > button {
    font-size: 0.86rem;
    min-height: 44px;
  }

  .topbar-actions > fieldset {
    display: grid;
    grid-template-columns: repeat(2, minmax(44px, 1fr));
    gap: 2px;
    padding: 0;
    border: 0;
  }
  .topbar-actions > fieldset > button {
    padding-inline: 0;
    display: grid;
    place-items: center;
  }

  .queue-mode-action {
    white-space: nowrap;
  }
  .queue-mode-action svg {
    flex-shrink: 0;
  }
  .queue-mode-action svg:first-child {
    color: var(--cyan);
  }
  .queue-mode-action svg:last-child {
    transition: transform var(--duration-fast) ease;
  }
  .queue-mode-action[aria-expanded="true"] svg:last-child {
    transform: rotate(180deg);
  }

  @media (max-width: 760px) {
    min-height: 0;
    flex-wrap: wrap;
    padding-block: 10px;
    h1 {
      font-size: 1.35rem;
    }
    > div:first-child p {
      margin-bottom: 3px;
    }
    .topbar-actions {
      display: grid;
      width: 100%;
      grid-template-columns: 44px minmax(0, max-content) minmax(0, max-content);
      align-items: stretch;
      gap: 6px;
    }
    .topbar-actions > button {
      min-width: 0;
      padding-inline: 12px;
      gap: 4px;
      font-size: 0.8rem;
      line-height: 1.2;
    }
    .topbar-actions > button:first-child {
      padding-inline: 5px;
    }
    .topbar-actions > button:nth-child(2) svg {
      display: none;
    }
    &[data-extra-action="true"] .topbar-actions {
      grid-template-columns: 44px minmax(0, 0.85fr) minmax(0, 0.8fr) minmax(0, 1.35fr);
    }
    &[data-extra-action="true"] .topbar-actions > button {
      padding-inline: 5px;
    }
  }
  @media (max-width: 383px) {
    &[data-extra-action="true"] .topbar-actions {
      grid-template-columns: 44px minmax(0, 1fr) minmax(0, 1fr);
    }
    &[data-extra-action="true"] .topbar-actions > :last-child {
      grid-column: 1 / -1;
    }
  }
`;

const compactActionViews: AppView[] = ["dashboard", "queue", "library", "schedule", "settings"];

export function AppTopbar({
  view,
  workspaceName,
  onManageWorkspaces,
  onSearch,
  onQuick,
  extraAction,
  onCreateGame,
}: {
  view: AppView;
  workspaceName?: string;
  onManageWorkspaces?(): void;
  onSearch(): void;
  onQuick(): void;
  extraAction?: ReactNode;
  onCreateGame(): void;
}) {
  const terms = useVocabulary();
  return (
    <Topbar className="topbar" data-view={view} data-extra-action={Boolean(extraAction)}>
      <div>
        {workspaceName && onManageWorkspaces ? (
          <Button
            variant="text"
            className="workspace-shortcut"
            onClick={onManageWorkspaces}
            aria-label={`Administrar espacios · ${workspaceName}`}
          >
            ESPACIO · {workspaceName} <Icon name="down" size={14} />
          </Button>
        ) : (
          <Eyebrow>{workspaceName ? `ESPACIO · ${workspaceName}` : "PROGRESO LOCAL"}</Eyebrow>
        )}
        <h1>{navigationItems(terms).find(item => item.id === view)?.label}</h1>
      </div>
      <div className="topbar-actions">
        <Button aria-label="Buscar globalmente" title="Buscar globalmente" onClick={onSearch}>
          <Icon name="search" size={20} />
        </Button>
        <Button aria-label="Acciones rápidas" onClick={onQuick}>
          <Icon name="settings" size={18} />
          <span>{compactActionViews.includes(view) ? "Acciones" : "Acciones rápidas"}</span>
        </Button>
        <Button variant={view === "settings" ? "ghost" : "primary"} onClick={onCreateGame}>
          + {capitalizeTerm(terms.activity)}
        </Button>
        {extraAction}
      </div>
    </Topbar>
  );
}
