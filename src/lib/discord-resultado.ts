/** Converte a mensagem de claim_berlin_fm_link_code no resultado usado pela tela. */
export function interpretarVinculo(mensagem: string): { ok: boolean; texto: string } {
  return {
    ok: mensagem.startsWith("SUCESSO:"),
    texto: mensagem.replace(/^(SUCESSO|ERRO):\s*/, ""),
  };
}
