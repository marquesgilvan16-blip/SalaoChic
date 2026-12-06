'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  ShieldCheck,
  Scissors,
  Copy,
  Check,
  Banknote,
  CreditCard,
  QrCode,
  Clock,
  MessageSquare,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import {
  AppointmentRecord,
  BarberProfile,
  PaymentMethod,
  ProductAddon,
  ServiceItem,
  formatBRL,
} from '@/lib/types';

interface WhatsAppDispatchSummary {
  role: 'cliente' | 'cabeleireira';
  recipientName: string;
  phone: string;
  waMeUrl: string;
  channel: 'webhook' | 'wa_me';
  status: 'enviado' | 'link_gerado';
}

interface PixPaymentViewProps {
  selectedServices: ServiceItem[];
  selectedAddons: ProductAddon[];
  barber: BarberProfile;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  isSubmitting: boolean;
  confirmedAppointment: AppointmentRecord | null;
  whatsappDispatches: WhatsAppDispatchSummary[];
  onBack: () => void;
  onConfirmPayment: (method: PaymentMethod) => Promise<void>;
  onResetAndBookAnother: () => void;
  onGoToAdmin: () => void;
}

export default function PixPaymentView({
  selectedServices,
  selectedAddons,
  barber,
  date,
  time,
  clientName,
  clientPhone,
  isSubmitting,
  confirmedAppointment,
  whatsappDispatches,
  onBack,
  onConfirmPayment,
  onResetAndBookAnother,
  onGoToAdmin,
}: PixPaymentViewProps) {
  const [method, setMethod] = useState<PaymentMethod>('PIX');
  const [secondsLeft, setSecondsLeft] = useState(516); // 08:36 min
  const [discountPercent, setDiscountPercent] = useState<number>(10);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [brCode, setBrCode] = useState<string>(
    '00020126580014br.gov.bcb.pix0136SalãoChic.reservas@barbearia.com.br'
  );
  const [copied, setCopied] = useState(false);

  const servicesTotal = selectedServices.reduce((s, i) => s + i.price, 0);
  const addonsTotal = selectedAddons.reduce((s, p) => s + p.price, 0);
  const subtotal = Number((servicesTotal + addonsTotal).toFixed(2));
  const discountAmount = Number(
    (subtotal * (isNaN(discountPercent) ? 0 : discountPercent) / 100).toFixed(2)
  );
  const grandTotal = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
  const depositAmount = grandTotal;
  const remainingAmount = 0;

  useEffect(() => {
    if (confirmedAppointment) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [confirmedAppointment]);

  useEffect(() => {
    let cancelled = false;
    async function loadPix() {
      try {
        const res = await fetch('/api/pix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: depositAmount > 0 ? depositAmount : 20.6,
            code: 'SalãoChic',
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          brCode: string;
          qrDataUrl: string;
        };
        if (!cancelled) {
          setBrCode(data.brCode);
          setQrDataUrl(data.qrDataUrl);
        }
      } catch (err) {
        console.error('Erro ao carregar QR Code PIX:', err);
      }
    }
    loadPix();
    return () => {
      cancelled = true;
    };
  }, [depositAmount]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleCopyPix = async () => {
    try {
      await navigator.clipboard.writeText(brCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (confirmedAppointment) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-xl border border-[#EC4899]/50 bg-[#3F465C] p-6 shadow-[0_0_28px_-6px_rgba(217,119,6,0.28)]">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EC4899] text-[#0F172A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono-tabular text-xs font-semibold text-[#f472b6]">
                Reserva {confirmedAppointment.code} · Confirmada
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#e2e8f0]">
                Cadeira Garantida na SalãoChic
              </h1>
              <p className="mt-1 text-sm text-[#94a3b8]">
                {confirmedAppointment.serviceTitle}
                {confirmedAppointment.addonTitle
                  ? ` + ${confirmedAppointment.addonTitle}`
                  : ''}{' '}
                com {confirmedAppointment.barberName} em {confirmedAppointment.date} às{' '}
                {confirmedAppointment.time}.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 rounded-lg border border-white/8 bg-[#0F172A] p-4 sm:grid-cols-3">
            <div>
              <p className="text-[11px] text-[#94a3b8]">Total do Ritual</p>
              <p className="font-mono-tabular text-base font-bold text-[#e2e8f0]">
                {formatBRL(confirmedAppointment.totalAmount)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#94a3b8]">
                Sinal ({confirmedAppointment.paymentMethod})
              </p>
              <p className="font-mono-tabular text-base font-bold text-[#f472b6]">
                {formatBRL(confirmedAppointment.depositAmount)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#94a3b8]">Saldo no Balcão</p>
              <p className="font-mono-tabular text-base font-bold text-[#e2e8f0]">
                {formatBRL(confirmedAppointment.remainingAmount)}
              </p>
            </div>
          </div>

          {/* WhatsApp Notification Center for Client & Barber */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#EC4899]" />
              <h2 className="font-display text-sm font-semibold text-[#e2e8f0]">
                Notificações WhatsApp (Cliente & Cabeleireira)
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {whatsappDispatches.map((d) => (
                <div
                  key={d.role}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-white/10 bg-[#0F172A] p-3.5"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#f472b6]">
                      {d.role === 'cliente' ? 'Cliente' : 'Cabeleireira'} · {d.recipientName}
                    </p>
                    <p className="font-mono-tabular mt-0.5 text-[11px] text-[#94a3b8]">
                      {d.phone} ·{' '}
                      {d.status === 'enviado'
                        ? 'Enviado via API Webhook'
                        : 'Pronto para envio instantâneo'}
                    </p>
                  </div>
                  <a
                    href={d.waMeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#EC4899]/45 bg-[#3F465C] px-3 text-xs font-semibold text-[#f472b6] transition-colors hover:bg-[#EC4899]/15"
                  >
                    <span>
                      {d.role === 'cliente'
                        ? 'Abrir Comprovante no WhatsApp'
                        : 'Notificar Cabeleireira no WhatsApp'}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onGoToAdmin}
              className="h-11 flex-1 rounded-lg bg-[#EC4899] px-4 text-sm font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6]"
            >
              Acompanhar no Painel Admin
            </button>
            <button
              type="button"
              onClick={onResetAndBookAnother}
              className="h-11 flex-1 rounded-lg border border-white/10 bg-[#0F172A] px-4 text-sm font-semibold text-[#e2e8f0] hover:bg-[#27272a]"
            >
              Novo Agendamento
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar para horários"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#3F465C] text-[#e2e8f0] hover:border-[#EC4899]/50"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <p className="text-xs font-semibold text-[#f472b6] uppercase">
              Pagamento · Sinal de Reserva
            </p>
            <h1 className="font-display text-2xl font-bold text-[#e2e8f0]">
              Garantia & Confirmação
            </h1>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 text-xs font-medium text-[#cbd5e1] sm:flex">
          <ShieldCheck className="h-4 w-4 text-[#EC4899]" />
          <span>Ambiente Seguro SalãoChic</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Ritual Summary */}
        <div className="space-y-4 rounded-xl border border-white/8 bg-[#3F465C] p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-[#94a3b8] uppercase">
                Resumo do Ritual
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-[#e2e8f0]">
                {selectedServices.map((s) => s.title).join(' + ')}
                {selectedAddons.length > 0
                  ? ` + ${selectedAddons.map((a) => a.title).join(', ')}`
                  : ''}
              </h2>
              <p className="mt-1 text-xs text-[#cbd5e1]">
                {barber.name} · {date} às {time}
              </p>
              <p className="mt-0.5 text-xs text-[#94a3b8]">
                Cliente: {clientName} · {clientPhone}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EC4899]/35 bg-[#EC4899]/12 text-[#f472b6]">
              <Scissors className="h-4 w-4" />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/8 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#94a3b8]">Valor Total dos Serviços</span>
              <span className="font-mono-tabular font-semibold text-[#e2e8f0]">
                {formatBRL(grandTotal)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#EC4899]/40 bg-[#EC4899]/12 p-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#f472b6]">Desconto</span>
                  <div className="flex items-center gap-1 rounded bg-[#0F172A] px-2 py-0.5 border border-white/10">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(Number(e.target.value))}
                      className="font-mono-tabular w-10 bg-transparent text-center text-xs font-bold text-[#f472b6] focus:outline-none"
                    />
                    <span className="text-xs font-bold text-[#f472b6]">%</span>
                  </div>
                </div>
                <p className="text-[11px] text-[#cbd5e1]">
                  Aplicado sobre o subtotal
                </p>
              </div>
              <span className="font-mono-tabular text-xl font-bold text-[#f472b6]">
                - {formatBRL(discountAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-[#94a3b8]">Subtotal</span>
              <span className="font-mono-tabular font-semibold text-[#e2e8f0]">
                {formatBRL(subtotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Payment Methods & PIX QR */}
        <div className="space-y-4 rounded-xl border border-white/8 bg-[#3F465C] p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#e2e8f0]">
              Forma de Pagamento
            </h2>
            <span className="font-mono-tabular text-xs font-semibold text-[#f472b6]">
              {formatBRL(grandTotal)} a liquidar
            </span>
          </div>

          {/* PIX Instantâneo Option */}
          <div
            className={`rounded-xl border transition-colors ${
              method === 'PIX'
                ? 'border-[#EC4899] bg-[#0F172A]'
                : 'border-white/8 bg-[#0F172A]'
            }`}
          >
            <button
              type="button"
              onClick={() => setMethod('PIX')}
              className="flex w-full items-center justify-between gap-3 p-4 text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EC4899]/15 text-[#f472b6]">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[#e2e8f0]">
                    PIX Instantâneo · Mais rápido
                  </p>
                  <p className="text-xs text-[#94a3b8]">
                    Aprovação imediata e disparo automático no WhatsApp
                  </p>
                </div>
              </div>
              <span
                className={`h-4 w-4 rounded-full border-2 ${
                  method === 'PIX'
                    ? 'border-[#EC4899] bg-[#EC4899]'
                    : 'border-[#71717a]'
                }`}
              />
            </button>

            {method === 'PIX' && (
              <div className="space-y-4 border-t border-white/8 p-4">
                <div className="flex items-center justify-between rounded-lg bg-[#3F465C] px-3 py-2 text-xs">
                  <span className="text-[#cbd5e1]">Vaga reservada temporariamente</span>
                  <span className="font-mono-tabular flex items-center gap-1 font-semibold text-[#f472b6]">
                    <Clock className="h-3.5 w-3.5" />
                    {mins}:{secs} min
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center gap-3 py-2">
                  <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-xl bg-white p-2">
                    {qrDataUrl ? (
                      <Image
                        src={qrDataUrl}
                        alt="QR Code PIX SalãoChic"
                        width={176}
                        height={176}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <QrCode className="h-24 w-24 text-[#0F172A]" />
                    )}
                  </div>
                  <p className="text-center text-xs text-[#94a3b8]">
                    Aponte a câmera do aplicativo do seu banco
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-[#94a3b8] uppercase">
                    Chave Copia e Cola
                  </label>
                  <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#0F172A] p-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      readOnly
                      value={brCode}
                      className="font-mono-tabular h-10 flex-1 truncate rounded-lg border border-white/10 bg-[#3F465C] px-3 text-xs text-[#cbd5e1] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyPix}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#EC4899]/45 bg-[#3F465C] px-4 text-xs font-semibold text-[#f472b6] hover:bg-[#EC4899]/15"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Dinheiro */}
          <button
            type="button"
            onClick={() => setMethod('Especie')}
            className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
              method === 'Especie'
                ? 'border-[#EC4899] bg-[#EC4899]/10'
                : 'border-white/8 bg-[#0F172A] hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#3F465C] text-[#cbd5e1]">
                <Banknote className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-[#e2e8f0]">
                  Pagar em Dinheiro
                </p>
                <p className="text-xs text-[#94a3b8]">
                  Pagamento presencial com reserva garantida
                </p>
              </div>
            </div>
            <span
              className={`h-4 w-4 rounded-full border-2 ${
                method === 'Especie'
                  ? 'border-[#EC4899] bg-[#EC4899]'
                  : 'border-[#71717a]'
              }`}
            />
          </button>

          {/* Cartão */}
          <button
            type="button"
            onClick={() => setMethod('Cartao')}
            className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
              method === 'Cartao'
                ? 'border-[#EC4899] bg-[#EC4899]/10'
                : 'border-white/8 bg-[#0F172A] hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#3F465C] text-[#cbd5e1]">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-[#e2e8f0]">
                  Cartão Débito / Crédito
                </p>
                <p className="text-xs text-[#94a3b8]">
                  Aproximação na maquininha ou reserva online
                </p>
              </div>
            </div>
            <span
              className={`h-4 w-4 rounded-full border-2 ${
                method === 'Cartao'
                  ? 'border-[#EC4899] bg-[#EC4899]'
                  : 'border-[#71717a]'
              }`}
            />
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirmPayment(method)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#f472b6] px-5 text-sm font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {isSubmitting
                ? 'Confirmando Reserva e WhatsApp...'
                : `Confirmar Pagamento (${formatBRL(grandTotal)})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
