import type { AppView } from "../../../shared/kernel/quest";
import { Icon } from "../../../shared/ui";
export function NavigationIcon({ view }: { view: AppView }) {
  return <Icon name={view} size={22} />;
}
