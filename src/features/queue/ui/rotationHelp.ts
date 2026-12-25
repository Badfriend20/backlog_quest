import type { RotationWeights } from "../../../shared/kernel/quest";

export const ROTATION_HELP: Record<keyof RotationWeights, string> = {
  priority:
    "Usa la prioridad definida en la actividad: S suma 40 puntos, Alta 24, Media 12 y Baja 0. Con peso 2, una prioridad Alta suma 48. Aumentarlo favorece las actividades importantes.",
  manualOrder:
    "Favorece los primeros lugares del orden manual: el puesto 1 suma 24 puntos, el 2 suma 22 y así hasta llegar a 0 en el puesto 13. Una posición fijada suma otros 32 puntos. Aumentarlo acerca la recomendación a tu orden manual sin moverlo.",
  rotationDebt:
    "Favorece recursos menos utilizados según inicios, cierres y cambios de contexto registrados en recorridos. Suma hasta 24 puntos por días desde el último uso (30 días) y hasta 20 por días y recursos distintos utilizados después (4 por cada combinación). Un recurso sin historial recibe 22 más el uso de otros recursos, hasta 42. Las planificaciones sin iniciar no cuentan. Aumentarlo favorece recuperar recursos olvidados.",
  devicePriority:
    "Usa la prioridad configurada en el recurso candidato: S suma 8 puntos, Alta 6, Media 3 y Baja 0. Es independiente de la prioridad de la actividad. Con peso 2, un recurso de prioridad Alta aporta 12.",
  activeDevicePenalty:
    "Si el recurso candidato ya tiene al menos una misión activa, resta 14 puntos una sola vez. Con peso 2 resta 28; con 0 no penaliza. Un valor alto favorece recursos que están libres.",
  diversityAdjustment:
    "Resta 18 puntos por cada recomendación previa del mismo recurso en toda la lista y otros 18 al intentar recomendarlo tres veces seguidas, siempre que quede una alternativa. Con peso 2 duplica esas restas; con 0 no penaliza. Favorece repartir las sugerencias sin imponer cuotas.",
};
