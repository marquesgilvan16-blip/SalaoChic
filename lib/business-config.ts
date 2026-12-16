// Configuração pública da cópia do salão (modelo AG7 / cliente).
// Estes valores aparecem no navegador: chave PIX de recebimento e número
// de WhatsApp do negócio são dados públicos, nunca segredo ou senha.
// Sem configuração real, o aplicativo roda em demonstração rotulada.
export const BUSINESS_PIX_KEY =
  process.env.NEXT_PUBLIC_SALAOCHIC_PIX_KEY?.trim() || '';
export const BUSINESS_PIX_NAME =
  process.env.NEXT_PUBLIC_SALAOCHIC_PIX_NAME?.trim() || 'SALAOCHIC';
export const BUSINESS_PIX_CITY =
  process.env.NEXT_PUBLIC_SALAOCHIC_PIX_CITY?.trim() || 'SAO PAULO';
export const BUSINESS_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_SALAOCHIC_WHATSAPP_NUMBER?.trim() ||
  process.env.NEXT_PUBLIC_SALAOCHIC_WHATSAPP?.trim() ||
  '';

// Chave de demonstração do modelo, usada só para mostrar o QR na vitrine.
// Nunca é chave real de recebimento: a tela rotula "Demonstração".
export const DEMO_PIX_KEY = 'salaochic.demonstracao@exemplo.com.br';
export const PIX_IS_DEMO = !BUSINESS_PIX_KEY;
export const PIX_KEY_FOR_QR = BUSINESS_PIX_KEY || DEMO_PIX_KEY;

// WhatsApp no navegador: só link wa.me com mensagem pronta, aberto pela
// pessoa. Sem webhook, sem token e sem envio automático.
export function buildBusinessWhatsAppUrl(message: string): string {
  const digits = BUSINESS_WHATSAPP_NUMBER.replace(/\D/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
