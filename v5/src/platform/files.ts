export function downloadJson(value: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2) + "\n"], { type: "application/json" })
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function readJsonFile(file: File) {
  if (file.size > 25 * 1024 * 1024)
    throw new Error("El archivo supera 25 MB. Divide el respaldo por espacios.");
  return file.text();
}

export async function readCoverFile(file: File): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) ||
    file.size > 1024 * 1024 ||
    file.size === 0
  )
    throw new Error("Elige una imagen PNG, JPEG, WebP o GIF de hasta 1 MiB.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(Error("No se pudo leer la imagen."));
    reader.onerror = () => reject(Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}
