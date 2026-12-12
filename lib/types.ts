export type AppTab =
  | 'inicio'
  | 'servicos'
  | 'agendar'
  | 'pagamento'
  | 'admin'
  | 'clube';

export type AdminSubTab =
  | 'proximos'
  | 'historico'
  | 'fila'
  | 'insumos'
  | 'caixa'
  | 'whatsapp'
  | 'drive';

export type ServiceCategory = 'Cabelos' | 'Manicure' | 'Pedicure' | 'Estética Facial' | 'Maquiagem' | 'Depilação';

export type CustomerClassification = 'adulto' | 'idoso' | 'crianca';

export interface WaitlistRecord {
  id: string;
  clientName: string;
  clientPhone: string;
  barberId: string;
  barberName: string;
  serviceTitle: string;
  classification: CustomerClassification;
  preferredDate: string;
  preferredPeriod: 'qualquer' | 'manha' | 'tarde' | 'noite';
  status: 'esperando' | 'notificado' | 'atendido' | 'cancelado';
  createdAtIso: string;
  notifiedAtIso?: string;
  notes?: string;
}

export type AppointmentStatus =
  | 'aguardando_sinal'
  | 'confirmado'
  | 'em_atendimento'
  | 'concluido'
  | 'cancelado';

export type PaymentMethod = 'PIX' | 'Especie' | 'Cartao';

export type LoyaltyTier = 'Bronze' | 'Prata' | 'Ouro' | 'Obsidian Master';

export interface ServiceItem {
  id: string;
  title: string;
  category: ServiceCategory;
  description: string;
  hygieneNote: string;
  durationMin: number;
  price: number;
  originalPrice?: number;
  featured?: boolean;
  active: boolean;
  imageKey: 'cabelos' | 'manicure' | 'pedicure' | 'estetica_facial' | 'maquiagem' | 'depilacao' | 'combo_real';
  consumedSupplies: { supplyId: string; amount: number }[];
}

export interface ProductAddon {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  supplyId?: string;
}

export interface BarberProfile {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  avatarKey: 'mateus' | 'lucas' | 'thomas';
  whatsappPhone: string;
  active: boolean;
}

export interface AppointmentRecord {
  id: string;
  code: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  classification?: CustomerClassification;
  barberId: string;
  barberName: string;
  serviceTitle: string;
  addonTitle?: string;
  date: string;
  time: string;
  totalAmount: number;
  depositAmount: number;
  remainingAmount: number;
  paymentMethod: PaymentMethod;
  status: AppointmentStatus;
  loyaltyCredited: boolean;
  whatsappClientSent: boolean;
  whatsappBarberSent: boolean;
  createdAtIso: string;
}

export interface SupplyItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minStock: number;
  unitCost: number;
  updatedAtIso: string;
}

export interface CashTransaction {
  id: string;
  appointmentId?: string;
  clientId: string;
  description: string;
  type: 'entrada_sinal' | 'entrada_saldo' | 'venda_produto' | 'despesa';
  method: PaymentMethod;
  amount: number;
  createdAtIso: string;
}

export interface WhatsAppLogRecord {
  id: string;
  appointmentId: string;
  clientId: string;
  recipientRole: 'cliente' | 'cabeleireira';
  recipientName: string;
  recipientPhone: string;
  channel: 'webhook' | 'wa_me';
  messagePreview: string;
  waMeUrl: string;
  status: 'enviado' | 'link_gerado' | 'erro';
  createdAtIso: string;
}

export const CORTEFINO_SERVICES: ServiceItem[] = [
  {
    id: 'cabelos',
    title: 'Cabelos',
    category: 'Cabelos',
    description: 'Corte, Escova & Tratamento',
    hygieneNote: 'Escovas e pentes esterilizados',
    durationMin: 60,
    price: 120,
    featured: true,
    active: true,
    imageKey: 'cabelos',
    consumedSupplies: [{ supplyId: 'sup_toalha', amount: 1 }],
  },
  {
    id: 'manicure',
    title: 'Manicure',
    category: 'Manicure',
    description: 'Manicure Completa & Esmaltação em Gel',
    hygieneNote: 'Alicates esterilizados em autoclave',
    durationMin: 45,
    price: 75,
    active: true,
    imageKey: 'manicure',
    consumedSupplies: [{ supplyId: 'sup_toalha', amount: 1 }],
  },
  {
    id: 'pedicure',
    title: 'Pedicure',
    category: 'Pedicure',
    description: 'Pedicure Spa & Cuidados dos Pés',
    hygieneNote: 'Kit individual descartável',
    durationMin: 50,
    price: 85,
    active: true,
    imageKey: 'pedicure',
    consumedSupplies: [{ supplyId: 'sup_toalha', amount: 1 }],
  },
  {
    id: 'estetica-facial',
    title: 'Estética Facial',
    category: 'Estética Facial',
    description: 'Estética Facial & Limpeza de Pele',
    hygieneNote: 'Produtos dermatológicos hipoalergênicos',
    durationMin: 60,
    price: 160,
    featured: true,
    active: true,
    imageKey: 'estetica_facial',
    consumedSupplies: [{ supplyId: 'sup_oleo', amount: 1 }],
  },
  {
    id: 'maquiagem',
    title: 'Maquiagem',
    category: 'Maquiagem',
    description: 'Maquiagem Social & Eventos',
    hygieneNote: 'Pincéis higienizados a cada atendimento',
    durationMin: 75,
    price: 180,
    active: true,
    imageKey: 'maquiagem',
    consumedSupplies: [{ supplyId: 'sup_toalha', amount: 1 }],
  },
  {
    id: 'depilacao',
    title: 'Depilação',
    category: 'Depilação',
    description: 'Depilação com Cera Morna & Cuidado Suave',
    hygieneNote: 'Cera 100% descartável',
    durationMin: 40,
    price: 90,
    active: true,
    imageKey: 'depilacao',
    consumedSupplies: [{ supplyId: 'sup_oleo', amount: 1 }],
  },
];

export const SalãoChic_PRODUCTS: ProductAddon[] = [
  {
    id: 'prd_pomada_matte',
    title: 'Sérum Reparador de Pontas',
    subtitle: 'Brilho espelhado, maciez e proteção térmica · 60ml',
    price: 48,
    supplyId: 'sup_pomada',
  },
  {
    id: 'prd_oleo_cedro',
    title: 'Máscara Nutritiva & Óleo de Argan',
    subtitle: 'Nutrição profunda para fios sedosos e sem frizz · 150g',
    price: 55,
    supplyId: 'sup_oleo_venda',
  },
];

export const SalãoChic_BARBERS: BarberProfile[] = [
  {
    id: 'bar_mateus',
    name: 'Marina Silva',
    specialty: 'Visagismo & Cortes',
    rating: 4.9,
    avatarKey: 'mateus',
    whatsappPhone: '5511988881101',
    active: true,
  },
  {
    id: 'bar_lucas',
    name: 'Camila Andrade',
    specialty: 'Manicure & Nail Art',
    rating: 5.0,
    avatarKey: 'lucas',
    whatsappPhone: '5511988881102',
    active: true,
  },
  {
    id: 'bar_thomas',
    name: 'Beatriz Costa',
    specialty: 'Estética Facial & Spa',
    rating: 4.9,
    avatarKey: 'thomas',
    whatsappPhone: '5511988881103',
    active: true,
  },
  {
    id: 'bar_julian',
    name: 'Juliana Ross',
    specialty: 'Maquiagem & Penteados',
    rating: 4.8,
    avatarKey: 'mateus',
    whatsappPhone: '5511988881104',
    active: true,
  },
];

export const INITIAL_SUPPLIES: SupplyItem[] = [
  {
    id: 'sup_lamina',
    name: 'Lâminas Descartáveis Platinum',
    category: 'Descartáveis',
    quantity: 140,
    unit: 'unid',
    minStock: 40,
    unitCost: 0.65,
    updatedAtIso: new Date().toISOString(),
  },
  {
    id: 'sup_toalha',
    name: 'Toalhas Algodão Egípcio (Esterilizadas)',
    category: 'Higiene',
    quantity: 32,
    unit: 'unid',
    minStock: 15,
    unitCost: 18,
    updatedAtIso: new Date().toISOString(),
  },
  {
    id: 'sup_pomada',
    name: 'Pomada Efeito Matte SalãoChic',
    category: 'Varejo & Bancada',
    quantity: 12,
    unit: 'potes',
    minStock: 6,
    unitCost: 19.5,
    updatedAtIso: new Date().toISOString(),
  },
  {
    id: 'sup_oleo',
    name: 'Óleo Essencial Aromático (Spa & Estética)',
    category: 'Bancada',
    quantity: 5,
    unit: 'frascos',
    minStock: 4,
    unitCost: 34,
    updatedAtIso: new Date().toISOString(),
  },
  {
    id: 'sup_oleo_venda',
    name: 'Óleo de Cedro para Barba 30ml',
    category: 'Varejo',
    quantity: 9,
    unit: 'frascos',
    minStock: 4,
    unitCost: 22,
    updatedAtIso: new Date().toISOString(),
  },
];

export const INITIAL_APPOINTMENTS: AppointmentRecord[] = [
  {
    id: 'apt_demo_7905',
    code: 'BAR-7905',
    clientId: 'demo_client',
    clientName: 'Arthur Pendelton',
    clientPhone: '11998765432',
    barberId: 'bar_mateus',
    barberName: 'Mateus Silva',
    serviceTitle: 'Cabelos — Corte, Escova & Tratamento',
    addonTitle: 'Pomada Efeito Matte',
    date: getUpcomingDays(0)[0].iso,
    time: '14:00',
    totalAmount: 103,
    depositAmount: 20.6,
    remainingAmount: 82.4,
    paymentMethod: 'PIX',
    status: 'confirmado',
    loyaltyCredited: false,
    whatsappClientSent: true,
    whatsappBarberSent: true,
    createdAtIso: new Date().toISOString(),
  },
  {
    id: 'apt_demo_7904',
    code: 'BAR-7904',
    clientId: 'demo_client',
    clientName: 'Rafael Monteiro',
    clientPhone: '11991234567',
    barberId: 'bar_lucas',
    barberName: 'Lucas Andrade',
    serviceTitle: 'Corte Degradê + Barba Alinhada',
    date: getUpcomingDays(0)[0].iso,
    time: '10:30',
    totalAmount: 95,
    depositAmount: 19,
    remainingAmount: 76,
    paymentMethod: 'PIX',
    status: 'concluido',
    loyaltyCredited: true,
    whatsappClientSent: true,
    whatsappBarberSent: true,
    createdAtIso: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
  },
];

export const INITIAL_TRANSACTIONS: CashTransaction[] = [
  {
    id: 'tx_demo_1',
    appointmentId: 'apt_demo_7905',
    clientId: 'demo_client',
    description: 'Sinal 20% PIX · BAR-7905 (Arthur Pendelton)',
    type: 'entrada_sinal',
    method: 'PIX',
    amount: 20.6,
    createdAtIso: new Date().toISOString(),
  },
  {
    id: 'tx_demo_2',
    appointmentId: 'apt_demo_7904',
    clientId: 'demo_client',
    description: 'Quitação completa · BAR-7904 (Rafael Monteiro)',
    type: 'entrada_saldo',
    method: 'Cartao',
    amount: 95,
    createdAtIso: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
  },
];

export const TIME_SLOTS = [
  '07:45',
  '08:00',
  '08:45',
  '09:00',
  '09:45',
  '10:00',
  '10:45',
  '11:00',
  '12:45',
  '13:00',
  '13:45',
  '14:00',
  '14:45',
  '15:00',
  '15:45',
  '16:00',
  '16:45',
  '17:00',
  '17:45',
  '18:00',
  '18:45',
  '19:00',
];

export function getUpcomingDays(count = 6): { iso: string; topLabel: string; mainLabel: string }[] {
  const days: { iso: string; topLabel: string; mainLabel: string }[] = [];
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const base = new Date();

  for (let i = 0; i <= count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const topLabel = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : weekdays[d.getDay()];
    const mainLabel = `${dd} ${months[d.getMonth()]}`;
    days.push({ iso: `${yyyy}-${mm}-${dd}`, topLabel, mainLabel });
  }
  return days;
}

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatPhoneMask(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function normalizeBrPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  return `55${digits}`;
}

export function computeLoyaltyTier(stamps: number): LoyaltyTier {
  if (stamps >= 20) return 'Obsidian Master';
  if (stamps >= 10) return 'Ouro';
  if (stamps >= 5) return 'Prata';
  return 'Bronze';
}

export function buildClientWhatsAppMessage(apt: AppointmentRecord): string {
  const addonLine = apt.addonTitle ? `\nAdicional: ${apt.addonTitle}` : '';
  const classLabel =
    apt.classification === 'idoso'
      ? ' [Atendimento Prioritário - Idoso]'
      : apt.classification === 'crianca'
      ? ' [Atendimento Especial - Criança/Kids]'
      : '';
  return (
    `*SalãoChic — Confirmação de Reserva*\n\n` +
    `Olá, ${apt.clientName}! Seu horário está confirmado.\n` +
    `Código: ${apt.code}${classLabel}\n` +
    `Serviço: ${apt.serviceTitle}${addonLine}\n` +
    `Cabeleireira: ${apt.barberName}\n` +
    `Data e Horário: ${apt.date} às ${apt.time}\n` +
    `Sinal (20%): ${formatBRL(apt.depositAmount)} (${apt.paymentMethod})\n` +
    `Saldo no balcão: ${formatBRL(apt.remainingAmount)}\n\n` +
    `Ao concluir o atendimento você acumula selos no Clube VIP SalãoChic.`
  );
}

export function buildBarberWhatsAppMessage(apt: AppointmentRecord): string {
  const addonLine = apt.addonTitle ? `\nProduto reservado: ${apt.addonTitle}` : '';
  const classLabel =
    apt.classification === 'idoso'
      ? '\nClassificação: IDOSO (Atendimento Prioritário)'
      : apt.classification === 'crianca'
      ? '\nClassificação: CRIANÇA (Atendimento Kids Paciente)'
      : '\nClassificação: Adulto';
  return (
    `*SalãoChic Agenda — Novo Atendimento*\n\n` +
    `Cabeleireira: ${apt.barberName}\n` +
    `Código: ${apt.code}\n` +
    `Cliente: ${apt.clientName} (${apt.clientPhone})${classLabel}\n` +
    `Serviço: ${apt.serviceTitle}${addonLine}\n` +
    `Horário: ${apt.date} às ${apt.time}\n` +
    `Status do Sinal (20%): ${formatBRL(apt.depositAmount)} confirmado.`
  );
}

export function buildWaitlistCallWhatsAppMessage(item: WaitlistRecord, availableTimeSlot: string): string {
  return (
    `*SalãoChic — Vaga Aberta na Agenda!*\n\n` +
    `Olá, ${item.clientName}! Surgiu um horário disponível na nossa cadeira:\n\n` +
    `Cabeleireira: ${item.barberName}\n` +
    `Data: ${item.preferredDate}\n` +
    `Horário disponível: ${availableTimeSlot}\n` +
    `Serviço de interesse: ${item.serviceTitle}\n\n` +
    `Você estava na nossa fila de espera. Deseja confirmar este horário agora? Responda SIM para garantirmos sua cadeira!`
  );
}

export function buildWaMeLink(phone: string, message: string): string {
  const normalized = normalizeBrPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export const SalãoChic_SERVICES = CORTEFINO_SERVICES;
