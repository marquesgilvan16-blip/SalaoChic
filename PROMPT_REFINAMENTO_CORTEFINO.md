# Prompt de Refinamento e Edição — CorteFino (`cortefino-two.vercel.app`)

Aplique todas as ações de edição, responsividade, filtros e refinamento abaixo no aplicativo **CorteFino**, **sem modificar a estrutura de pastas, os textos originais da barbearia ou as imagens atuais**.

---

## 1. Cabeçalho, Rodapé Mobile e Autenticação / Logout
- **Cabeçalho responsivo (mobile e desktop):**
  - Ajustar espaçamento (`gap-1.5 sm:gap-3`, `text-[11px] sm:text-xs`) para que **Menu**, **Logo**, **Tema (Claro/Escuro)**, **Admin** e o botão **Sair** (ícone `LogOut` + texto `"Sair"`) apareçam completos no celular sem cortar.
  - Manter o botão **Sair** sempre visível no cabeçalho.
- **Rodapé mobile (`md:hidden`):**
  - Usar `grid grid-cols-5 items-center justify-items-center` exibindo os 5 itens centralizados: **Início**, **Serviços**, **Agende Aqui**, **Pagamentos** e **Sair** (`text-[9px] leading-tight text-center`, sem `truncate`).
- **Menu Hambúrguer:**
  - Substituir o botão inferior de Drive por **"Sair do Aplicativo"** e remover botões duplicados de "Sair da Conta".
- **Função `handleLogout()` unificada:**
  - Ao clicar em **Sair** (cabeçalho, rodapé ou menu lateral), desconectar do Firebase Auth, limpar `user`, `driveToken`, `clientName`, `clientPhone`, serviços selecionados e barbeiro preferido, fechar o menu lateral e retornar para a aba `'inicio'`.

---

## 2. Administração — Card de Acesso ao Painel
- Exibir o card **Acesso ao Painel** com:
  - Abas **Cadastrar senha** e **Já cadastrei — entrar**.
  - Campos **E-mail**, **Senha** (com link **Esqueci minha senha** e botão **Mostrar/Ocultar**) e **Confirmar senha** (com botão **Mostrar/Ocultar**).
  - Botão final: **“Cadastrar senha e acessar o painel”** / **“Acessar o painel”**.

---

## 3. Painel Central das Abas da Administração & Filtro Global
- **Abas (`Próximos`, `Histórico`, `Fila de Espera`, `Insumos`, `Caixa`, `WhatsApp`, `Clube VIP & Drive`):**
  - Aba ativa com texto em **cor preta (`text-black font-bold`)** e fundo de destaque.
- **Filtro Global após a aba `Clube VIP & Drive`:**
  - `<select>` com texto em **cor preta (`text-black font-semibold`)** e opções nesta ordem: `Filtros`, `Dia`, `Semana`, `Mês`, `Ano`, `Cancelados`.
  - Filtrar os dados nas abas **Próximos**, **Histórico**, **Fila de Espera**, **Insumos** e **WhatsApp** (exceto **Caixa**, que possui filtros independentes).

---

## 4. Aba "Histórico"
- No mesmo alinhamento do título **Histórico Recente**, adicionar:
  - Filtro de **Serviços** (com os serviços do CorteFino).
  - Indicador dinâmico **Valores: R$ ...** somando os atendimentos concluídos filtrados.
  - Botão **Planilha Google Drive** para sincronização e backup de consulta.

---

## 5. Aba "Fila de Espera"
- Inserir card de filtros nesta ordem: **Esperando**, **Cadeira**, **Atendidos**, **Cancelado**.
- Botão **Remover** com ícone de lixeira (`Trash2`) enviando o registro para cancelado/lixeira.

---

## 6. Aba "Controle de Insumos & Estoque" (Insumos)
- No mesmo alinhamento do título, adicionar:
  - **Filtro de Data (`Filtro`)**: `Dia`, `Semana`, `Mês`, `Ano`.
  - **Filtro `Ítens`**: populado dinamicamente com os insumos cadastrados.
  - **Filtro `Estoque`**: `Baixo`, `Médio`, `Normal` (nessa ordem).
  - Indicador dinâmico: `Total Insumos: R$ ...` (`quantidade × custo unitário`).
- Na tabela, incluir ícone de **Lixeira (`Trash2`)** antes dos botões `-` e `+`.
- No formulário **`+ Novo Insumo`**: campos na ordem **Data**, **Categoria**, **Nome do insumo**, **Custo Unit. (R$)**, **Estoque (Qtd)**, **Unidade (`unid, ml, L`)** e botão **Salvar Item**.

---

## 7. Aba "Caixa" (Movimentações Financeiras)
- **Integração com Insumos:**
  - Somar `totalInsumosValor` ao card **Despesas / Saídas** (exibindo *"Inclui R$ ... em insumos"*) e refletir no **Saldo Líquido em Caixa**.
- **Filtros no mesmo alinhamento de "Movimentações Financeiras":**
  - Filtro de Data (`Filtros`): `Dia`, `Semana`, `Mês`, `Ano`, `Cancelados`.
  - Filtro `Movimentação`: `Entrada`, `Saída`, `Saldo`, `Cancelados`.
  - Badges dinâmicos: **Entrada**, **Saída** e **Saldo**.
- **Formulário `+ Lançar Movimentação` compacto (`h-9 text-[11px]`):**
  - Ordem proporcional: **Data** → **Tipo** (`Caixa`, `Despesas Fixas`, `Despesas Variáveis`, `Estorno`) → **Categoria** (`Aluguel`, `Água`, `Luz`, `Telefone`, `Pagamentos`, `Despesas`) → **Descrição** + ícone **Lixeira (`Trash2`)** para limpar → **Valor (`R$`)** → botão **Registrar** reduzido.

---

## 8. Pagamento (`PixPaymentView`)
- **PIX**: cobrar apenas o **sinal de 20%** e exibir o **restante no estabelecimento (80%)**, sem desconto editável.
- **Dinheiro e Cartão**: exibir instrução de pagamento presencial e botão **“Confirmar reserva”**.

---

## 9. Validação
- Executar `npx tsc --noEmit` ao final e garantir **zero erros** de TypeScript.
