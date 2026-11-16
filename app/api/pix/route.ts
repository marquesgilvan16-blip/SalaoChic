import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';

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

function buildPixBrCode(amount: number, txid: string): string {
  const pixKey =
    process.env.CORTEFINO_PIX_KEY || 'cortefino.reservas@barbearia.com.br';
  const cleanKey = pixKey.startsWith('000201')
    ? 'cortefino.reservas@barbearia.com.br'
    : pixKey;

  const merchantAccount = tlv('00', 'br.gov.bcb.pix') + tlv('01', cleanKey);
  const amountStr = amount.toFixed(2);
  const additionalData = tlv('05', txid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'CORTEFINO');

  const base =
    tlv('00', '01') +
    tlv('26', merchantAccount) +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('54', amountStr) +
    tlv('58', 'BR') +
    tlv('59', 'CORTEFINO BARBEARIA') +
    tlv('60', 'SAO PAULO') +
    tlv('62', additionalData) +
    '6304';

  return base + crc16Ccitt(base);
}

export async function POST(req: NextRequest) {
  try {
    const { amount, code } = (await req.json()) as {
      amount?: number;
      code?: string;
    };

    const validAmount = typeof amount === 'number' && amount > 0 ? amount : 20.6;
    const txid = code || 'CORTEFINO01';
    const brCode = buildPixBrCode(validAmount, txid);

    const qrDataUrl = await QRCode.toDataURL(brCode, {
      width: 240,
      margin: 2,
      color: {
        dark: '#131316',
        light: '#FFFFFF',
      },
    });

    return NextResponse.json({
      brCode,
      qrDataUrl,
      amount: validAmount,
    });
  } catch (error) {
    console.error('PIX QR generation error:', error);
    return NextResponse.json(
      { error: 'Erro ao gerar QR Code PIX.' },
      { status: 500 }
    );
  }
}
