/** Código de 8 caracteres para o /vincular e o hash que o banco compara. */
export async function gerarCodigoVinculo(): Promise<{ codigo: string; hash: string }> {
  // 32 símbolos (sem 0, O, 1 e I): o resto da divisão não favorece nenhum.
  const simbolos = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codigo = Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (byte) => simbolos[byte % simbolos.length],
  ).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codigo));
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { codigo, hash };
}
