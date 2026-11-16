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
  title: 'CorteFino — Barbearia & Gestão Inteligente',
  description:
    'Sistema de agendamento online, gestão operacional, notificações via WhatsApp e integração com Google Drive para a barbearia CorteFino.',
  openGraph: {
    title: 'CorteFino — Barbearia & Gestão Inteligente',
    description:
      'Agendamento online com sinal PIX 20%, notificações via WhatsApp para clientes e barbeiros, insumos, caixa e Clube VIP.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CorteFino — Barbearia & Gestão Inteligente',
    description:
      'Agendamento online com sinal PIX 20%, notificações via WhatsApp e gestão completa para barbearia.',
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
        className="min-h-screen bg-[#131316] text-[#e4e1e6] selection:bg-[#D97706]/30 selection:text-[#ffb77d]"
      >
        {children}
      </body>
    </html>
  );
}
