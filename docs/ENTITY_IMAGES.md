# Imágenes de entidades

Los juegos, recursos físicos y canales guardan una portada opcional en `cover`.
En respaldos v2 los dispositivos están en `platforms` y las plataformas de compra
en `catalogs.platforms`. Se conserva el esquema y no se duplican imágenes en
misiones, cola o calendario. Las relaciones se resuelven por ID.

- Misiones: portada principal de 96 × 56 y miniatura del recurso de 32 × 24.
- Inicio, lista manual, rotación y plan diario: miniatura de 56 × 36 junto al título.
- Recursos y canales: miniatura contenida, sin recortar logotipos o hardware.
- Calendario mensual: conserva el contador para evitar saturación en siete columnas.
- Las imágenes son decorativas; los nombres permanecen disponibles y legibles.
- El espacio se reserva antes de la carga; se usa un icono durante carga o fallo,
  decodificación asíncrona y carga diferida salvo misiones visibles de Inicio.
- Las URLs HTTPS externas pueden caducar; no se descargan ni se requieren claves.
- Las imágenes son opcionales y pueden editarse desde los catálogos.
