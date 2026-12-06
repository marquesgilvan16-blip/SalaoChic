import { NextRequest, NextResponse } from 'next/server';
import {
  AppointmentRecord,
  buildBarberWhatsAppMessage,
  buildClientWhatsAppMessage,
  buildWaMeLink,
  normalizeBrPhone,
} from '@/lib/types';

interface NotifyRequestBody {
  appointment: AppointmentRecord;
  target: 'cliente' | 'cabeleireira' | 'ambos';
  barberPhone?: string;
  customMessage?: string;
}

async function sendViaWebhook(phone: string, text: string): Promise<boolean> {
  const apiUrl = process.env.WHATSAPP_API_URL;
  const apiToken = process.env.WHATSAPP_API_TOKEN;
  if (!apiUrl || !apiToken) return false;

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiToken}`,
        apikey: apiToken,
      },
      body: JSON.stringify({
        number: normalizeBrPhone(phone),
        text,
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('WhatsApp webhook error:', err);
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as NotifyRequestBody;
    const { appointment, target, barberPhone, customMessage } = body;

    if (!appointment || !appointment.code) {
      return NextResponse.json(
        { error: 'Dados do agendamento inválidos.' },
        { status: 400 }
      );
    }

    const dispatches: {
      role: 'cliente' | 'cabeleireira';
      recipientName: string;
      phone: string;
      message: string;
      waMeUrl: string;
      channel: 'webhook' | 'wa_me';
      status: 'enviado' | 'link_gerado';
    }[] = [];

    if (target === 'cliente' || target === 'ambos') {
      const msg = customMessage || buildClientWhatsAppMessage(appointment);
      const sentWebhook = await sendViaWebhook(appointment.clientPhone, msg);
      dispatches.push({
        role: 'cliente',
        recipientName: appointment.clientName,
        phone: appointment.clientPhone,
        message: msg,
        waMeUrl: buildWaMeLink(appointment.clientPhone, msg),
        channel: sentWebhook ? 'webhook' : 'wa_me',
        status: sentWebhook ? 'enviado' : 'link_gerado',
      });
    }

    if (target === 'cabeleireira' || target === 'ambos') {
      const resolvedBarberPhone =
        barberPhone || process.env.SalãoChic_WHATSAPP_NUMBER || '5511988881101';
      const msg = customMessage || buildBarberWhatsAppMessage(appointment);
      const sentWebhook = await sendViaWebhook(resolvedBarberPhone, msg);
      dispatches.push({
        role: 'cabeleireira',
        recipientName: appointment.barberName,
        phone: resolvedBarberPhone,
        message: msg,
        waMeUrl: buildWaMeLink(resolvedBarberPhone, msg),
        channel: sentWebhook ? 'webhook' : 'wa_me',
        status: sentWebhook ? 'enviado' : 'link_gerado',
      });
    }

    return NextResponse.json({
      ok: true,
      webhookConfigured: Boolean(
        process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN
      ),
      dispatches,
    });
  } catch (error) {
    console.error('WhatsApp route failure:', error);
    return NextResponse.json(
      { error: 'Falha ao processar notificação WhatsApp.' },
      { status: 500 }
    );
  }
}
