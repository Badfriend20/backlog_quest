import { Fragment, useId, useState } from "react";
import type { RotationWeights } from "../../../shared/kernel/quest";
import {
  normalizeRotationWeights,
  ROTATION_FACTORS,
  ROTATION_LABELS,
} from "../../../shared/kernel/rotationPreferences";
import { Button, Disclosure, Icon, IconButton } from "../../../shared/ui";
import { ROTATION_HELP } from "./rotationHelp";
import { WeightGrid } from "./RotationSimulatorStyles";

export function RotationWeightEditor({
  weights,
  savedWeights,
  onChange,
  onReset,
}: {
  weights: RotationWeights;
  savedWeights: RotationWeights;
  onChange(weights: RotationWeights): void;
  onReset(): void;
}) {
  const id = useId();
  const [help, setHelp] = useState<keyof RotationWeights | null>(null);
  const changed = ROTATION_FACTORS.filter(key => weights[key] !== savedWeights[key]).length;
  return (
    <section aria-label="Pesos de rotación">
      <Disclosure
        label="Pesos de rotación"
        description="6 multiplicadores · Ajustar influencia"
        value={changed ? `${changed}/6` : undefined}
        icon="settings"
      >
        <div className="sim-heading">
          <Button variant="text" size="compact" onClick={onReset}>
            <Icon name="repeat" size={16} /> Restablecer pesos
          </Button>
        </div>
        <p className="sim-hint">0 desactiva el factor · 1 normal · 3 máxima influencia.</p>
        <WeightGrid>
          {ROTATION_FACTORS.map((key, index) => (
            <Fragment key={key}>
              <div className="weight-field">
                <div className="weight-label">
                  <label htmlFor={id + key}>{ROTATION_LABELS[key]}</label>
                  <IconButton
                    aria-label={"Ayuda: " + ROTATION_LABELS[key]}
                    aria-expanded={help === key}
                    aria-controls={id + key + "-help"}
                    onClick={() => setHelp(help === key ? null : key)}
                  >
                    <Icon name="info" size={17} />
                  </IconButton>
                </div>
                <input
                  id={id + key}
                  type="number"
                  min="0"
                  max="3"
                  step="0.1"
                  inputMode="decimal"
                  value={weights[key]}
                  onChange={e =>
                    onChange(
                      normalizeRotationWeights({ ...weights, [key]: Number(e.target.value) })
                    )
                  }
                />
              </div>
              {index % 2 === 1 &&
                ROTATION_FACTORS.slice(index - 1, index + 1).map(factor => (
                  <div
                    key={factor}
                    id={id + factor + "-help"}
                    className="weight-help"
                    hidden={help !== factor}
                  >
                    <strong>{ROTATION_LABELS[factor]}</strong>
                    <p>{ROTATION_HELP[factor]}</p>
                  </div>
                ))}
            </Fragment>
          ))}
        </WeightGrid>
      </Disclosure>
    </section>
  );
}
