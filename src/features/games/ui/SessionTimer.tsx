import { useEffect, useState } from "react";
import { Button } from "../../../shared/ui";

type Timer = { started: number | null; elapsed: number };
export function SessionTimer({
  activityId,
  onUse,
}: {
  activityId: string;
  onUse(minutes: number): void;
}) {
  const workspace = sessionStorage.getItem("backlog-quest:active-workspace:v1") ?? "default";
  const key = `backlog-quest:session-timer:${workspace}:${activityId}`;
  const [timer, setTimer] = useState<Timer>(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (
        value &&
        Number.isFinite(value.elapsed) &&
        (value.started === null || Number.isFinite(value.started))
      )
        return value;
    } catch {
      /* optional session storage */
    }
    return { started: null, elapsed: 0 };
  });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (timer.started === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timer.started]);
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(timer));
    } catch {
      /* timer stays usable in memory */
    }
  }, [key, timer]);
  const seconds = Math.floor(
    Math.max(0, timer.elapsed + (timer.started === null ? 0 : now - timer.started)) / 1000
  );
  return (
    <div>
      <p>
        <strong aria-label="Tiempo transcurrido">
          {Math.floor(seconds / 3600)}:{String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:
          {String(seconds % 60).padStart(2, "0")}
        </strong>
      </p>
      <Button
        onClick={() => {
          const time = Date.now();
          setNow(time);
          setTimer(current =>
            current.started === null
              ? { ...current, started: time }
              : { started: null, elapsed: current.elapsed + Math.max(0, time - current.started) }
          );
        }}
      >
        {timer.started === null ? "Iniciar o continuar" : "Pausar"}
      </Button>{" "}
      <Button
        disabled={!seconds}
        onClick={() => {
          onUse(Math.max(1, Math.min(1440, Math.round(seconds / 60))));
          setTimer({ started: null, elapsed: 0 });
        }}
      >
        Usar tiempo en formulario
      </Button>{" "}
      <Button
        disabled={!seconds && timer.started === null}
        onClick={() => {
          if (window.confirm("¿Reiniciar el temporizador?"))
            setTimer({ started: null, elapsed: 0 });
        }}
      >
        Reiniciar
      </Button>
    </div>
  );
}
