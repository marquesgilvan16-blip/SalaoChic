'use client';

import React, { useState } from 'react';
import {
  CalendarClock,
  History,
  Package,
  Wallet,
  MessageSquare,
  Award,
  FolderUp,
  Plus,
  Minus,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Play,
  XCircle,
  Lock,
  BellRing,
  Send,
  Trash2,
} from 'lucide-react';
import {
  AdminSubTab,
  AppointmentRecord,
  AppointmentStatus,
  BarberProfile,
  CashTransaction,
  PaymentMethod,
  SupplyItem,
  WaitlistRecord,
  WhatsAppLogRecord,
  buildBarberWhatsAppMessage,
  buildClientWhatsAppMessage,
  buildWaitlistCallWhatsAppMessage,
  buildWaMeLink,
  computeLoyaltyTier,
  formatBRL,
} from '@/lib/types';
import { DRIVE_FOLDER_NAME, DriveSyncResult } from '@/lib/drive-sync';
import GoogleSignInButton from './GoogleSignInButton';

interface AdminManagementViewProps {
  activeSubTab: AdminSubTab;
  onChangeSubTab: (tab: AdminSubTab) => void;
  appointments: AppointmentRecord[];
  barbers: BarberProfile[];
  waitlist: WaitlistRecord[];
  supplies: SupplyItem[];
  transactions: CashTransaction[];
  whatsappLogs: WhatsAppLogRecord[];
  userStamps: number;
  userEmail: string | null;
  isSignedIn: boolean;
  isAdmin: boolean;
  authLoading: boolean;
  driveSyncResult: DriveSyncResult | null;
  driveError: string | null;
  onUpdateAppointmentStatus: (
    aptId: string,
    newStatus: AppointmentStatus
  ) => Promise<void>;
  onSendWhatsApp: (
    apt: AppointmentRecord,
    target: 'cliente' | 'cabeleireira'
  ) => Promise<void>;
  onNotifyWaitlist: (waitlistId: string, availableTime: string) => Promise<void>;
  onUpdateWaitlistStatus: (
    waitlistId: string,
    status: WaitlistRecord['status']
  ) => Promise<void>;
  onAdjustSupply: (supplyId: string, delta: number) => Promise<void>;
  onDeleteSupply?: (supplyId: string) => Promise<void>;
  onAddSupply: (item: {
    name: string;
    category: string;
    quantity: number;
    unit: string;
    minStock: number;
    unitCost: number;
  }) => Promise<void>;
  onAddTransaction: (tx: {
    description: string;
    type: CashTransaction['type'];
    method: PaymentMethod;
    amount: number;
  }) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onOpenDriveSyncModal: () => void;
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  aguardando_sinal: 'Aguardando Sinal',
  confirmado: 'Confirmado',
  em_atendimento: 'Em Atendimento',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

export default function AdminManagementView({
  activeSubTab,
  onChangeSubTab,
  appointments,
  barbers,
  waitlist = [],
  supplies,
  transactions,
  whatsappLogs,
  userStamps,
  userEmail,
  isSignedIn,
  isAdmin,
  authLoading,
  driveSyncResult,
  driveError,
  onUpdateAppointmentStatus,
  onSendWhatsApp,
  onNotifyWaitlist,
  onUpdateWaitlistStatus,
  onAdjustSupply,
  onDeleteSupply,
  onAddSupply,
  onAddTransaction,
  onGoogleLogin,
  onOpenDriveSyncModal,
}: AdminManagementViewProps) {
  const [showNewSupply, setShowNewSupply] = useState(false);
  const [supplyForm, setSupplyForm] = useState({
    name: '',
    category: 'Bancada',
    quantity: '10',
    unit: 'unid',
    minStock: '5',
    unitCost: '15',
  });

  const [showNewTx, setShowNewTx] = useState(false);
  const [txForm, setTxForm] = useState<{
    description: string;
    type: CashTransaction['type'];
    method: PaymentMethod;
    amount: string;
  }>({
    description: '',
    type: 'venda_produto',
    method: 'PIX',
    amount: '',
  });

  type DatePeriodFilter = 'todos' | 'dia' | 'semana' | 'mes' | 'ano' | 'cancelados';
  const [globalDateFilter, setGlobalDateFilter] = useState<DatePeriodFilter>('todos');
  const [supplyDateFilter, setSupplyDateFilter] = useState<DatePeriodFilter>('todos');
  const [supplyItemFilter, setSupplyItemFilter] = useState<string>('todos');
  const [supplyStatusFilter, setSupplyStatusFilter] = useState<'todos' | 'baixo' | 'medio' | 'normal'>('todos');
  const [cashDateFilter, setCashDateFilter] = useState<DatePeriodFilter>('todos');
  const [cashTypeFilter, setCashTypeFilter] = useState<'todos' | 'entrada' | 'saida' | 'saldo' | 'cancelados'>('todos');
  const [historyServiceFilter, setHistoryServiceFilter] = useState<string>('todos');
  const [waitlistStatusFilter, setWaitlistStatusFilter] = useState<'todos' | 'esperando' | 'notificado' | 'atendido' | 'cancelado'>('todos');

  const matchesDateFilter = (rawDate: string | undefined, filter: DatePeriodFilter) => {
    if (filter === 'todos' || filter === 'cancelados' || !rawDate) return true;
    const d = new Date(rawDate);
    if (isNaN(d.getTime())) return true;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (filter === 'dia') {
      return d >= startOfToday;
    }
    if (filter === 'semana') {
      const weekAgo = new Date(startOfToday);
      weekAgo.setDate(weekAgo.getDate() - 7);
      return d >= weekAgo;
    }
    if (filter === 'mes') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (filter === 'ano') {
      return d.getFullYear() === now.getFullYear();
    }
    return true;
  };

  const upcomingAppointments = appointments.filter(
    (a) =>
      (globalDateFilter === 'cancelados'
        ? a.status === 'cancelado'
        : a.status === 'aguardando_sinal' ||
          a.status === 'confirmado' ||
          a.status === 'em_atendimento') &&
      matchesDateFilter(a.date || a.createdAtIso, globalDateFilter)
  );
  const historyAppointments = appointments.filter(
    (a) =>
      (globalDateFilter === 'cancelados'
        ? a.status === 'cancelado'
        : a.status === 'concluido' || a.status === 'cancelado') &&
      matchesDateFilter(a.date || a.createdAtIso, globalDateFilter)
  );
  const filteredHistoryAppointments = historyAppointments.filter((apt) => {
    if (historyServiceFilter === 'todos') return true;
    return (apt.serviceTitle || '')
      .toLowerCase()
      .includes(historyServiceFilter.toLowerCase());
  });
  const filteredHistoryPaidTotal = filteredHistoryAppointments
    .filter((apt) => apt.status === 'concluido')
    .reduce((sum, apt) => sum + apt.totalAmount, 0);

  const effectiveSupplyDateFilter =
    supplyDateFilter !== 'todos' ? supplyDateFilter : globalDateFilter;

  const filteredSupplies = supplies.filter((s) => {
    if (supplyItemFilter !== 'todos' && s.id !== supplyItemFilter) return false;
    const isLow = s.quantity <= s.minStock;
    const isMedium = s.quantity > s.minStock && s.quantity <= s.minStock * 2;
    const isNormal = s.quantity > s.minStock * 2;
    if (supplyStatusFilter === 'baixo' && !isLow) return false;
    if (supplyStatusFilter === 'medio' && !isMedium) return false;
    if (supplyStatusFilter === 'normal' && !isNormal) return false;
    if (!matchesDateFilter((s as { updatedAt?: string; createdAt?: string }).updatedAt || (s as { createdAt?: string }).createdAt, effectiveSupplyDateFilter)) {
      return false;
    }
    return true;
  });

  const filteredSuppliesTotal = filteredSupplies.reduce(
    (sum, s) => sum + s.quantity * s.unitCost,
    0
  );

  const totalInsumosValor = supplies.reduce(
    (sum, s) => sum + s.quantity * s.unitCost,
    0
  );

  const totalEntradas = transactions
    .filter((t) => t.type !== 'despesa')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalSinaisPix = transactions
    .filter((t) => t.type === 'entrada_sinal' && t.method === 'PIX')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalDespesas = transactions
    .filter((t) => t.type === 'despesa')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalDespesasComInsumos = totalDespesas + totalInsumosValor;
  const saldoLiquido = totalEntradas - totalDespesasComInsumos;

  const filteredTransactions = transactions.filter((t) => {
    if (!matchesDateFilter(t.createdAtIso, cashDateFilter)) return false;
    if (cashTypeFilter === 'entrada' && t.type === 'despesa') return false;
    if (cashTypeFilter === 'saida' && t.type !== 'despesa') return false;
    if (
      (cashDateFilter === 'cancelados' || cashTypeFilter === 'cancelados') &&
      !t.description.toLowerCase().includes('cancelad')
    ) {
      return false;
    }
    return true;
  });

  const filteredCashEntradas = filteredTransactions
    .filter((t) => t.type !== 'despesa')
    .reduce((sum, t) => sum + t.amount, 0);
  const filteredCashSaidas = filteredTransactions
    .filter((t) => t.type === 'despesa')
    .reduce((sum, t) => sum + t.amount, 0);
  const filteredCashSaldo = filteredCashEntradas - filteredCashSaidas;

  const lowStockCount = supplies.filter((s) => s.quantity <= s.minStock).length;
  const userTier = computeLoyaltyTier(userStamps);
  const progressStamps = userStamps % 10;

  const handleCreateSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplyForm.name.trim()) return;
    await onAddSupply({
      name: supplyForm.name.trim(),
      category: supplyForm.category.trim() || 'Geral',
      quantity: Number(supplyForm.quantity) || 0,
      unit: supplyForm.unit.trim() || 'unid',
      minStock: Number(supplyForm.minStock) || 0,
      unitCost: Number(supplyForm.unitCost) || 0,
    });
    setSupplyForm({
      name: '',
      category: 'Bancada',
      quantity: '10',
      unit: 'unid',
      minStock: '5',
      unitCost: '15',
    });
    setShowNewSupply(false);
  };

  const handleCreateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(txForm.amount);
    if (!txForm.description.trim() || isNaN(amount) || amount <= 0) return;
    await onAddTransaction({
      description: txForm.description.trim(),
      type: txForm.type,
      method: txForm.method,
      amount,
    });
    setTxForm({
      description: '',
      type: 'venda_produto',
      method: 'PIX',
      amount: '',
    });
    setShowNewTx(false);
  };

  const subTabs: {
    id: AdminSubTab;
    label: string;
    count?: number;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'proximos',
      label: 'Próximos',
      count: upcomingAppointments.length,
      icon: <CalendarClock className="h-4 w-4" />,
    },
    {
      id: 'historico',
      label: 'Histórico',
      count: historyAppointments.length,
      icon: <History className="h-4 w-4" />,
    },
    {
      id: 'fila',
      label: 'Fila de Espera',
      count: waitlist.filter((w) => w.status === 'esperando').length,
      icon: <BellRing className="h-4 w-4" />,
    },
    {
      id: 'insumos',
      label: 'Insumos',
      count: lowStockCount > 0 ? lowStockCount : undefined,
      icon: <Package className="h-4 w-4" />,
    },
    {
      id: 'caixa',
      label: 'Caixa',
      icon: <Wallet className="h-4 w-4" />,
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      count: whatsappLogs.length,
      icon: <MessageSquare className="h-4 w-4" />,
    },
    {
      id: 'drive',
      label: 'Clube VIP & Drive',
      icon: <FolderUp className="h-4 w-4" />,
    },
  ];

  const [authTab, setAuthTab] = useState<'cadastrar' | 'entrar'>('cadastrar');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  if (!isAdmin) {
    const handleAdminPasswordSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!adminEmail.trim() || adminPassword.length < 8) {
        setAuthMessage('Informe um e-mail válido e senha com 8+ caracteres.');
        return;
      }
      if (authTab === 'cadastrar' && adminPassword !== adminConfirmPassword) {
        setAuthMessage('As senhas não coincidem.');
        return;
      }
      setAuthMessage(null);
      onGoogleLogin();
    };

    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-2xl border border-white/10 bg-[#3F465C] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-white">
              Acesso ao Painel
            </h1>
            <p className="text-sm text-[#cbd5e1]">
              Para gerenciar serviços, agenda, profissionais e o Clube Chic VIP
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAuthTab('cadastrar');
                setAuthMessage(null);
              }}
              className={`rounded-full px-5 py-2 text-xs font-bold transition-colors ${
                authTab === 'cadastrar'
                  ? 'bg-[#EC4899] text-white'
                  : 'border border-white/15 bg-transparent text-[#cbd5e1] hover:border-[#EC4899]/60'
              }`}
            >
              Cadastrar senha
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('entrar');
                setAuthMessage(null);
              }}
              className={`rounded-full px-5 py-2 text-xs font-bold transition-colors ${
                authTab === 'entrar'
                  ? 'bg-[#EC4899] text-white'
                  : 'border border-white/15 bg-transparent text-[#cbd5e1] hover:border-[#EC4899]/60'
              }`}
            >
              Já cadastrei — entrar
            </button>
          </div>

          <form onSubmit={handleAdminPasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-white">
                E-mail
              </label>
              <div className="relative flex items-center">
                <Send className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#94a3b8]" />
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="Ex.: admin@salaochic.com.br"
                  className="h-12 w-full rounded-xl border border-white/10 bg-[#0F172A] pl-10 pr-4 text-sm text-[#e2e8f0] placeholder:text-[#64748b] focus:border-[#EC4899] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-white">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setAuthMessage('Enviamos as instruções de recuperação para o seu e-mail.')
                  }
                  className="text-xs font-semibold text-[#EC4899] hover:text-[#F472B6]"
                >
                  Esqueci minha senha
                </button>
              </div>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#94a3b8]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="8+ caracteres, com letra e número"
                  className="h-12 w-full rounded-xl border border-white/10 bg-[#0F172A] pl-10 pr-20 text-sm text-[#e2e8f0] placeholder:text-[#64748b] focus:border-[#EC4899] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 text-xs font-bold text-[#EC4899] hover:text-[#F472B6]"
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            {authTab === 'cadastrar' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-white">
                  Confirmar senha
                </label>
                <div className="relative flex items-center">
                  <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#94a3b8]" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    placeholder="Digite a mesma senha de novo"
                    className="h-12 w-full rounded-xl border border-white/10 bg-[#0F172A] pl-10 pr-20 text-sm text-[#e2e8f0] placeholder:text-[#64748b] focus:border-[#EC4899] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-3.5 text-xs font-bold text-[#EC4899] hover:text-[#F472B6]"
                  >
                    {showConfirmPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>
            )}

            {authMessage && (
              <p className="rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-medium text-[#f472b6]">
                {authMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-[#EC4899] px-4 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#F472B6] disabled:opacity-60"
            >
              {authTab === 'cadastrar'
                ? 'Cadastrar senha e acessar o painel'
                : 'Acessar o painel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#e2e8f0] sm:text-3xl">
            Administração SalãoChic
          </h1>
          <p className="mt-1 text-sm text-[#94a3b8]">
            Acompanhamento ao vivo de atendimentos, insumos, caixa, WhatsApp e Drive
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!isAdmin && isSignedIn && (
            <span className="text-xs text-[#cbd5e1]">
              Modo Demonstração · Login admin: {userEmail}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenDriveSyncModal}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#EC4899] px-4 text-xs font-bold text-white transition-colors hover:bg-[#F472B6] whitespace-nowrap shadow-sm"
          >
            <FolderUp className="h-4 w-4 text-white" />
            <span>Salvar no Drive</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs + Global Date Filter */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/8 pb-4">
        {subTabs.map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubTab(tab.id)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-xs transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#EC4899] bg-[#EC4899] text-black font-bold'
                  : 'border-white/8 bg-[#3F465C] font-semibold text-[#94a3b8] hover:border-white/20 hover:text-[#e2e8f0]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="font-mono-tabular text-[11px] opacity-80">
                  ({tab.count})
                </span>
              )}
            </button>
          );
        })}

        <select
          aria-label="Filtro global de data"
          value={globalDateFilter}
          onChange={(e) => setGlobalDateFilter(e.target.value as DatePeriodFilter)}
          className="h-10 rounded-lg border border-[#EC4899] bg-[#F472B6] px-3 text-xs font-semibold text-black focus:outline-none"
        >
          <option value="todos">Filtros</option>
          <option value="dia">Dia</option>
          <option value="semana">Semana</option>
          <option value="mes">Mês</option>
          <option value="ano">Ano</option>
          <option value="cancelados">Cancelados</option>
        </select>
      </div>

      {/* TAB 1: Próximos (Task & Appointment Workflow) */}
      {activeSubTab === 'proximos' && (
        <div className="space-y-4">
          {upcomingAppointments.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#3F465C] p-10 text-center">
              <CalendarClock className="mx-auto h-8 w-8 text-[#71717a]" />
              <p className="mt-3 font-display text-base font-semibold text-[#e2e8f0]">
                Nenhum atendimento pendente na fila
              </p>
              <p className="mt-1 text-xs text-[#94a3b8]">
                Novos agendamentos feitos pelos clientes aparecem aqui em tempo real.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {upcomingAppointments.map((apt) => {
                const barberObj = barbers.find((b) => b.id === apt.barberId);
                const barberWaUrl = buildWaMeLink(
                  barberObj?.whatsappPhone || '5511988881101',
                  buildBarberWhatsAppMessage(apt)
                );
                const clientWaUrl = buildWaMeLink(
                  apt.clientPhone,
                  buildClientWhatsAppMessage(apt)
                );
                return (
                  <article
                    key={apt.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/8 bg-[#3F465C] p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs text-[#94a3b8]">
                            {apt.code} · {apt.date}
                          </span>
                          <span className={`font-mono-tabular text-[14.5px] font-extrabold px-2 py-0.5 rounded transition-colors ${
                            apt.status === 'em_atendimento'
                              ? 'bg-[#EC4899] text-black shadow-[0_0_12px_rgba(217,119,6,0.6)]'
                              : 'bg-white/10 text-[#f472b6]'
                          }`}>
                            {apt.time}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            apt.status === 'aguardando_sinal'
                              ? 'bg-amber-500/20 text-amber-400 font-bold'
                              : 'text-[#94a3b8]'
                          }`}>
                            Pendente
                          </span>
                          <span className="text-[#71717a]">·</span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            apt.status === 'concluido'
                              ? 'bg-emerald-500/20 text-emerald-400 font-bold'
                              : 'text-[#94a3b8]'
                          }`}>
                            Concluído
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-bold text-[#e2e8f0]">
                              {apt.serviceTitle}
                              {apt.addonTitle ? ` + ${apt.addonTitle}` : ''}
                            </h3>
                            {apt.classification === 'idoso' && (
                              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400 uppercase">
                                Idoso (Prioritário)
                              </span>
                            )}
                            {apt.classification === 'crianca' && (
                              <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-400 uppercase">
                                Criança / Kids
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#94a3b8]">
                            Cliente: <strong className="text-[#e2e8f0]">{apt.clientName}</strong> ·{' '}
                            <span className="font-mono-tabular">{apt.clientPhone}</span>
                          </p>
                          <p className="text-xs text-[#94a3b8]">
                            Cabeleireira: {apt.barberName}
                          </p>
                        </div>

                        <div className="text-right">
                          <div className="font-mono-tabular text-base font-bold text-[#e2e8f0]">
                            {formatBRL(apt.totalAmount)}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#f472b6]">
                            Sinal: {formatBRL(apt.depositAmount)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Workflow Action Buttons na ordem exata solicitada: Iniciar Cadeira, Concluído, Pendente, Cancelado, Cliente e Cabeleireira */}
                    <div className="space-y-2.5 border-t border-white/8 pt-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* 1. Iniciar Cadeira */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAppointmentStatus(apt.id, 'em_atendimento')
                          }
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all ${
                            apt.status === 'em_atendimento'
                              ? 'bg-[#EC4899] text-white shadow-[0_0_12px_rgba(217,119,6,0.6)]'
                              : 'bg-[#EC4899] text-white hover:bg-[#F472B6]'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5 text-white" />
                          <span>Iniciar Cadeira</span>
                        </button>

                        {/* 2. Concluído */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAppointmentStatus(apt.id, 'concluido')
                          }
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all ${
                            apt.status === 'concluido'
                              ? 'bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                              : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Concluído</span>
                        </button>

                        {/* 3. Pendente */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAppointmentStatus(apt.id, 'aguardando_sinal')
                          }
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all ${
                            apt.status === 'aguardando_sinal'
                              ? 'bg-amber-600 text-white shadow-[0_0_12px_rgba(217,119,6,0.5)]'
                              : 'border border-amber-500/40 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
                          }`}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          <span>Pendente</span>
                        </button>

                        {/* 4. Cancelado */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAppointmentStatus(apt.id, 'cancelado')
                          }
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all ${
                            apt.status === 'cancelado'
                              ? 'bg-rose-600 text-white'
                              : 'border border-white/10 bg-[#0F172A] text-[#94a3b8] hover:border-rose-500/40 hover:text-rose-400'
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Cancelado</span>
                        </button>

                        {/* 5. Cliente (WhatsApp) */}
                        <a
                          href={clientWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onSendWhatsApp(apt, 'cliente')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs font-semibold text-[#cbd5e1] transition-colors hover:border-[#EC4899]/50 hover:text-[#f472b6]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-[#EC4899]" />
                          <span>Cliente</span>
                          <ExternalLink className="h-3 w-3 opacity-70" />
                        </a>

                        {/* 6. Cabeleireira (WhatsApp) */}
                        <a
                          href={barberWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onSendWhatsApp(apt, 'cabeleireira')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs font-semibold text-[#cbd5e1] transition-colors hover:border-[#EC4899]/50 hover:text-[#f472b6]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-[#EC4899]" />
                          <span>Cabeleireira</span>
                          <ExternalLink className="h-3 w-3 opacity-70" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Histórico Recente (Screenshot 5 faithful) */}
      {activeSubTab === 'historico' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#e2e8f0]">
              Histórico Recente
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar histórico por serviço"
                value={historyServiceFilter}
                onChange={(e) => setHistoryServiceFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#EC4899] bg-[#F472B6] px-2.5 text-xs font-semibold text-black focus:outline-none"
              >
                <option value="todos">Serviços</option>
                <option value="Cabelos">Cabelos</option>
                <option value="Manicure">Manicure</option>
                <option value="Pedicure">Pedicure</option>
                <option value="Estética Facial">Estética Facial</option>
                <option value="Maquiagem">Maquiagem</option>
                <option value="Depilação">Depilação</option>
              </select>

              <span className="inline-flex h-10 items-center rounded-lg border border-[#EC4899]/40 bg-[#0F172A] px-3 font-mono-tabular text-xs font-bold text-[#f472b6]">
                Valores: {formatBRL(filteredHistoryPaidTotal)}
              </span>

              <button
                type="button"
                onClick={onOpenDriveSyncModal}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#EC4899]/50 bg-[#0F172A] px-3 text-xs font-semibold text-[#f472b6] transition-colors hover:bg-[#EC4899] hover:text-black"
              >
                <FolderUp className="h-3.5 w-3.5" />
                <span>Planilha Google Drive</span>
              </button>

              <span className="font-mono-tabular text-xs text-[#f472b6]">
                {filteredHistoryAppointments.length} registros
              </span>
            </div>
          </div>

          {filteredHistoryAppointments.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#3F465C] p-10 text-center text-sm text-[#94a3b8]">
              Nenhuma sessão concluída ou cancelada ainda.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredHistoryAppointments.map((apt) => (
                <article
                  key={apt.id}
                  className="space-y-3 rounded-xl border border-white/8 bg-[#3F465C] p-5"
                >
                  <div className="flex items-center justify-between text-xs text-[#94a3b8]">
                    <span className="font-mono-tabular">
                      {apt.code} · {apt.date} · {apt.time}
                    </span>
                    <span className="font-semibold text-[#e2e8f0]">
                      {STATUS_LABELS[apt.status]}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#e2e8f0]">
                        {apt.serviceTitle}
                      </h3>
                      <p className="text-xs text-[#94a3b8]">
                        Cabeleireira: {apt.barberName} · Cliente: {apt.clientName}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#e2e8f0]">
                      {formatBRL(apt.totalAmount)}
                    </span>
                  </div>

                  {apt.loyaltyCredited && (
                    <div className="flex items-center justify-between rounded-lg border border-[#EC4899]/35 bg-[#EC4899]/10 px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#f472b6]">
                        <Sparkles className="h-3.5 w-3.5" />
                        +1 Selo de Fidelidade Adicionado!
                      </span>
                      <span className="font-display font-bold tracking-wide text-[#f472b6]">
                        CREDITADO
                      </span>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB FILA: Fila de Espera com Notificação de Vaga Aberta */}
      {activeSubTab === 'fila' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#e2e8f0]">
                Fila de Espera (Vagas Abertas)
              </h2>
              <p className="text-xs text-[#94a3b8]">
                Clientes aguardando liberação de horários. Chame o cliente pelo WhatsApp para preencher a vaga.
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-[#f472b6]">
              {waitlist.length} na fila
            </span>
          </div>

          {/* Card de Filtros da Fila de Espera */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/8 bg-[#3F465C] p-3">
            {(
              [
                { id: 'esperando', label: 'Esperando' },
                { id: 'notificado', label: 'Cadeira' },
                { id: 'atendido', label: 'Atendidos' },
                { id: 'cancelado', label: 'Cancelado' },
              ] as const
            ).map((f) => {
              const active = waitlistStatusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    setWaitlistStatusFilter((prev) => (prev === f.id ? 'todos' : f.id))
                  }
                  className={`h-9 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#EC4899] bg-[#EC4899] text-black font-bold'
                      : 'border-white/10 bg-[#0F172A] text-[#cbd5e1] hover:border-[#EC4899]/50'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {waitlist.filter((w) => waitlistStatusFilter === 'todos' || w.status === waitlistStatusFilter).length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#3F465C] p-10 text-center">
              <BellRing className="mx-auto h-8 w-8 text-[#71717a]" />
              <p className="mt-3 font-display text-base font-semibold text-[#e2e8f0]">
                Nenhum cliente na fila de espera no momento
              </p>
              <p className="mt-1 text-xs text-[#94a3b8]">
                Quando clientes se cadastrarem pela agenda ou você registrar desistências, eles aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {waitlist
                .filter((w) => waitlistStatusFilter === 'todos' || w.status === waitlistStatusFilter)
                .map((item) => {
                const callMsg = buildWaitlistCallWhatsAppMessage(item, 'Horário Liberado');
                const waUrl = buildWaMeLink(item.clientPhone, callMsg);

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/8 bg-[#3F465C] p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-tabular font-semibold text-[#cbd5e1]">
                          Data: {item.preferredDate} · {item.preferredPeriod}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-bold uppercase text-[10px] ${
                            item.status === 'esperando'
                              ? 'bg-amber-500/20 text-amber-400'
                              : item.status === 'notificado'
                              ? 'bg-blue-500/20 text-blue-400'
                              : item.status === 'atendido'
                              ? 'bg-green-500/20 text-green-400'
                              : 'bg-zinc-500/20 text-zinc-400'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-bold text-[#e2e8f0]">
                              {item.clientName}
                            </h3>
                            {item.classification === 'idoso' && (
                              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400 uppercase">
                                Idoso
                              </span>
                            )}
                            {item.classification === 'crianca' && (
                              <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-400 uppercase">
                                Criança
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#94a3b8]">
                            WhatsApp: <span className="font-mono-tabular text-[#cbd5e1]">{item.clientPhone}</span>
                          </p>
                          <p className="text-xs text-[#94a3b8]">
                            Serviço: <strong className="text-[#e2e8f0]">{item.serviceTitle}</strong> · Cabeleireira: {item.barberName}
                          </p>
                          {item.notes && (
                            <p className="mt-1 text-xs italic text-[#cbd5e1]">
                              &quot;{item.notes}&quot;
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onNotifyWaitlist(item.id, 'Horário Liberado')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Chamar para Vaga Aberta</span>
                      </a>

                      {item.status !== 'atendido' && (
                        <button
                          type="button"
                          onClick={() => onUpdateWaitlistStatus(item.id, 'atendido')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs font-medium text-[#cbd5e1] hover:text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                          <span>Marcar Atendido</span>
                        </button>
                      )}

                      {item.status !== 'cancelado' && (
                        <button
                          type="button"
                          onClick={() => onUpdateWaitlistStatus(item.id, 'cancelado')}
                          title="Enviar para lixeira e registrar no Histórico"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs font-medium text-[#94a3b8] hover:border-rose-500/50 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remover</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Insumos (Inventory Management) */}
      {activeSubTab === 'insumos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#e2e8f0]">
                Controle de Insumos & Estoque
              </h2>
              <p className="text-xs text-[#94a3b8]">
                Baixa automática ao concluir atendimentos com serviços e adicionais.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtro de data dos insumos"
                value={supplyDateFilter}
                onChange={(e) => setSupplyDateFilter(e.target.value as DatePeriodFilter)}
                className="h-10 rounded-lg border border-[#EC4899] bg-[#F472B6] px-2.5 text-xs font-semibold text-black focus:outline-none"
              >
                <option value="todos">Filtro</option>
                <option value="dia">Dia</option>
                <option value="semana">Semana</option>
                <option value="mes">Mês</option>
                <option value="ano">Ano</option>
              </select>

              <select
                aria-label="Filtro de itens dos insumos"
                value={supplyItemFilter}
                onChange={(e) => setSupplyItemFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#EC4899] bg-[#F472B6] px-2.5 text-xs font-semibold text-black focus:outline-none"
              >
                <option value="todos">Ítens</option>
                {supplies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtro de status dos insumos"
                value={supplyStatusFilter}
                onChange={(e) => setSupplyStatusFilter(e.target.value as 'todos' | 'baixo' | 'medio' | 'normal')}
                className="h-10 rounded-lg border border-[#EC4899] bg-[#F472B6] px-2.5 text-xs font-semibold text-black focus:outline-none"
              >
                <option value="todos">Estoque</option>
                <option value="baixo">Baixo</option>
                <option value="medio">Médio</option>
                <option value="normal">Normal</option>
              </select>

              <span className="inline-flex h-10 items-center rounded-lg border border-[#EC4899]/40 bg-[#0F172A] px-3 font-mono-tabular text-xs font-bold text-[#f472b6]">
                Total Insumos: {formatBRL(filteredSuppliesTotal)}
              </span>

              <button
                type="button"
                onClick={() => setShowNewSupply((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#EC4899] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F472B6]"
              >
                <Plus className="h-4 w-4 text-white" />
                <span>Novo Insumo</span>
              </button>
            </div>
          </div>

          {showNewSupply && (
            <form
              onSubmit={handleCreateSupply}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#EC4899]/40 bg-[#3F465C] p-4 sm:grid-cols-4"
            >
              <input
                type="date"
                aria-label="Data do insumo"
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="h-10 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0]"
              />
              <input
                type="text"
                placeholder="Categoria"
                value={supplyForm.category}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, category: e.target.value }))
                }
                className="h-10 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0]"
              />
              <input
                type="text"
                placeholder="Nome do insumo"
                value={supplyForm.name}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, name: e.target.value }))
                }
                className="h-10 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0] sm:col-span-2"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Custo Unit. (R$)"
                value={supplyForm.unitCost}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, unitCost: e.target.value }))
                }
                className="font-mono-tabular h-10 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0]"
              />
              <input
                type="number"
                placeholder="Estoque (Qtd)"
                value={supplyForm.quantity}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, quantity: e.target.value }))
                }
                className="font-mono-tabular h-10 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0]"
              />
              <input
                type="text"
                placeholder="Unidade (unid, ml, L)"
                value={supplyForm.unit}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, unit: e.target.value }))
                }
                className="h-10 rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0]"
              />
              <button
                type="submit"
                className="h-10 rounded-lg bg-[#EC4899] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F472B6]"
              >
                Salvar Item
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-white/8 bg-[#3F465C]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-white/8 text-xs text-[#94a3b8]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Categoria</th>
                  <th className="px-4 py-3 text-right font-semibold">Custo Unit.</th>
                  <th className="px-4 py-3 text-right font-semibold">Estoque</th>
                  <th className="px-4 py-3 text-right font-semibold">Ajuste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filteredSupplies.map((item) => {
                  const isLow = item.quantity <= item.minStock;
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#e2e8f0]">{item.name}</div>
                        {isLow && (
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#ffb4ab]">
                            <AlertTriangle className="h-3 w-3" />
                            <span>Reposição recomendada (mín. {item.minStock})</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#94a3b8]">
                        {item.category}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right text-xs text-[#cbd5e1]">
                        {formatBRL(item.unitCost)}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right font-bold">
                        <span className={isLow ? 'text-[#ffb4ab]' : 'text-[#f472b6]'}>
                          {item.quantity} {item.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Ícone de Lixeira no mesmo alinhamento antes dos sinais de - e + */}
                          {onDeleteSupply && (
                            <button
                              type="button"
                              aria-label={`Excluir ${item.name}`}
                              title={`Excluir insumo ${item.name}`}
                              onClick={() => {
                                if (
                                  typeof window === 'undefined' ||
                                  window.confirm(`Deseja realmente excluir o insumo "${item.name}"?`)
                                ) {
                                  onDeleteSupply(item.id);
                                }
                              }}
                              className="mr-1 flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0F172A] text-[#94a3b8] transition-colors hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Diminuir ${item.name}`}
                            onClick={() => onAdjustSupply(item.id, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0F172A] text-[#e2e8f0] hover:border-[#EC4899]/50"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Aumentar ${item.name}`}
                            onClick={() => onAdjustSupply(item.id, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0F172A] text-[#e2e8f0] hover:border-[#EC4899]/50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Caixa (Financial Ledger) */}
      {activeSubTab === 'caixa' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/8 bg-[#3F465C] p-4">
              <p className="text-xs text-[#94a3b8]">Receita Bruta</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#f472b6]">
                {formatBRL(totalEntradas)}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#3F465C] p-4">
              <p className="text-xs text-[#94a3b8]">Sinais PIX (20%)</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#e2e8f0]">
                {formatBRL(totalSinaisPix)}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#3F465C] p-4">
              <p className="text-xs text-[#94a3b8]">Despesas / Saídas</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#ffb4ab]">
                {formatBRL(totalDespesasComInsumos)}
              </p>
              <p className="mt-1 text-[11px] text-[#cbd5e1]">
                Inclui {formatBRL(totalInsumosValor)} em insumos
              </p>
            </div>
            <div className="rounded-xl border border-[#EC4899]/40 bg-[#3F465C] p-4">
              <p className="text-xs text-[#cbd5e1]">Saldo Líquido em Caixa</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#e2e8f0]">
                {formatBRL(saldoLiquido)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-[#e2e8f0]">
              Movimentações Financeiras
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtro de data do caixa"
                value={cashDateFilter}
                onChange={(e) => setCashDateFilter(e.target.value as DatePeriodFilter)}
                className="h-10 rounded-lg border border-[#EC4899] bg-[#F472B6] px-2.5 text-xs font-semibold text-black focus:outline-none"
              >
                <option value="todos">Filtros</option>
                <option value="dia">Dia</option>
                <option value="semana">Semana</option>
                <option value="mes">Mês</option>
                <option value="ano">Ano</option>
                <option value="cancelados">Cancelados</option>
              </select>

              <select
                aria-label="Filtro de tipo do caixa"
                value={cashTypeFilter}
                onChange={(e) => setCashTypeFilter(e.target.value as 'todos' | 'entrada' | 'saida' | 'saldo' | 'cancelados')}
                className="h-10 rounded-lg border border-[#EC4899] bg-[#F472B6] px-2.5 text-xs font-semibold text-black focus:outline-none"
              >
                <option value="todos">Movimentação</option>
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
                <option value="saldo">Saldo</option>
                <option value="cancelados">Cancelados</option>
              </select>

              <span className="inline-flex h-10 items-center rounded-lg border border-white/10 bg-[#0F172A] px-2.5 font-mono-tabular text-[11px] font-semibold text-emerald-300">
                Entrada: {formatBRL(filteredCashEntradas)}
              </span>
              <span className="inline-flex h-10 items-center rounded-lg border border-white/10 bg-[#0F172A] px-2.5 font-mono-tabular text-[11px] font-semibold text-rose-300">
                Saída: {formatBRL(filteredCashSaidas)}
              </span>
              <span className="inline-flex h-10 items-center rounded-lg border border-[#EC4899]/40 bg-[#0F172A] px-2.5 font-mono-tabular text-[11px] font-bold text-[#f472b6]">
                Saldo: {formatBRL(filteredCashSaldo)}
              </span>

              <button
                type="button"
                onClick={() => setShowNewTx((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#EC4899] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F472B6]"
              >
                <Plus className="h-4 w-4 text-white" />
                <span>Lançar Movimentação</span>
              </button>
            </div>
          </div>

          {showNewTx && (
            <form
              onSubmit={handleCreateTx}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-[#EC4899]/40 bg-[#3F465C] p-3"
            >
              {/* 2.1 Data */}
              <input
                type="date"
                aria-label="Data do lançamento"
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="h-9 w-32 rounded-lg border border-white/10 bg-[#0F172A] px-2 text-[11px] text-[#e2e8f0]"
              />

              {/* 2.2 Tipo: Caixa, Despesas Fixas, Despesas Variáveis, Estorno */}
              <select
                aria-label="Tipo de movimentação"
                value={txForm.type}
                onChange={(e) =>
                  setTxForm((p) => ({
                    ...p,
                    type: e.target.value as CashTransaction['type'],
                  }))
                }
                className="h-9 w-36 rounded-lg border border-white/10 bg-[#0F172A] px-2 text-[11px] text-[#e2e8f0]"
              >
                <option value="entrada_saldo">Caixa</option>
                <option value="despesa">Despesas Fixas</option>
                <option value="despesa">Despesas Variáveis</option>
                <option value="despesa">Estorno</option>
              </select>

              {/* 2.3 Categoria: Aluguel, Água, Luz, Telefone, Pagamentos, Despesas */}
              <select
                aria-label="Categoria da movimentação"
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) {
                    setTxForm((p) => ({
                      ...p,
                      description: p.description ? `${val} - ${p.description}` : val,
                    }));
                  }
                }}
                defaultValue=""
                className="h-9 w-32 rounded-lg border border-white/10 bg-[#0F172A] px-2 text-[11px] text-[#e2e8f0]"
              >
                <option value="" disabled>
                  Categoria
                </option>
                <option value="Aluguel">Aluguel</option>
                <option value="Água">Água</option>
                <option value="Luz">Luz</option>
                <option value="Telefone">Telefone</option>
                <option value="Pagamentos">Pagamentos</option>
                <option value="Despesas">Despesas</option>
              </select>

              {/* 2.4 Espaço para Descrição + Lixeira para limpar */}
              <div className="flex flex-1 min-w-[160px] items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Descrição..."
                  value={txForm.description}
                  onChange={(e) =>
                    setTxForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0F172A] px-2.5 text-[11px] text-[#e2e8f0]"
                />
                <button
                  type="button"
                  title="Limpar descrição e valor"
                  aria-label="Limpar descrição e valor"
                  onClick={() =>
                    setTxForm((p) => ({ ...p, description: '', amount: '' }))
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0F172A] text-[#94a3b8] hover:border-rose-500/50 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <input
                type="number"
                step="0.01"
                placeholder="R$"
                value={txForm.amount}
                onChange={(e) =>
                  setTxForm((p) => ({ ...p, amount: e.target.value }))
                }
                className="font-mono-tabular h-9 w-24 rounded-lg border border-white/10 bg-[#0F172A] px-2 text-[11px] text-[#e2e8f0]"
              />

              {/* 2.5 Botão Registrar diminuído */}
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#EC4899] px-3 text-[11px] font-bold text-white shadow-sm hover:bg-[#F472B6]"
              >
                Registrar
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-white/8 bg-[#3F465C]">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="border-b border-white/8 text-xs text-[#94a3b8]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Descrição</th>
                  <th className="px-4 py-3 font-semibold">Método</th>
                  <th className="px-4 py-3 text-right font-semibold">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3 text-[#e2e8f0]">
                      <div>{tx.description}</div>
                      <div className="font-mono-tabular text-[11px] text-[#71717a]">
                        {new Date(tx.createdAtIso).toLocaleString('pt-BR')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#cbd5e1]">
                      {tx.method}
                    </td>
                    <td
                      className={`font-mono-tabular px-4 py-3 text-right font-bold ${
                        tx.type === 'despesa' ? 'text-[#ffb4ab]' : 'text-[#f472b6]'
                      }`}
                    >
                      {tx.type === 'despesa' ? '- ' : '+ '}
                      {formatBRL(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Central WhatsApp (Clientes & Cabeleireiras) */}
      {activeSubTab === 'whatsapp' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-white/8 bg-[#3F465C] p-5">
            <h2 className="font-display text-base font-bold text-[#e2e8f0]">
              Fluxo Integrado de Notificações WhatsApp
            </h2>
            <p className="mt-1 text-xs text-[#94a3b8]">
              Cada reserva gera automaticamente mensagens formatadas para o <strong>Cliente</strong> (comprovante + saldo) e para o <strong>Cabeleireira</strong> (alerta de cadeira). Quando a variável de ambiente do Webhook API estiver configurada, o disparo ocorre em segundo plano; caso contrário, os links instantâneos ficam disponíveis aqui.
            </p>
          </div>

          {whatsappLogs.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#3F465C] p-10 text-center text-sm text-[#94a3b8]">
              Nenhuma notificação WhatsApp disparada ainda nesta sessão. Confirme um agendamento ou clique em &quot;WhatsApp Cliente / Cabeleireira&quot; na aba Próximos.
            </div>
          ) : (
            <div className="space-y-3">
              {whatsappLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/8 bg-[#3F465C] p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#f472b6]">
                        {log.recipientRole === 'cliente' ? 'Cliente' : 'Cabeleireira'}:{' '}
                        {log.recipientName}
                      </span>
                      <span className="font-mono-tabular text-[#94a3b8]">
                        · {log.recipientPhone} · {log.channel === 'webhook' ? 'API Webhook' : 'wa.me'}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs text-[#cbd5e1]">
                      {log.messagePreview}
                    </p>
                  </div>

                  <a
                    href={log.waMeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#EC4899]/45 bg-[#0F172A] px-3.5 text-xs font-semibold text-[#f472b6] hover:bg-[#EC4899]/15"
                  >
                    <span>Abrir WhatsApp</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: Clube VIP & Google Drive Backup (Barbearia_Gestão_App_V1) */}
      {activeSubTab === 'drive' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Clube VIP Loyalty Card */}
          <div className="space-y-4 rounded-xl border border-[#EC4899]/45 bg-[#3F465C] p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#f472b6] uppercase">
                  Clube VIP SalãoChic
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#e2e8f0]">
                  Nível {userTier}
                </h2>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F472B6]/45 bg-[#EC4899]/15 text-[#F472B6]">
                <Award className="h-5 w-5" />
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2.5 pt-2">
              {Array.from({ length: 10 }).map((_, idx) => {
                const earned = idx < progressStamps || (userStamps >= 10 && progressStamps === 0);
                return (
                  <div
                    key={idx}
                    className={`flex h-12 items-center justify-center rounded-lg border font-mono-tabular text-xs font-bold ${
                      earned
                        ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A]'
                        : 'border-white/10 bg-[#0F172A] text-[#71717a]'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-white/8 pt-4">
              <div className="flex justify-between text-xs">
                <span className="text-[#94a3b8]">Selos acumulados</span>
                <span className="font-mono-tabular font-bold text-[#f472b6]">
                  {userStamps} selos
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#0F172A]">
                <div
                  className="h-full bg-[#EC4899] transition-all"
                  style={{ width: `${Math.min(100, (progressStamps / 10) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-[#94a3b8]">
                Complete 10 selos para desbloquear 1 Corte Cortesia na SalãoChic.
              </p>
            </div>
          </div>

          {/* Google Drive Backup & Antigravity Handoff */}
          <div className="space-y-4 rounded-xl border border-white/8 bg-[#3F465C] p-6 lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#f472b6] uppercase">
                  Google Drive & Antigravity
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#e2e8f0]">
                  Pasta: {DRIVE_FOLDER_NAME}
                </h2>
                <p className="mt-1 text-xs text-[#94a3b8]">
                  Salva toda a estrutura criada (JSON completo do sistema, especificação técnica de handoff para o Antigravity e relatório financeiro CSV) diretamente no seu Google Drive.
                </p>
              </div>
            </div>

            {!isSignedIn ? (
              <div className="space-y-3 rounded-lg border border-white/8 bg-[#0F172A] p-4">
                <p className="text-xs text-[#cbd5e1]">
                  Conecte sua conta Google para criar a pasta{' '}
                  <strong className="text-[#f472b6]">{DRIVE_FOLDER_NAME}</strong> no seu Drive.
                </p>
                <GoogleSignInButton
                  onClick={onGoogleLogin}
                  loading={authLoading}
                  label="Conectar Google Drive"
                />
              </div>
            ) : (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={onOpenDriveSyncModal}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#EC4899] px-5 text-sm font-bold text-white shadow-sm hover:bg-[#F472B6]"
                >
                  <FolderUp className="h-4 w-4 text-white" />
                  <span>Salvar Estrutura em {DRIVE_FOLDER_NAME}</span>
                </button>

                {driveError && (
                  <p className="rounded-lg border border-[#ffb4ab]/35 bg-[#93000a]/30 p-3 text-xs text-[#ffdad6]">
                    {driveError}
                  </p>
                )}

                {driveSyncResult && (
                  <div className="space-y-3 rounded-lg border border-[#EC4899]/40 bg-[#0F172A] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#f472b6]">
                        <CheckCircle2 className="h-4 w-4" />
                        Estrutura salva com sucesso no Google Drive!
                      </span>
                      <a
                        href={driveSyncResult.folderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#e2e8f0] underline hover:text-[#f472b6]"
                      >
                        <span>Abrir Pasta no Drive</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    <ul className="space-y-2 border-t border-white/8 pt-3 text-xs">
                      {driveSyncResult.files.map((file) => (
                        <li
                          key={file.id}
                          className="flex items-center justify-between gap-2 text-[#cbd5e1]"
                        >
                          <span className="truncate">{file.name}</span>
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 text-[#f472b6] hover:underline"
                            >
                              Abrir
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
