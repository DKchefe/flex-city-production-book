
import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/recrutamento")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Recrutamento | Berlin — Flex City" },
      {
        name: "description",
        content: "Cadastro de novos integrantes da organização Berlin.",
      },
    ],
  }),
  component: RecrutamentoPage,
});

function RecrutamentoPage() {
  const [nickname, setNickname] = useState("");
  const [gameId, setGameId] = useState("");
  const [previousMember, setPreviousMember] = useState("");

  const [etapa, setEtapa] = useState<
    "formulario" | "confirmacao" | "sucesso"
  >("formulario");

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [protocolo, setProtocolo] = useState("");

  const [consultaNickname, setConsultaNickname] = useState("");
  const [consultaGameId, setConsultaGameId] = useState("");
  const [consultaProtocolo, setConsultaProtocolo] = useState("");
  const [consultaStatus, setConsultaStatus] = useState("");
  const [consultando, setConsultando] = useState(false);

  function revisar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (!nickname.trim() || !gameId.trim() || !previousMember) {
      setErro("Preencha todas as informações para continuar.");
      return;
    }

    setEtapa("confirmacao");
  }

  async function consultarAprovacao() {
    if (
      !consultaNickname.trim() ||
      !consultaGameId.trim() ||
      !consultaProtocolo.trim()
    ) {
      setConsultaStatus(
        "Preencha seu nickname, ID do jogo e protocolo secreto."
      );
      return;
    }

    setConsultando(true);
    setConsultaStatus("");

    try {
      const { data, error } = await (
        supabase as unknown as {
          rpc: (
            name: string,
            args: Record<string, string>
          ) => Promise<{
            data: string | null;
            error: { message: string } | null;
          }>;
        }
      ).rpc("check_recruitment_protocol", {
        p_nickname: consultaNickname.trim(),
        p_game_id: consultaGameId.trim(),
        p_protocol: consultaProtocolo.trim(),
      });

      if (error) {
        setConsultaStatus(
          "Não foi possível consultar sua inscrição. Tente novamente."
        );
      } else {
        setConsultaStatus(data || "Não encontrado");
      }
    } catch {
      setConsultaStatus("Erro de conexão. Tente novamente.");
    } finally {
      setConsultando(false);
    }
  }

  async function enviarCadastro() {
    setEnviando(true);
    setErro("");

    try {
      const { data, error } = await (
        supabase as unknown as {
          rpc: (
            name: string,
            args: Record<string, string | boolean>
          ) => Promise<{
            data: {
              application_id: string;
              protocol: string;
            } | null;
            error: { message: string } | null;
          }>;
        }
      ).rpc("submit_recruitment_with_protocol", {
        p_nickname: nickname.trim(),
        p_game_id: gameId.trim(),
        p_previous_member: previousMember === "sim",
      });

      if (error || !data?.protocol) {
        setErro(
          "Não foi possível enviar seu cadastro. Confira sua conexão e tente novamente."
        );
        return;
      }

      setProtocolo(data.protocol);
      setEtapa("sucesso");
    } catch {
      setErro("Erro de conexão. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  async function copiarProtocolo() {
    try {
      await navigator.clipboard.writeText(protocolo);
      setErro("");
    } catch {
      setErro("Não foi possível copiar. Anote seu protocolo manualmente.");
    }
  }

  return (
    <main className="min-h-screen bg-[#090b10] px-4 py-10 text-white">
      <div className="mx-auto max-w-2xl">
        <header className="mb-10 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.35em] text-amber-500">
            Flex City • Organização
          </p>

          <h1 className="text-5xl font-bold tracking-tight">
            BERLIN
          </h1>

          <p className="mt-3 text-sm text-zinc-400">
            Processo de recrutamento e integração
          </p>
        </header>

        <section className="rounded-xl border border-white/10 bg-[#11151d] p-6 shadow-2xl sm:p-9">
          {etapa === "formulario" && (
            <>
              <div className="mb-8 rounded-xl border border-amber-500/20 bg-[#090b10] p-5">
                <h2 className="text-xl font-bold text-amber-400">
                  Já realizou seu recrutamento?
                </h2>

                <p className="mt-2 text-sm text-zinc-400">
                  Consulte sua inscrição utilizando seu nickname,
                  ID do Flex City e protocolo secreto recebido
                  ao concluir o cadastro.
                </p>

                <div className="mt-5 space-y-4">
                  <input
                    value={consultaNickname}
                    onChange={(e) => setConsultaNickname(e.target.value)}
                    placeholder="Seu nickname no jogo"
                    maxLength={80}
                    className="w-full rounded-lg border border-white/10 bg-[#11151d] px-4 py-3 text-white outline-none focus:border-amber-500"
                  />

                  <input
                    value={consultaGameId}
                    onChange={(e) => setConsultaGameId(e.target.value)}
                    placeholder="Seu ID do jogo"
                    maxLength={50}
                    className="w-full rounded-lg border border-white/10 bg-[#11151d] px-4 py-3 text-white outline-none focus:border-amber-500"
                  />

                  <input
                    value={consultaProtocolo}
                    onChange={(e) => setConsultaProtocolo(e.target.value)}
                    placeholder="Seu protocolo secreto"
                    maxLength={32}
                    className="w-full rounded-lg border border-white/10 bg-[#11151d] px-4 py-3 text-white outline-none focus:border-amber-500"
                  />

                  <button
                    type="button"
                    onClick={consultarAprovacao}
                    disabled={consultando}
                    className="w-full rounded-lg border border-amber-500 px-5 py-3 font-bold text-amber-400 transition hover:bg-amber-500/10 disabled:opacity-50"
                  >
                    {consultando
                      ? "Consultando..."
                      : "Consultar minha inscrição"}
                  </button>

                  {consultaStatus && (
                    <div className="rounded-lg border border-white/10 bg-[#11151d] p-4">
                      {consultaStatus === "Aprovado" ? (
                        <>
                          <p className="font-bold text-green-400">
                            Inscrição aprovada!
                          </p>

                          <p className="mt-2 text-sm text-zinc-300">
                            Sua entrada na Berlin foi aprovada.
                            Você já pode prosseguir para a criação
                            da sua conta.
                          </p>

                          <a
                            href="/auth"
                            className="mt-4 block rounded-lg bg-amber-500 px-4 py-3 text-center font-bold text-black hover:bg-amber-400"
                          >
                            Criar minha conta Berlin
                          </a>
                        </>
                      ) : consultaStatus === "Pendente" ? (
                        <p className="text-amber-400">
                          Sua inscrição ainda está em análise.
                          Aguarde a equipe de recrutamento.
                        </p>
                      ) : consultaStatus === "Recusado" ? (
                        <p className="text-red-400">
                          Sua inscrição não foi aprovada pela equipe Berlin.
                        </p>
                      ) : (
                        <p className="text-zinc-300">
                          {consultaStatus === "Protocolo necessário"
                            ? "Informe seu protocolo secreto para consultar a inscrição."
                            : consultaStatus}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <h2 className="text-2xl font-bold">
                Seja bem-vindo à Berlin
              </h2>

              <p className="mt-3 leading-relaxed text-zinc-400">
                Este é o primeiro passo para quem deseja conhecer
                e participar da nossa organização. Preencha seus
                dados com atenção.
              </p>

              <div className="my-7 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                <h3 className="font-semibold text-amber-400">
                  Antes de começar
                </h3>

                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-300">
                  <li>
                    Respeite a hierarquia e as orientações da organização.
                  </li>
                  <li>
                    Mantenha uma boa comunicação com os integrantes.
                  </li>
                  <li>
                    Conheça as regras e responsabilidades do grupo.
                  </li>
                  <li>
                    Participe das atividades e cumpra os compromissos assumidos.
                  </li>
                  <li>
                    Em caso de dúvidas, procure um recrutador ou responsável.
                  </li>
                </ul>
              </div>

              <form onSubmit={revisar} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Nickname no Flex City
                  </label>

                  <input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={80}
                    placeholder="Digite seu nickname exatamente como aparece no jogo"
                    className="w-full rounded-lg border border-white/10 bg-[#090b10] px-4 py-3 text-white outline-none focus:border-amber-500"
                    required
                  />

                  <p className="mt-1 text-xs text-zinc-500">
                    Confira letras, números, espaços e caracteres especiais.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    ID do jogo
                  </label>

                  <input
                    value={gameId}
                    onChange={(e) => setGameId(e.target.value)}
                    maxLength={50}
                    placeholder="Digite seu ID"
                    className="w-full rounded-lg border border-white/10 bg-[#090b10] px-4 py-3 text-white outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <p className="mb-3 text-sm font-medium">
                    Você já participou da Berlin anteriormente?
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviousMember("sim")}
                      className={`rounded-lg border px-4 py-3 ${
                        previousMember === "sim"
                          ? "border-amber-500 bg-amber-500/10 text-amber-400"
                          : "border-white/10 bg-[#090b10] text-zinc-300"
                      }`}
                    >
                      Sim
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviousMember("nao")}
                      className={`rounded-lg border px-4 py-3 ${
                        previousMember === "nao"
                          ? "border-amber-500 bg-amber-500/10 text-amber-400"
                          : "border-white/10 bg-[#090b10] text-zinc-300"
                      }`}
                    >
                      Não
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-3 text-sm text-zinc-400">
                  <input
                    type="checkbox"
                    required
                    className="mt-1 accent-amber-500"
                  />

                  <span>
                    Confirmo que as informações fornecidas são verdadeiras
                    e que entendo que o cadastro não garante aprovação automática.
                  </span>
                </label>

                {erro && (
                  <p className="text-sm text-red-400">{erro}</p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-amber-500 px-5 py-3 font-bold text-black transition hover:bg-amber-400"
                >
                  Revisar cadastro
                </button>
              </form>
            </>
          )}

          {etapa === "confirmacao" && (
            <>
              <h2 className="text-2xl font-bold">
                Confirme seus dados
              </h2>

              <p className="mt-2 text-sm text-zinc-400">
                Confira as informações antes de enviar sua inscrição.
              </p>

              <div className="my-6 space-y-4 rounded-lg bg-[#090b10] p-5">
                <div>
                  <p className="text-xs uppercase text-zinc-500">
                    Nickname
                  </p>
                  <p className="mt-1 font-semibold">{nickname}</p>
                </div>

                <div>
                  <p className="text-xs uppercase text-zinc-500">
                    ID do jogo
                  </p>
                  <p className="mt-1 font-semibold">{gameId}</p>
                </div>

                <div>
                  <p className="text-xs uppercase text-zinc-500">
                    Participou anteriormente?
                  </p>
                  <p className="mt-1 font-semibold">
                    {previousMember === "sim" ? "Sim" : "Não"}
                  </p>
                </div>
              </div>

              {erro && (
                <p className="mb-4 text-sm text-red-400">{erro}</p>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setEtapa("formulario")}
                  disabled={enviando}
                  className="flex-1 rounded-lg border border-white/15 px-5 py-3 text-zinc-300"
                >
                  Voltar e corrigir
                </button>

                <button
                  type="button"
                  onClick={enviarCadastro}
                  disabled={enviando}
                  className="flex-1 rounded-lg bg-amber-500 px-5 py-3 font-bold text-black disabled:opacity-50"
                >
                  {enviando ? "Enviando..." : "Confirmar inscrição"}
                </button>
              </div>
            </>
          )}

          {etapa === "sucesso" && (
            <div className="text-center">
              <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-amber-500/10 text-3xl text-amber-400">
                ✓
              </div>

              <h2 className="text-2xl font-bold">
                Cadastro recebido!
              </h2>

              <p className="mt-3 leading-relaxed text-zinc-400">
                Sua inscrição foi enviada para análise da equipe de
                recrutamento da Berlin. Guarde seu protocolo secreto:
                você precisará dele para consultar sua aprovação.
              </p>

              <div className="mt-6 rounded-xl border border-amber-500/30 bg-[#090b10] p-6">
                <p className="text-sm font-semibold uppercase tracking-widest text-amber-400">
                  Seu protocolo secreto
                </p>

                <p className="mt-4 break-all rounded-lg border border-white/10 bg-[#11151d] px-4 py-4 font-mono text-xl font-bold tracking-widest text-white">
                  {protocolo}
                </p>

                <button
                  type="button"
                  onClick={copiarProtocolo}
                  className="mt-4 w-full rounded-lg bg-amber-500 px-5 py-3 font-bold text-black transition hover:bg-amber-400"
                >
                  Copiar meu protocolo
                </button>

                <p className="mt-3 text-xs leading-relaxed text-zinc-500">
                  Atenção: este protocolo será exibido somente agora.
                  Salve-o em um local seguro e não compartilhe com outras pessoas.
                </p>

                {erro && (
                  <p className="mt-3 text-sm text-red-400">{erro}</p>
                )}
              </div>

              <div className="mt-8 rounded-xl border border-amber-500/20 bg-[#090b10] p-6">
                <p className="text-sm font-semibold uppercase tracking-widest text-amber-400">
                  Apresentação Berlin
                </p>

                <div className="mt-4 aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-black">
                  <iframe
                    className="h-full w-full"
                    src="https://www.youtube.com/embed/IVro0R8Sr3c"
                    title="Apresentação da Organização Berlin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        <footer className="mt-8 text-center text-xs text-zinc-600">
          BERLIN • FLEX CITY
        </footer>
      </div>
    </main>
  );
}
