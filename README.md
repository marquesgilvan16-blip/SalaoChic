# SalãoChic — versão corrigida

Versão corrigida do app de agendamento do SalãoChic (salão de beleza), feita a partir da análise de https://salaochic.vercel.app

## O que foi corrigido (P0)

- Identidade de salão de beleza, sem restos de barbearia: sem Clube do Cavalheiro, sem pomada/óleo para barba, sem chave PIX de barbearia.
- Clube Chic VIP no lugar do Clube do Cavalheiro.
- Catálogo ampliado para 15 serviços.
- Matemática corrigida: sem desconto fantasma de 10%. Combo Real de 33% leva R$ 120,00 para R$ 80,40, com sinal de R$ 16,08.
- PIX cobra só o sinal, após o passo "Já paguei — verificar pagamento".
- Cartão e dinheiro confirmam a reserva com pagamento total no salão.
- Nada pré-selecionado. Horários mudam por profissional e dia. Timer de 10 minutos conta de verdade.
- Meus agendamentos permite remarcar e cancelar.

## Atenção — dados de demonstração, não usar em produção sem trocar

- **Chave PIX `reservas@salaochic.com.br` é fictícia / de demonstração.** Trocar pela chave PIX real do salão antes de receber pagamentos.
- Fotos das profissionais são ilustrações, não fotos reais.
- Endereço, WhatsApp e horários no rodapé são dados de demonstração.
- A confirmação do PIX nesta versão é simulada. A integração real com o banco/provedor de pagamento é o próximo passo.

## Arquivos

- `index.html` — versão estática corrigida, pronta para verificação no Vercel.
- Este repositório é o novo repositório do SalãoChic, escolhido pelo dono. O código original Next.js continua no repositório `barbearia`, ligado ao projeto Vercel `salaochic`.
