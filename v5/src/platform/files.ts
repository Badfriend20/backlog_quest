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
