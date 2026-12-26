# Roadmap

- [x] Tela do Livro de Produção (tabela, ranking semanal, resumo)
- [x] Salvar integrantes e produção semanal no Lovable Cloud
- [x] Login de vários gerentes (primeira conta é administradora e libera as demais)
- [ ] Incorporar as regras do PDF do gerente (aguardando o usuário reenviar o arquivo)

## Expansão Berlin — Central de Gerenciamento

- [x] Analisar estrutura, dados existentes e regras de acesso atuais, sem alterar cadastros
- [x] Conectar fluxo de vínculo entre contas e integrantes (`SolicitarVinculo`, aprovação/recusa e revogação na aba Administração)
- [x] Aplicar identidade visual oficial da Berlin (preto, vermelho escuro, dourado e branco)
- [x] Ativar permissões reais no front-end sincronizadas com o banco (`current_book_access`, `save_book_member`, `set_book_status`)
- [x] Integrar o Caderno de Produção como aba oficial com filtros (nick, cargo, situação, semana, setor e responsável) e trilha de auditoria (`administrative_audit`)
- [x] Criar abas Início (painel individual real e equipe do gerente), Perfil (histórico semanal com gráfico) e Administração
- [ ] Aplicar no Lovable a expansão do schema do banco (metas configuráveis/atividades/pesos, comunicados, eventos/presença, fórum/comentários, chat privado, notificações, auto-promoção e histórico de jogadores/banimentos)
- [ ] Conectar as abas de metas configuráveis, Eventos, Fórum, Chat, Auto-Promoção e Consulta de Jogadores após a sincronização do banco do Lovable
- [ ] Preparar APIs/views finais de sincronização para o aplicativo mobile sobre o mesmo banco Supabase
- [ ] Verificar cálculos, permissões e fluxos completos dos módulos novos após criação das tabelas
