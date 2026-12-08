import type { Activity } from "../../../shared/kernel/quest";
import { CardSurface } from "../../../shared/ui";
import styled from "styled-components";
import { HistoryCharts } from "./HistoryCharts";

const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
  strong {
    display: block;
    font-size: 1.5rem;
  }
`;
export function HistoryStatistics({ games }: { games: Activity[] }) {
  const plays = games.flatMap(game => game.playthroughs);
  const sessions = games.flatMap(game => game.sessions ?? []);
  const devices = new Map<string, number>();
  for (const play of plays.filter(item => item.finishedAt))
    devices.set(play.device || "Sin recurso", (devices.get(play.device || "Sin recurso") ?? 0) + 1);
  const values = [
    { label: "Recorridos cerrados", value: plays.filter(item => item.finishedAt).length },
    {
      label: "Terminaciones",
      value: games.reduce((sum, game) => sum + game.progress.completions, 0),
    },
    { label: "Sesiones registradas", value: sessions.length },
    {
      label: "Horas registradas",
      value: Math.round(sessions.reduce((sum, item) => sum + item.minutes, 0) / 6) / 10,
    },
  ];
  return (
    <>
      <Stats>
        {values.map(item => (
          <CardSurface key={item.label}>
            <strong>{item.value}</strong>
            <small>{item.label}</small>
          </CardSurface>
        ))}
      </Stats>
      <HistoryCharts games={games} />
      <CardSurface>
        <h3>Recorridos cerrados por recurso</h3>
        {[...devices.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([device, count]) => (
            <p key={device}>
              {device} · {count}
            </p>
          ))}
      </CardSurface>
    </>
  );
}
