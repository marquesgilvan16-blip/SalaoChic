'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  User as UserIcon,
  Phone,
  ArrowRight,
  CheckCircle2,
  Scissors,
  Sparkles,
  MessageSquare,
  Send,
  ExternalLink,
} from 'lucide-react';
import {
  BarberProfile,
  buildWaMeLink,
  formatBRL,
  formatPhoneMask,
} from '@/lib/types';
import { BARBER_IMAGES, SERVICE_IMAGES } from '@/lib/media';
import GoogleSignInButton from './GoogleSignInButton';

interface WelcomeAccessViewProps {
  clientName: string;
  clientPhone: string;
  preferredBarberId: string;
  barbers: BarberProfile[];
  isSignedIn: boolean;
  userEmail: string | null;
  authLoading: boolean;
  onUpdateClientInfo: (name: string, phone: string, barberId: string) => void;
  onApplyWelcomeCombo: () => void;
  onProceedToServices: () => void;
  onGoogleLogin: () => void;
}

export default function WelcomeAccessView({
  clientName,
  clientPhone,
  preferredBarberId,
  barbers,
  isSignedIn,
  userEmail,
  authLoading,
  onUpdateClientInfo,
  onApplyWelcomeCombo,
  onProceedToServices,
  onGoogleLogin,
}: WelcomeAccessViewProps) {
  const [nameInput, setNameInput] = useState(clientName);
  const [phoneInput, setPhoneInput] = useState(clientPhone);
  const [selectedBarber, setSelectedBarber] = useState(preferredBarberId || 'any');
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [isQuickConnected, setIsQuickConnected] = useState(false);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const isConnected = isQuickConnected || isSignedIn;

  const handlePhoneChange = (val: string) => {
    setPhoneInput(formatPhoneMask(val));
  };

  const handleContinueQuickAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (isConnected) {
      onProceedToServices();
      return;
    }

    const cleanName = nameInput.trim();
    const digits = phoneInput.replace(/\D/g, '');
    if (cleanName.length < 2) {
      setFormMessage('Informe seu nome completo para continuar.');
      return;
    }
    if (digits.length < 10) {
      setFormMessage('Informe um número de WhatsApp válido com DDD.');
      return;
    }

    if (!otpRequested) {
      const code = String(Math.floor(1000 + Math.random() * 9000));
      setGeneratedOtp(code);
      setOtpInput(code);
      setOtpRequested(true);
      setFormMessage(null);
      onUpdateClientInfo(cleanName, phoneInput, selectedBarber);

      // Link direto e tentativa de envio automático do código para o WhatsApp cadastrado
      const otpMessage = `*CorteFino Barbearia — Código de Acesso*\n\nOlá, ${cleanName}! Seu código de confirmação no aplicativo é: *${code}*.\n\nUtilize este código para confirmar seu acesso rápido.`;
      const waLink = buildWaMeLink(phoneInput, otpMessage);
      if (typeof window !== 'undefined') {
        window.open(waLink, '_blank', 'noopener,noreferrer');
      }
      return;
    }

    if (otpInput.trim() !== generatedOtp) {
      setFormMessage('Código de 4 dígitos incorreto. Confira o código exibido.');
      return;
    }

    setIsQuickConnected(true);
    setFormMessage(null);
    onUpdateClientInfo(cleanName, phoneInput, selectedBarber);
  };

  const handleSelectBarber = (id: string) => {
    setSelectedBarber(id);
    onUpdateClientInfo(nameInput.trim() || clientName, phoneInput || clientPhone, id);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left Column: Brand Hero & Welcome Offer */}
      <div className="space-y-6 lg:col-span-6">
        <div className="space-y-2">
          <p className="font-display text-xs font-semibold tracking-wider text-[#ffb77d] uppercase">
            Membro Exclusivo · CorteFino
          </p>
          <h1
            style={{ textWrap: 'balance' }}
            className="font-display text-3xl font-bold tracking-tight text-[#e4e1e6] sm:text-4xl"
          >
            Bem-vindo à Barbearia{' '}
            <span className="text-[#D97706]">CorteFino</span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#a1a1aa] sm:text-base">
            Agende seu atendimento em segundos, escolha seu barbeiro especialista, confirme a reserva via PIX e receba atualizações automáticas no WhatsApp.
          </p>
        </div>

        {/* Welcome Offer Card matching screenshot 1 */}
        <div className="overflow-hidden rounded-xl border border-[#D97706]/45 bg-[#18181b] shadow-[0_0_24px_-4px_rgba(217,119,6,0.2)]">
          <div className="relative h-44 w-full sm:h-52">
            <Image
              src={SERVICE_IMAGES.combo_real}
              alt="Combo Real Corte e Barboterapia na CorteFino"
              fill
              referrerPolicy="no-referrer"
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#18181b] via-[#18181b]/55 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#ffb77d]">
                  Oferta de Boas-vindas · Clube do Cavalheiro
                </p>
                <h2 className="font-display text-xl font-bold text-[#e4e1e6]">
                  Combo Real: Corte + Barboterapia
                </h2>
              </div>
              <span className="shrink-0 rounded bg-[#D97706] px-2.5 py-1 font-mono-tabular text-xs font-bold text-[#131316]">
                -33% OFF
              </span>
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/8 pb-4">
              <div className="flex items-baseline gap-3">
                <span className="font-mono-tabular text-sm text-[#71717a] line-through">
                  De {formatBRL(120)}
                </span>
                <span className="font-mono-tabular text-2xl font-bold text-[#ffb77d]">
                  Por {formatBRL(79.9)}
                </span>
              </div>
              <span className="text-xs font-medium text-[#dbc2b0]">
                1º Agendamento · Auto-aplicado
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-[#dbc2b0]">
                <Sparkles className="h-4 w-4 text-[#F59E0B]" />
                <span>Ganhe +2 Selos no Clube VIP ao concluir</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateClientInfo(
                    nameInput.trim() || clientName,
                    phoneInput || clientPhone,
                    selectedBarber
                  );
                  onApplyWelcomeCombo();
                }}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D97706] px-5 text-sm font-semibold text-[#131316] transition-colors hover:bg-[#F59E0B]"
              >
                <span>Aplicar Combo Real</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Registration, Barber Preference & Google Auth */}
      <div className="rounded-xl border border-white/8 bg-[#18181b] p-5 sm:p-6 lg:col-span-6">
        <form onSubmit={handleContinueQuickAccess} className="space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#e4e1e6]">
                Acesso Rápido do Cliente
              </h2>
              <p className="text-xs text-[#a1a1aa]">
                Para notificações de confirmação via WhatsApp
              </p>
            </div>
            {isSignedIn && userEmail && (
              <span className="truncate max-w-[180px] text-xs font-medium text-[#ffb77d]">
                {userEmail}
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="client-fullname"
                className="mb-1.5 block text-xs font-semibold text-[#dbc2b0]"
              >
                Nome Completo
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
                <input
                  id="client-fullname"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex: Arthur Pendelton"
                  className="h-12 w-full rounded-lg border border-white/10 bg-[#131316] pl-10 pr-4 text-sm text-[#e4e1e6] placeholder:text-[#71717a] focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="client-whatsapp"
                  className="text-xs font-semibold text-[#dbc2b0]"
                >
                  WhatsApp / Telefone
                </label>
                <span className="text-[11px] font-medium text-[#ffb77d]">
                  Login sem senha via SMS/Zap
                </span>
              </div>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a1a1aa]" />
                <input
                  id="client-whatsapp"
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="font-mono-tabular h-12 w-full rounded-lg border border-white/10 bg-[#131316] pl-10 pr-4 text-sm text-[#e4e1e6] placeholder:text-[#71717a] focus:border-[#D97706] focus:outline-none"
                />
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#a1a1aa]">
                <MessageSquare className="h-3.5 w-3.5 text-[#D97706]" />
                <span>Você receberá um código rápido de 4 dígitos para confirmação.</span>
              </p>
            </div>

            {otpRequested && (
              <div className="rounded-lg border border-[#D97706]/40 bg-[#D97706]/10 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="otp-code"
                    className="text-xs font-semibold text-[#ffb77d]"
                  >
                    Código de Confirmação WhatsApp
                  </label>
                  <span className="font-mono-tabular text-xs font-semibold text-[#e4e1e6]">
                    Código gerado: {generatedOtp}
                  </span>
                </div>
                <input
                  id="otp-code"
                  type="text"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  className="font-mono-tabular h-11 w-full rounded-lg border border-white/15 bg-[#131316] px-4 text-center text-base tracking-[0.4em] text-[#e4e1e6] focus:border-[#D97706] focus:outline-none"
                />
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-[#a1a1aa]">
                    Não recebeu a mensagem no WhatsApp?
                  </span>
                  <a
                    href={buildWaMeLink(
                      phoneInput,
                      `*CorteFino Barbearia — Código de Acesso*\n\nOlá, ${nameInput.trim()}! Seu código de confirmação no aplicativo é: *${generatedOtp}*.\n\nUtilize este código para confirmar seu acesso rápido.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] hover:text-[#F59E0B] hover:underline"
                  >
                    <Send className="h-3 w-3" />
                    <span>Enviar para meu WhatsApp</span>
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Barber Preference Selector (Highlighted cards with smooth zoom effect) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#dbc2b0]">
                Preferência de Barbeiro (Opcional)
              </span>
              <span className="text-xs font-semibold text-[#ffb77d]">
                {selectedBarber === 'any'
                  ? 'Qualquer Profissional'
                  : barbers.find((b) => b.id === selectedBarber)?.name || 'Selecionado'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleSelectBarber('any')}
                className={`group flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center transition-all duration-200 hover:scale-[1.04] hover:-translate-y-0.5 ${
                  selectedBarber === 'any'
                    ? 'border-[#D97706] bg-[#D97706]/18 text-[#e4e1e6] shadow-[0_0_20px_-4px_rgba(217,119,6,0.4)]'
                    : 'border-white/12 bg-[#131316] text-[#a1a1aa] hover:border-[#ffb77d]/60 hover:shadow-[0_0_18px_-6px_rgba(217,119,6,0.3)]'
                }`}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D97706]/50 bg-[#1b1b1e] text-[#ffb77d] transition-transform duration-300 group-hover:scale-110">
                  <Scissors className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-[#e4e1e6]">Qualquer</span>
                <span className="text-[11px] text-[#dbc2b0]">Sem espera</span>
              </button>

              {barbers.slice(0, 3).map((barber) => {
                const active = selectedBarber === barber.id;
                return (
                  <button
                    key={barber.id}
                    type="button"
                    onClick={() => handleSelectBarber(barber.id)}
                    className={`group flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center transition-all duration-200 hover:scale-[1.04] hover:-translate-y-0.5 ${
                      active
                        ? 'border-[#D97706] bg-[#D97706]/18 text-[#e4e1e6] shadow-[0_0_20px_-4px_rgba(217,119,6,0.4)]'
                        : 'border-white/12 bg-[#131316] text-[#a1a1aa] hover:border-[#ffb77d]/60 hover:shadow-[0_0_18px_-6px_rgba(217,119,6,0.3)]'
                    }`}
                  >
                    <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[#ffb77d]/70 shadow-md">
                      <Image
                        src={BARBER_IMAGES[barber.avatarKey]}
                        alt={barber.name}
                        fill
                        referrerPolicy="no-referrer"
                        className="object-cover transition-transform duration-300 ease-out group-hover:scale-110"
                        sizes="48px"
                      />
                    </div>
                    <span className="w-full truncate text-xs font-bold text-[#e4e1e6]">
                      {barber.name}
                    </span>
                    <span className="w-full truncate text-[11px] text-[#ffb77d]">
                      {barber.specialty}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {formMessage && (
            <p className="rounded-lg border border-[#ffb4ab]/30 bg-[#93000a]/30 px-3 py-2 text-xs text-[#ffdad6]">
              {formMessage}
            </p>
          )}

          <button
            type="submit"
            className={`group flex h-12 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold transition-all duration-200 active:scale-[0.98] ${
              isConnected
                ? 'border border-[#D97706] bg-[#D97706]/20 text-[#ffb77d] shadow-[0_0_24px_-4px_rgba(217,119,6,0.45)] hover:bg-[#D97706]/30'
                : 'bg-[#D97706] text-[#131316] shadow-[0_0_18px_-4px_rgba(217,119,6,0.35)] hover:scale-[1.015] hover:bg-[#F59E0B] hover:shadow-[0_0_26px_-4px_rgba(245,158,11,0.55)]'
            }`}
          >
            {isConnected ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#ffb77d]" />
                <span>Conectado</span>
              </>
            ) : (
              <>
                <span>
                  {otpRequested
                    ? 'Confirmar Código e Conectar'
                    : 'Acessar / Continuar'}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </>
            )}
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10" />
            <span className="mx-3 shrink-0 text-[11px] font-medium text-[#71717a]">
              ou prossiga com sincronização em nuvem
            </span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          {isSignedIn ? (
            <button
              type="button"
              onClick={onProceedToServices}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D97706]/45 bg-[#131316] text-sm font-semibold text-[#ffb77d] transition-colors hover:bg-[#27272a]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Ir para Serviços</span>
            </button>
          ) : (
            <GoogleSignInButton
              onClick={onGoogleLogin}
              loading={authLoading}
              label="Entrar com Google (Agenda & Drive)"
            />
          )}
        </form>
      </div>
    </div>
  );
}
