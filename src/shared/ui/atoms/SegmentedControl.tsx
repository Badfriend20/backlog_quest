import styled from "styled-components";
import { Icon, type IconName } from "./Icon";
const Group = styled.fieldset`
  display: inline-flex;
  min-width: 0;
  margin: 0;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--panel-2);
  button {
    min-height: 44px;
    border: 0;
    padding: 7px 12px;
    border-radius: calc(var(--radius-control) - 4px);
    background: transparent;
    color: var(--muted);
    font-weight: 650;
    cursor: pointer;
    transition:
      background var(--duration-fast) ease,
      color var(--duration-fast) ease,
      transform 100ms ease;
    &:active {
      transform: scale(0.97);
    }
  }
  button[aria-pressed="true"] {
    background: var(--purple);
    color: var(--primary-text);
  }
`;
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: IconName }[];
  onChange(value: T): void;
}) {
  return (
    <Group aria-label={label}>
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          aria-label={option.icon ? option.label : undefined}
          title={option.icon ? option.label : undefined}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.icon ? <Icon name={option.icon} size={20} /> : option.label}
        </button>
      ))}
    </Group>
  );
}
