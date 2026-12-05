// kato ning docx
export function saveFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}


export function safeFileName(text) {
  return text.replace(/[\\/:*?"<>|]+/g, "").trim() || "attendance";
}
