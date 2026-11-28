'use client';

import React from 'react';
import { FolderUp, FileCode2, FileSpreadsheet, FileJson, X, ShieldCheck } from 'lucide-react';
import { DRIVE_FOLDER_NAME } from '@/lib/drive-sync';

interface DriveSyncModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  isSyncing: boolean;
  appointmentCount: number;
  supplyCount: number;
  transactionCount: number;
}

export default function DriveSyncModal({
  open,
  onCancel,
  onConfirm,
  isSyncing,
  appointmentCount,
  supplyCount,
  transactionCount,
}: DriveSyncModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-sync-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-[#1b1b1e] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#D97706]/40 bg-[#D97706]/15 text-[#ffb77d]">
              <FolderUp className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="drive-sync-title"
                className="font-display text-lg font-bold text-[#e4e1e6]"
              >
                Salvar Estrutura no Google Drive
              </h2>
              <p className="text-xs text-[#a1a1aa]">
                Confirme a criação ou atualização dos arquivos na sua conta
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSyncing}
            aria-label="Fechar confirmação"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#a1a1aa] hover:bg-white/5 hover:text-[#e4e1e6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-lg border border-white/8 bg-[#131316] p-4">
          <p className="text-sm text-[#e4e1e6]">
            Pasta de destino no Google Drive:{' '}
            <span className="font-mono-tabular font-semibold text-[#ffb77d]">
              {DRIVE_FOLDER_NAME}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#a1a1aa]">
            Se a pasta já existir, os 3 arquivos abaixo serão atualizados com os dados mais recentes ({appointmentCount} agendamentos, {supplyCount} insumos e {transactionCount} lançamentos).
          </p>

          <ul className="mt-4 space-y-2.5 border-t border-white/8 pt-3 text-xs text-[#dbc2b0]">
            <li className="flex items-center gap-2.5">
              <FileJson className="h-4 w-4 shrink-0 text-[#ffb77d]" />
              <span>01_Estrutura_Sistema_CorteFino.json — Banco, serviços e configurações</span>
            </li>
            <li className="flex items-center gap-2.5">
              <FileCode2 className="h-4 w-4 shrink-0 text-[#ffb77d]" />
              <span>02_Especificacao_Antigravity_Handoff.md — Guia técnico para o Antigravity</span>
            </li>
            <li className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#ffb77d]" />
              <span>03_Planilha_Consolidada_Geral.csv — Planilha geral financeira e agenda</span>
            </li>
            <li className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#22c55e]" />
              <span>Planilhas Diárias Google Sheets — Armazenadas por dia de serviço (ex: 2026-11-27)</span>
            </li>
          </ul>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-[#a1a1aa]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#D97706]" />
          <span>Somente os arquivos criados pelo aplicativo CorteFino serão acessados.</span>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSyncing}
            className="h-11 rounded-lg border border-white/10 bg-[#27272a] px-5 text-sm font-semibold text-[#e4e1e6] transition-colors hover:bg-[#353438] disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSyncing}
            className="h-11 rounded-lg bg-[#D97706] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#F59E0B] disabled:opacity-50"
          >
            {isSyncing ? 'Salvando no Drive...' : 'Confirmar e Salvar no Drive'}
          </button>
        </div>
      </div>
    </div>
  );
}
