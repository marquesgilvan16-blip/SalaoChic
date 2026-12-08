# SalãoChic — versão final para apresentação a clientes

Versão do app de agendamento do SalãoChic (salão de beleza), feita a partir da análise de https://salaochic.vercel.app

## Estrutura mantida

Estrutura e formatação originais mantidas. Nesta versão a ÚNICA correção é na página "Administração", que passa a ser "Acesso ao Painel", com cadastro de senha. Nenhuma outra página ou seção foi alterada, nenhuma página nova foi criada.

## Administração — Acesso ao Painel (com cadastro de senha)

- Cartão escuro no mesmo estilo do "Acesso Rápido da Cliente": campos **E-mail**, **Senha** e **Confirmar senha**, cada senha com **Mostrar/Ocultar**, botão **"Cadastrar senha e acessar o painel"** e aba **"Já cadastrei — entrar"**.
- Validações: e-mail válido, senha com 8 ou mais caracteres com letra e número, confirmação idêntica (erro em tempo real na confirmação: "A confirmação não confere com a senha. Digite a mesma senha nos dois campos."). "Esqueci minha senha" aparece só como texto, sem função.
- Ao cadastrar ou entrar, abre o painel com totais da sessão, lista de reservas, financeiro (total, sinais de 20% e restante) e atalhos (agenda, clientes, financeiro). Sem login Google obrigatório.
- **Atenção:** nesta versão estática o cadastro do administrador vale só na sessão aberta (em memória, sem servidor). Não é autenticação real. Conta persistente, recuperação de senha por e-mail e integração com servidor dependem de trabalho futuro.

## Correções já aplicadas e mantidas

- Identidade de salão de beleza, sem restos de barbearia: Clube Chic VIP no lugar do Clube do Cavalheiro.
- Catálogo com 15 serviços; profissionais Marina Silva, Camila Rocha e Beatriz Costa.
- Matemática: sem desconto fantasma de 10%. Combo Real de 33% leva R$ 120,00 para R$ 80,40, com sinal de R$ 16,08.
- PIX cobra só o sinal, após o passo "Já paguei — verificar pagamento". Cartão e dinheiro confirmam a reserva com pagamento total no salão.
- Nada pré-selecionado. Horários mudam por profissional e dia. Timer de 10 minutos conta de verdade. Meus agendamentos permite remarcar e cancelar.
- Textos revisados em português ("Escolha a cabeleireira, a data e o horário", "Faltam 2 selos para o resgate").
- As seções "Correções P0 aplicadas" e "Novo checklist" não aparecem para as clientes: ficam só dentro do painel do administrador, como documentos internos.

## Atenção — dados de demonstração, não usar em produção sem trocar

- **Chave PIX `reservas@salaochic.com.br` é fictícia / de demonstração.** Trocar pela chave PIX real do salão antes de receber pagamentos.
- Fotos das profissionais são ilustrações, não fotos reais.
- Endereço, WhatsApp e horários no rodapé são dados de demonstração.
- A confirmação do PIX nesta versão é simulada. A integração real com o banco/provedor de pagamento é o próximo passo.

## Arquivos

- `index.html` — versão estática, pronta para verificação no Vercel.
- Este repositório é o novo repositório do SalãoChic, escolhido pelo dono. O código original Next.js continua no repositório `barbearia`, ligado ao projeto Vercel `salaochic`.
