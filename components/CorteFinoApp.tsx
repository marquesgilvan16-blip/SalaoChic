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
  CORTEFINO_BARBERS,
  CORTEFINO_PRODUCTS,
  CORTEFINO_SERVICES,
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
  computeLoyaltyTier,
  getUpcomingDays,
} from '@/lib/types';
import {
  OperationType,
  db,
  getCachedDriveToken,
  handleFirestoreError,
  hasActiveFirebaseAuth,
  initFirebaseAuth,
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
  role: 'cliente' | 'barbeiro';
  recipientName: string;
  phone: string;
  waMeUrl: string;
  channel: 'webhook' | 'wa_me';
  status: 'enviado' | 'link_gerado';
}

export default function CorteFinoApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('inicio');
  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>('proximos');

  // Auth & Firebase state
  const [user, setUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Client booking state
  const [clientName, setClientName] = useState('Arthur Pendelton');
  const [clientPhone, setClientPhone] = useState('(11) 99999-9999');
  const [preferredBarberId, setPreferredBarberId] = useState('any');
  const [classification, setClassification] =
    useState<CustomerClassification>('adulto');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [focusedServiceId, setFocusedServiceId] = useState<string>('');
  const [selectedBarberId, setSelectedBarberId] = useState<string>(
    CORTEFINO_BARBERS[0].id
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
      serviceTitle: 'Corte Degradê Navalhado (Skin Fade)',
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

  // Operational stores (seeded with CorteFino demo data, synced with Firestore when signed in)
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
        const savedApts = window.localStorage.getItem('cortefino_apts_v1');
        if (savedApts) setAppointments(JSON.parse(savedApts));
        const savedSups = window.localStorage.getItem('cortefino_sups_v1');
        if (savedSups) setSupplies(JSON.parse(savedSups));
        const savedTxs = window.localStorage.getItem('cortefino_txs_v1');
        if (savedTxs) setTransactions(JSON.parse(savedTxs));
        const savedStamps = window.localStorage.getItem('cortefino_stamps_v1');
        if (savedStamps) setUserStamps(Number(savedStamps) || 3);
        const savedWaitlist = window.localStorage.getItem('cortefino_waitlist_v1');
        if (savedWaitlist) setWaitlist(JSON.parse(savedWaitlist));
        const savedTheme = window.localStorage.getItem('cortefino_theme_v1');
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
            prev === 'Arthur Pendelton' ? firebaseUser.displayName || prev : prev
          );
        }

        if (!hasActiveFirebaseAuth()) return;

        // Ensure user profile exists in Firestore
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || 'Cliente CorteFino',
              role: 'client',
              stamps: 0,
              tier: 'Bronze',
              preferredBarberId: 'any',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const data = snap.data();
            if (typeof data.stamps === 'number') {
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
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('cortefino_apts_v1', JSON.stringify(appointments));
      window.localStorage.setItem('cortefino_sups_v1', JSON.stringify(supplies));
      window.localStorage.setItem('cortefino_txs_v1', JSON.stringify(transactions));
      window.localStorage.setItem('cortefino_stamps_v1', String(userStamps));
      window.localStorage.setItem('cortefino_waitlist_v1', JSON.stringify(waitlist));
      window.localStorage.setItem('cortefino_theme_v1', theme);
    } catch {
      // ignore storage errors
    }
  }, [appointments, supplies, transactions, userStamps, waitlist, theme]);

  // Firestore real-time listeners when authenticated
  useEffect(() => {
    if (!user || !hasActiveFirebaseAuth()) return;
    const admin = isUserAdmin(user);

    const slotsQ = query(
      collection(db, 'booked_slots'),
      where('status', '==', 'reserved')
    );
    const unsubSlots = onSnapshot(
      slotsQ,
      (snap) => {
        const nextSet = new Set<string>();
        snap.docs.forEach((d) => {
          const data = d.data();
          nextSet.add(`${data.barberId}_${data.date}_${data.time}`);
        });
        setFirestoreOccupiedKeys(nextSet);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'booked_slots')
    );

    const aptQ = admin
      ? query(collection(db, 'appointments'))
      : query(
          collection(db, 'appointments'),
          where('clientId', '==', user.uid)
        );
    const unsubApts = onSnapshot(
      aptQ,
      (snap) => {
        if (!snap.empty) {
          const loaded: AppointmentRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id,
              code: data.code,
              clientId: data.clientId,
              clientName: data.clientName,
              clientPhone: data.clientPhone,
              barberId: data.barberId,
              barberName: data.barberName,
              serviceTitle: data.serviceTitle,
              addonTitle: data.addonTitle,
              date: data.date,
              time: data.time,
              totalAmount: data.totalAmount,
              depositAmount: data.depositAmount,
              remainingAmount: data.remainingAmount,
              paymentMethod: data.paymentMethod,
              status: data.status,
              loyaltyCredited: Boolean(data.loyaltyCredited),
              whatsappClientSent: Boolean(data.whatsappClientSent),
              whatsappBarberSent: Boolean(data.whatsappBarberSent),
              createdAtIso: data.createdAt?.toDate
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            };
          });
          loaded.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
          setAppointments(loaded);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
    );

    let unsubSupplies: (() => void) | undefined;
    let unsubTx: (() => void) | undefined;
    if (admin) {
      unsubSupplies = onSnapshot(
        collection(db, 'supplies'),
        (snap) => {
          if (!snap.empty) {
            const items: SupplyItem[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: data.id,
                name: data.name,
                category: data.category,
                quantity: data.quantity,
                unit: data.unit,
                minStock: data.minStock,
                unitCost: data.unitCost,
                updatedAtIso: data.updatedAt?.toDate
                  ? data.updatedAt.toDate().toISOString()
                  : new Date().toISOString(),
              };
            });
            setSupplies(items);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'supplies')
      );

      unsubTx = onSnapshot(
        collection(db, 'transactions'),
        (snap) => {
          if (!snap.empty) {
            const list: CashTransaction[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: data.id,
                appointmentId: data.appointmentId,
                clientId: data.clientId,
                description: data.description,
                type: data.type,
                method: data.method,
                amount: data.amount,
                createdAtIso: data.createdAt?.toDate
                  ? data.createdAt.toDate().toISOString()
                  : new Date().toISOString(),
              };
            });
            list.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
            setTransactions(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
      );
    }

    return () => {
      unsubSlots();
      unsubApts();
      if (unsubSupplies) unsubSupplies();
      if (unsubTx) unsubTx();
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
      CORTEFINO_SERVICES.filter((s) => selectedServiceIds.includes(s.id)),
    [selectedServiceIds]
  );

  const selectedAddons = useMemo(
    () => CORTEFINO_PRODUCTS.filter((p) => selectedProductIds.includes(p.id)),
    [selectedProductIds]
  );

  const activeBarber = useMemo(
    () =>
      CORTEFINO_BARBERS.find((b) => b.id === selectedBarberId) ||
      CORTEFINO_BARBERS[0],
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
    target: 'cliente' | 'barbeiro' | 'ambos'
  ) => {
    const barberObj = CORTEFINO_BARBERS.find((b) => b.id === apt.barberId);
    const res = await fetch('/api/whatsapp/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appointment: apt,
        target,
        barberPhone: barberObj?.whatsappPhone,
      }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      dispatches: {
        role: 'cliente' | 'barbeiro';
        recipientName: string;
        phone: string;
        message: string;
        waMeUrl: string;
        channel: 'webhook' | 'wa_me';
        status: 'enviado' | 'link_gerado';
      }[];
    };

    const newLogs: WhatsAppLogRecord[] = data.dispatches.map((d) => ({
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
            await setDoc(doc(db, 'whatsapp_logs', log.id), {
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

    return data.dispatches;
  };

  const handleConfirmPayment = async (method: PaymentMethod) => {
    if (selectedServices.length === 0) return;
    setIsSubmittingBooking(true);

    try {
      const servicesTotal = selectedServices.reduce((s, i) => s + i.price, 0);
      const addonsTotal = selectedAddons.reduce((s, p) => s + p.price, 0);
      const totalAmount = Number((servicesTotal + addonsTotal).toFixed(2));
      const depositAmount = Number((totalAmount * 0.2).toFixed(2));
      const remainingAmount = Number((totalAmount - depositAmount).toFixed(2));

      const randomNum = Math.floor(1000 + Math.random() * 8999);
      const code = `BAR-${randomNum}`;
      const aptId = `apt_${Date.now()}`;
      const clientUid = user?.uid || 'guest_session';

      const newAppointment: AppointmentRecord = {
        id: aptId,
        code,
        clientId: clientUid,
        clientName: clientName.trim() || 'Cliente CorteFino',
        clientPhone: clientPhone.trim() || '(11) 99999-9999',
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
        const batch = writeBatch(db);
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
        batch.set(doc(db, 'appointments', aptId), aptPayload);
        batch.set(doc(db, 'booked_slots', slotId), {
          barberId: activeBarber.id,
          date: selectedDate,
          time: selectedTime,
          appointmentId: aptId,
          clientId: user.uid,
          status: 'reserved',
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'transactions', txId), {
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
        await updateDoc(doc(db, 'appointments', aptId), {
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
    target: 'cliente' | 'barbeiro'
  ) => {
    const barberObj = CORTEFINO_BARBERS.find((b) => b.id === apt.barberId);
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
        await setDoc(doc(db, 'supplies', supplyId), {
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
        await setDoc(doc(db, 'supplies', id), {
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
        const { deleteDoc } = await import('firebase/firestore');
        await deleteDoc(doc(db, 'supplies', supplyId));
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
        await setDoc(doc(db, 'transactions', id), {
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
        services: CORTEFINO_SERVICES,
        barbers: CORTEFINO_BARBERS,
        appointments,
        supplies,
        transactions,
        whatsappLogs,
        userEmail: user?.email || 'cliente@cortefino.com.br',
        userStamps,
      });
      setDriveSyncResult(result);
      setShowDriveModal(false);
      setActiveTab('admin');
      setAdminSubTab('drive');
      showToast('Estrutura salva na pasta Barbearia_Gestão_App_V1!');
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

  return (
    <div className="min-h-screen bg-[#131316] text-[#e4e1e6] flex flex-col">
      {/* Top Bar Contract (3 clean zones, gap-8, single-line controls) */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#131316]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Hamburger Menu Trigger + Single-element Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Abrir menu principal"
              aria-expanded={isDrawerOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#18181b] text-[#e4e1e6] transition-colors hover:border-[#D97706]/50 hover:text-[#ffb77d]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('inicio')}
              className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#ffb77d] whitespace-nowrap shrink-0"
            >
              <Scissors className="h-5 w-5 text-[#D97706]" />
              <span>CorteFino</span>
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
                      ? 'text-[#ffb77d]'
                      : 'text-[#a1a1aa] hover:text-[#e4e1e6]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-[#D97706]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account action & Theme toggle */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Botão Modo Claro / Modo Escuro (Apenas Ícone e Texto, sem caixa/borda, identidade visual) */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
              aria-label={theme === 'dark' ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
              className="group inline-flex items-center gap-1.5 py-1 px-1 font-display text-xs font-semibold text-[#dbc2b0] transition-colors hover:text-[#ffb77d] focus:outline-none"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-[#D97706] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#F59E0B]" />
                  <span>Claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#D97706] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#F59E0B]" />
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
                className="group inline-flex items-center gap-1.5 py-1 px-1 font-display text-xs font-semibold text-[#dbc2b0] transition-colors hover:text-[#ffb77d] focus:outline-none"
              >
                <Lock className="h-4 w-4 text-[#D97706] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#F59E0B]" />
                <span>Admin</span>
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={logoutFirebase}
                title="Sair da conta Google"
                aria-label="Sair da conta Google"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#18181b] text-[#a1a1aa] hover:text-[#e4e1e6]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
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
                clientName={clientName}
                clientPhone={clientPhone}
                preferredBarberId={preferredBarberId}
                barbers={CORTEFINO_BARBERS}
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
                services={CORTEFINO_SERVICES}
                selectedServiceIds={selectedServiceIds}
                onToggleService={handleToggleService}
                onClearServices={() => setSelectedServiceIds([])}
                onProceedToBooking={() => navigateTo('agendar')}
              />
            )}

            {activeTab === 'agendar' && (
              <BookingScheduleView
                allServices={CORTEFINO_SERVICES}
                selectedServices={selectedServices}
                barbers={CORTEFINO_BARBERS}
                selectedBarberId={selectedBarberId}
                selectedDate={selectedDate}
                selectedTime={selectedTime}
                classification={classification}
                products={CORTEFINO_PRODUCTS}
                selectedProductIds={selectedProductIds}
                occupiedSlotKeys={occupiedSlotKeys}
                clientName={clientName}
                clientPhone={clientPhone}
                initialServiceIndex={Math.max(
                  0,
                  CORTEFINO_SERVICES.filter((s) => s.active).findIndex(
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
                barbers={CORTEFINO_BARBERS}
                waitlist={waitlist}
                supplies={supplies}
                transactions={transactions}
                whatsappLogs={whatsappLogs}
                userStamps={userStamps}
                userEmail={user?.email || null}
                isSignedIn={Boolean(user)}
                isAdmin={isUserAdmin(user)}
                authLoading={authLoading}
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

      {/* Desktop Interactive Footer Menu (standardized text color #D97706 matching Acessar button) */}
      <footer className="hidden border-t border-white/8 bg-[#131316] md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-5 sm:px-6 lg:px-8">
          <span className="font-display text-xs font-semibold text-[#a1a1aa]">
            © {new Date().getFullYear()} CorteFino Barbearia
          </span>
          <nav
            aria-label="Menu do rodapé"
            className="flex items-center gap-6"
          >
            <button
              type="button"
              onClick={() => navigateTo('inicio')}
              className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#D97706] transition-colors hover:text-[#F59E0B] whitespace-nowrap ${
                activeTab === 'inicio'
                  ? 'border-[#D97706]'
                  : 'border-transparent hover:border-[#D97706]/40'
              }`}
            >
              <Home
                className={`h-3.5 w-3.5 transition-colors ${
                  activeTab === 'inicio'
                    ? 'text-[#ffb77d]'
                    : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
                }`}
              />
              <span>Início</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('servicos')}
              className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#D97706] transition-colors hover:text-[#F59E0B] whitespace-nowrap ${
                activeTab === 'servicos'
                  ? 'border-[#D97706]'
                  : 'border-transparent hover:border-[#D97706]/40'
              }`}
            >
              <Scissors
                className={`h-3.5 w-3.5 transition-colors ${
                  activeTab === 'servicos'
                    ? 'text-[#ffb77d]'
                    : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
                }`}
              />
              <span>Serviços</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('agendar')}
              className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#D97706] transition-colors hover:text-[#F59E0B] whitespace-nowrap ${
                activeTab === 'agendar' || activeTab === 'pagamento'
                  ? 'border-[#D97706]'
                  : 'border-transparent hover:border-[#D97706]/40'
              }`}
            >
              <Calendar
                className={`h-3.5 w-3.5 transition-colors ${
                  activeTab === 'agendar' || activeTab === 'pagamento'
                    ? 'text-[#ffb77d]'
                    : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
                }`}
              />
              <span>Agende Aqui</span>
            </button>

            {isUserAdmin(user) && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className={`group inline-flex h-10 items-center gap-2 border-b-2 px-1 text-xs font-semibold text-[#D97706] transition-colors hover:text-[#F59E0B] whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'border-[#D97706]'
                    : 'border-transparent hover:border-[#D97706]/40'
                }`}
              >
                <LayoutDashboard
                  className={`h-3.5 w-3.5 transition-colors ${
                    activeTab === 'admin'
                      ? 'text-[#ffb77d]'
                      : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
                  }`}
                />
                <span>Administração</span>
              </button>
            )}
          </nav>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation (texts kept in #D97706, crisp icon contrast) */}
      <nav
        aria-label="Navegação do rodapé"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-4 border-t border-white/10 bg-[#131316]/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => navigateTo('inicio')}
          className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#D97706] transition-colors hover:text-[#F59E0B] ${
            activeTab === 'inicio'
              ? 'border-[#D97706] bg-white/[0.03]'
              : 'border-transparent'
          }`}
        >
          <Home
            className={`h-5 w-5 transition-colors ${
              activeTab === 'inicio'
                ? 'text-[#ffb77d]'
                : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
            }`}
          />
          <span className="text-[10px] font-semibold text-[#D97706]">Início</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('servicos')}
          className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#D97706] transition-colors hover:text-[#F59E0B] ${
            activeTab === 'servicos'
              ? 'border-[#D97706] bg-white/[0.03]'
              : 'border-transparent'
          }`}
        >
          <Scissors
            className={`h-5 w-5 transition-colors ${
              activeTab === 'servicos'
                ? 'text-[#ffb77d]'
                : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
            }`}
          />
          <span className="text-[10px] font-semibold text-[#D97706]">Serviços</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('agendar')}
          className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#D97706] transition-colors hover:text-[#F59E0B] ${
            activeTab === 'agendar' || activeTab === 'pagamento'
              ? 'border-[#D97706] bg-white/[0.03]'
              : 'border-transparent'
          }`}
        >
          <Calendar
            className={`h-5 w-5 transition-colors ${
              activeTab === 'agendar' || activeTab === 'pagamento'
                ? 'text-[#ffb77d]'
                : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
            }`}
          />
          <span className="text-[10px] font-semibold text-[#D97706]">Agende Aqui</span>
        </button>

        {isUserAdmin(user) ? (
          <button
            type="button"
            onClick={() => navigateTo('admin')}
            className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#D97706] transition-colors hover:text-[#F59E0B] ${
              activeTab === 'admin'
                ? 'border-[#D97706] bg-white/[0.03]'
                : 'border-transparent'
            }`}
          >
            <LayoutDashboard
              className={`h-5 w-5 transition-colors ${
                activeTab === 'admin'
                  ? 'text-[#ffb77d]'
                  : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
              }`}
            />
            <span className="truncate max-w-full px-1 text-[10px] font-semibold text-[#D97706]">
              Administração
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigateTo('pagamento')}
            className={`group flex flex-col items-center justify-center gap-1 border-t-2 text-[#D97706] transition-colors hover:text-[#F59E0B] ${
              activeTab === 'pagamento'
                ? 'border-[#D97706] bg-white/[0.03]'
                : 'border-transparent'
            }`}
          >
            <CreditCard
              className={`h-5 w-5 transition-colors ${
                activeTab === 'pagamento'
                  ? 'text-[#ffb77d]'
                  : 'text-[#e4e1e6] group-hover:text-[#ffb77d]'
              }`}
            />
            <span className="truncate max-w-full px-1 text-[10px] font-semibold text-[#D97706]">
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
              aria-label="Menu hambúrguer CorteFino"
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-white/10 bg-[#18181b] p-5 shadow-2xl"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-white/8 pb-4">
                  <div className="flex items-center gap-2 font-display text-lg font-bold text-[#ffb77d]">
                    <Scissors className="h-5 w-5 text-[#D97706]" />
                    <span>CorteFino</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    aria-label="Fechar menu"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#131316] text-[#e4e1e6] hover:border-[#D97706]/50"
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
                        ? 'bg-[#D97706]/15 text-[#ffb77d]'
                        : 'text-[#e4e1e6] hover:bg-white/5'
                    }`}
                  >
                    <Home className="h-4 w-4 text-[#D97706]" />
                    <span>Início & Cadastro</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('servicos')}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      activeTab === 'servicos'
                        ? 'bg-[#D97706]/15 text-[#ffb77d]'
                        : 'text-[#e4e1e6] hover:bg-white/5'
                    }`}
                  >
                    <Scissors className="h-4 w-4 text-[#D97706]" />
                    <span>Serviços</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('agendar')}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      activeTab === 'agendar'
                        ? 'bg-[#D97706]/15 text-[#ffb77d]'
                        : 'text-[#e4e1e6] hover:bg-white/5'
                    }`}
                  >
                    <Calendar className="h-4 w-4 text-[#D97706]" />
                    <span>Agende Aqui</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('pagamento')}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                      activeTab === 'pagamento'
                        ? 'bg-[#D97706]/15 text-[#ffb77d]'
                        : 'text-[#e4e1e6] hover:bg-white/5'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 text-[#D97706]" />
                    <span>Pagamentos PIX</span>
                  </button>

                  {isUserAdmin(user) && (
                    <>
                      <button
                        type="button"
                        onClick={() => navigateTo('admin', 'proximos')}
                        className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                          activeTab === 'admin' && adminSubTab !== 'drive'
                            ? 'bg-[#D97706]/15 text-[#ffb77d]'
                            : 'text-[#e4e1e6] hover:bg-white/5'
                        }`}
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#D97706]" />
                        <span>Administração</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateTo('admin', 'drive')}
                        className={`flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                          activeTab === 'admin' && adminSubTab === 'drive'
                            ? 'bg-[#D97706]/15 text-[#ffb77d]'
                            : 'text-[#e4e1e6] hover:bg-white/5'
                        }`}
                      >
                        <Award className="h-4 w-4 text-[#D97706]" />
                        <span>Clube VIP & Drive</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t border-white/8 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsDrawerOpen(false);
                    handleOpenDriveSyncModal();
                  }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#D97706] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#F59E0B]"
                >
                  <FolderUp className="h-4 w-4 text-white" />
                  <span>Salvar no Google Drive</span>
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      logoutFirebase();
                    }}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#131316] text-xs font-semibold text-[#e4e1e6] hover:bg-[#27272a]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sair da Conta</span>
                  </button>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Toast feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed right-4 top-20 z-50 flex items-center gap-2 rounded-lg border border-[#D97706]/50 bg-[#1b1b1e] px-4 py-3 text-xs font-semibold text-[#ffb77d] shadow-2xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D97706]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modal de Fila de Espera */}
      <WaitlistModal
        isOpen={showWaitlistModal}
        onClose={() => setShowWaitlistModal(false)}
        barbers={CORTEFINO_BARBERS}
        services={CORTEFINO_SERVICES}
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
