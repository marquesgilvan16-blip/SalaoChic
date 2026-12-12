import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'SalãoChic — Beleza, Estética & Gestão Inteligente',
  description:
    'Sistema de agendamento online, gestão operacional, notificações via WhatsApp e integração com Google Drive para a SalãoChic.',
  openGraph: {
    title: 'SalãoChic — Beleza, Estética & Gestão Inteligente',
    description:
      'Agendamento online com sinal PIX 20%, notificações via WhatsApp para clientes e cabeleireiras, insumos, caixa e Clube VIP.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SalãoChic — Beleza, Estética & Gestão Inteligente',
    description:
      'Agendamento online com sinal PIX 20%, notificações via WhatsApp e gestão completa para salão de beleza.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#0F172A] text-[#e2e8f0] selection:bg-[#EC4899]/30 selection:text-[#f472b6]"
      >
        {children}
      </body>
    </html>
  );
}
