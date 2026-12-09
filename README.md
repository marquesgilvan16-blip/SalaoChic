# SalãoChic — versão final para apresentação a clientes

Versão do app de agendamento do SalãoChic (salão de beleza), feita a partir da análise de https://salaochic.vercel.app

## Estrutura mantida

Estrutura e formatação originais mantidas. Nesta versão a ÚNICA correção é na página "Administração", que passa a ser "Acesso ao Painel", com cadastro de senha. Nenhuma outra página ou seção foi alterada, nenhuma página nova foi criada.

## Administração — Acesso ao Painel (com cadastro de senha)

- Cartão escuro no mesmo estilo do "Acesso Rápido da Cliente": campos **E-mail**, **Senha** e **Confirmar senha**, cada senha com **Mostrar/Ocultar**, botão **"Cadastrar senha e acessar o painel"** e aba **"Já cadastrei — entrar"**.
- Validações: e-mail válido, senha com 8 ou mais caracteres com letra e número, confirmação idêntica (erro em tempo real na confirmação: "A confirmação não confere com a senha. Digite a mesma senha nos dois campos."). "Esqueci minha senha" aparece só como texto, sem função.
- Ao cadastrar ou entrar, abre o painel com totais da sessão, lista de reservas, financeiro (total, sinais de 20% e restante) e atalhos (agenda, clientes, financeiro). Sem login Google obrigatório.
- **Atenção:** nesta versão estática o cadastro do administrador vale só na sessão aberta (em memória, sem servidor). Não é autenticação real. Conta persistente, recuperação de senha por e-mail e integração com servidor dependem de trabalho futuro.

## Correções aplicadas nesta versão (dez/2026)

1. **Administração — "Acesso ao Painel":** cadastro de senha com abas "Cadastrar senha" / "Já cadastrei — entrar", campos E-mail, Senha e Confirmar senha (com Mostrar/Ocultar), link "Esqueci minha senha" (só texto, sem função) e botão final "Cadastrar senha e acessar o painel". Vale só na sessão aberta.
2. **Português:** "escolha sua cabeleireira especialista", "Escolha uma cabeleireira", "Selecione a Cabeleireira Preferida"; sem "seu cabeleireira", "um cabeleireira" ou "Preferido". Profissional **Camila Andrade** (não Rocha).
3. **Pagamento:** PIX cobra só o sinal de 20% do total (`sinal = total x 0,20`; Combo Real R$ 80,40 → sinal R$ 16,08). Desconto somente leitura (vem do combo aplicado, sem campo editável e sem desconto fantasma de 10%). Dinheiro e cartão com pagamento total no salão e botão "Confirmar reserva".

## Correções já aplicadas e mantidas

- Identidade de salão de beleza, sem restos de barbearia: Clube Chic VIP no lugar do Clube do Cavalheiro.
- Catálogo com 15 serviços; profissionais Marina Silva, Camila Andrade e Beatriz Costa.
- Matemática: sem desconto fantasma de 10%. Combo Real de 33% leva R$ 120,00 para R$ 80,40, com sinal de R$ 16,08.
- PIX cobra só o sinal, após o passo "Já paguei — verificar pagamento". Cartão e dinheiro confirmam a reserva com pagamento total no salão.
- Nada pré-selecionado. Horários mudam por profissional e dia. Timer de 10 minutos conta de verdade. Meus agendamentos permite remarcar e cancelar.
- Textos revisados em português ("Escolha a cabeleireira, a data e o horário", "Faltam 2 selos para o resgate").
- As seções "Correções P0 aplicadas" e "Novo checklist" não aparecem para as clientes: ficam só dentro do painel do administrador, como documentos internos.

## Atualização — remoção das páginas extras

- Páginas de **Termos**, **Privacidade** e os **perfis próprios das profissionais** foram removidas. O app volta ao conjunto original de páginas: Início/Acesso Rápido, Serviços, Agende Aqui, Pagamentos, Meus Agendamentos, Clube Chic VIP, Loja e Administração. Marina Silva, Camila Andrade e Beatriz Costa aparecem só como cards na página principal.
- No documento interno do painel do administrador, o texto do PIX agora diz: **"Chave PIX de demonstração: reservas@salaochic.com.br — trocar pela chave real do salão antes de receber pagamentos. Não usar para receber."**

## Atenção — dados de demonstração, não usar em produção sem trocar

- **Chave PIX `reservas@salaochic.com.br` é fictícia / de demonstração.** Trocar pela chave PIX real do salão antes de receber pagamentos.
- Fotos das profissionais são ilustrações, não fotos reais.
- Endereço, WhatsApp e horários no rodapé são dados de demonstração.
- A confirmação do PIX nesta versão é simulada. A integração real com o banco/provedor de pagamento é o próximo passo.

## Arquivos

- `index.html` — versão estática, pronta para verificação no Vercel.
- Este repositório é o novo repositório do SalãoChic, escolhido pelo dono. O código original Next.js continua no repositório `barbearia`, ligado ao projeto Vercel `salaochic`.
