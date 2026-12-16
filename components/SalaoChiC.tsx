'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Scissors,
  Home,
  Calendar,
  LayoutDashboard,
  FolderUp,
  LogOut,
  CheckCircle2,
  Menu,
  X,
  Award,
  CreditCard,
  Lock,
  Sun,
  Moon,
  BellRing,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AdminSubTab,
  AppTab,
  AppointmentRecord,
  AppointmentStatus,
  SalãoChic_BARBERS,
  SalãoChic_PRODUCTS,
  SalãoChic_SERVICES,
  CashTransaction,
  CustomerClassification,
  INITIAL_APPOINTMENTS,
  INITIAL_SUPPLIES,
  INITIAL_TRANSACTIONS,
  PaymentMethod,
  SupplyItem,
  WaitlistRecord,
  WhatsAppLogRecord,
  buildBarberWhatsAppMessage,
  buildClientWhatsAppMessage,
  buildWaitlistCallWhatsAppMessage,
  buildWaMeLink,
  buildAppointmentCode,
  TIME_SLOTS,
  computeLoyaltyTier,
  getUpcomingDays,
} from '@/lib/types';
import {
  OperationType,
  getClientDb,
  getCachedDriveToken,
  handleFirestoreError,
  hasActiveFirebaseAuth,
  initFirebaseAuth,
  isAdminEmail,
  isUserAdmin,
  logoutFirebase,
  signInWithGoogleDrive,
  testFirestoreConnection,
} from '@/lib/firebase';
import {
  DriveSyncResult,
  syncCorteFinoStructureToDrive,
} from '@/lib/drive-sync';
import WelcomeAccessView from './WelcomeAccessView';
import ServicesCatalogView from './ServicesCatalogView';
import BookingScheduleView from './BookingScheduleView';
import PixPaymentView from './PixPaymentView';
import AdminManagementView from './AdminManagementView';
import DriveSyncModal from './DriveSyncModal';
import WaitlistModal from './WaitlistModal';

interface WhatsAppDispatchSummary {
  role: 'cliente' | 'cabeleireira';
  recipientName: string;
  phone: string;
  waMeUrl: string;
  channel: 'webhook' | 'wa_me';
  status: 'enviado' | 'link_gerado';
}

// Registro gravado por outra tela, versão antiga ou banco compartilhado
// pode vir sem campo ou com tipo diferente. Normalizar na entrada evita
// que a tela quebre ao abrir o painel (formatBRL, telefone do WhatsApp
// e datas esperam número/texto sempre presentes).
const asText = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;
const asNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};
const asIsoDate = (value: unknown): string => {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) return value;
  const maybeTimestamp = value as { toDate?: () => Date } | null;
  if (maybeTimestamp && typeof maybeTimestamp.toDate === 'function') {
    try {
      const date = maybeTimestamp.toDate();
      if (!Number.isNaN(date.getTime())) return date.toISOString();
    } catch {
      // data inválida cai no retorno abaixo
    }
  }
  return new Date().toISOString();
};
const APPOINTMENT_STATUSES = [
  'aguardando_sinal',
  'confirmado',
  'em_atendimento',
  'concluido',
  'cancelado',
];
const PAYMENT_METHODS = ['PIX', 'Especie', 'Cartao'];
const TRANSACTION_TYPES = [
  'entrada_sinal',
  'entrada_saldo',
  'venda_produto',
  'despesa',
];
function normalizeAppointment(raw: Record<string, unknown>, docId = ''): AppointmentRecord {
  return {
    id: asText(raw.id, docId),
    code: asText(raw.code),
    clientId: asText(raw.clientId),
    clientName: asText(raw.clientName, 'Cliente'),
    clientPhone: asText(raw.clientPhone),
    classification: (['adulto', 'idoso', 'crianca'].includes(
      asText(raw.classification)
    )
      ? asText(raw.classification)
      : undefined) as CustomerClassification | undefined,
    barberId: asText(raw.barberId),
    barberName: asText(raw.barberName),
    serviceTitle: asText(raw.serviceTitle),
    addonTitle: asText(raw.addonTitle) || undefined,
    date: asText(raw.date),
    time: asText(raw.time),
    totalAmount: asNumber(raw.totalAmount),
    depositAmount: asNumber(raw.depositAmount),
    remainingAmount: asNumber(raw.remainingAmount),
    paymentMethod: (PAYMENT_METHODS.includes(asText(raw.paymentMethod))
      ? asText(raw.paymentMethod)
      : 'PIX') as PaymentMethod,
    status: (APPOINTMENT_STATUSES.includes(asText(raw.status))
      ? asText(raw.status)
      : 'aguardando_sinal') as AppointmentStatus,
    loyaltyCredited: Boolean(raw.loyaltyCredited),
    whatsappClientSent: Boolean(raw.whatsappClientSent),
    whatsappBarberSent: Boolean(raw.whatsappBarberSent),
    createdAtIso: asIsoDate(raw.createdAtIso ?? raw.createdAt),
  };
}
function normalizeSupply(raw: Record<string, unknown>, docId = ''): SupplyItem {
  return {
    id: asText(raw.id, docId),
    name: asText(raw.name, 'Item sem nome'),
    category: asText(raw.category, 'Geral'),
    quantity: asNumber(raw.quantity),
    unit: asText(raw.unit, 'unid') || 'unid',
    minStock: asNumber(raw.minStock),
    unitCost: asNumber(raw.unitCost),
    updatedAtIso: asIsoDate(raw.updatedAtIso ?? raw.updatedAt),
  };
}
function normalizeTransaction(raw: Record<string, unknown>, docId = ''): CashTransaction {
  return {
    id: asText(raw.id, docId),
    appointmentId: asText(raw.appointmentId) || undefined,
    clientId: asText(raw.clientId),
    description: asText(raw.description),
    type: (TRANSACTION_TYPES.includes(asText(raw.type))
      ? asText(raw.type)
      : 'entrada_saldo') as CashTransaction['type'],
    method: (PAYMENT_METHODS.includes(asText(raw.method))
      ? asText(raw.method)
      : 'PIX') as PaymentMethod,
    amount: asNumber(raw.amount),
    createdAtIso: asIsoDate(raw.createdAtIso ?? raw.createdAt),
  };
}
const asRecordArray = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object'
      )
    : [];
const WAITLIST_STATUSES = ['esperando', 'notificado', 'atendido', 'cancelado'];
const WAITLIST_PERIODS = ['qualquer', 'manha', 'tarde', 'noite'];
function normalizeWaitlist(raw: Record<string, unknown>): WaitlistRecord {
  return {
    id: asText(raw.id),
    clientName: asText(raw.clientName, 'Cliente'),
    clientPhone: asText(raw.clientPhone),
    barberId: asText(raw.barberId),
    barberName: asText(raw.barberName),
    serviceTitle: asText(raw.serviceTitle),
    classification: (['adulto', 'idoso', 'crianca'].includes(asText(raw.classification))
      ? asText(raw.classification)
      : 'adulto') as CustomerClassification,
    preferredDate: asText(raw.preferredDate),
    preferredPeriod: (WAITLIST_PERIODS.includes(asText(raw.preferredPeriod))
      ? asText(raw.preferredPeriod)
      : 'qualquer') as WaitlistRecord['preferredPeriod'],
    status: (WAITLIST_STATUSES.includes(asText(raw.status))
      ? asText(raw.status)
      : 'esperando') as WaitlistRecord['status'],
    createdAtIso: asIsoDate(raw.createdAtIso ?? raw.createdAt),
    notifiedAtIso: asText(raw.notifiedAtIso) || undefined,
    notes: asText(raw.notes) || undefined,
  };
}

export default function CorteFinoApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('inicio');
  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>('proximos');

  // Auth & Firebase state
  const [user, setUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [adminDataError, setAdminDataError] = useState<string | null>(null);

  // Client booking state
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [preferredBarberId, setPreferredBarberId] = useState('any');
  const [classification, setClassification] =
    useState<CustomerClassification>('adulto');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [focusedServiceId, setFocusedServiceId] = useState<string>('');
  const [selectedBarberId, setSelectedBarberId] = useState<string>(
    SalãoChic_BARBERS[0].id
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    getUpcomingDays(0)[0].iso
  );
  const [selectedTime, setSelectedTime] = useState<string>('11:00');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  // Theme state ('dark' | 'light')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Waitlist state
  const [showWaitlistModal, setShowWaitlistModal] = useState(false);
  const [waitlist, setWaitlist] = useState<WaitlistRecord[]>([
    {
      id: 'wait_demo_1',
      clientName: 'Marcos Vinicius',
      clientPhone: '11987654321',
      barberId: 'bar_mateus',
      barberName: 'Mateus Silva',
      serviceTitle: 'Cabelos — Corte, Escova & Tratamento',
      classification: 'adulto',
      preferredDate: getUpcomingDays(0)[0].iso,
      preferredPeriod: 'tarde',
      status: 'esperando',
      createdAtIso: new Date().toISOString(),
      notes: 'Preferência após às 15h se liberar cadeira.',
    },
  ]);

  // Booking confirmation & WhatsApp state
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] =
    useState<AppointmentRecord | null>(null);
  const [whatsappDispatches, setWhatsappDispatches] = useState<
    WhatsAppDispatchSummary[]
  >([]);

  // Operational stores (seeded with SalãoChic demo data, synced with Firestore when signed in)
  const [appointments, setAppointments] =
    useState<AppointmentRecord[]>(INITIAL_APPOINTMENTS);
  const [supplies, setSupplies] = useState<SupplyItem[]>(INITIAL_SUPPLIES);
  const [transactions, setTransactions] =
    useState<CashTransaction[]>(INITIAL_TRANSACTIONS);
  const [whatsappLogs, setWhatsappLogs] = useState<WhatsAppLogRecord[]>([]);
  const [firestoreOccupiedKeys, setFirestoreOccupiedKeys] = useState<
    Set<string>
  >(new Set());
  const [userStamps, setUserStamps] = useState<number>(3);

  // Drive Sync state
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);
  const [driveSyncResult, setDriveSyncResult] =
    useState<DriveSyncResult | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [welcomeResetKey, setWelcomeResetKey] = useState(0);

  const navigateTo = (tab: AppTab, subTab?: AdminSubTab) => {
    setActiveTab(tab);
    if (subTab) {
      setAdminSubTab(subTab);
    }
    setIsDrawerOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3600);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedApts = window.localStorage.getItem('SalãoChic_apts_v1');
        if (savedApts)
          setAppointments(
            asRecordArray(JSON.parse(savedApts))
              .map((r) => normalizeAppointment(r))
              .filter(
                (a) => a.id !== 'apt_demo_7905' && a.id !== 'apt_demo_7904'
              )
          );
        const savedSups = window.localStorage.getItem('SalãoChic_sups_v1');
        if (savedSups)
          setSupplies(
            asRecordArray(JSON.parse(savedSups)).map((r) => normalizeSupply(r))
          );
        const savedTxs = window.localStorage.getItem('SalãoChic_txs_v1');
        if (savedTxs)
          setTransactions(
            asRecordArray(JSON.parse(savedTxs))
              .map((r) => normalizeTransaction(r))
              .filter((tx) => tx.id !== 'tx_demo_1' && tx.id !== 'tx_demo_2')
          );
        const savedStamps = window.localStorage.getItem('SalãoChic_stamps_v1');
        if (savedStamps) {
          const parsedStamps = Number(savedStamps);
          setUserStamps(Number.isFinite(parsedStamps) ? parsedStamps : 3);
        }
        const savedWaitlist = window.localStorage.getItem('SalãoChic_waitlist_v1');
        if (savedWaitlist)
          setWaitlist(
            asRecordArray(JSON.parse(savedWaitlist)).map((r) =>
              normalizeWaitlist(r)
            )
          );
        const savedTheme = window.localStorage.getItem('SalãoChic_theme_v1');
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setTheme(savedTheme);
          if (savedTheme === 'light') {
            document.documentElement.classList.add('light');
            document.body.classList.add('light');
          } else {
            document.documentElement.classList.remove('light');
            document.body.classList.remove('light');
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    testFirestoreConnection();
    const unsub = initFirebaseAuth(
      async (firebaseUser, token) => {
        setUser(firebaseUser);
        setDriveToken(token || getCachedDriveToken());
        if (firebaseUser.displayName) {
          setClientName((prev) =>
            prev === '' ? firebaseUser.displayName || prev : prev
          );
        }

        if (!hasActiveFirebaseAuth()) return;

        // Administrador ainda não verificado não carrega perfil, dados
        // nem listeners do painel. A entrada mostra a mensagem de
        // verificação e encerra essa sessão.
        if (isAdminEmail(firebaseUser.email) && !firebaseUser.emailVerified) {
          return;
        }

        // Ensure user profile exists in Firestore
        try {
          const userRef = doc(getClientDb(), 'users', firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || 'Cliente SalãoChic',
              role: 'client',
              stamps: 0,
              tier: 'Bronze',
              preferredBarberId: 'any',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const data = snap.data() || {};
            if (typeof data.stamps === 'number' && Number.isFinite(data.stamps)) {
              setUserStamps(data.stamps);
            }
          }
        } catch (err) {
          console.warn('Perfil local ativo:', err);
        }
      },
      () => {
        setUser(null);
        setDriveToken(null);
        setAdminDataError(null);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('SalãoChic_apts_v1', JSON.stringify(appointments));
      window.localStorage.setItem('SalãoChic_sups_v1', JSON.stringify(supplies));
      window.localStorage.setItem('SalãoChic_txs_v1', JSON.stringify(transactions));
      window.localStorage.setItem('SalãoChic_stamps_v1', String(userStamps));
      window.localStorage.setItem('SalãoChic_waitlist_v1', JSON.stringify(waitlist));
      window.localStorage.setItem('SalãoChic_theme_v1', theme);
    } catch {
      // ignore storage errors
    }
  }, [appointments, supplies, transactions, userStamps, waitlist, theme]);

  // Listeners do Firestore. Dados do painel interno (agendamentos de
  // todos, insumos e caixa) só são assinados depois de administrador com
  // e-mail verificado. Administrador não verificado e visitante não
  // disparam essas leituras. Falha de leitura vira aviso recuperável no
  // painel, mantendo os dados anteriores na tela.
  useEffect(() => {
    if (!user || !hasActiveFirebaseAuth()) return;
    if (isAdminEmail(user.email) && !user.emailVerified) return;

    const admin = isUserAdmin(user);
    const unsubscribers: Array<() => void> = [];
    const dataErrorMessage =
      'Alguns dados do painel não carregaram agora. Confira a conexão e tente abrir o painel de novo; nenhum dado foi apagado.';
    const reportDataError = (err: unknown, path: string) => {
      handleFirestoreError(err, OperationType.LIST, path);
      if (admin) setAdminDataError(dataErrorMessage);
    };

    try {
      const slotsQ = query(
        collection(getClientDb(), 'booked_slots'),
        where('status', '==', 'reserved')
      );
      unsubscribers.push(
        onSnapshot(
          slotsQ,
          (snap) => {
            try {
              const nextSet = new Set<string>();
              snap.docs.forEach((d) => {
                const data = d.data() || {};
                nextSet.add(
                  `${asText(data.barberId)}_${asText(data.date)}_${asText(data.time)}`
                );
              });
              setFirestoreOccupiedKeys(nextSet);
            } catch (err) {
              reportDataError(err, 'booked_slots');
            }
          },
          (err) => reportDataError(err, 'booked_slots')
        )
      );

      const aptQ = admin
        ? query(collection(getClientDb(), 'appointments'))
        : query(
            collection(getClientDb(), 'appointments'),
            where('clientId', '==', user.uid)
          );
      unsubscribers.push(
        onSnapshot(
          aptQ,
          (snap) => {
            try {
              const loaded: AppointmentRecord[] = snap.docs.map((d) =>
                normalizeAppointment(d.data() || {}, d.id)
              );
              loaded.sort((a, b) =>
                b.createdAtIso.localeCompare(a.createdAtIso)
              );
              if (admin || loaded.length > 0) {
                setAppointments(loaded);
              }
              if (admin) setAdminDataError(null);
            } catch (err) {
              reportDataError(err, 'appointments');
            }
          },
          (err) => reportDataError(err, 'appointments')
        )
      );

      if (admin) {
        unsubscribers.push(
          onSnapshot(
            collection(getClientDb(), 'supplies'),
            (snap) => {
              try {
                setSupplies(
                  snap.docs.map((d) => normalizeSupply(d.data() || {}, d.id))
                );
                setAdminDataError(null);
              } catch (err) {
                reportDataError(err, 'supplies');
              }
            },
            (err) => reportDataError(err, 'supplies')
          )
        );

        unsubscribers.push(
          onSnapshot(
            collection(getClientDb(), 'transactions'),
            (snap) => {
              try {
                const list: CashTransaction[] = snap.docs.map((d) =>
                  normalizeTransaction(d.data() || {}, d.id)
                );
                list.sort((a, b) =>
                  b.createdAtIso.localeCompare(a.createdAtIso)
                );
                setTransactions(list);
                setAdminDataError(null);
              } catch (err) {
                reportDataError(err, 'transactions');
              }
            },
            (err) => reportDataError(err, 'transactions')
          )
        );
      }
    } catch (err) {
      reportDataError(err, 'firestore-listeners');
    }

    return () => {
      unsubscribers.forEach((unsubscribe) => {
        try {
          unsubscribe();
        } catch {
          // Encerrar listener não pode derrubar a tela.
        }
      });
    };
  }, [user]);

  const occupiedSlotKeys = useMemo(() => {
    const merged = new Set(firestoreOccupiedKeys);
    appointments.forEach((a) => {
      if (a.status !== 'cancelado') {
        merged.add(`${a.barberId}_${a.date}_${a.time}`);
      }
    });
    return merged;
  }, [appointments, firestoreOccupiedKeys]);

  const selectedServices = useMemo(
    () =>
      SalãoChic_SERVICES.filter((s) => selectedServiceIds.includes(s.id)),
    [selectedServiceIds]
  );

  const selectedAddons = useMemo(
    () => SalãoChic_PRODUCTS.filter((p) => selectedProductIds.includes(p.id)),
    [selectedProductIds]
  );

  const activeBarber = useMemo(
    () =>
      SalãoChic_BARBERS.find((b) => b.id === selectedBarberId) ||
      SalãoChic_BARBERS[0],
    [selectedBarberId]
  );

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    try {
      const res = await signInWithGoogleDrive();
      setUser(res.user);
      setDriveToken(res.accessToken);
      if (res.user.displayName) {
        setClientName(res.user.displayName);
      }
      showToast('Conta Google conectada com sucesso.');
    } catch (error) {
      console.error('Erro no login Google:', error);
      showToast('Não foi possível concluir o login Google.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleToggleService = (serviceId: string) => {
    setFocusedServiceId(serviceId);
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleToggleProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleApplyWelcomeCombo = () => {
    setFocusedServiceId('srv_combo_real');
    setSelectedServiceIds(['srv_combo_real']);
    navigateTo('agendar');
    showToast('Combo Real aplicado (-33% OFF + 2 Selos VIP).');
  };

  const handleClearAllBooking = () => {
    setSelectedServiceIds([]);
    setSelectedBarberId('');
    setSelectedDate('');
    setSelectedTime('');
    setSelectedProductIds([]);
    showToast('Detalhamento e seleções limpos com sucesso.');
  };

  const dispatchWhatsApp = async (
    apt: AppointmentRecord,
    target: 'cliente' | 'cabeleireira' | 'ambos'
  ) => {
    // Versão estática sem custo: gera links wa.me no navegador.
    // Envio automático por webhook é adicional com servidor do cliente.
    const barberObj = SalãoChic_BARBERS.find((b) => b.id === apt.barberId);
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
      const message = buildClientWhatsAppMessage(apt);
      dispatches.push({ role: 'cliente', recipientName: apt.clientName, phone: apt.clientPhone, message, waMeUrl: buildWaMeLink(apt.clientPhone, message), channel: 'wa_me', status: 'link_gerado' });
    }
    if (target === 'cabeleireira' || target === 'ambos') {
      const phone = barberObj?.whatsappPhone || apt.clientPhone;
      const message = buildBarberWhatsAppMessage(apt);
      dispatches.push({ role: 'cabeleireira', recipientName: apt.barberName, phone, message, waMeUrl: buildWaMeLink(phone, message), channel: 'wa_me', status: 'link_gerado' });
    }
    const newLogs: WhatsAppLogRecord[] = dispatches.map((d) => ({
      id: `wa_${Date.now()}_${d.role}`,
      appointmentId: apt.id,
      clientId: apt.clientId,
      recipientRole: d.role,
      recipientName: d.recipientName,
      recipientPhone: d.phone,
      channel: d.channel,
      messagePreview: d.message.slice(0, 260),
      waMeUrl: d.waMeUrl,
      status: d.status,
      createdAtIso: new Date().toISOString(),
    }));
    setWhatsappLogs((prev) => [...newLogs, ...prev]);

    if (user && user.emailVerified && hasActiveFirebaseAuth()) {
      for (const log of newLogs) {
        if (isUserAdmin(user) || log.recipientRole === 'cliente') {
          try {
            await setDoc(doc(getClientDb(), 'whatsapp_logs', log.id), {
              id: log.id,
              appointmentId: log.appointmentId,
              clientId: user.uid,
              recipientRole: log.recipientRole,
              recipientName: log.recipientName,
              channel: log.channel,
              messagePreview: log.messagePreview,
              status: log.status,
              createdAt: serverTimestamp(),
            });
          } catch (err) {
            console.error('Erro ao salvar log WhatsApp:', err);
          }
        }
      }
    }

    return dispatches;
  };

  const handleConfirmPayment = async (method: PaymentMethod) => {
    if (selectedServices.length === 0) return;

    // Trava anti-duplicidade: mesma profissional, mesmo dia e horário.
    // Bloqueia antes de gerar qualquer código e indica horários livres.
    const slotKey = `${activeBarber.id}_${selectedDate}_${selectedTime}`;
    if (occupiedSlotKeys.has(slotKey)) {
      const freeTimes = TIME_SLOTS.filter(
        (t) => !occupiedSlotKeys.has(`${activeBarber.id}_${selectedDate}_${t}`)
      );
      showToast(
        freeTimes.length > 0
          ? `${activeBarber.name} já tem agendamento às ${selectedTime}. Horários livres: ${freeTimes.join(', ')}.`
          : `${activeBarber.name} já tem agendamento às ${selectedTime} e não há horários livres neste dia.`
      );
      return;
    }

    setIsSubmittingBooking(true);

    try {
      const servicesTotal = selectedServices.reduce((s, i) => s + i.price, 0);
      const addonsTotal = selectedAddons.reduce((s, p) => s + p.price, 0);
      const totalAmount = Number((servicesTotal + addonsTotal).toFixed(2));
      const depositAmount = Number((totalAmount * 0.2).toFixed(2));
      const remainingAmount = Number((totalAmount - depositAmount).toFixed(2));

      // Código gerado só na confirmação: SERVIÇO-PROFISSIONAL-NÚMERO do dia.
      // Com mais de um serviço, vale a categoria do primeiro selecionado.
      const code = buildAppointmentCode({
        serviceCategory: selectedServices[0].category,
        professionalName: activeBarber.name,
        date: selectedDate,
        existing: appointments,
      });
      const aptId = `apt_${Date.now()}`;
      const clientUid = user?.uid || 'guest_session';

      const newAppointment: AppointmentRecord = {
        id: aptId,
        code,
        clientId: clientUid,
        clientName: clientName.trim() || 'Cliente SalãoChic',
        clientPhone: clientPhone.trim(),
        classification,
        barberId: activeBarber.id,
        barberName: activeBarber.name,
        serviceTitle: selectedServices.map((s) => s.title).join(' + '),
        addonTitle:
          selectedAddons.length > 0
            ? selectedAddons.map((a) => a.title).join(', ')
            : undefined,
        date: selectedDate,
        time: selectedTime,
        totalAmount,
        depositAmount,
        remainingAmount,
        paymentMethod: method,
        status: method === 'PIX' ? 'confirmado' : 'aguardando_sinal',
        loyaltyCredited: false,
        whatsappClientSent: true,
        whatsappBarberSent: true,
        createdAtIso: new Date().toISOString(),
      };

      const txId = `tx_${Date.now()}`;
      const newTx: CashTransaction = {
        id: txId,
        appointmentId: aptId,
        clientId: clientUid,
        description: `Sinal 20% ${method} · ${code} (${newAppointment.clientName})`,
        type: 'entrada_sinal',
        method,
        amount: depositAmount,
        createdAtIso: new Date().toISOString(),
      };

      if (user && user.emailVerified && hasActiveFirebaseAuth()) {
        const slotId = `${activeBarber.id}_${selectedDate}_${selectedTime}`.replace(
          /[^a-zA-Z0-9_-]/g,
          '_'
        );
        const batch = writeBatch(getClientDb());
        const aptPayload: Record<string, unknown> = {
          id: newAppointment.id,
          code: newAppointment.code,
          clientId: user.uid,
          clientName: newAppointment.clientName,
          clientPhone: newAppointment.clientPhone,
          barberId: newAppointment.barberId,
          barberName: newAppointment.barberName,
          serviceTitle: newAppointment.serviceTitle,
          date: newAppointment.date,
          time: newAppointment.time,
          totalAmount: newAppointment.totalAmount,
          depositAmount: newAppointment.depositAmount,
          remainingAmount: newAppointment.remainingAmount,
          paymentMethod: newAppointment.paymentMethod,
          status: newAppointment.status,
          loyaltyCredited: false,
          whatsappClientSent: true,
          whatsappBarberSent: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (newAppointment.addonTitle) {
          aptPayload.addonTitle = newAppointment.addonTitle;
        }
        batch.set(doc(getClientDb(), 'appointments', aptId), aptPayload);
        batch.set(doc(getClientDb(), 'booked_slots', slotId), {
          barberId: activeBarber.id,
          date: selectedDate,
          time: selectedTime,
          appointmentId: aptId,
          clientId: user.uid,
          status: 'reserved',
          createdAt: serverTimestamp(),
        });
        batch.set(doc(getClientDb(), 'transactions', txId), {
          id: txId,
          appointmentId: aptId,
          clientId: user.uid,
          description: newTx.description,
          type: 'entrada_sinal',
          method,
          amount: depositAmount,
          createdAt: serverTimestamp(),
        });

        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `appointments/${aptId}`);
        }
      }

      setAppointments((prev) => [newAppointment, ...prev]);
      setTransactions((prev) => [newTx, ...prev]);

      const dispatches = await dispatchWhatsApp(newAppointment, 'ambos');
      setWhatsappDispatches(dispatches);
      setConfirmedAppointment(newAppointment);
      showToast(`Reserva ${code} confirmada!`);
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const handleUpdateAppointmentStatus = async (
    aptId: string,
    newStatus: AppointmentStatus
  ) => {
    const targetApt = appointments.find((a) => a.id === aptId);
    if (!targetApt) return;

    const shouldCreditStamp =
      newStatus === 'concluido' && !targetApt.loyaltyCredited;
    const stampBonus = targetApt.serviceTitle.includes('Combo Real') ? 2 : 1;

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === aptId
          ? {
              ...a,
              status: newStatus,
              loyaltyCredited: shouldCreditStamp ? true : a.loyaltyCredited,
            }
          : a
      )
    );

    if (shouldCreditStamp) {
      setUserStamps((s) => s + stampBonus);
      // Deduct supplies automatically on completion
      setSupplies((prev) =>
        prev.map((sup) => {
          if (sup.id === 'sup_lamina') {
            return { ...sup, quantity: Math.max(0, sup.quantity - 1) };
          }
          if (
            sup.id === 'sup_pomada' &&
            targetApt.addonTitle?.includes('Pomada')
          ) {
            return { ...sup, quantity: Math.max(0, sup.quantity - 1) };
          }
          return sup;
        })
      );

      // Register remaining balance in Caixa
      const settlementTx: CashTransaction = {
        id: `tx_bal_${Date.now()}`,
        appointmentId: targetApt.id,
        clientId: targetApt.clientId,
        description: `Saldo presencial · ${targetApt.code} (${targetApt.clientName})`,
        type: 'entrada_saldo',
        method: 'Cartao',
        amount: targetApt.remainingAmount,
        createdAtIso: new Date().toISOString(),
      };
      setTransactions((prev) => [settlementTx, ...prev]);
    }

    if (user && isUserAdmin(user) && hasActiveFirebaseAuth()) {
      try {
        await updateDoc(doc(getClientDb(), 'appointments', aptId), {
          status: newStatus,
          loyaltyCredited: shouldCreditStamp ? true : targetApt.loyaltyCredited,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Erro ao atualizar status no Firestore:', err);
      }
    }

    showToast(
      shouldCreditStamp
        ? `Atendimento ${targetApt.code} concluído! +${stampBonus} selo(s) VIP creditado(s).`
        : `Status de ${targetApt.code} atualizado.`
    );
  };

  const handleSendManualWhatsApp = async (
    apt: AppointmentRecord,
    target: 'cliente' | 'cabeleireira'
  ) => {
    const barberObj = SalãoChic_BARBERS.find((b) => b.id === apt.barberId);
    const phone =
      target === 'cliente'
        ? apt.clientPhone
        : barberObj?.whatsappPhone || '5511988881101';
    const msg =
      target === 'cliente'
        ? buildClientWhatsAppMessage(apt)
        : buildBarberWhatsAppMessage(apt);
    const log: WhatsAppLogRecord = {
      id: `wa_${Date.now()}`,
      appointmentId: apt.id,
      clientId: apt.clientId,
      recipientRole: target,
      recipientName: target === 'cliente' ? apt.clientName : apt.barberName,
      recipientPhone: phone,
      channel: 'wa_me',
      messagePreview: msg.slice(0, 260),
      waMeUrl: buildWaMeLink(phone, msg),
      status: 'link_gerado',
      createdAtIso: new Date().toISOString(),
    };
    setWhatsappLogs((prev) => [log, ...prev]);
  };

  const handleAdjustSupply = async (supplyId: string, delta: number) => {
    const target = supplies.find((s) => s.id === supplyId);
    if (!target) return;
    const nextQty = Math.max(0, target.quantity + delta);

    setSupplies((prev) =>
      prev.map((s) =>
        s.id === supplyId
          ? { ...s, quantity: nextQty, updatedAtIso: new Date().toISOString() }
          : s
      )
    );

    if (user && isUserAdmin(user) && hasActiveFirebaseAuth()) {
      try {
        await setDoc(doc(getClientDb(), 'supplies', supplyId), {
          id: target.id,
          name: target.name,
          category: target.category,
          quantity: nextQty,
          unit: target.unit,
          minStock: target.minStock,
          unitCost: target.unitCost,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `supplies/${supplyId}`);
      }
    }
  };

  const handleAddSupply = async (item: {
    name: string;
    category: string;
    quantity: number;
    unit: string;
    minStock: number;
    unitCost: number;
  }) => {
    const id = `sup_${Date.now()}`;
    const newItem: SupplyItem = {
      id,
      ...item,
      updatedAtIso: new Date().toISOString(),
    };
    setSupplies((prev) => [newItem, ...prev]);
    if (user && isUserAdmin(user) && hasActiveFirebaseAuth()) {
      try {
        await setDoc(doc(getClientDb(), 'supplies', id), {
          id,
          ...item,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `supplies/${id}`);
      }
    }
    showToast(`Insumo "${item.name}" adicionado ao estoque.`);
  };

  const handleDeleteSupply = async (supplyId: string) => {
    const target = supplies.find((s) => s.id === supplyId);
    if (!target) return;

    setSupplies((prev) => prev.filter((s) => s.id !== supplyId));

    if (user && isUserAdmin(user) && hasActiveFirebaseAuth()) {
      try {
        await deleteDoc(doc(getClientDb(), 'supplies', supplyId));
      } catch (err) {
        console.warn('Erro ao remover insumo no Firestore:', err);
      }
    }
    showToast(`Insumo "${target.name}" removido com sucesso.`);
  };

  const handleRegisterWaitlist = async (entry: {
    clientName: string;
    clientPhone: string;
    barberId: string;
    barberName: string;
    serviceTitle: string;
    classification: CustomerClassification;
    preferredDate: string;
    preferredPeriod: 'qualquer' | 'manha' | 'tarde' | 'noite';
    notes?: string;
  }) => {
    const newEntry: WaitlistRecord = {
      id: `wait_${Date.now()}`,
      ...entry,
      status: 'esperando',
      createdAtIso: new Date().toISOString(),
    };
    setWaitlist((prev) => [newEntry, ...prev]);
    showToast(`Adicionado à fila de espera para ${entry.preferredDate}!`);
  };

  const handleNotifyWaitlist = async (waitlistId: string, availableTime: string) => {
    const target = waitlist.find((w) => w.id === waitlistId);
    if (!target) return;

    setWaitlist((prev) =>
      prev.map((w) =>
        w.id === waitlistId
          ? { ...w, status: 'notificado', notifiedAtIso: new Date().toISOString() }
          : w
      )
    );

    const callMsg = buildWaitlistCallWhatsAppMessage(target, availableTime);
    const log: WhatsAppLogRecord = {
      id: `wa_wait_${Date.now()}`,
      appointmentId: waitlistId,
      clientId: 'waitlist',
      recipientRole: 'cliente',
      recipientName: target.clientName,
      recipientPhone: target.clientPhone,
      channel: 'wa_me',
      messagePreview: callMsg.slice(0, 260),
      waMeUrl: buildWaMeLink(target.clientPhone, callMsg),
      status: 'link_gerado',
      createdAtIso: new Date().toISOString(),
    };
    setWhatsappLogs((prev) => [log, ...prev]);
    showToast(`Notificação de vaga aberta preparada para ${target.clientName}!`);
  };

  const handleUpdateWaitlistStatus = async (
    waitlistId: string,
    status: WaitlistRecord['status']
  ) => {
    setWaitlist((prev) =>
      prev.map((w) => (w.id === waitlistId ? { ...w, status } : w))
    );
    showToast(`Status da fila atualizado.`);
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (typeof document !== 'undefined') {
      if (nextTheme === 'light') {
        document.documentElement.classList.add('light');
        document.body.classList.add('light');
      } else {
        document.documentElement.classList.remove('light');
        document.body.classList.remove('light');
      }
    }
  };

  const handleAddTransaction = async (tx: {
    description: string;
    type: CashTransaction['type'];
    method: PaymentMethod;
    amount: number;
  }) => {
    const id = `tx_${Date.now()}`;
    const newTx: CashTransaction = {
      id,
      clientId: user?.uid || 'admin',
      ...tx,
      createdAtIso: new Date().toISOString(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    if (user && isUserAdmin(user) && hasActiveFirebaseAuth()) {
      try {
        await setDoc(doc(getClientDb(), 'transactions', id), {
          id,
          clientId: user.uid,
          description: tx.description,
          type: tx.type,
          method: tx.method,
          amount: tx.amount,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `transactions/${id}`);
      }
    }
    showToast('Movimentação registrada no Caixa.');
  };

  const handleOpenDriveSyncModal = async () => {
    setDriveError(null);
    let token = driveToken || getCachedDriveToken();
    if (!user || !token) {
      try {
        setAuthLoading(true);
        const res = await signInWithGoogleDrive();
        setUser(res.user);
        setDriveToken(res.accessToken);
        token = res.accessToken;
      } catch (err) {
        console.error('Erro ao autenticar com Drive:', err);
        setDriveError('Autorize a conta Google para salvar no Google Drive.');
        return;
      } finally {
        setAuthLoading(false);
      }
    }
    if (token) {
      setShowDriveModal(true);
    }
  };

  const handleConfirmDriveSync = async () => {
    const token = driveToken || getCachedDriveToken();
    if (!token) {
      setDriveError('Sessão Google expirada. Clique em Conectar Google Drive novamente.');
      setShowDriveModal(false);
      return;
    }
    setIsSyncingDrive(true);
    setDriveError(null);

    try {
      const result = await syncCorteFinoStructureToDrive(token, {
        services: SalãoChic_SERVICES,
        barbers: SalãoChic_BARBERS,
        appointments,
        supplies,
        transactions,
        whatsappLogs,
        userEmail: user?.email || 'cliente@SalãoChic.com.br',
        userStamps,
      });
      setDriveSyncResult(result);
      setShowDriveModal(false);
      setActiveTab('admin');
      setAdminSubTab('drive');
      showToast('Estrutura salva na pasta SalãoChic_Gestão_App_V1!');
    } catch (err) {
      console.error('Drive sync error:', err);
      setDriveError(
        err instanceof Error
          ? err.message
          : 'Erro ao salvar arquivos no Google Drive.'
      );
      setShowDriveModal(false);
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'inicio', label: 'Início' },
    { id: 'servicos', label: 'Serviços' },
    { id: 'agendar', label: 'Agende Aqui' },
    { id: 'pagamento', label: 'Pagamentos' },
    ...(isUserAdmin(user)
      ? [{ id: 'admin' as AppTab, label: 'Administração' }]
      : []),
  ];

  const handleLogout = async () => {
    try {
      await logoutFirebase();
    } catch {
      // ignore if not signed in
    }
    setUser(null);
    setDriveToken(null);
    setAdminDataError(null);
    setClientName('');
    setClientPhone('');
    setPreferredBarberId('any');
    setWelcomeResetKey((k) => k + 1);
    setSelectedServiceIds([]);
    setSelectedBarberId('');
    setIsDrawerOpen(false);
    navigateTo('inicio');
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-[#e2e8f0] flex flex-col">
      {/* Top Bar Contract (3 clean zones, responsive gap, single-line controls) */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0F172A]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-2.5 sm:gap-3 sm:px-6 lg:px-8">
          {/* Zone 1: Hamburger Menu Trigger + Single-element Brand Wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Abrir menu principal"
              aria-expanded={isDrawerOpen}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-white/10 bg-[#3F465C] text-[#e2e8f0] transition-colors hover:border-[#EC4899]/50 hover:text-[#f472b6]"
            >
              <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('inicio')}
              className="flex items-center gap-1.5 sm:gap-2 font-display text-sm sm:text-lg font-bold tracking-tight text-[#f472b6] whitespace-nowrap shrink-0"
            >
              <Scissors className="h-4 w-4 sm:h-5 sm:w-5 text-[#EC4899]" />
              <span>SalãoChic</span>
            </button>
          </div>

          {/* Zone 2: Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 font-display text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#f472b6]'
                      : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-[#EC4899]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account action & Theme toggle */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Botão Modo Claro / Modo Escuro */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
              aria-label={theme === 'dark' ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
              className="group inline-flex items-center gap-1 py-1 px-1 font-display text-[11px] sm:text-xs font-semibold text-[#cbd5e1] transition-colors hover:text-[#f472b6] focus:outline-none whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#EC4899] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#F472B6]" />
                  <span>Claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#EC4899] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#F472B6]" />
                  <span>Escuro</span>
                </>
              )}
            </button>

            {!isUserAdmin(user) && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                title="Acesso Restrito do Administrador"
                aria-label="Acesso Restrito do Administrador"
                className="group inline-flex items-center gap-1 py-1 px-1 font-display text-[11px] sm:text-xs font-semibold text-[#cbd5e1] transition-colors hover:text-[#f472b6] focus:outline-none whitespace-nowrap"
              >
                <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#EC4899] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#F472B6]" />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Sair para a página de login"
              aria-label="Sair para a página de login"
              className="group inline-flex items-center gap-1 py-1 px-1 font-display text-[11px] sm:text-xs font-semibold text-[#cbd5e1] transition-colors hover:text-[#f472b6] focus:outline-none whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#EC4899] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#F472B6]" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 md:pb-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
          >
            {activeTab === 'inicio' && (
              <WelcomeAccessView
                key={welcomeResetKey}
                clientName={clientName}
                clientPhone={clientPhone}
                preferredBarberId={preferredBarberId}
                barbers={SalãoChic_BARBERS}
                isSignedIn={Boolean(user)}
                userEmail={user?.email || null}
                authLoading={authLoading}
                onUpdateClientInfo={(name, phone, barberId) => {
                  setClientName(name);
                  setClientPhone(phone);
                  setPreferredBarberId(barberId);
                  if (barberId !== 'any') {
                    setSelectedBarberId(barberId);
                  }
                }}
                onApplyWelcomeCombo={handleApplyWelcomeCombo}
                onProceedToServices={() => setActiveTab('servicos')}
                onGoogleLogin={handleGoogleLogin}
              />
            )}

            {activeTab === 'servicos' && (
              <ServicesCatalogView
                services={SalãoChic_SERVICES}
                selectedServiceIds={selectedServiceIds}
                onToggleService={handleToggleService}
                onClearServices={() => setSelectedServiceIds([])}
                onProceedToBooking={() => navigateTo('agendar')}
              />
            )}

            {activeTab === 'agendar' && (
              <BookingScheduleView
                allServices={SalãoChic_SERVICES}
                selectedServices={selectedServices}
                barbers={SalãoChic_BARBERS}
                selectedBarberId={selectedBarberId}
                selectedDate={selectedDate}
                selectedTime={selectedTime}
                classification={classification}
                products={SalãoChic_PRODUCTS}
                selectedProductIds={selectedProductIds}
                occupiedSlotKeys={occupiedSlotKeys}
                clientName={clientName}
                clientPhone={clientPhone}
                initialServiceIndex={Math.max(
                  0,
                  SalãoChic_SERVICES.filter((s) => s.active).findIndex(
                    (s) => s.id === focusedServiceId
                  )
                )}
                onToggleService={handleToggleService}
                onClearServices={() => setSelectedServiceIds([])}
                onChangeServices={() => navigateTo('servicos')}
                onSelectBarber={setSelectedBarberId}
                onSelectDate={setSelectedDate}
                onSelectTime={setSelectedTime}
                onSelectClassification={setClassification}
                onToggleProduct={handleToggleProduct}
                onClearAllBooking={handleClearAllBooking}
                onUpdateContact={(n, p) => {
                  setClientName(n);
                  setClientPhone(p);
                }}
                onProceedToPayment={() => {
                  setConfirmedAppointment(null);
                  setActiveTab('pagamento');
                }}
                onOpenWaitlistModal={() => setShowWaitlistModal(true)}
              />
            )}

            {activeTab === 'pagamento' && (
              <PixPaymentView
                selectedServices={selectedServices}
                selectedAddons={selectedAddons}
                barber={activeBarber}
                date={selectedDate}
                time={selectedTime}
                clientName={clientName}
                clientPhone={clientPhone}
                isSubmitting={isSubmittingBooking}
                confirmedAppointment={confirmedAppointment}
                whatsappDispatches={whatsappDispatches}
                onBack={() => setActiveTab('agendar')}
                onConfirmPayment={handleConfirmPayment}
                onResetAndBookAnother={() => {
                  setConfirmedAppointment(null);
                  setActiveTab('servicos');
                }}
                onGoToAdmin={() => {
                  setAdminSubTab('proximos');
                  setActiveTab('admin');
                }}
              />
            )}

            {activeTab === 'admin' && (
              <AdminManagementView
                activeSubTab={adminSubTab}
                onChangeSubTab={setAdminSubTab}
                appointments={appointments}
                barbers={SalãoChic_BARBERS}
                waitlist={waitlist}
                supplies={supplies}
                transactions={transactions}
                whatsappLogs={whatsappLogs}
                userStamps={userStamps}
                userEmail={user?.email || null}
                isSignedIn={Boolean(user)}
                isAdmin={isUserAdmin(user)}
                authLoading={authLoading}
                adminDataError={adminDataError}
                driveSyncResult={driveSyncResult}
                driveError={driveError}
                onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
                onSendWhatsApp={handleSendManualWhatsApp}
                onNotifyWaitlist={handleNotifyWaitlist}
                onUpdateWaitlistStatus={handleUpdateWaitlistStatus}
                onAdjustSupply={handleAdjustSupply}
                onDeleteSupply={handleDeleteSupply}
                onAddSupply={handleAddSupply}
                onAddTransaction={handleAddTransaction}
                onGoogleLogin={handleGoogleLogin}
                onOpenDriveSyncModal={handleOpenDriveSyncModal}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Desktop Interactive Footer Menu (standardized text color #EC4899 matching Acessar button) */}
      {/* Mobile Bottom Navigation (5 items) */}
      <footer className="sticky bottom-0 z-20 border-t border-white/8 bg-[#0F172A]/95 backdrop-blur-md md:hidden">
        <nav
          aria-label="Menu mobile"
          className="grid grid-cols-5 items-center justify-items-center px-1 py-1.5"
        >
          <button
            type="button"
            onClick={() => navigateTo('inicio')}
            className={`flex min-w-0 w-full flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-[9px] leading-tight font-semibold ${
              activeTab === 'inicio' ? 'text-[#EC4899]' : 'text-[#cbd5e1]'
            }`}
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>Início</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('servicos')}
            className={`flex min-w-0 w-full flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-[9px] leading-tight font-semibold ${
              activeTab === 'servicos' ? 'text-[#EC4899]' : 'text-[#cbd5e1]'
            }`}
          >
            <Scissors className="h-4 w-4 shrink-0" />
            <span>Serviços</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('agendar')}
            className={`flex min-w-0 w-full flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-[9px] leading-tight font-semibold ${
              activeTab === 'agendar' ? 'text-[#EC4899]' : 'text-[#cbd5e1]'
            }`}
          >
            <Calendar className="h-4 w-4 shrink-0" />
            <span>Agende Aqui</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('pagamento')}
            className={`flex min-w-0 w-full flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-[9px] leading-tight font-semibold ${
              activeTab === 'pagamento' ? 'text-[#EC4899]' : 'text-[#cbd5e1]'
            }`}
          >
            <Calendar className="h-4 w-4 shrink-0" />
            <span>Pagamentos</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-w-0 w-full flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-[9px] leading-tight font-semibold text-[#cbd5e1] hover:text-[#EC4899]"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sair</span>
          </button>
        </nav>
      </footer>

      <footer className="hidden border-t border-white/8 bg-[#0F172A] md:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <span className="font-display text-xs font-semibold text-[#94a3b8]">
            © {new Date().getFullYear()} SalãoChic
          </span>
          <nav
            aria-label="Menu do rodapé"
            className="flex items-center gap-6"
          >
            <button
              type="button"
              onClick={() => navigateTo('inicio')}
              className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#EC4899] transition-colors hover:text-[#F472B6] whitespace-nowrap ${
                activeTab === 'inicio'
                  ? 'border-[#EC4899]'
                  : 'border-transparent hover:border-[#EC4899]/40'
              }`}
            >
              <Home
                className={`h-3.5 w-3.5 transition-colors ${
                  activeTab === 'inicio'
                    ? 'text-[#f472b6]'
                    : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
                }`}
              />
              <span>Início</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('servicos')}
              className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#EC4899] transition-colors hover:text-[#F472B6] whitespace-nowrap ${
                activeTab === 'servicos'
                  ? 'border-[#EC4899]'
                  : 'border-transparent hover:border-[#EC4899]/40'
              }`}
            >
              <Scissors
                className={`h-3.5 w-3.5 transition-colors ${
                  activeTab === 'servicos'
                    ? 'text-[#f472b6]'
                    : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
                }`}
              />
              <span>Serviços</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('agendar')}
              className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#EC4899] transition-colors hover:text-[#F472B6] whitespace-nowrap ${
                activeTab === 'agendar' || activeTab === 'pagamento'
                  ? 'border-[#EC4899]'
                  : 'border-transparent hover:border-[#EC4899]/40'
              }`}
            >
              <Calendar
                className={`h-3.5 w-3.5 transition-colors ${
                  activeTab === 'agendar' || activeTab === 'pagamento'
                    ? 'text-[#f472b6]'
                    : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
                }`}
              />
              <span>Agende Aqui</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('pagamento')}
              className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#EC4899] transition-colors hover:text-[#F472B6] whitespace-nowrap ${
                activeTab === 'pagamento'
                  ? 'border-[#EC4899]'
                  : 'border-transparent hover:border-[#EC4899]/40'
              }`}
            >
              <Calendar
                className={`h-3.5 w-3.5 transition-colors ${
                  activeTab === 'pagamento'
                    ? 'text-[#f472b6]'
                    : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
                }`}
              />
              <span>Pagamentos</span>
            </button>

            {isUserAdmin(user) && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#EC4899] transition-colors hover:text-[#F472B6] whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'border-[#EC4899]'
                    : 'border-transparent hover:border-[#EC4899]/40'
                }`}
              >
                <LayoutDashboard
                  className={`h-3.5 w-3.5 transition-colors ${
                    activeTab === 'admin'
                      ? 'text-[#f472b6]'
                      : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
                  }`}
                />
                <span>Administração</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="group inline-flex h-10 items-center gap-2 border-b-2 border-transparent px-1 text-xs font-semibold text-[#EC4899] transition-colors hover:border-[#EC4899]/40 hover:text-[#F472B6] whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 text-[#e2e8f0] transition-colors group-hover:text-[#f472b6]" />
              <span>Sair</span>
            </button>
          </nav>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation (texts kept in #EC4899, crisp icon contrast) */}
      <nav
        aria-label="Navegação do rodapé"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-4 border-t border-white/10 bg-[#0F172A]/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => navigateTo('inicio')}
          className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#EC4899] transition-colors hover:text-[#F472B6] ${
            activeTab === 'inicio'
              ? 'border-[#EC4899] bg-white/[0.03]'
              : 'border-transparent'
          }`}
        >
          <Home
            className={`h-5 w-5 transition-colors ${
              activeTab === 'inicio'
                ? 'text-[#f472b6]'
                : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
            }`}
          />
          <span className="text-[10px] font-semibold text-[#EC4899]">Início</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('servicos')}
          className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#EC4899] transition-colors hover:text-[#F472B6] ${
            activeTab === 'servicos'
              ? 'border-[#EC4899] bg-white/[0.03]'
              : 'border-transparent'
          }`}
        >
          <Scissors
            className={`h-5 w-5 transition-colors ${
              activeTab === 'servicos'
                ? 'text-[#f472b6]'
                : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
            }`}
          />
          <span className="text-[10px] font-semibold text-[#EC4899]">Serviços</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('agendar')}
          className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#EC4899] transition-colors hover:text-[#F472B6] ${
            activeTab === 'agendar' || activeTab === 'pagamento'
              ? 'border-[#EC4899] bg-white/[0.03]'
              : 'border-transparent'
          }`}
        >
          <Calendar
            className={`h-5 w-5 transition-colors ${
              activeTab === 'agendar' || activeTab === 'pagamento'
                ? 'text-[#f472b6]'
                : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
            }`}
          />
          <span className="text-[10px] font-semibold text-[#EC4899]">Agende Aqui</span>
        </button>

        {isUserAdmin(user) ? (
          <button
            type="button"
            onClick={() => navigateTo('admin')}
            className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#EC4899] transition-colors hover:text-[#F472B6] ${
              activeTab === 'admin'
                ? 'border-[#EC4899] bg-white/[0.03]'
                : 'border-transparent'
            }`}
          >
            <LayoutDashboard
              className={`h-5 w-5 transition-colors ${
                activeTab === 'admin'
                  ? 'text-[#f472b6]'
                  : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
              }`}
            />
            <span className="truncate max-w-full px-1 text-[10px] font-semibold text-[#EC4899]">
              Administração
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigateTo('pagamento')}
            className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#EC4899] transition-colors hover:text-[#F472B6] ${
              activeTab === 'pagamento'
                ? 'border-[#EC4899] bg-white/[0.03]'
                : 'border-transparent'
            }`}
          >
            <CreditCard
              className={`h-5 w-5 transition-colors ${
                activeTab === 'pagamento'
                  ? 'text-[#f472b6]'
                  : 'text-[#e2e8f0] group-hover:text-[#f472b6]'
              }`}
            />
            <span className="truncate max-w-full px-1 text-[10px] font-semibold text-[#EC4899]">
              Pagamentos
            </span>
          </button>
        )}
      </nav>

      {/* Hamburger Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Menu hambúrguer SalãoChic"
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-white/10 bg-[#3F465C] p-5 shadow-2xl"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-white/8 pb-4">
                  <div className="flex items-center gap-2 font-display text-lg font-bold text-[#f472b6]">
                    <Scissors className="h-5 w-5 text-[#EC4899]" />
                    <span>SalãoChic</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    aria-label="Fechar menu"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#0F172A] text-[#e2e8f0] hover:border-[#EC4899]/50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => navigateTo('inicio')}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      activeTab === 'inicio'
                        ? 'bg-[#EC4899]/15 text-[#f472b6]'
                        : 'text-[#e2e8f0] hover:bg-white/5'
                    }`}
                  >
                    <Home className="h-4 w-4 text-[#EC4899]" />
                    <span>Início & Cadastro</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('servicos')}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      activeTab === 'servicos'
                        ? 'bg-[#EC4899]/15 text-[#f472b6]'
                        : 'text-[#e2e8f0] hover:bg-white/5'
                    }`}
                  >
                    <Scissors className="h-4 w-4 text-[#EC4899]" />
                    <span>Serviços</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('agendar')}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      activeTab === 'agendar'
                        ? 'bg-[#EC4899]/15 text-[#f472b6]'
                        : 'text-[#e2e8f0] hover:bg-white/5'
                    }`}
                  >
                    <Calendar className="h-4 w-4 text-[#EC4899]" />
                    <span>Agende Aqui</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('pagamento')}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      activeTab === 'pagamento'
                        ? 'bg-[#EC4899]/15 text-[#f472b6]'
                        : 'text-[#e2e8f0] hover:bg-white/5'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 text-[#EC4899]" />
                    <span>Pagamentos PIX</span>
                  </button>

                  {isUserAdmin(user) && (
                    <>
                      <button
                        type="button"
                        onClick={() => navigateTo('admin', 'proximos')}
                        className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                          activeTab === 'admin' && adminSubTab !== 'drive'
                            ? 'bg-[#EC4899]/15 text-[#f472b6]'
                            : 'text-[#e2e8f0] hover:bg-white/5'
                        }`}
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#EC4899]" />
                        <span>Administração</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateTo('admin', 'drive')}
                        className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                          activeTab === 'admin' && adminSubTab === 'drive'
                            ? 'bg-[#EC4899]/15 text-[#f472b6]'
                            : 'text-[#e2e8f0] hover:bg-white/5'
                        }`}
                      >
                        <Award className="h-4 w-4 text-[#EC4899]" />
                        <span>Clube VIP & Drive</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t border-white/8 pt-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#EC4899] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F472B6]"
                >
                  <LogOut className="h-4 w-4 text-white" />
                  <span>Sair do Aplicativo</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Toast feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed right-4 top-20 z-50 flex items-center gap-2 rounded-lg border border-[#EC4899]/50 bg-[#3F465C] px-4 py-3 text-xs font-semibold text-[#f472b6] shadow-2xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#EC4899]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modal de Fila de Espera */}
      <WaitlistModal
        isOpen={showWaitlistModal}
        onClose={() => setShowWaitlistModal(false)}
        barbers={SalãoChic_BARBERS}
        services={SalãoChic_SERVICES}
        defaultBarberId={selectedBarberId}
        defaultDate={selectedDate}
        defaultClassification={classification}
        clientName={clientName}
        clientPhone={clientPhone}
        onSubmitWaitlist={handleRegisterWaitlist}
      />

      {/* Explicit Confirmation Modal for Google Drive Write */}
      <DriveSyncModal
        open={showDriveModal}
        onCancel={() => setShowDriveModal(false)}
        onConfirm={handleConfirmDriveSync}
        isSyncing={isSyncingDrive}
        appointmentCount={appointments.length}
        supplyCount={supplies.length}
        transactionCount={transactions.length}
      />
    </div>
  );
}
