'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Search,
  Check,
  Clock,
  ArrowRight,
  Scissors,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ServiceCategory,
  ServiceItem,
  formatBRL,
} from '@/lib/types';
import { SERVICE_IMAGES } from '@/lib/media';

interface ServicesCatalogViewProps {
  services: ServiceItem[];
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  onClearServices: () => void;
  onProceedToBooking: () => void;
}

const CATEGORIES: ServiceCategory[] = [
  'Cabelos',
  'Manicure',
  'Pedicure',
  'Estética Facial',
  'Maquiagem',
  'Depilação',
];

export default function ServicesCatalogView({
  services,
  selectedServiceIds,
  onToggleService,
  onClearServices,
  onProceedToBooking,
}: ServicesCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ServiceCategory | null>(
    null
  );

  const filteredServices = services.filter((srv) => {
    const matchesCategory = !activeCategory || srv.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      srv.title.toLowerCase().includes(q) ||
      srv.description.toLowerCase().includes(q) ||
      srv.category.toLowerCase().includes(q);
    return srv.active && matchesCategory && matchesQuery;
  });

  const selectedServices = services.filter((s) =>
    selectedServiceIds.includes(s.id)
  );
  const totalAmount = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.durationMin,
    0
  );

  return (
    <div className="space-y-4 pb-24">
      {/* Header matching Agende Aqui typography */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-xs font-semibold tracking-wider text-[#f472b6] uppercase">
            Menu de Excelência · SalãoChic
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#e2e8f0] sm:text-3xl">
            Serviços &amp; <span className="text-[#EC4899]">Experiências</span>
          </h1>
          <p className="mt-0.5 text-sm text-[#94a3b8]">
            Mestria clássica, higiene rigorosa com lâmina descartável e pontualidade.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar serviço, corte ou tratamento..."
            className="h-11 w-full rounded-lg border border-white/10 bg-[#3F465C] pl-10 pr-4 text-sm text-[#e2e8f0] placeholder:text-[#71717a] focus:border-[#EC4899] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Section matching Agende Aqui borders and header formatting */}
      <section className="space-y-2.5 rounded-xl border border-white/8 bg-[#3F465C] p-4 transition-all sm:p-5">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#EC4899]" />
          <h2 className="font-display text-sm font-semibold text-[#EC4899]">
            Categorias de Serviços
          </h2>
        </div>

        <div className="grid grid-cols-4 gap-1.5 border-t border-white/8 pt-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-2.5">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() =>
                  setActiveCategory((prev) =>
                    prev === category ? null : category
                  )
                }
                className={`flex min-h-[42px] items-center justify-center rounded-lg border px-2 py-1.5 text-center text-[11px] leading-tight transition-all sm:h-10 sm:flex-auto sm:px-4 sm:text-xs ${
                  isActive
                    ? 'border-[#EC4899] bg-[#EC4899] font-bold text-[#0F172A] shadow-[0_0_14px_-4px_rgba(236,72,153,0.5)]'
                    : 'border-white/8 bg-[#0F172A] font-semibold text-[#e2e8f0] hover:border-[#EC4899]/50'
                }`}
              >
                <span>{category}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Services Section matching Agende Aqui card borders, spacing & typography */}
      <section className="space-y-3 rounded-xl border border-[#EC4899]/70 bg-[#3F465C] p-4 shadow-[0_0_20px_-6px_rgba(217,119,6,0.3)] transition-all sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Scissors className="h-4 w-4 shrink-0 text-[#EC4899]" />
            <h2 className="font-display text-sm font-semibold text-[#EC4899]">
              Serviços Disponíveis
            </h2>
          </div>
          <button
            type="button"
            disabled={selectedServices.length === 0}
            onClick={onClearServices}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#EC4899] px-3.5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6] disabled:cursor-not-allowed disabled:opacity-45"
          >
            LIMPAR
          </button>
        </div>

        <div className="border-t border-white/8 pt-3 pb-0.5">
          {filteredServices.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0F172A] py-12 text-center">
              <Scissors className="h-8 w-8 text-[#71717a]" />
              <p className="mt-2.5 font-display text-sm font-bold text-[#e2e8f0]">
                Nenhum serviço encontrado
              </p>
              <p className="mt-1 text-xs text-[#94a3b8]">
                Limpe o filtro de busca para visualizar todos os rituais da SalãoChic.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory(null);
                }}
                className="mt-3 inline-flex h-9 items-center justify-center rounded-lg bg-[#EC4899] px-4 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6]"
              >
                Mostrar Todos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((srv) => {
                const isSelected = selectedServiceIds.includes(srv.id);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => onToggleService(srv.id)}
                    className={`group flex w-full flex-col overflow-hidden rounded-xl border text-left transition-all duration-200 hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-[#EC4899] bg-[#EC4899]/15 shadow-[0_0_18px_-4px_rgba(217,119,6,0.35)]'
                        : 'border-white/10 bg-[#0F172A] hover:border-[#f472b6]/50'
                    }`}
                  >
                    <div className="relative h-40 w-full shrink-0 overflow-hidden bg-[#3F465C]">
                      <Image
                        src={SERVICE_IMAGES[srv.imageKey]}
                        alt={srv.title}
                        fill
                        referrerPolicy="no-referrer"
                        className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/30 to-transparent" />
                      <span className="absolute left-3 top-2.5 text-[11px] font-semibold text-[#f472b6]">
                        {srv.featured ? 'Mais Pedido' : srv.category}
                      </span>
                      {isSelected && (
                        <span className="absolute right-3 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#EC4899] text-[#0F172A]">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <div className="flex w-full flex-1 flex-col justify-between gap-2.5 p-4">
                      <div className="space-y-1">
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

                      <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-2.5">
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
                          className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#EC4899] text-[#0F172A]'
                              : 'border border-[#EC4899]/45 bg-[#0F172A] text-[#f472b6] group-hover:border-[#EC4899] group-hover:bg-[#EC4899]/15'
                          }`}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          <span>{isSelected ? 'Selecionado' : 'Selecionar'}</span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Summary Action Bar with direct link to Agende Aqui */}
      {selectedServices.length > 0 && (
        <div className="sticky bottom-20 z-20 mx-auto max-w-4xl space-y-3 rounded-xl border border-[#EC4899]/70 bg-[#3F465C]/95 p-4 shadow-[0_0_24px_-6px_rgba(217,119,6,0.35)] backdrop-blur-md md:bottom-4">
          <div className="space-y-1.5 border-b border-white/8 pb-2.5">
            <p className="font-display text-xs font-semibold text-[#EC4899]">
              {selectedServices.length}{' '}
              {selectedServices.length === 1
                ? 'Serviço Selecionado'
                : 'Serviços Selecionados'}
            </p>
            <div className="space-y-1.5">
              {selectedServices.map((srv) => (
                <div
                  key={srv.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate font-semibold text-[#e2e8f0]">
                      {srv.title}
                    </span>
                    <span className="shrink-0 font-mono-tabular text-[#cbd5e1]">
                      · {srv.durationMin} min
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono-tabular font-bold text-[#f472b6]">
                      {formatBRL(srv.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleService(srv.id)}
                      aria-label={`Remover ${srv.title}`}
                      className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-[#0F172A] text-[#94a3b8] transition-colors hover:border-[#EC4899]/60 hover:text-[#f472b6]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono-tabular text-xl font-bold text-[#f472b6]">
                {formatBRL(totalAmount)}
              </span>
              <span className="font-mono-tabular text-xs text-[#cbd5e1]">
                · {totalDuration} min estimados
              </span>
            </div>

            <a
              href="#agende-aqui"
              onClick={(e) => {
                e.preventDefault();
                onProceedToBooking();
              }}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#EC4899] px-5 text-sm font-bold text-[#0F172A] transition-colors hover:bg-[#F472B6]"
            >
              <span>Avançar para Horário</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
