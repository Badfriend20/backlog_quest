import type { Activity, QuestData, QueueItem } from "../../../shared/kernel/quest";
import { Button, Icon } from "../../../shared/ui";
import { useVocabulary } from "../../../shared/vocabulary";
import styled from "styled-components";

const DeviceButton = styled(Button)`
  align-self: start;
  max-width: 100%;
  min-height: 44px;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
  gap: 6px;
`;

export function QueueDeviceButton({
  data,
  game,
  item,
  suggested,
  onEdit,
}: {
  data: QuestData;
  game: Activity;
  item: QueueItem;
  suggested?: string;
  onEdit: () => void;
}) {
  const terms = useVocabulary();
  const device = data.platforms.find(device => device.id === item.preferredDeviceId);
  const automaticLabel = suggested ? `Automático · ${suggested}` : "Automático";
  const assignedLabel = device?.active
    ? device.name
    : `${device?.name ?? "Dispositivo"} (no disponible)`;
  const label = item.deviceFixed ? assignedLabel : automaticLabel;
  return (
    <DeviceButton
      size="compact"
      aria-label={`Administrar ${terms.resource} de ${game.title}`}
      title={item.deviceFixed ? "Asignación fija" : "Rotación automática"}
      onClick={onEdit}
    >
      <Icon name="platforms" size={16} /> {item.deviceFixed ? "Asignado · " : ""}
      {label}
      <Icon name="down" size={14} />
    </DeviceButton>
  );
}
