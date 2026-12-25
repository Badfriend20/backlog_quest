import { Button, Icon, useDismissiblePopover } from "../../../shared/ui";
import type { MissionActions } from "./MissionActions";

export function MissionActionMenu({
  missionId,
  gameId,
  actions,
  dashboard = false,
  planned = false,
}: {
  missionId: string;
  gameId: string;
  actions: MissionActions;
  dashboard?: boolean;
  planned?: boolean;
}) {
  const { open, rootRef, triggerRef, toggle, close } = useDismissiblePopover();
  const menuId = `mission-actions-${missionId}`;

  function run(action: (id: string) => void) {
    close();
    action(missionId);
  }

  return (
    <div className="action-menu" ref={rootRef}>
      <Button
        size="compact"
        ref={triggerRef}
        className="action-menu-trigger"
        aria-label="Más acciones"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={toggle}
      >
        <Icon name="more" size={18} />
        {dashboard && <span>Más</span>}
      </Button>
      {open && (
        <div id={menuId} role="menu">
          {!planned && (
            <button type="button" role="menuitem" onClick={() => run(actions.onPause)}>
              Pausar
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => run(actions.onSendEnd)}>
            Enviar al final
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              actions.onEditGame(gameId);
            }}
          >
            Editar actividad
          </button>
          <button
            type="button"
            role="menuitem"
            className="danger-text"
            onClick={() => run(actions.onAbandon)}
          >
            {planned ? "Cancelar planificación" : "Abandonar"}
          </button>
        </div>
      )}
    </div>
  );
}
