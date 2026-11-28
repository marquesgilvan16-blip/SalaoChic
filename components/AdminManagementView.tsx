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
    target: 'cliente' | 'barbeiro'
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

  const upcomingAppointments = appointments.filter(
    (a) =>
      a.status === 'aguardando_sinal' ||
      a.status === 'confirmado' ||
      a.status === 'em_atendimento'
  );
  const historyAppointments = appointments.filter(
    (a) => a.status === 'concluido' || a.status === 'cancelado'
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
  const saldoLiquido = totalEntradas - totalDespesas;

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

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-12">
        <div className="rounded-xl border border-[#D97706]/50 bg-[#18181b] p-6 text-center space-y-6 shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D97706]/15 text-[#ffb77d]">
            <Lock className="h-7 w-7 text-[#D97706]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl font-bold text-[#e4e1e6]">
              Área Restrita · Administração
            </h1>
            <p className="text-xs text-[#a1a1aa] leading-relaxed">
              Para acessar o painel administrativo da CorteFino, é necessário realizar o login com uma conta Google autorizada de Administrador.
            </p>
          </div>

          <div className="pt-2">
            <GoogleSignInButton
              onClick={onGoogleLogin}
              loading={authLoading}
              label="Entrar como Administrador (Google)"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#e4e1e6] sm:text-3xl">
            Administração CorteFino
          </h1>
          <p className="mt-1 text-sm text-[#a1a1aa]">
            Acompanhamento ao vivo de atendimentos, insumos, caixa, WhatsApp e Drive
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!isAdmin && isSignedIn && (
            <span className="text-xs text-[#dbc2b0]">
              Modo Demonstração · Login admin: {userEmail}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenDriveSyncModal}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white transition-colors hover:bg-[#F59E0B] whitespace-nowrap shadow-sm"
          >
            <FolderUp className="h-4 w-4 text-white" />
            <span>Salvar no Drive</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/8 pb-4">
        {subTabs.map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubTab(tab.id)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#D97706] bg-[#D97706]/15 text-[#ffb77d]'
                  : 'border-white/8 bg-[#18181b] text-[#a1a1aa] hover:border-white/20 hover:text-[#e4e1e6]'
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
      </div>

      {/* TAB 1: Próximos (Task & Appointment Workflow) */}
      {activeSubTab === 'proximos' && (
        <div className="space-y-4">
          {upcomingAppointments.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#18181b] p-10 text-center">
              <CalendarClock className="mx-auto h-8 w-8 text-[#71717a]" />
              <p className="mt-3 font-display text-base font-semibold text-[#e4e1e6]">
                Nenhum atendimento pendente na fila
              </p>
              <p className="mt-1 text-xs text-[#a1a1aa]">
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
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/8 bg-[#18181b] p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs text-[#a1a1aa]">
                            {apt.code} · {apt.date}
                          </span>
                          <span className={`font-mono-tabular text-[14.5px] font-extrabold px-2 py-0.5 rounded transition-colors ${
                            apt.status === 'em_atendimento'
                              ? 'bg-[#D97706] text-black shadow-[0_0_12px_rgba(217,119,6,0.6)]'
                              : 'bg-white/10 text-[#ffb77d]'
                          }`}>
                            {apt.time}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            apt.status === 'aguardando_sinal'
                              ? 'bg-amber-500/20 text-amber-400 font-bold'
                              : 'text-[#a1a1aa]'
                          }`}>
                            Pendente
                          </span>
                          <span className="text-[#71717a]">·</span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            apt.status === 'concluido'
                              ? 'bg-emerald-500/20 text-emerald-400 font-bold'
                              : 'text-[#a1a1aa]'
                          }`}>
                            Concluído
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-bold text-[#e4e1e6]">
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
                          <p className="mt-0.5 text-xs text-[#a1a1aa]">
                            Cliente: <strong className="text-[#e4e1e6]">{apt.clientName}</strong> ·{' '}
                            <span className="font-mono-tabular">{apt.clientPhone}</span>
                          </p>
                          <p className="text-xs text-[#a1a1aa]">
                            Barbeiro: {apt.barberName}
                          </p>
                        </div>

                        <div className="text-right">
                          <div className="font-mono-tabular text-base font-bold text-[#e4e1e6]">
                            {formatBRL(apt.totalAmount)}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#ffb77d]">
                            Sinal: {formatBRL(apt.depositAmount)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Workflow Action Buttons na ordem exata solicitada: Iniciar Cadeira, Concluído, Pendente, Cancelado, Cliente e Barbeiro */}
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
                              ? 'bg-[#D97706] text-white shadow-[0_0_12px_rgba(217,119,6,0.6)]'
                              : 'bg-[#D97706] text-white hover:bg-[#F59E0B]'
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
                              : 'border border-white/10 bg-[#131316] text-[#a1a1aa] hover:border-rose-500/40 hover:text-rose-400'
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
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs font-semibold text-[#dbc2b0] transition-colors hover:border-[#D97706]/50 hover:text-[#ffb77d]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-[#D97706]" />
                          <span>Cliente</span>
                          <ExternalLink className="h-3 w-3 opacity-70" />
                        </a>

                        {/* 6. Barbeiro (WhatsApp) */}
                        <a
                          href={barberWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onSendWhatsApp(apt, 'barbeiro')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs font-semibold text-[#dbc2b0] transition-colors hover:border-[#D97706]/50 hover:text-[#ffb77d]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-[#D97706]" />
                          <span>Barbeiro</span>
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
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#e4e1e6]">
              Histórico Recente
            </h2>
            <span className="font-mono-tabular text-xs text-[#ffb77d]">
              {historyAppointments.length} registros
            </span>
          </div>

          {historyAppointments.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#18181b] p-10 text-center text-sm text-[#a1a1aa]">
              Nenhuma sessão concluída ou cancelada ainda.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {historyAppointments.map((apt) => (
                <article
                  key={apt.id}
                  className="space-y-3 rounded-xl border border-white/8 bg-[#18181b] p-5"
                >
                  <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
                    <span className="font-mono-tabular">
                      {apt.code} · {apt.date} · {apt.time}
                    </span>
                    <span className="font-semibold text-[#e4e1e6]">
                      {STATUS_LABELS[apt.status]}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#e4e1e6]">
                        {apt.serviceTitle}
                      </h3>
                      <p className="text-xs text-[#a1a1aa]">
                        Barbeiro: {apt.barberName} · Cliente: {apt.clientName}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#e4e1e6]">
                      {formatBRL(apt.totalAmount)}
                    </span>
                  </div>

                  {apt.loyaltyCredited && (
                    <div className="flex items-center justify-between rounded-lg border border-[#D97706]/35 bg-[#D97706]/10 px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#ffb77d]">
                        <Sparkles className="h-3.5 w-3.5" />
                        +1 Selo de Fidelidade Adicionado!
                      </span>
                      <span className="font-display font-bold tracking-wide text-[#ffb77d]">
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
              <h2 className="font-display text-lg font-semibold text-[#e4e1e6]">
                Fila de Espera (Vagas Abertas)
              </h2>
              <p className="text-xs text-[#a1a1aa]">
                Clientes aguardando liberação de horários. Chame o cliente pelo WhatsApp para preencher a vaga.
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-[#ffb77d]">
              {waitlist.length} na fila
            </span>
          </div>

          {waitlist.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#18181b] p-10 text-center">
              <BellRing className="mx-auto h-8 w-8 text-[#71717a]" />
              <p className="mt-3 font-display text-base font-semibold text-[#e4e1e6]">
                Nenhum cliente na fila de espera no momento
              </p>
              <p className="mt-1 text-xs text-[#a1a1aa]">
                Quando clientes se cadastrarem pela agenda ou você registrar desistências, eles aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {waitlist.map((item) => {
                const callMsg = buildWaitlistCallWhatsAppMessage(item, 'Horário Liberado');
                const waUrl = buildWaMeLink(item.clientPhone, callMsg);

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/8 bg-[#18181b] p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-tabular font-semibold text-[#dbc2b0]">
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
                            <h3 className="font-display text-base font-bold text-[#e4e1e6]">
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
                          <p className="mt-0.5 text-xs text-[#a1a1aa]">
                            WhatsApp: <span className="font-mono-tabular text-[#dbc2b0]">{item.clientPhone}</span>
                          </p>
                          <p className="text-xs text-[#a1a1aa]">
                            Serviço: <strong className="text-[#e4e1e6]">{item.serviceTitle}</strong> · Barbeiro: {item.barberName}
                          </p>
                          {item.notes && (
                            <p className="mt-1 text-xs italic text-[#dbc2b0]">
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
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D97706] px-3.5 text-xs font-bold text-[#131316] transition-colors hover:bg-[#F59E0B]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Chamar para Vaga Aberta</span>
                      </a>

                      {item.status !== 'atendido' && (
                        <button
                          type="button"
                          onClick={() => onUpdateWaitlistStatus(item.id, 'atendido')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs font-medium text-[#dbc2b0] hover:text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                          <span>Marcar Atendido</span>
                        </button>
                      )}

                      {item.status !== 'cancelado' && (
                        <button
                          type="button"
                          onClick={() => onUpdateWaitlistStatus(item.id, 'cancelado')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs font-medium text-[#a1a1aa] hover:text-rose-400"
                        >
                          <XCircle className="h-3.5 w-3.5" />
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
              <h2 className="font-display text-lg font-semibold text-[#e4e1e6]">
                Controle de Insumos & Estoque
              </h2>
              <p className="text-xs text-[#a1a1aa]">
                Baixa automática ao concluir atendimentos com serviços e adicionais.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewSupply((v) => !v)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F59E0B]"
            >
              <Plus className="h-4 w-4 text-white" />
              <span>Novo Insumo</span>
            </button>
          </div>

          {showNewSupply && (
            <form
              onSubmit={handleCreateSupply}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#D97706]/40 bg-[#18181b] p-4 sm:grid-cols-6"
            >
              <input
                type="text"
                placeholder="Nome do insumo"
                value={supplyForm.name}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, name: e.target.value }))
                }
                className="h-10 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs text-[#e4e1e6] sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Categoria"
                value={supplyForm.category}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, category: e.target.value }))
                }
                className="h-10 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs text-[#e4e1e6]"
              />
              <input
                type="number"
                placeholder="Qtd"
                value={supplyForm.quantity}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, quantity: e.target.value }))
                }
                className="font-mono-tabular h-10 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs text-[#e4e1e6]"
              />
              <input
                type="number"
                placeholder="Mínimo"
                value={supplyForm.minStock}
                onChange={(e) =>
                  setSupplyForm((p) => ({ ...p, minStock: e.target.value }))
                }
                className="font-mono-tabular h-10 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs text-[#e4e1e6]"
              />
              <button
                type="submit"
                className="h-10 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F59E0B]"
              >
                Salvar Item
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-white/8 bg-[#18181b]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-white/8 text-xs text-[#a1a1aa]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Categoria</th>
                  <th className="px-4 py-3 text-right font-semibold">Custo Unit.</th>
                  <th className="px-4 py-3 text-right font-semibold">Estoque</th>
                  <th className="px-4 py-3 text-right font-semibold">Ajuste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {supplies.map((item) => {
                  const isLow = item.quantity <= item.minStock;
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#e4e1e6]">{item.name}</div>
                        {isLow && (
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#ffb4ab]">
                            <AlertTriangle className="h-3 w-3" />
                            <span>Reposição recomendada (mín. {item.minStock})</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#a1a1aa]">
                        {item.category}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right text-xs text-[#dbc2b0]">
                        {formatBRL(item.unitCost)}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right font-bold">
                        <span className={isLow ? 'text-[#ffb4ab]' : 'text-[#ffb77d]'}>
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
                              className="mr-1 flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#131316] text-[#a1a1aa] transition-colors hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Diminuir ${item.name}`}
                            onClick={() => onAdjustSupply(item.id, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#131316] text-[#e4e1e6] hover:border-[#D97706]/50"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Aumentar ${item.name}`}
                            onClick={() => onAdjustSupply(item.id, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#131316] text-[#e4e1e6] hover:border-[#D97706]/50"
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
            <div className="rounded-xl border border-white/8 bg-[#18181b] p-4">
              <p className="text-xs text-[#a1a1aa]">Receita Bruta</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#ffb77d]">
                {formatBRL(totalEntradas)}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#18181b] p-4">
              <p className="text-xs text-[#a1a1aa]">Sinais PIX (20%)</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#e4e1e6]">
                {formatBRL(totalSinaisPix)}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#18181b] p-4">
              <p className="text-xs text-[#a1a1aa]">Despesas / Saídas</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#ffb4ab]">
                {formatBRL(totalDespesas)}
              </p>
            </div>
            <div className="rounded-xl border border-[#D97706]/40 bg-[#18181b] p-4">
              <p className="text-xs text-[#dbc2b0]">Saldo Líquido em Caixa</p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#e4e1e6]">
                {formatBRL(saldoLiquido)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#e4e1e6]">
              Movimentações Financeiras
            </h2>
            <button
              type="button"
              onClick={() => setShowNewTx((v) => !v)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F59E0B]"
            >
              <Plus className="h-4 w-4 text-white" />
              <span>Lançar Movimentação</span>
            </button>
          </div>

          {showNewTx && (
            <form
              onSubmit={handleCreateTx}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#D97706]/40 bg-[#18181b] p-4 sm:grid-cols-5"
            >
              <input
                type="text"
                placeholder="Descrição do lançamento"
                value={txForm.description}
                onChange={(e) =>
                  setTxForm((p) => ({ ...p, description: e.target.value }))
                }
                className="h-10 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs text-[#e4e1e6] sm:col-span-2"
              />
              <select
                value={txForm.type}
                onChange={(e) =>
                  setTxForm((p) => ({
                    ...p,
                    type: e.target.value as CashTransaction['type'],
                  }))
                }
                className="h-10 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs text-[#e4e1e6]"
              >
                <option value="venda_produto">Venda de Produto</option>
                <option value="entrada_saldo">Saldo Atendimento</option>
                <option value="despesa">Despesa / Compra</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Valor (R$)"
                value={txForm.amount}
                onChange={(e) =>
                  setTxForm((p) => ({ ...p, amount: e.target.value }))
                }
                className="font-mono-tabular h-10 rounded-lg border border-white/10 bg-[#131316] px-3 text-xs text-[#e4e1e6]"
              />
              <button
                type="submit"
                className="h-10 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F59E0B]"
              >
                Registrar
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-white/8 bg-[#18181b]">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="border-b border-white/8 text-xs text-[#a1a1aa]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Descrição</th>
                  <th className="px-4 py-3 font-semibold">Método</th>
                  <th className="px-4 py-3 text-right font-semibold">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3 text-[#e4e1e6]">
                      <div>{tx.description}</div>
                      <div className="font-mono-tabular text-[11px] text-[#71717a]">
                        {new Date(tx.createdAtIso).toLocaleString('pt-BR')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#dbc2b0]">
                      {tx.method}
                    </td>
                    <td
                      className={`font-mono-tabular px-4 py-3 text-right font-bold ${
                        tx.type === 'despesa' ? 'text-[#ffb4ab]' : 'text-[#ffb77d]'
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

      {/* TAB 5: Central WhatsApp (Clientes & Barbeiros) */}
      {activeSubTab === 'whatsapp' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-white/8 bg-[#18181b] p-5">
            <h2 className="font-display text-base font-bold text-[#e4e1e6]">
              Fluxo Integrado de Notificações WhatsApp
            </h2>
            <p className="mt-1 text-xs text-[#a1a1aa]">
              Cada reserva gera automaticamente mensagens formatadas para o <strong>Cliente</strong> (comprovante + saldo) e para o <strong>Barbeiro</strong> (alerta de cadeira). Quando a variável de ambiente do Webhook API estiver configurada, o disparo ocorre em segundo plano; caso contrário, os links instantâneos ficam disponíveis aqui.
            </p>
          </div>

          {whatsappLogs.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#18181b] p-10 text-center text-sm text-[#a1a1aa]">
              Nenhuma notificação WhatsApp disparada ainda nesta sessão. Confirme um agendamento ou clique em &quot;WhatsApp Cliente / Barbeiro&quot; na aba Próximos.
            </div>
          ) : (
            <div className="space-y-3">
              {whatsappLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/8 bg-[#18181b] p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#ffb77d]">
                        {log.recipientRole === 'cliente' ? 'Cliente' : 'Barbeiro'}:{' '}
                        {log.recipientName}
                      </span>
                      <span className="font-mono-tabular text-[#a1a1aa]">
                        · {log.recipientPhone} · {log.channel === 'webhook' ? 'API Webhook' : 'wa.me'}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs text-[#dbc2b0]">
                      {log.messagePreview}
                    </p>
                  </div>

                  <a
                    href={log.waMeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#D97706]/45 bg-[#131316] px-3.5 text-xs font-semibold text-[#ffb77d] hover:bg-[#D97706]/15"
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
          <div className="space-y-4 rounded-xl border border-[#D97706]/45 bg-[#18181b] p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#ffb77d] uppercase">
                  Clube VIP CorteFino
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#e4e1e6]">
                  Nível {userTier}
                </h2>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F59E0B]/45 bg-[#D97706]/15 text-[#F59E0B]">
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
                        ? 'border-[#D97706] bg-[#D97706] text-[#131316]'
                        : 'border-white/10 bg-[#131316] text-[#71717a]'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-white/8 pt-4">
              <div className="flex justify-between text-xs">
                <span className="text-[#a1a1aa]">Selos acumulados</span>
                <span className="font-mono-tabular font-bold text-[#ffb77d]">
                  {userStamps} selos
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#131316]">
                <div
                  className="h-full bg-[#D97706] transition-all"
                  style={{ width: `${Math.min(100, (progressStamps / 10) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-[#a1a1aa]">
                Complete 10 selos para desbloquear 1 Corte Cortesia na CorteFino.
              </p>
            </div>
          </div>

          {/* Google Drive Backup & Antigravity Handoff */}
          <div className="space-y-4 rounded-xl border border-white/8 bg-[#18181b] p-6 lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#ffb77d] uppercase">
                  Google Drive & Antigravity
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#e4e1e6]">
                  Pasta: {DRIVE_FOLDER_NAME}
                </h2>
                <p className="mt-1 text-xs text-[#a1a1aa]">
                  Salva toda a estrutura criada (JSON completo do sistema, especificação técnica de handoff para o Antigravity e relatório financeiro CSV) diretamente no seu Google Drive.
                </p>
              </div>
            </div>

            {!isSignedIn ? (
              <div className="space-y-3 rounded-lg border border-white/8 bg-[#131316] p-4">
                <p className="text-xs text-[#dbc2b0]">
                  Conecte sua conta Google para criar a pasta{' '}
                  <strong className="text-[#ffb77d]">{DRIVE_FOLDER_NAME}</strong> no seu Drive.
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
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#D97706] px-5 text-sm font-bold text-white shadow-sm hover:bg-[#F59E0B]"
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
                  <div className="space-y-3 rounded-lg border border-[#D97706]/40 bg-[#131316] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#ffb77d]">
                        <CheckCircle2 className="h-4 w-4" />
                        Estrutura salva com sucesso no Google Drive!
                      </span>
                      <a
                        href={driveSyncResult.folderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#e4e1e6] underline hover:text-[#ffb77d]"
                      >
                        <span>Abrir Pasta no Drive</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    <ul className="space-y-2 border-t border-white/8 pt-3 text-xs">
                      {driveSyncResult.files.map((file) => (
                        <li
                          key={file.id}
                          className="flex items-center justify-between gap-2 text-[#dbc2b0]"
                        >
                          <span className="truncate">{file.name}</span>
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 text-[#ffb77d] hover:underline"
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
