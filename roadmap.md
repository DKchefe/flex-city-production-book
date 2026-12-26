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
- [x] Criar motor real de cálculo de metas semanais (`src/lib/metas.ts`: Laranja com excedente, Gerente ponderado, Novato checklist obrigatório)
- [x] Criar todas as abas oficiais da Central Berlin (`Início`, `Caderno`, `Eventos`, `Fórum`, `Chat`, `Auto-Promoção`, `Consulta`, `Perfil` e `Administração`) conectadas ao mesmo banco Supabase (sem dados fictícios)
- [x] Consulta de Jogadores já pesquisa membros ativos reais (`members`) e mescla ex-membros/banidos quando `player_registry` existir
- [ ] Aplicar no Lovable a migration SQL das novas tabelas (`member_goals`, `announcements`, `notifications`, `events`, `event_rsvps`, `forum_*`, `conversations`, `messages`, `promotion_requests`, `player_registry`, `player_history_events`)
- [ ] Sincronizar `src/integrations/supabase/types.ts` após migration no Lovable e remover o wrapper temporário em `src/lib/berlin-modulos.ts`
- [ ] Testar fluxos completos de gravação/leitura ponta a ponta nas novas tabelas após migration no Lovable
