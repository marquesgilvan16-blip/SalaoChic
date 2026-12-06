'use client';

import React, { useState } from 'react';
import {
  X,
  Clock,
  User,
  Phone,
  Sparkles,
  CheckCircle2,
  BellRing,
} from 'lucide-react';
import {
  BarberProfile,
  CustomerClassification,
  ServiceItem,
  formatPhoneMask,
  getUpcomingDays,
} from '@/lib/types';

interface WaitlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  barbers: BarberProfile[];
  services: ServiceItem[];
  defaultBarberId?: string;
  defaultDate?: string;
  defaultClassification?: CustomerClassification;
  clientName: string;
  clientPhone: string;
  onSubmitWaitlist: (entry: {
    clientName: string;
    clientPhone: string;
    barberId: string;
    barberName: string;
    serviceTitle: string;
    classification: CustomerClassification;
    preferredDate: string;
    preferredPeriod: 'qualquer' | 'manha' | 'tarde' | 'noite';
    notes?: string;
  }) => Promise<void>;
}

export default function WaitlistModal({
  isOpen,
  onClose,
  barbers,
  services,
  defaultBarberId,
  defaultDate,
  defaultClassification = 'adulto',
  clientName: initialName,
  clientPhone: initialPhone,
  onSubmitWaitlist,
}: WaitlistModalProps) {
  const upcomingDays = getUpcomingDays(6);

  const [name, setName] = useState(initialName || '');
  const [phone, setPhone] = useState(initialPhone || '');
  const [barberId, setBarberId] = useState(defaultBarberId || barbers[0]?.id || '');
  const [serviceId, setServiceId] = useState(services[0]?.id || '');
  const [classification, setClassification] = useState<CustomerClassification>(
    defaultClassification
  );
  const [preferredDate, setPreferredDate] = useState(
    defaultDate || upcomingDays[0]?.iso || ''
  );
  const [period, setPeriod] = useState<'qualquer' | 'manha' | 'tarde' | 'noite'>(
    'qualquer'
  );
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    setIsSubmitting(true);
    try {
      const selectedBarber = barbers.find((b) => b.id === barberId);
      const selectedService = services.find((s) => s.id === serviceId);

      await onSubmitWaitlist({
        clientName: name.trim(),
        clientPhone: phone.trim(),
        barberId: barberId || barbers[0]?.id || '',
        barberName: selectedBarber?.name || 'Qualquer Cabeleireira',
        serviceTitle: selectedService?.title || 'Corte e Alinhamento',
        classification,
        preferredDate,
        preferredPeriod: period,
        notes: notes.trim() || undefined,
      });

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 2200);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl border border-[#EC4899]/40 bg-[#3F465C] p-6 shadow-2xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-[#94a3b8] hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EC4899]/20 text-[#f472b6]">
            <BellRing className="h-6 w-6 text-[#EC4899]" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#e2e8f0]">
              Fila de Espera · Notificação de Vagas
            </h2>
            <p className="text-xs text-[#94a3b8]">
              Avisamos instantaneamente via WhatsApp se houver desistência ou vaga aberta.
            </p>
          </div>
        </div>

        {isSuccess ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#22c55e]" />
            <h3 className="font-display text-base font-bold text-[#e2e8f0]">
              Você está na Fila de Espera!
            </h3>
            <p className="text-xs text-[#94a3b8]">
              Assim que um horário for liberado para{' '}
              <strong className="text-[#f472b6]">{preferredDate}</strong>, enviaremos um
              alerta com link direto no seu WhatsApp!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Classificação do Cliente */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#cbd5e1]">
                Classificação do Atendimento
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setClassification('adulto')}
                  className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-all ${
                    classification === 'adulto'
                      ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A] font-bold'
                      : 'border-white/10 bg-[#0F172A] text-[#94a3b8]'
                  }`}
                >
                  Adulto
                </button>
                <button
                  type="button"
                  onClick={() => setClassification('idoso')}
                  className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-all ${
                    classification === 'idoso'
                      ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A] font-bold'
                      : 'border-white/10 bg-[#0F172A] text-[#f472b6]'
                  }`}
                >
                  Idoso (60+)
                </button>
                <button
                  type="button"
                  onClick={() => setClassification('crianca')}
                  className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-all ${
                    classification === 'crianca'
                      ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A] font-bold'
                      : 'border-white/10 bg-[#0F172A] text-[#f472b6]'
                  }`}
                >
                  Criança
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">Seu Nome</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome completo"
                  className="h-10 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">
                  WhatsApp para Notificação
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
                  placeholder="(11) 99999-9999"
                  className="font-mono-tabular h-10 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">
                  Cabeleireira Preferido
                </label>
                <select
                  value={barberId}
                  onChange={(e) => setBarberId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                >
                  <option value="">Qualquer Cabeleireira Disponível</option>
                  {barbers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">
                  Serviço Desejado
                </label>
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">Data Desejada</label>
                <select
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                >
                  {upcomingDays.map((d) => (
                    <option key={d.iso} value={d.iso}>
                      {d.topLabel} ({d.mainLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">
                  Período de Preferência
                </label>
                <select
                  value={period}
                  onChange={(e) =>
                    setPeriod(e.target.value as 'qualquer' | 'manha' | 'tarde' | 'noite')
                  }
                  className="h-10 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3 text-xs text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                >
                  <option value="qualquer">Qualquer Horário</option>
                  <option value="manha">Manhã (07:45 às 11:45)</option>
                  <option value="tarde">Tarde (12:45 às 17:00)</option>
                  <option value="noite">Fim de Tarde / Noite (17:45 às 19:00)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#EC4899] font-bold text-xs text-white transition-colors hover:bg-[#F472B6] disabled:opacity-50"
            >
              <BellRing className="h-4 w-4 text-white" />
              <span>{isSubmitting ? 'Cadastrando...' : 'Cadastrar na Fila de Espera'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
