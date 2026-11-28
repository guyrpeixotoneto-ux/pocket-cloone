// Reduz a foto no próprio aparelho antes de enviar: até 1280 px no lado maior,
// JPEG em qualidade 0,75 (fica em torno de 150 KB). Economiza dado móvel do time.
const LADO_MAXIMO = 1280;

export async function reduzirFoto(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(imagem.width * escala);
  canvas.height = Math.round(imagem.height * escala);
  canvas.getContext("2d")!.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  imagem.close();
  return await new Promise<Blob>((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Não deu para ler a foto."))), "image/jpeg", 0.75));
}

export async function enviarFoto(arquivo: File): Promise<{ id: number; url: string }> {
  const blob = await reduzirFoto(arquivo);
  const r = await fetch("/api/arquivos", { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob, credentials: "same-origin" });
  const corpo = await r.json().catch(() => null);
  if (!r.ok) throw new Error(corpo?.message ?? "Não deu para enviar a foto.");
  return corpo;
}
