import QRCode from 'qrcode';
import {
  BUSINESS_PIX_CITY,
  BUSINESS_PIX_NAME,
  PIX_KEY_FOR_QR,
} from './business-config';

// Geração do código PIX copia-e-cola e do QR no navegador.
// É cálculo local, sem servidor: a mesma lógica que rodava em /api/pix.

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function pixText(value: string, max: number, fallback: string): string {
  const clean = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, max);
  return clean || fallback;
}

export function buildPixBrCode(amount: number, txid: string): string {
  const pixKey = PIX_KEY_FOR_QR.startsWith('000201')
    ? 'salaochic.demonstracao@exemplo.com.br'
    : PIX_KEY_FOR_QR;

  const merchantAccount = tlv('00', 'br.gov.bcb.pix') + tlv('01', pixKey);
  const amountStr = amount.toFixed(2);
  const additionalData = tlv(
    '05',
    txid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'SALAOCHIC'
  );

  const base =
    tlv('00', '01') +
    tlv('26', merchantAccount) +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('54', amountStr) +
    tlv('58', 'BR') +
    tlv('59', pixText(BUSINESS_PIX_NAME, 25, 'SALAOCHIC')) +
    tlv('60', pixText(BUSINESS_PIX_CITY, 15, 'SAO PAULO')) +
    tlv('62', additionalData) +
    '6304';

  return base + crc16Ccitt(base);
}

export async function generatePixQr(
  amount: number,
  code: string
): Promise<{ brCode: string; qrDataUrl: string; amount: number }> {
  const validAmount =
    typeof amount === 'number' && amount > 0 ? amount : 20.6;
  const brCode = buildPixBrCode(validAmount, code || 'SALAOCHIC01');
  const qrDataUrl = await QRCode.toDataURL(brCode, {
    width: 240,
    margin: 2,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
  return { brCode, qrDataUrl, amount: validAmount };
}
