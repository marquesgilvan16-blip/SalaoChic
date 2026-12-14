'use client';

import {
  AppointmentRecord,
  BarberProfile,
  CashTransaction,
  ServiceItem,
  SupplyItem,
  WhatsAppLogRecord,
} from './types';

export const DRIVE_FOLDER_NAME = 'SalãoChic_Gestão_App_V1';

export interface DriveSyncPayload {
  services: ServiceItem[];
  barbers: BarberProfile[];
  appointments: AppointmentRecord[];
  supplies: SupplyItem[];
  transactions: CashTransaction[];
  whatsappLogs: WhatsAppLogRecord[];
  userEmail: string;
  userStamps: number;
}

export interface DriveSyncedFile {
  id: string;
  name: string;
  webViewLink?: string;
}

export interface DriveSyncResult {
  folderId: string;
  folderUrl: string;
  files: DriveSyncedFile[];
  syncedAtIso: string;
}

async function driveFetch(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive API (${res.status}): ${errText}`);
  }
  return res.json();
}

async function findOrCreateCorteFinoFolder(token: string): Promise<{
  id: string;
  webViewLink: string;
}> {
  const query = encodeURIComponent(
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const search = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&spaces=drive`,
    token
  );

  if (search.files && search.files.length > 0) {
    return {
      id: search.files[0].id,
      webViewLink:
        search.files[0].webViewLink ||
        `https://drive.google.com/drive/folders/${search.files[0].id}`,
    };
  }

  const created = await driveFetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        description:
          'Estrutura completa do aplicativo SalãoChic (Barbearia Gestão & Agendamento Online V1) pronta para continuidade no Antigravity.',
      }),
    }
  );

  return {
    id: created.id,
    webViewLink:
      created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

async function upsertMultipartFile(
  token: string,
  folderId: string,
  fileName: string,
  mimeType: string,
  content: string
): Promise<DriveSyncedFile> {
  const escapedName = fileName.replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `name='${escapedName}' and '${folderId}' in parents and trashed=false`
  );
  const existing = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)`,
    token
  );

  const existingId = existing.files?.[0]?.id as string | undefined;
  const boundary = 'SalãoChic_drive_boundary_v1';
  const metadata = existingId
    ? { name: fileName, mimeType }
    : { name: fileName, mimeType, parents: [folderId] };

  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const uploadUrl = existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart&fields=id,name,webViewLink`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink`;

  const saved = await driveFetch(uploadUrl, token, {
    method: existingId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  return {
    id: saved.id,
    name: saved.name,
    webViewLink:
      saved.webViewLink || `https://drive.google.com/file/d/${saved.id}/view`,
  };
}

export function buildAntigravityHandoffMarkdown(payload: DriveSyncPayload): string {
  const totalRevenue = payload.transactions
    .filter((t) => t.type !== 'despesa')
    .reduce((acc, t) => acc + t.amount, 0);

  return `# SalãoChic — Especificação Estruturada & Handoff Antigravity (V1)

> Exportado automaticamente para a pasta **${DRIVE_FOLDER_NAME}** em ${new Date().toLocaleString('pt-BR')}.

## 1. Identidade & Design System (Obsidian & Amber Barber Craft)
- **Marca**: SalãoChic
- **Paleta Principal**:
  - Canvas Obsidiana: \`#131316\`
  - Superfície / Cartões: \`#18181B\` / \`#1B1B1E\`
  - Superfície Elevada / Bordas: \`#27272A\` / \`#2A2A2D\`
  - Âmbar Primário: \`#D97706\` / \`#FFB77D\` / \`#F59E0B\`
  - Tipografia: Plus Jakarta Sans (Display), DM Sans (Corpo), JetBrains Mono (Numerais tabulares)

## 2. Módulos Funcionais Criados
1. **Acesso & Clube do Cavalheiro**: Oferta Combo Real (\`R$ 79,90\`), autenticação Google/WhatsApp e contagem de selos VIP.
2. **Catálogo de Serviços**: Busca, filtros por categoria e seleção múltipla com barra inferior resumida.
3. **Agendamento Online**: Grade de horários com bloqueio de conflitos em \`/booked_slots\`, seleção de cabeleireira e adicionais (*Pomada Efeito Matte*).
4. **Pagamento Sinal PIX (20%)**: Geração dinâmica de QR Code EMVCo BR Code via \`/api/pix\` + contagem regressiva de 10 minutos + lançamento no Caixa.
5. **Notificações WhatsApp (Clientes & Cabeleireiras)**: Rota \`/api/whatsapp/notify\` preparada para Webhook (Evolution API / Meta Cloud API) com fallback instantâneo \`wa.me\` e auditoria em \`/whatsapp_logs\`.
6. **Painel Administrativo**: Fluxo operacional (*Próximos*, *Histórico*, *Insumos* com baixa automática, *Caixa* financeiro e *Drive Sync*).

## 3. Resumo Atual da Operação
- Serviços cadastrados: **${payload.services.length}**
- Cabeleireiras ativos: **${payload.barbers.length}**
- Agendamentos registrados: **${payload.appointments.length}**
- Itens de estoque monitorados: **${payload.supplies.length}**
- Receita acumulada no Caixa: **R$ ${totalRevenue.toFixed(2)}**
- Selos VIP do usuário atual (${payload.userEmail}): **${payload.userStamps} selos**

## 4. Próximos Passos no Antigravity
1. Configurar \`WHATSAPP_API_URL\` e \`WHATSAPP_API_TOKEN\` no ambiente de produção para disparo automático sem interação manual.
2. Substituir \`SalãoChic_PIX_KEY\` pela chave PIX real da barbearia e conectar webhook bancário (Efí / Mercado Pago / Asaas) para baixa automática do sinal.
3. Expandir regras de comissão por cabeleireira no módulo **Caixa** usando a coleção \`/transactions\`.
`;
}

export function buildOperationalCsv(payload: DriveSyncPayload, specificDate?: string): string {
  const header = [
    'Codigo',
    'Data',
    'Horario',
    'Cliente',
    'Classificacao',
    'Telefone',
    'Cabeleireira',
    'Servico',
    'Adicional',
    'Total_BRL',
    'Sinal_20_BRL',
    'Saldo_BRL',
    'Metodo',
    'Status',
    'WhatsApp_Cliente',
    'WhatsApp_Cabeleireira',
  ].join(',');

  const filteredAppointments = specificDate
    ? payload.appointments.filter((a) => a.date === specificDate)
    : payload.appointments;

  const rows = filteredAppointments.map((a) =>
    [
      a.code,
      a.date,
      a.time,
      `"${a.clientName.replace(/"/g, '""')}"`,
      a.classification ? `"${a.classification}"` : '"adulto"',
      a.clientPhone,
      `"${a.barberName.replace(/"/g, '""')}"`,
      `"${a.serviceTitle.replace(/"/g, '""')}"`,
      `"${(a.addonTitle || '').replace(/"/g, '""')}"`,
      a.totalAmount.toFixed(2),
      a.depositAmount.toFixed(2),
      a.remainingAmount.toFixed(2),
      a.paymentMethod,
      a.status,
      a.whatsappClientSent ? 'Sim' : 'Pendente',
      a.whatsappBarberSent ? 'Sim' : 'Pendente',
    ].join(',')
  );

  return [header, ...rows].join('\n');
}

export async function syncCorteFinoStructureToDrive(
  token: string,
  payload: DriveSyncPayload
): Promise<DriveSyncResult> {
  const folder = await findOrCreateCorteFinoFolder(token);

  const structuredJson = JSON.stringify(
    {
      app: 'SalãoChic',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      targetIde: 'Antigravity',
      theme: {
        name: 'Obsidian & Amber Barber Craft',
        canvas: '#131316',
        surface: '#18181B',
        primary: '#D97706',
        accentSoft: '#FFB77D',
      },
      data: payload,
    },
    null,
    2
  );

  const handoffMd = buildAntigravityHandoffMarkdown(payload);
  const generalCsv = buildOperationalCsv(payload);

  // Group appointments by service date for daily Google Sheets
  const uniqueDates = Array.from(new Set(payload.appointments.map((a) => a.date))).sort();

  const baseFilesPromises = [
    upsertMultipartFile(
      token,
      folder.id,
      '01_Estrutura_Sistema_SalãoChic.json',
      'application/json',
      structuredJson
    ),
    upsertMultipartFile(
      token,
      folder.id,
      '02_Especificacao_Antigravity_Handoff.md',
      'text/markdown',
      handoffMd
    ),
    upsertMultipartFile(
      token,
      folder.id,
      '03_Planilha_Consolidada_Geral.csv',
      'text/csv',
      generalCsv
    ),
  ];

  // Create or update daily service sheets
  const dailyFilesPromises = uniqueDates.map((dateStr) => {
    const dailyCsv = buildOperationalCsv(payload, dateStr);
    const fileName = `Planilha_Diaria_Servicos_${dateStr}.csv`;
    return upsertMultipartFile(
      token,
      folder.id,
      fileName,
      'text/csv',
      dailyCsv
    );
  });

  const files = await Promise.all([...baseFilesPromises, ...dailyFilesPromises]);

  return {
    folderId: folder.id,
    folderUrl: folder.webViewLink,
    files,
    syncedAtIso: new Date().toISOString(),
  };
}
