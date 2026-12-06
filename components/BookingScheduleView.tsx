'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Star,
  Calendar,
  Clock,
  ShoppingBag,
  Check,
  Plus,
  ArrowRight,
  Info,
  Scissors,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  BarberProfile,
  CustomerClassification,
  ProductAddon,
  ServiceItem,
  TIME_SLOTS,
  formatBRL,
  formatPhoneMask,
  getUpcomingDays,
} from '@/lib/types';
import { BARBER_IMAGES, PRODUCT_IMAGE, SERVICE_IMAGES } from '@/lib/media';

interface BookingScheduleViewProps {
  allServices: ServiceItem[];
  selectedServices: ServiceItem[];
  barbers: BarberProfile[];
  selectedBarberId: string;
  selectedDate: string;
  selectedTime: string;
  classification: CustomerClassification;
  products: ProductAddon[];
  selectedProductIds: string[];
  occupiedSlotKeys: Set<string>;
  clientName: string;
  clientPhone: string;
  initialServiceIndex?: number;
  onToggleService: (serviceId: string) => void;
  onClearServices: () => void;
  onChangeServices: () => void;
  onSelectBarber: (barberId: string) => void;
  onSelectDate: (dateIso: string) => void;
  onSelectTime: (time: string) => void;
  onSelectClassification: (classification: CustomerClassification) => void;
  onToggleProduct: (productId: string) => void;
  onClearAllBooking: () => void;
  onUpdateContact: (name: string, phone: string) => void;
  onProceedToPayment: () => void;
  onOpenWaitlistModal?: () => void;
}

export default function BookingScheduleView({
  allServices,
  selectedServices,
  barbers,
  selectedBarberId,
  selectedDate,
  selectedTime,
  classification = 'adulto',
  products,
  selectedProductIds,
  occupiedSlotKeys,
  clientName,
  clientPhone,
  initialServiceIndex = 0,
  onToggleService,
  onClearServices,
  onChangeServices,
  onSelectBarber,
  onSelectDate,
  onSelectTime,
  onSelectClassification,
  onToggleProduct,
  onClearAllBooking,
  onUpdateContact,
  onProceedToPayment,
  onOpenWaitlistModal,
}: BookingScheduleViewProps) {
  const servicesScrollRef = useRef<HTMLDivElement | null>(null);
  const step1Ref = useRef<HTMLDivElement | null>(null);
  const step2Ref = useRef<HTMLElement | null>(null);
  const step3Ref = useRef<HTMLElement | null>(null);
  const step4Ref = useRef<HTMLDivElement | null>(null);
  const step5Ref = useRef<HTMLElement | null>(null);
  const step6Ref = useRef<HTMLDivElement | null>(null);

  const [currentServiceSlide, setCurrentServiceSlide] = useState(
    initialServiceIndex
  );
  const [activeStep, setActiveStep] = useState<number>(1);

  React.useEffect(() => {
    const container = servicesScrollRef.current;
    if (!container || initialServiceIndex <= 0) return;
    container.scrollTo({
      left: initialServiceIndex * container.clientWidth,
      behavior: 'auto',
    });
  }, [initialServiceIndex]);

  const upcomingDays = useMemo(() => getUpcomingDays(6), []);
  const activeBarber =
    barbers.find((b) => b.id === selectedBarberId) || null;

  const selectedDayInfo = useMemo(
    () => upcomingDays.find((d) => d.iso === selectedDate),
    [upcomingDays, selectedDate]
  );

  const activeCatalogServices = useMemo(
    () => allServices.filter((s) => s.active),
    [allServices]
  );

  const markStepAndAdvance = (
    nextStep: number,
    nextRef?: React.RefObject<HTMLElement | HTMLDivElement | null>
  ) => {
    setActiveStep(nextStep);
    if (nextRef?.current) {
      nextRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleServiceCardClick = (serviceId: string) => {
    onToggleService(serviceId);
    markStepAndAdvance(2, step2Ref);
  };

  const handleBarberCardClick = (barberId: string) => {
    onSelectBarber(barberId);
    markStepAndAdvance(3, step3Ref);
  };

  const handleDateCardClick = (dateIso: string) => {
    onSelectDate(dateIso);
    markStepAndAdvance(4, step4Ref);
  };

  const handleTimeSlotClick = (slot: string) => {
    onSelectTime(slot);
    markStepAndAdvance(5, step5Ref);
  };

  const handleRitualCardClick = (productId: string) => {
    onToggleProduct(productId);
    markStepAndAdvance(6, step6Ref);
  };

  const scrollToServiceSlide = (index: number) => {
    const container = servicesScrollRef.current;
    if (!container || activeCatalogServices.length === 0) return;
    const bounded = Math.max(
      0,
      Math.min(index, activeCatalogServices.length - 1)
    );
    container.scrollTo({
      left: bounded * container.clientWidth,
      behavior: 'smooth',
    });
    setCurrentServiceSlide(bounded);
  };

  const handleScrollServices = (direction: 'left' | 'right') => {
    const nextIndex =
      direction === 'left'
        ? currentServiceSlide - 1
        : currentServiceSlide + 1;
    scrollToServiceSlide(nextIndex);
  };

  const handleServicesCarouselScroll = () => {
    const container = servicesScrollRef.current;
    if (!container || container.clientWidth === 0) return;
    const idx = Math.round(container.scrollLeft / container.clientWidth);
    if (idx !== currentServiceSlide) {
      setCurrentServiceSlide(idx);
    }
  };

  const servicesTotal = selectedServices.reduce((s, i) => s + i.price, 0);
  const selectedAddons = products.filter((p) =>
    selectedProductIds.includes(p.id)
  );
  const addonsTotal = selectedAddons.reduce((s, p) => s + p.price, 0);
  const grandTotal = Number((servicesTotal + addonsTotal).toFixed(2));
  const depositAmount = Number((grandTotal * 0.2).toFixed(2));
  const remainingAmount = Number((grandTotal - depositAmount).toFixed(2));

  const isContactValid =
    clientName.trim().length >= 2 && clientPhone.replace(/\D/g, '').length >= 10;
  const canProceed =
    selectedServices.length > 0 &&
    Boolean(activeBarber) &&
    Boolean(selectedDate) &&
    Boolean(selectedTime) &&
    isContactValid;

  return (
    <div id="agende-aqui" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-xs font-semibold tracking-wider text-[#f472b6] uppercase">
            Confirmação · Agendar Atendimento
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#e2e8f0]">
            Escolha Cabeleireira,{' '}
            <span className="text-[#EC4899]">Data e Horário</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onChangeServices}
            className="h-10 rounded-lg border border-white/10 bg-[#3F465C] px-4 text-xs font-semibold text-[#cbd5e1] hover:border-[#EC4899]/50 hover:text-[#f472b6]"
          >
            Alterar Serviços
          </button>
          <button
            type="button"
            onClick={onClearAllBooking}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6]"
          >
            LIMPAR TUDO
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Configuration Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Passo 1: Serviços Selecionados + 1-Card-at-a-Time Scrollable Carousel */}
          <div
            ref={step1Ref}
            className={`space-y-4 rounded-xl border bg-[#3F465C] p-5 transition-all sm:p-6 ${
              activeStep === 1
                ? 'border-[#EC4899]/70 shadow-[0_0_20px_-6px_rgba(217,119,6,0.3)]'
                : 'border-white/8'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Scissors className="h-4 w-4 shrink-0 text-[#EC4899]" />
                <h2 className="font-display text-sm font-semibold text-[#EC4899]">
                  Serviços Selecionados
                </h2>
              </div>
              <button
                type="button"
                disabled={selectedServices.length === 0}
                onClick={() => {
                  onClearServices();
                  setActiveStep(1);
                }}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6] disabled:cursor-not-allowed disabled:opacity-45"
              >
                LIMPAR
              </button>
            </div>

            {/* 1-Card-at-a-Time Scrollable Service Cards Carousel */}
            <div className="space-y-3.5 border-t border-white/8 pt-4 pb-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#94a3b8]">
                  Deslize para visualizar cada serviço ({currentServiceSlide + 1}/
                  {activeCatalogServices.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentServiceSlide <= 0}
                    onClick={() => handleScrollServices('left')}
                    aria-label="Serviço anterior"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0F172A] text-[#e2e8f0] transition-colors hover:border-[#EC4899]/60 hover:text-[#f472b6] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={currentServiceSlide >= activeCatalogServices.length - 1}
                    onClick={() => handleScrollServices('right')}
                    aria-label="Próximo serviço"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0F172A] text-[#e2e8f0] transition-colors hover:border-[#EC4899]/60 hover:text-[#f472b6] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                ref={servicesScrollRef}
                onScroll={handleServicesCarouselScroll}
                className="amber-scrollbar flex overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2.5"
              >
                {activeCatalogServices.map((srv) => {
                  const isSelected = selectedServices.some((s) => s.id === srv.id);
                  return (
                    <div
                      key={srv.id}
                      className="w-full shrink-0 snap-center snap-always"
                    >
                      <button
                        type="button"
                        onClick={() => handleServiceCardClick(srv.id)}
                        className={`group flex w-full flex-col overflow-hidden rounded-xl border text-left transition-all duration-200 sm:flex-row ${
                          isSelected
                            ? 'border-[#EC4899] bg-[#EC4899]/15 shadow-[0_0_18px_-4px_rgba(217,119,6,0.35)]'
                            : 'border-white/10 bg-[#0F172A] hover:border-[#f472b6]/50'
                        }`}
                      >
                        <div className="relative h-36 w-full shrink-0 overflow-hidden bg-[#3F465C] sm:h-auto sm:w-44">
                          <Image
                            src={SERVICE_IMAGES[srv.imageKey]}
                            alt={srv.title}
                            fill
                            referrerPolicy="no-referrer"
                            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                            sizes="(max-width: 640px) 100vw, 176px"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/30 to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#0F172A]/40" />
                          <span className="absolute left-3 top-2.5 text-[11px] font-semibold text-[#f472b6]">
                            {srv.featured ? 'Mais Pedido' : srv.category}
                          </span>
                          {isSelected && (
                            <span className="absolute right-3 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#EC4899] text-[#0F172A]">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-3.5 p-4 sm:p-5">
                          <div className="space-y-1.5">
                            <h3 className="font-display text-sm font-bold text-[#e2e8f0]">
                              {srv.title}
                            </h3>
                            <p className="line-clamp-2 text-xs leading-relaxed text-[#94a3b8]">
                              {srv.description}
                            </p>
                            <p className="flex items-center gap-1.5 pt-0.5 text-xs text-[#cbd5e1]">
                              <Clock className="h-3.5 w-3.5 shrink-0 text-[#EC4899]" />
                              <span className="font-mono-tabular">
                                {srv.durationMin} min
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center justify-between border-t border-white/8 pt-3">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono-tabular text-base font-bold text-[#f472b6]">
                                {formatBRL(srv.price)}
                              </span>
                              {srv.originalPrice && (
                                <span className="font-mono-tabular text-xs text-[#71717a] line-through">
                                  {formatBRL(srv.originalPrice)}
                                </span>
                              )}
                            </div>
                            <span
                              className={`inline-flex h-8 shrink-0 items-center justify-center rounded-lg px-3.5 text-xs font-bold transition-colors ${
                                isSelected
                                  ? 'bg-[#EC4899] text-[#0F172A]'
                                  : 'border border-[#EC4899]/45 text-[#f472b6] group-hover:bg-[#EC4899]/15'
                              }`}
                            >
                              {isSelected ? 'Selecionado' : '+ Selecionar'}
                            </span>
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Slide Dots Indicator */}
              <div className="flex items-center justify-center gap-1.5 pt-1.5 pb-0.5">
                {activeCatalogServices.map((srv, idx) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => scrollToServiceSlide(idx)}
                    aria-label={`Ver serviço ${idx + 1}: ${srv.title}`}
                    className={`h-1.5 rounded-full transition-all ${
                      currentServiceSlide === idx
                        ? 'w-5 bg-[#EC4899]'
                        : 'w-1.5 bg-white/20 hover:bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Detailed Added Services List matching Agende Aqui formatting */}
            <div className="space-y-2.5 border-t border-white/8 pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-semibold tracking-wider text-[#cbd5e1] uppercase">
                  {selectedServices.length === 1
                    ? 'Serviço Selecionado (1)'
                    : `Serviços Selecionados (${selectedServices.length})`}
                </span>
                {selectedServices.length > 0 && (
                  <span className="font-mono-tabular text-xs font-bold text-[#f472b6]">
                    {selectedServices.reduce((sum, s) => sum + s.durationMin, 0)} min ·{' '}
                    {formatBRL(servicesTotal)}
                  </span>
                )}
              </div>

              {selectedServices.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/15 bg-[#0F172A] px-3.5 py-2.5 text-xs text-[#94a3b8]">
                  Clique em um card de serviço acima para adicionar e detalhar aqui.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EC4899]/60 bg-[#EC4899]/10 p-3 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#EC4899]/40 bg-[#3F465C]">
                          <Image
                            src={SERVICE_IMAGES[srv.imageKey]}
                            alt={srv.title}
                            fill
                            referrerPolicy="no-referrer"
                            className="object-cover"
                            sizes="48px"
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-[#f472b6]">
                              {srv.category}
                            </span>
                            <span className="text-[#71717a]">·</span>
                            <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#cbd5e1]">
                              <Clock className="h-3 w-3 text-[#EC4899]" />
                              {srv.durationMin} min
                            </span>
                          </div>
                          <p className="truncate font-display text-sm font-bold text-[#e2e8f0]">
                            {srv.title}
                          </p>
                          <p className="line-clamp-1 text-xs text-[#94a3b8]">
                            {srv.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <div className="text-right">
                          {srv.originalPrice && (
                            <div className="font-mono-tabular text-[11px] text-[#71717a] line-through">
                              {formatBRL(srv.originalPrice)}
                            </div>
                          )}
                          <div className="font-mono-tabular text-sm font-bold text-[#f472b6]">
                            {formatBRL(srv.price)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleService(srv.id)}
                          aria-label={`Remover ${srv.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0F172A] text-[#94a3b8] transition-colors hover:border-[#EC4899]/60 hover:text-[#f472b6]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Passo 2: Specialist Barber Picker (matching registration page card format & zoom effect) */}
          <section
            ref={step2Ref}
            className={`space-y-3 rounded-xl border p-4 transition-all sm:p-5 ${
              activeStep === 2
                ? 'border-[#EC4899]/70 bg-[#3F465C] shadow-[0_0_20px_-6px_rgba(217,119,6,0.3)]'
                : 'border-white/8 bg-[#3F465C]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-semibold text-[#e2e8f0]">
                Especialista Cabeleireira
              </h2>
              <button
                type="button"
                disabled={!activeBarber}
                onClick={() => {
                  onSelectBarber('');
                  setActiveStep(2);
                }}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#F472B6] disabled:cursor-not-allowed disabled:opacity-45"
              >
                LIMPAR
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {barbers.map((barber) => {
                const isSelected = activeBarber?.id === barber.id;
                return (
                  <button
                    key={barber.id}
                    type="button"
                    onClick={() => handleBarberCardClick(barber.id)}
                    className={`group flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center transition-all duration-200 hover:scale-[1.04] hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-[#EC4899] bg-[#EC4899]/18 text-[#e2e8f0] shadow-[0_0_20px_-4px_rgba(217,119,6,0.4)]'
                        : 'border-white/12 bg-[#0F172A] text-[#94a3b8] hover:border-[#f472b6]/60 hover:shadow-[0_0_18px_-6px_rgba(217,119,6,0.3)]'
                    }`}
                  >
                    <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[#f472b6]/70 shadow-md">
                      <Image
                        src={BARBER_IMAGES[barber.avatarKey]}
                        alt={barber.name}
                        fill
                        referrerPolicy="no-referrer"
                        className="object-cover transition-transform duration-300 ease-out group-hover:scale-110"
                        sizes="48px"
                      />
                    </div>
                    <span className="w-full truncate text-xs font-bold text-[#e2e8f0]">
                      {barber.name}
                    </span>
                    <span className="w-full truncate text-[11px] text-[#f472b6]">
                      {barber.specialty}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] font-semibold text-[#f472b6]">
                      <Star className="h-3 w-3 fill-[#F472B6] text-[#F472B6]" />
                      {barber.rating.toFixed(1)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Passo 3: Data & Dia */}
          <section
            ref={step3Ref}
            className={`space-y-3 rounded-xl border bg-[#3F465C] p-4 transition-all sm:p-5 ${
              activeStep === 3
                ? 'border-[#EC4899]/70 shadow-[0_0_20px_-6px_rgba(217,119,6,0.3)]'
                : 'border-white/8'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#EC4899]" />
                <h2 className="font-display text-sm font-semibold text-[#EC4899]">
                  Data &amp; Dia
                </h2>
              </div>
              <button
                type="button"
                disabled={!selectedDate}
                onClick={() => {
                  onSelectDate('');
                  setActiveStep(3);
                }}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6] disabled:cursor-not-allowed disabled:opacity-45"
              >
                LIMPAR
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {upcomingDays.map((day) => {
                const active = selectedDate === day.iso;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => handleDateCardClick(day.iso)}
                    className={`flex min-h-[56px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-all hover:scale-[1.03] ${
                      active
                        ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A] shadow-[0_0_14px_-4px_rgba(217,119,6,0.5)]'
                        : 'border-white/8 bg-[#0F172A] text-[#e2e8f0] hover:border-[#EC4899]/50'
                    }`}
                  >
                    <span
                      className={`text-[11px] font-medium ${
                        active ? 'text-[#0F172A]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {day.topLabel}
                    </span>
                    <span className="font-mono-tabular text-xs font-bold">
                      {day.mainLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Passo 4: Horário Disponível */}
          <section
            ref={step4Ref}
            className={`space-y-3 rounded-xl border bg-[#3F465C] p-4 transition-all sm:p-5 ${
              activeStep === 4
                ? 'border-[#EC4899]/70 shadow-[0_0_20px_-6px_rgba(217,119,6,0.3)]'
                : 'border-white/8'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#EC4899]" />
                <h3 className="font-display text-sm font-semibold text-[#EC4899]">
                  Horário Disponível
                </h3>
              </div>
              <button
                type="button"
                disabled={!selectedTime}
                onClick={() => {
                  onSelectTime('');
                  setActiveStep(4);
                }}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#F472B6] disabled:cursor-not-allowed disabled:opacity-45"
              >
                LIMPAR
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {TIME_SLOTS.map((slot) => {
                const slotKey = `${activeBarber?.id || ''}_${selectedDate}_${slot}`;
                const isBooked = occupiedSlotKeys.has(slotKey);
                const isSelected = selectedTime === slot && !isBooked;
                const isQuarterBeforeHour = slot.endsWith(':45');
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isBooked}
                    onClick={() => handleTimeSlotClick(slot)}
                    className={`font-mono-tabular relative flex h-11 flex-col items-center justify-center rounded-lg border text-xs transition-all ${
                      isBooked
                        ? 'cursor-not-allowed border-white/5 bg-[#0F172A] font-semibold text-[#71717a] line-through opacity-40'
                        : isSelected
                        ? 'border-[#EC4899] bg-[#EC4899] font-bold text-[#0F172A] shadow-[0_0_14px_-4px_rgba(217,119,6,0.5)] hover:scale-[1.03]'
                        : isQuarterBeforeHour
                        ? 'border-[#EC4899]/40 bg-[#1f1b14] font-semibold text-[#f472b6] hover:scale-[1.03] hover:border-[#EC4899]'
                        : 'border-white/8 bg-[#0F172A] font-semibold text-[#e2e8f0] hover:scale-[1.03] hover:border-[#EC4899]/50'
                    }`}
                  >
                    <span>{slot}</span>
                    {isQuarterBeforeHour && !isBooked && (
                      <span className={`text-[8px] font-bold leading-none tracking-tight ${
                        isSelected ? 'text-[#0F172A]' : 'text-[#F472B6]'
                      }`}>
                        -15 min
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Link para Fila de Espera */}
            <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-lg border border-[#EC4899]/30 bg-[#EC4899]/10 p-3 sm:flex-row sm:items-center">
              <div className="space-y-0.5">
                <p className="font-display text-xs font-bold text-[#f472b6]">
                  Horário ocupado ou não encontrou sua vaga?
                </p>
                <p className="text-[11px] text-[#94a3b8]">
                  Entre na nossa Fila de Espera com Notificação de Vaga Aberta por WhatsApp.
                </p>
              </div>
              {onOpenWaitlistModal && (
                <button
                  type="button"
                  onClick={onOpenWaitlistModal}
                  className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3 text-xs font-bold text-white transition-colors hover:bg-[#F472B6]"
                >
                  Entrar na Fila de Espera
                </button>
              )}
            </div>
          </section>

          {/* Passo 5: Completar o Ritual (Clickable full cards for brinde/adicional) */}
          <section
            ref={step5Ref}
            className={`space-y-3 rounded-xl border bg-[#3F465C] p-4 transition-all sm:p-5 ${
              activeStep === 5
                ? 'border-[#EC4899]/70 shadow-[0_0_20px_-6px_rgba(217,119,6,0.3)]'
                : 'border-white/8'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[#EC4899]" />
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#e2e8f0]">
                    Completar o Ritual
                  </h2>
                  <p className="text-xs text-[#94a3b8]">
                    Leve com você na saída do atendimento
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={selectedProductIds.length === 0}
                onClick={() => {
                  selectedProductIds.forEach((id) => onToggleProduct(id));
                  setActiveStep(5);
                }}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#F472B6] disabled:cursor-not-allowed disabled:opacity-45"
              >
                LIMPAR
              </button>
            </div>

            <div className="space-y-2.5">
              {products.map((product) => {
                const added = selectedProductIds.includes(product.id);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleRitualCardClick(product.id)}
                    className={`group flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] ${
                      added
                        ? 'border-[#EC4899] bg-[#EC4899]/15 shadow-[0_0_18px_-4px_rgba(217,119,6,0.35)]'
                        : 'border-white/10 bg-[#0F172A] hover:border-[#f472b6]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10">
                        <Image
                          src={PRODUCT_IMAGE}
                          alt={product.title}
                          fill
                          referrerPolicy="no-referrer"
                          className="object-cover transition-transform duration-300 group-hover:scale-110"
                          sizes="48px"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-[#e2e8f0]">
                          {product.title}
                        </p>
                        <p className="truncate text-xs text-[#94a3b8]">
                          {product.subtitle}
                        </p>
                        <p className="font-mono-tabular text-xs font-bold text-[#f472b6]">
                          + {formatBRL(product.price)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        added
                          ? 'bg-[#EC4899] text-[#0F172A]'
                          : 'border border-[#EC4899]/45 bg-[#3F465C] text-[#f472b6] group-hover:bg-[#EC4899]/15'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Adicionado</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>Adicionar</span>
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Summary & Breakdown Column */}
        <div className="space-y-5 lg:col-span-5">
          {/* Quick Contact & Classification Check */}
          <div className="rounded-xl border border-white/8 bg-[#3F465C] p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-[#e2e8f0]">
              Classificação & Notificação WhatsApp
            </h2>

            {/* Seletor de Classificação: IDOSO, CRIANÇA, ADULTO */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#cbd5e1]">
                Classificação do Atendimento
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectClassification('adulto')}
                  className={`flex h-10 items-center justify-center rounded-lg border text-xs font-semibold transition-all ${
                    classification === 'adulto'
                      ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A] font-bold shadow-[0_0_12px_-3px_rgba(217,119,6,0.5)]'
                      : 'border-white/10 bg-[#0F172A] text-[#94a3b8] hover:border-white/20 hover:text-[#e2e8f0]'
                  }`}
                >
                  Geral / Adulto
                </button>
                <button
                  type="button"
                  onClick={() => onSelectClassification('idoso')}
                  className={`flex h-10 items-center justify-center rounded-lg border text-xs font-semibold transition-all ${
                    classification === 'idoso'
                      ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A] font-bold shadow-[0_0_12px_-3px_rgba(217,119,6,0.5)]'
                      : 'border-white/10 bg-[#0F172A] text-[#f472b6] hover:border-[#EC4899]/40 hover:text-white'
                  }`}
                >
                  Idoso (60+)
                </button>
                <button
                  type="button"
                  onClick={() => onSelectClassification('crianca')}
                  className={`flex h-10 items-center justify-center rounded-lg border text-xs font-semibold transition-all ${
                    classification === 'crianca'
                      ? 'border-[#EC4899] bg-[#EC4899] text-[#0F172A] font-bold shadow-[0_0_12px_-3px_rgba(217,119,6,0.5)]'
                      : 'border-white/10 bg-[#0F172A] text-[#f472b6] hover:border-[#EC4899]/40 hover:text-white'
                  }`}
                >
                  Criança / Kids
                </button>
              </div>
              {classification === 'idoso' && (
                <p className="text-[11px] text-[#f472b6]">
                  ✓ Atendimento prioritário e adaptado com conforto extra na barbearia.
                </p>
              )}
              {classification === 'crianca' && (
                <p className="text-[11px] text-[#f472b6]">
                  ✓ Atendimento paciente com assento elevado infantil e cuidado com navalhetes.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 pt-1">
              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">
                  Seu Nome
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => onUpdateContact(e.target.value, clientPhone)}
                  placeholder="Nome completo"
                  className="h-11 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3.5 text-sm text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#94a3b8]">
                  WhatsApp (com DDD)
                </label>
                <input
                  type="tel"
                  value={clientPhone}
                  onChange={(e) =>
                    onUpdateContact(clientName, formatPhoneMask(e.target.value))
                  }
                  placeholder="(11) 99999-9999"
                  className="font-mono-tabular h-11 w-full rounded-lg border border-white/10 bg-[#0F172A] px-3.5 text-sm text-[#e2e8f0] focus:border-[#EC4899] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Passo 6: Detalhamento de Valores */}
          <div
            ref={step6Ref}
            className={`rounded-xl border bg-[#3F465C] p-5 space-y-4 transition-all ${
              activeStep === 6
                ? 'border-[#EC4899] shadow-[0_0_24px_-6px_rgba(217,119,6,0.4)]'
                : 'border-[#EC4899]/35'
            }`}
          >
            <h2 className="font-display text-xs font-bold tracking-wider text-[#cbd5e1] uppercase">
              Detalhamento de Valores
            </h2>

            <div className="space-y-2.5 text-sm">
              {selectedServices.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/15 bg-[#0F172A] px-3 py-2.5 text-xs text-[#94a3b8]">
                  Selecione serviços acima para visualizar o detalhamento de valores.
                </p>
              ) : (
                selectedServices.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-[#e2e8f0]">{s.title}</span>
                    <span className="font-mono-tabular shrink-0 font-semibold text-[#e2e8f0]">
                      {formatBRL(s.price)}
                    </span>
                  </div>
                ))
              )}

              {selectedServices.length > 0 && (
                <div className="flex items-center justify-between border-t border-white/8 pt-2 text-xs">
                  <span className="text-[#94a3b8]">Subtotal dos Serviços</span>
                  <span className="font-mono-tabular font-semibold text-[#cbd5e1]">
                    {formatBRL(servicesTotal)}
                  </span>
                </div>
              )}

              {selectedAddons.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-[#94a3b8]">
                    {p.title} (Brinde / Adicional)
                  </span>
                  <span className="font-mono-tabular shrink-0 font-semibold text-[#f472b6]">
                    + {formatBRL(p.price)}
                  </span>
                </div>
              ))}

              <div className="flex items-center justify-between border-t border-white/8 pt-3">
                <span className="font-semibold text-[#e2e8f0]">
                  Total dos Serviços e Adicionais
                </span>
                <span className="font-mono-tabular text-base font-bold text-[#e2e8f0]">
                  {formatBRL(grandTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#EC4899]/30 bg-[#EC4899]/10 px-3.5 py-3">
                <span className="text-xs font-semibold text-[#f472b6]">
                  Sinal de Reserva (20% via PIX)
                </span>
                <span className="font-mono-tabular text-lg font-bold text-[#f472b6]">
                  {formatBRL(depositAmount)}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-white/8 bg-[#0F172A] p-3 text-xs text-[#94a3b8]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#EC4899]" />
              <p>
                Garante seu horário na cadeira. O saldo restante de{' '}
                <strong className="font-mono-tabular text-[#e2e8f0]">
                  {formatBRL(remainingAmount)}
                </strong>{' '}
                é pago presencialmente no término do serviço.
              </p>
            </div>

            <div className="flex items-center justify-between text-xs text-[#cbd5e1]">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#EC4899]" />
                {selectedDayInfo
                  ? `${selectedDayInfo.topLabel} (${selectedDayInfo.mainLabel})`
                  : selectedDate || 'Escolha a data'}{' '}
                · {selectedTime || 'Escolha um horário'}
              </span>
              <span className="flex items-center gap-1.5">
                <span>{activeBarber?.name || 'Escolha um cabeleireira'}</span>
                {classification !== 'adulto' && (
                  <span className="rounded bg-[#EC4899]/20 px-1.5 py-0.5 font-semibold text-[#f472b6] uppercase text-[10px]">
                    {classification}
                  </span>
                )}
              </span>
            </div>

            <button
              type="button"
              disabled={!canProceed}
              onClick={onProceedToPayment}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#EC4899] px-5 text-sm font-bold text-white transition-colors hover:bg-[#F472B6] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Confirmar e Ir para Pagamento</span>
              <ArrowRight className="h-4 w-4 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
