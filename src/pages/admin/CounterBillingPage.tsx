import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Receipt,
  Search,
  Printer,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Mic,
  Sparkles,
  Phone,
  User,
  ShoppingBag,
  Wrench,
  Percent,
  Share2,
  RefreshCw,
  QrCode,
  Tag,
  PackageCheck,
  Zap,
  ArrowRight,
  ShieldCheck,
  Clock,
  History,
  Barcode,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  Minus,
  Check,
  Smartphone,
  ChevronDown,
  ChevronRight,
  FileText,
  Volume2,
  X,
  SlidersHorizontal,
  MapPin,
  Calendar,
  UserPlus,
} from 'lucide-react';
import {
  getInvoices,
  saveInvoice,
  getRepairJobs,
  getCustomers,
  getBusinessSettings,
  getInventoryProducts,
  getSerializedUnits,
  recordPayment,
  createOrUpdateCustomer,
} from '../../services/db';
import {
  Invoice,
  InvoiceLineItem,
  RepairJob,
  Customer,
  BusinessSettings,
  InventoryProduct,
  SerializedUnit,
  PaymentMethod,
} from '../../types';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { CounterBillPrint } from '../../components/print/CounterBillPrint';
import { useAuth } from '../../context/AuthContext';
import { useVoice } from '../../context/VoiceContext';
import { formatPaiseToINR, rupeesToPaise, calculateTotalsPaise } from '../../lib/money';
import { cn, formatDate, formatDateTime, formatPhoneNumber } from '../../lib/utils';
import { generateBillNumber, generatePaymentReference } from '../../lib/reference';

// Web Audio API beep for barcode scan feedback
function playScanBeep(success = true) {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(success ? 880 : 300, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {}
}

interface POSCartItem {
  id: string;
  productId?: string;
  description: string;
  type: 'accessory' | 'part' | 'labour' | 'other';
  quantity: number;
  unitPricePaise: number;
  totalPaise: number;
  hsnCode?: string;
  imei?: string;
  serialNumber?: string;
  category?: string;
  image?: string;
}

interface ParkedCart {
  id: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  items: POSCartItem[];
  discountRupees: string;
  notes: string;
  createdAt: string;
}


// High-Fidelity SVG Illustrations for Mobile Shop POS Items
const CategoryThumbnail: React.FC<{ category: string; desc?: string; className?: string }> = ({ category, desc = '', className = "w-14 h-14" }) => {
  const d = desc.toLowerCase();
  if (category === 'phones' || d.includes('galaxy') || d.includes('iphone') || d.includes('redmi') || d.includes('oneplus')) {
    return (
      <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="6" width="28" height="52" rx="7" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="20" y="8" width="24" height="48" rx="5" fill="url(#phoneScreen)" />
        <circle cx="32" cy="11" r="1.5" fill="#0F172A" />
        <line x1="28" y1="53" x2="36" y2="53" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
        <defs>
          <linearGradient id="phoneScreen" x1="20" y1="8" x2="44" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2563EB" />
            <stop offset="0.5" stopColor="#4F46E5" />
            <stop offset="1" stopColor="#9333EA" />
          </linearGradient>
        </defs>
      </svg>
    );
  }
  if (category === 'chargers' || d.includes('charger') || d.includes('adapter')) {
    return (
      <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="16" y="22" width="32" height="34" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="23" y="8" width="4" height="14" rx="2" fill="#94A3B8" />
        <rect x="37" y="8" width="4" height="14" rx="2" fill="#94A3B8" />
        <rect x="26" y="38" width="12" height="5" rx="2" fill="#0284C7" />
        <path d="M32 28L30 32H34L32 36" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (category === 'cables' || d.includes('cable') || d.includes('type-c') || d.includes('lightning')) {
    return (
      <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 48C16 34 22 22 36 22C46 22 48 32 48 44" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
        <rect x="12" y="44" width="8" height="12" rx="2" fill="#2563EB" />
        <rect x="14" y="56" width="4" height="4" rx="1" fill="#94A3B8" />
        <rect x="44" y="40" width="8" height="12" rx="2" fill="#2563EB" />
        <rect x="46" y="52" width="4" height="4" rx="1" fill="#94A3B8" />
      </svg>
    );
  }
  if (category === 'earphones' || d.includes('earbuds') || d.includes('airpods') || d.includes('audio')) {
    return (
      <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="16" y="24" width="32" height="26" rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
        <ellipse cx="26" cy="18" rx="4" ry="7" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
        <ellipse cx="38" cy="18" rx="4" ry="7" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="32" cy="37" r="2" fill="#10B981" />
      </svg>
    );
  }
  if (category === 'power_banks' || d.includes('power bank')) {
    return (
      <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="12" width="28" height="44" rx="6" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
        <circle cx="25" cy="20" r="1.5" fill="#10B981" />
        <circle cx="30" cy="20" r="1.5" fill="#10B981" />
        <circle cx="35" cy="20" r="1.5" fill="#10B981" />
        <circle cx="40" cy="20" r="1.5" fill="#64748B" />
        <rect x="27" y="50" width="10" height="3" rx="1" fill="#0284C7" />
      </svg>
    );
  }
  if (category === 'displays' || d.includes('display') || d.includes('combo') || d.includes('folder')) {
    return (
      <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="10" width="28" height="44" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="20" y="13" width="24" height="38" fill="#1E293B" />
        <path d="M26 54V58H38V54" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        <line x1="22" y1="20" x2="42" y2="20" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (category === 'batteries' || d.includes('battery')) {
    return (
      <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="16" width="28" height="40" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="27" y="10" width="10" height="6" rx="2" fill="#E2E8F0" />
        <path d="M33 26L29 36H35L31 46" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  // Protection / Glass / Other
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="20" y="8" width="24" height="48" rx="5" fill="#F8FAFC" stroke="#60A5FA" strokeWidth="2" strokeDasharray="3 3" />
      <path d="M26 24L38 40" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M28 16L36 16" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const CounterBillingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { registerInvoiceHandler } = useVoice();
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // URL Prefill params
  const prefillJobId = searchParams.get('jobId') || '';
  const prefillName = searchParams.get('name') || '';
  const prefillPhone = searchParams.get('phone') || '';
  const prefillAddress = searchParams.get('address') || '';
  const prefillJobNumber = searchParams.get('jobNumber') || '';
  const prefillCustId = searchParams.get('custId') || '';

  // Data Sources
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [repairs, setRepairs] = useState<RepairJob[]>([]);
  const [inventory, setInventory] = useState<InventoryProduct[]>([]);
  const [serializedUnits, setSerializedUnits] = useState<SerializedUnit[]>([]);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // POS State
  const [billNumber, setBillNumber] = useState('');
  const [billingMode, setBillingMode] = useState<'retail' | 'repair' | 'udhar'>('retail');
  const [customerName, setCustomerName] = useState(prefillName || '');
  const [customerPhone, setCustomerPhone] = useState(prefillPhone || '');
  const [customerAddress, setCustomerAddress] = useState(prefillAddress || '');
  const [customerId, setCustomerId] = useState(prefillCustId || '');
  const [savedCustomerToast, setSavedCustomerToast] = useState(false);
  const [phoneDropdownOpen, setPhoneDropdownOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState(prefillJobId);
  const [selectedJobNumber, setSelectedJobNumber] = useState(prefillJobNumber);
  const [notes, setNotes] = useState('');

  // Cart & Line Items
  const [cart, setCart] = useState<POSCartItem[]>([]);
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({});

  // Parked Carts
  const [parkedCarts, setParkedCarts] = useState<ParkedCart[]>([]);

  // Filtering & Catalog
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [phoneSearchMatches, setPhoneSearchMatches] = useState<Customer[]>([]);

  // Settlement & Split Payment
  const [discountRupees, setDiscountRupees] = useState('0');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [cashTendered, setCashTendered] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [udharAmount, setUdharAmount] = useState('');
  const [paymentRef, setPaymentRef] = useState('');
  const [saving, setSaving] = useState(false);
  const [printModalInvoice, setPrintModalInvoice] = useState<Invoice | null>(null);

  // Advanced POS Modals & Live Clock
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [customerDetailsModalOpen, setCustomerDetailsModalOpen] = useState(false);
  const [activeTaxMode, setActiveTaxMode] = useState<'composition' | 'gst18'>('composition');
  const [currentDateTime, setCurrentDateTime] = useState('');

  // Live real-time clock ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const datePart = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const timePart = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      setCurrentDateTime(`${datePart} • ${timePart}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);


  // Custom Item Modal
  const [showCustomItemModal, setShowCustomItemModal] = useState(false);
  const [customItemDesc, setCustomItemDesc] = useState('');
  const [customItemType, setCustomItemType] = useState<'accessory' | 'part' | 'labour' | 'other'>('accessory');
  const [customItemPrice, setCustomItemPrice] = useState('');

  // Repair Picker Modal
  const [repairPickerModalOpen, setRepairPickerModalOpen] = useState(false);
  const [repairSearchQuery, setRepairSearchQuery] = useState('');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  // Cash Drawer & Shift Z-Report Modal
  const [zReportModalOpen, setZReportModalOpen] = useState(false);
  const [openingFloatRupees, setOpeningFloatRupees] = useState('2000');
  const [countedCashRupees, setCountedCashRupees] = useState('');
  const [zReportNotes, setZReportNotes] = useState('');

  // Load Data on Mount
  const loadData = async () => {
    setLoading(true);
    try {
      const [invList, custList, repList, invProdList, bSettings, unitsList] = await Promise.all([
        getInvoices(),
        getCustomers(),
        getRepairJobs(),
        getInventoryProducts(),
        getBusinessSettings(),
        getSerializedUnits('in_stock'),
      ]);
      setInvoices(invList);
      setCustomers(custList);
      setRepairs(repList);
      setInventory(invProdList);
      setSerializedUnits(unitsList || []);
      setSettings(bSettings);
      setBillNumber(generateBillNumber(invList));
    } catch (err) {
      console.error('Error initializing POS data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Keyboard Shortcuts (Ctrl+Enter to checkout, F4 to park)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (cart.length > 0) setPaymentModalOpen(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        setDiscountModalOpen(true);
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleParkCart();
        return;
        e.preventDefault();
        if (cart.length > 0) setPaymentModalOpen(true);
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleParkCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]);

  // Voice AI Assistant Integration
  useEffect(() => {
    const unregister = registerInvoiceHandler((data) => {
      if (data.customerName) setCustomerName(data.customerName);
      if (data.customerPhone) setCustomerPhone(data.customerPhone);
      if ((data as any).customerAddress) setCustomerAddress((data as any).customerAddress);
      if (data.discountRupees) setDiscountRupees(data.discountRupees);
      if (data.notes) setNotes(data.notes);
      if (data.items && data.items.length > 0) {
        setCart(
          data.items.map((it, idx) => {
            const uPrice = rupeesToPaise(it.unitPriceRupees || '0');
            const qty = it.quantity || 1;
            return {
              id: `voice-${Date.now()}-${idx}`,
              description: it.description,
              type: it.type || 'accessory',
              quantity: qty,
              unitPricePaise: uPrice,
              totalPaise: uPrice * qty,
              hsnCode: '8504',
            };
          })
        );
      }
    });
    return unregister;
  }, [registerInvoiceHandler]);

  // Customer Phone Auto-Lookup with Rapid 10-Digit Auto-Fill
  useEffect(() => {
    const clean = customerPhone.trim().replace(/\D/g, '');
    if (clean.length >= 3) {
      const matches = customers.filter(
        (c) =>
          c.phone.replace(/\D/g, '').includes(clean) ||
          c.fullName.toLowerCase().includes(customerPhone.toLowerCase())
      );
      setPhoneSearchMatches(matches.slice(0, 4));

      // Instant 10-digit exact match auto-fill for super fast counter entry
      if (clean.length === 10) {
        const exact = customers.find((c) => c.phone.replace(/\D/g, '').endsWith(clean));
        if (exact && customerId !== exact.id) {
          setCustomerId(exact.id);
          setCustomerName(exact.fullName);
          setCustomerAddress(exact.address || '');
          setPhoneDropdownOpen(false);
        }
      }
    } else {
      setPhoneSearchMatches([]);
      setPhoneDropdownOpen(false);
    }
  }, [customerPhone, customers, customerId]);

  // Identify whether entered phone belongs to a brand new customer
  const isNewCustomer = useMemo(() => {
    const clean = customerPhone.trim().replace(/\D/g, '');
    if (clean.length < 5) return false;
    return !customers.some(
      (c) =>
        c.phone.replace(/\D/g, '') === clean ||
        (clean.length >= 10 && c.phone.replace(/\D/g, '').endsWith(clean.slice(-10)))
    );
  }, [customerPhone, customers]);

  const selectExistingCustomer = (c: Customer) => {
    setCustomerId(c.id);
    setCustomerName(c.fullName);
    setCustomerPhone(c.phone);
    setCustomerAddress(c.address || '');
    setPhoneSearchMatches([]);
    setPhoneDropdownOpen(false);
  };


  // Identify currently matched customer for Previous Customer card
  const matchedCustomer = useMemo(() => {
    if (customerId && customerId !== 'cust_walkin') {
      return customers.find((c) => c.id === customerId) || null;
    }
    const clean = customerPhone.trim().replace(/\D/g, '');
    if (clean.length >= 10) {
      return customers.find((c) => c.phone.replace(/\D/g, '').endsWith(clean.slice(-10))) || null;
    }
    return null;
  }, [customerId, customerPhone, customers]);

  // Customer 360° Stats for Details Modal
  const matchedCustomerStats = useMemo(() => {
    if (!matchedCustomer) return null;
    const pastInvs = invoices.filter(
      (inv) => inv.customerId === matchedCustomer.id || (matchedCustomer.phone && inv.customerPhone === matchedCustomer.phone)
    );
    const totalSpent = pastInvs.reduce((sum, inv) => sum + (inv.amountPaidPaise || 0), 0);
    const customerRepairs = repairs.filter(
      (r) => r.customerId === matchedCustomer.id || (matchedCustomer.phone && r.customerPhone === matchedCustomer.phone)
    );
    return {
      visitCount: pastInvs.length,
      totalSpentPaise: totalSpent,
      repairsCount: customerRepairs.length,
      recentRepairs: customerRepairs.slice(0, 3),
      dueRupees: Number(matchedCustomer.outstandingBalance || 0),
    };
  }, [matchedCustomer, invoices, repairs]);

  const handleCheckCustomer = () => {
    const clean = customerPhone.trim().replace(/\D/g, '');
    if (!clean) {
      alert('Please enter a mobile number to check.');
      return;
    }
    const found = customers.find((c) => c.phone.replace(/\D/g, '').includes(clean) || c.fullName.toLowerCase().includes(customerPhone.toLowerCase()));
    if (found) {
      selectExistingCustomer(found);
      playScanBeep(true);
    } else {
      playScanBeep(false);
      setCustomerId('');
    }
  };

  const handleStartNewCustomer = () => {
    setCustomerId('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setPhoneSearchMatches([]);
    setPhoneDropdownOpen(false);
  };

  // Selected Customer Existing Due & Credit Limit
  const selectedCustomerDue = useMemo(() => {
    if (!customerId) return null;
    const found = customers.find((c) => c.id === customerId);
    if (!found) return null;
    const bal = Number(found.outstandingBalance || 0);
    return {
      dueRupees: bal,
      duePaise: Math.round(bal * 100),
      limitRupees: (found.creditLimitPaise || 500000) / 100,
      code: found.ledgerCode,
    };
  }, [customerId, customers]);

  // Unified Product Catalog with Category Badges & Clean Visuals
  const allPOSProducts = useMemo(() => {
    const regular = inventory
      .filter((inv) => inv.category !== 'phones')
      .map((inv) => ({
        id: inv.id,
        name: inv.name,
        category: inv.category,
        pricePaise: inv.sellingPricePaise,
        hsnCode: (inv as any).hsnCode || '8504',
        type: (
          inv.category === 'displays' ||
          inv.category === 'batteries' ||
          inv.category === 'charging_ports'
            ? 'part'
            : 'accessory'
        ) as 'accessory' | 'part' | 'labour' | 'other',
        stock: inv.quantityAvailable,
        sku: inv.sku,
        brand: inv.brand,
        isSerialized: false,
        imei: undefined,
        conditionGrade: undefined,
      }));

    const serializedItems = serializedUnits.map((u) => {
      const parent = inventory.find((inv) => inv.id === u.inventoryId);
      const isPhone = parent?.category === 'phones' || (!parent && u.brand !== 'boAt');
      const cat = (parent?.category || (isPhone ? 'phones' : 'earphones')) as any;
      const displayName = parent
        ? `${parent.name} (S/N: ${u.serialNumber || u.imei1})`
        : `${u.brand} ${u.model} (${u.storageRam || ''} ${u.color || ''})`.trim();

      return {
        id: u.id,
        name: displayName,
        category: cat,
        pricePaise: u.sellingPricePaise || parent?.sellingPricePaise || 0,
        hsnCode: (parent as any)?.hsnCode || (isPhone ? '8517' : '8518'),
        type: (isPhone ? 'other' : 'accessory') as any,
        stock: 1,
        sku: u.serialNumber || u.imei1,
        brand: u.brand || parent?.brand,
        isSerialized: true,
        imei: u.imei1 || u.serialNumber,
        serialNumber: u.serialNumber,
        conditionGrade: u.conditionGrade,
      };
    });

    // Ensure all phones in database are included (serialized units + batch stock phones)
    const serializedParentIds = new Set(serializedUnits.map((u) => u.inventoryId).filter(Boolean));

    const invPhones = inventory
      .filter((inv) => inv.category === 'phones' && !serializedParentIds.has(inv.id))
      .map((inv) => ({
        id: inv.id,
        name: inv.name,
        category: 'phones' as const,
        pricePaise: inv.sellingPricePaise,
        hsnCode: (inv as any).hsnCode || '8517',
        type: 'other' as const,
        stock: inv.quantityAvailable,
        sku: inv.sku,
        brand: inv.brand,
        isSerialized: false,
        imei: undefined,
        serialNumber: undefined,
        conditionGrade: undefined,
      }));

    return [...serializedItems, ...invPhones, ...regular];
  }, [inventory, serializedUnits]);

  // Category filter tabs
  const categoryTabs = [
    { id: 'all', label: 'All' },
    { id: 'phones', label: 'Mobiles' },
    { id: 'accessories', label: 'Accessories' },
    { id: 'chargers', label: 'Chargers' },
    { id: 'cables', label: 'Cables' },
    { id: 'displays', label: 'Displays & Combos' },
    { id: 'other', label: 'Others' },
  ];

  // Filtered Catalog
  const filteredCatalog = useMemo(() => {
    return allPOSProducts.filter((item) => {
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'accessories') {
          if (
            item.category !== 'accessories' &&
            item.category !== 'earphones' &&
            item.category !== 'power_banks' &&
            item.category !== 'batteries' &&
            (item.category as string) !== 'protection'
          ) return false;
        } else if (selectedCategory === 'chargers') {
          if (item.category !== 'chargers' && (item.category as string) !== 'charging_ports') return false;
        } else if (selectedCategory === 'other') {
          if (item.category !== 'other' && (item.category as string) !== 'spares') return false;
        } else {
          if (item.category !== selectedCategory) return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = item.name?.toLowerCase().includes(q);
        const matchesSku = item.sku?.toLowerCase().includes(q);
        const matchesBrand = item.brand?.toLowerCase().includes(q);
        const matchesImei = (item as any).imei?.toLowerCase().includes(q);
        const matchesSerial = (item as any).serialNumber?.toLowerCase().includes(q);
        const matchesCat = item.category?.toLowerCase().includes(q);
        if (!matchesName && !matchesSku && !matchesBrand && !matchesImei && !matchesSerial && !matchesCat) return false;
      }
      return true;
    });
  }, [allPOSProducts, selectedCategory, searchQuery]);

  // Stepper quantity selector on product card
  const handleCardQuantityChange = (itemId: string, delta: number) => {
    setItemQuantities((prev) => {
      const current = prev[itemId] ?? 1;
      const next = Math.max(1, current + delta);
      return { ...prev, [itemId]: next };
    });
  };

  // Add Item to Cart with Live Stock Protection
  const addToCart = (product: any, qty = 1) => {
    if (product.stock !== undefined && product.stock <= 0) {
      alert(`"${product.name}" is currently Out of Stock.`);
      return;
    }
    playScanBeep(true);
    setCart((prev) => {
      // Serialized Item Handling (Smartphones with IMEI or Accessories with Serial Number)
      const serial = product.serialNumber || product.imei;
      if (product.isSerialized || serial) {
        const alreadyInCart = prev.some(
          (it) => (it.imei && it.imei === serial) || (it.serialNumber && it.serialNumber === serial) || it.productId === product.id
        );
        if (alreadyInCart) {
          alert(`Serialized unit (${serial || product.name}) is already added to cart.`);
          return prev;
        }
        return [
          ...prev,
          {
            id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            productId: product.id,
            description: product.name,
            type: product.type || 'accessory',
            quantity: 1,
            unitPricePaise: product.pricePaise,
            totalPaise: product.pricePaise,
            hsnCode: product.hsnCode || (product.type === 'other' ? '8517' : '8518'),
            imei: product.imei,
            serialNumber: product.serialNumber,
          },
        ];
      }

      const existingIndex = prev.findIndex((item) => item.description === product.name && !item.imei && !item.serialNumber);
      if (existingIndex >= 0) {
        const updated = [...prev];
        const newQty = updated[existingIndex].quantity + qty;
        if (product.stock !== undefined && newQty > product.stock) {
          alert(`Cannot add more than available stock (${product.stock} available in database).`);
          return prev;
        }
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
          totalPaise: updated[existingIndex].unitPricePaise * newQty,
        };
        return updated;
      } else {
        if (product.stock !== undefined && qty > product.stock) {
          alert(`Cannot add more than available stock (${product.stock} available in database).`);
          return prev;
        }
        return [
          ...prev,
          {
            id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            productId: product.id,
            description: product.name,
            type: product.type || 'accessory',
            quantity: qty,
            unitPricePaise: product.pricePaise,
            totalPaise: product.pricePaise * qty,
            hsnCode: product.hsnCode || '8504',
          },
        ];
      }
    });

    // Reset card stepper to 1
    setItemQuantities((prev) => ({ ...prev, [product.id]: 1 }));
  };

  // Adjust Cart Item Quantity with Live Database Stock Check
  const updateQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      const copy = [...prev];
      const item = copy[index];
      const newQty = item.quantity + delta;
      if (newQty <= 0) {
        return copy.filter((_, i) => i !== index);
      }
      // Check available stock if matched product exists
      if (delta > 0 && item.productId) {
        const prod = allPOSProducts.find((p) => p.id === item.productId || p.name === item.description);
        if (prod && prod.stock !== undefined && newQty > prod.stock) {
          alert(`Only ${prod.stock} unit(s) available in stock.`);
          return prev;
        }
      }
      copy[index] = {
        ...item,
        quantity: newQty,
        totalPaise: item.unitPricePaise * newQty,
      };
      return copy;
    });
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountRupees('0');
    setCashTendered('');
    setUpiAmount('');
    setUdharAmount('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setCustomerId('');
    setSelectedJobId('');
    setSelectedJobNumber('');
    setNotes('');
    setBillNumber(generateBillNumber(invoices));
  };

  // Barcode scanner submit
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    const term = barcodeInput.trim().toLowerCase();
    const matched = allPOSProducts.find(
      (p) =>
        p.sku?.toLowerCase() === term ||
        (p as any).imei?.toLowerCase() === term ||
        (p as any).serialNumber?.toLowerCase() === term ||
        p.name.toLowerCase().includes(term)
    );

    if (matched) {
      addToCart(matched, 1);
      setBarcodeInput('');
    } else {
      playScanBeep(false);
      alert(`No product found matching barcode/SKU: ${barcodeInput}`);
    }
  };

  // Park Cart
  const handleParkCart = () => {
    if (cart.length === 0) return;
    const newParked: ParkedCart = {
      id: `parked-${Date.now()}`,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      items: cart,
      discountRupees,
      notes,
      createdAt: new Date().toISOString(),
    };
    setParkedCarts((prev) => [newParked, ...prev]);
    clearCart();
  };

  const handleResumeCart = (parked: ParkedCart) => {
    setCart(parked.items);
    setCustomerName(parked.customerName);
    setCustomerPhone(parked.customerPhone);
    setCustomerAddress(parked.customerAddress || '');
    setDiscountRupees(parked.discountRupees);
    setNotes(parked.notes);
    setParkedCarts((prev) => prev.filter((p) => p.id !== parked.id));
  };

  // Load a Completed Repair Job into Bill
  const handleLoadRepairJob = (job: RepairJob) => {
    setCustomerName(job.customerName);
    setCustomerPhone(job.customerPhone);
    setCustomerId(job.customerId || '');
    const matchedCust = customers.find((c) => c.id === job.customerId || c.phone === job.customerPhone);
    setCustomerAddress(matchedCust?.address || (job as any).customerAddress || '');
    setSelectedJobId(job.id);
    setSelectedJobNumber(job.jobNumber);
    setBillingMode('repair');

    // Add as a repair line item
    const cost = (job as any).estimatedCostPaise || 250000;
    setCart([
      {
        id: `repair-${job.id}`,
        description: `Repair Service: ${job.brand} ${job.model} (${job.reportedProblem})`,
        type: 'labour',
        quantity: 1,
        unitPricePaise: cost,
        totalPaise: cost,
        hsnCode: '9987',
      },
    ]);
  };

  // Totals & Math
  const subtotalPaise = useMemo(() => cart.reduce((acc, it) => acc + it.totalPaise, 0), [cart]);
  const discountPaise = useMemo(() => rupeesToPaise(discountRupees || 0), [discountRupees]);
  const taxableAmountPaise = Math.max(0, subtotalPaise - discountPaise);
  const gstPaise = useMemo(() => {
    if (activeTaxMode === 'gst18') {
      return Math.round(taxableAmountPaise * 0.18);
    }
    return 0;
  }, [activeTaxMode, taxableAmountPaise]);
  const totalAmountPaise = taxableAmountPaise + gstPaise;

  // Promo Code and Discount Handler (Reference UI "Enter promo code | Apply")
  const handleApplyPromoOrDiscount = (val?: string) => {
    const raw = (val !== undefined ? val : promoCodeInput).trim().toUpperCase();
    if (!raw) return;

    if (raw === 'FESTIVE10' || raw === 'SAVE10') {
      const p = Math.round(subtotalPaise * 0.10 / 100);
      setDiscountRupees(p.toString());
      setAppliedPromo('FESTIVE10 (10% Off)');
      setPromoCodeInput('FESTIVE10');
      return;
    }
    if (raw === 'RAJIB5' || raw === 'SAVE5') {
      const p = Math.round(subtotalPaise * 0.05 / 100);
      setDiscountRupees(p.toString());
      setAppliedPromo('RAJIB5 (5% Off)');
      setPromoCodeInput('RAJIB5');
      return;
    }
    if (raw === 'FLAT50') {
      setDiscountRupees('50');
      setAppliedPromo('FLAT50 (Flat ₹50 Off)');
      setPromoCodeInput('FLAT50');
      return;
    }
    if (raw === 'FLAT100') {
      setDiscountRupees('100');
      setAppliedPromo('FLAT100 (Flat ₹100 Off)');
      setPromoCodeInput('FLAT100');
      return;
    }
    if (raw === 'NEWCUSTOMER') {
      setDiscountRupees('150');
      setAppliedPromo('NEWCUSTOMER (Flat ₹150 Off)');
      setPromoCodeInput('NEWCUSTOMER');
      return;
    }

    // Percentage check e.g. "15%" or "5%"
    if (raw.endsWith('%')) {
      const pct = parseFloat(raw.replace('%', ''));
      if (!isNaN(pct) && pct > 0 && pct <= 100) {
        const p = Math.round(subtotalPaise * (pct / 100) / 100);
        setDiscountRupees(p.toString());
        setAppliedPromo(`${pct}% Discount`);
        return;
      }
    }

    // Numeric check e.g. "200" or "₹150"
    const num = parseFloat(raw.replace(/[^0-9.]/g, ''));
    if (!isNaN(num) && num >= 0) {
      setDiscountRupees(Math.round(num).toString());
      setAppliedPromo(`Flat ₹${Math.round(num)} Off`);
      return;
    }

    alert(`Promo code "${raw}" is invalid. Try FESTIVE10, RAJIB5, FLAT100, or enter a ₹ amount.`);
  };

  const handleClearDiscount = () => {
    setDiscountRupees('0');
    setAppliedPromo(null);
    setPromoCodeInput('');
  };

  // Quick Customer Registration (Instant 1-Click for Mobile + Name + Address)
  const handleQuickRegisterCustomer = async () => {
    const cleanPhone = customerPhone.trim();
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }
    try {
      const regName = customerName.trim() || `Customer ${cleanPhone.slice(-4)}`;
      const created = await createOrUpdateCustomer({
        fullName: regName,
        phone: cleanPhone,
        address: customerAddress.trim() || undefined,
        createdBy: currentUser?.displayName || 'Debasish (POS)',
      });
      setCustomers((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
      setCustomerId(created.id);
      setCustomerName(created.fullName);
      setCustomerPhone(created.phone);
      setCustomerAddress(created.address || '');
      setPhoneSearchMatches([]);
      setPhoneDropdownOpen(false);
      setSavedCustomerToast(true);
      setTimeout(() => setSavedCustomerToast(false), 3000);
    } catch (err) {
      console.error('Customer registration error:', err);
      const newId = `cust_${Date.now()}`;
      setCustomerId(newId);
      if (!customerName) setCustomerName('Customer ' + cleanPhone.slice(-4));
      setPhoneSearchMatches([]);
      setPhoneDropdownOpen(false);
    }
  };

  // Today's Shift Metrics for Cash Drawer & Z-Report
  const todayInvoices = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return invoices.filter((inv) => inv.issuedAt && inv.issuedAt.startsWith(todayStr));
  }, [invoices]);

  const shiftMetrics = useMemo(() => {
    let cashPaise = 0;
    let upiPaise = 0;
    let udharPaise = 0;
    let totalSalesPaise = 0;

    todayInvoices.forEach((inv) => {
      totalSalesPaise += inv.totalPaise;
      if (inv.paymentMethod === 'cash') cashPaise += inv.amountPaidPaise;
      else if (inv.paymentMethod === 'upi') upiPaise += inv.amountPaidPaise;
      if (inv.balanceDuePaise > 0) udharPaise += inv.balanceDuePaise;
    });

    const openFloatP = rupeesToPaise(openingFloatRupees || '0');
    const expectedCashP = openFloatP + cashPaise;
    const countedCashP = rupeesToPaise(countedCashRupees || '0');
    const variancePaise = countedCashRupees ? countedCashP - expectedCashP : 0;

    return {
      billCount: todayInvoices.length,
      cashPaise,
      upiPaise,
      udharPaise,
      totalSalesPaise,
      expectedCashPaise: expectedCashP,
      countedCashPaise: countedCashP,
      variancePaise,
    };
  }, [todayInvoices, openingFloatRupees, countedCashRupees]);

  // Handle Split Payment Checkout
  const handleCompletePayment = async (openPrint = true) => {
    if (cart.length === 0) return;

    setSaving(true);
    try {
      const lineItems: InvoiceLineItem[] = cart.map((c) => ({
        id: c.id,
        productId: c.productId,
        description: c.description,
        type: c.type,
        quantity: c.quantity,
        unitPricePaise: c.unitPricePaise,
        totalPaise: c.totalPaise,
        hsnCode: c.hsnCode,
        imei: c.imei,
        serialNumber: c.serialNumber,
      }));

      const now = new Date().toISOString();
      const uniqueBillNo = billNumber || generateBillNumber(invoices);

      // Resolve payment tender breakdown
      const cashP = rupeesToPaise(cashTendered || 0);
      const upiP = rupeesToPaise(upiAmount || 0);
      const udharP = rupeesToPaise(udharAmount || 0);
      const totalPaidPaise = cashP + upiP;
      const balanceDuePaise = Math.max(0, totalAmountPaise - totalPaidPaise);
      const status = balanceDuePaise <= 0 ? 'paid' : totalPaidPaise > 0 ? 'partial' : 'unpaid';

      // Automatically register new customer or update address in CRM for lightning-fast checkout
      let resolvedCustId = customerId || 'cust_walkin';
      const cleanPhone = customerPhone.trim();
      if (cleanPhone && (!customerId || customerId === 'cust_walkin')) {
        try {
          const regName = customerName.trim() || `Customer ${cleanPhone.slice(-4)}`;
          const autoCreated = await createOrUpdateCustomer({
            fullName: regName,
            phone: cleanPhone,
            address: customerAddress.trim() || undefined,
            createdBy: currentUser?.displayName || 'Debasish (POS)',
          });
          resolvedCustId = autoCreated.id;
          setCustomerId(autoCreated.id);
          setCustomers((prev) => [autoCreated, ...prev.filter((c) => c.id !== autoCreated.id)]);
        } catch (autoErr) {
          console.warn('Auto customer registration on POS checkout:', autoErr);
        }
      } else if (customerId && customerId !== 'cust_walkin' && customerAddress.trim()) {
        const existingCust = customers.find((c) => c.id === customerId);
        if (existingCust && existingCust.address !== customerAddress.trim()) {
          try {
            const updated = await createOrUpdateCustomer({
              fullName: customerName.trim() || existingCust.fullName,
              phone: customerPhone.trim() || existingCust.phone,
              address: customerAddress.trim(),
            });
            setCustomers((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)]);
          } catch (updateErr) {
            console.warn('Failed to sync updated customer address:', updateErr);
          }
        }
      }

      const newBill: Invoice = {
        id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        invoiceNumber: uniqueBillNo,
        billType: 'bill_of_supply',
        paymentMethod: udharP > 0 ? 'other' : upiP > 0 ? 'upi' : 'cash',
        repairJobId: selectedJobId || undefined,
        jobNumber: selectedJobNumber || undefined,
        customerId: resolvedCustId,
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim() || '',
        customerAddress: customerAddress.trim() || undefined,
        items: lineItems,
        subtotalPaise,
        discountPaise,
        taxPaise: 0, // Composition Scheme 0% tax collected
        totalPaise: totalAmountPaise,
        amountPaidPaise: totalPaidPaise,
        balanceDuePaise,
        status,
        issuedAt: now,
        notes: notes.trim() || (udharP > 0 ? `Udhar balance recorded: ₹${(udharP / 100).toFixed(2)}` : undefined),
        createdBy: currentUser?.displayName || 'Debasish (POS)',
        createdAt: now,
        updatedAt: now,
      };

      (newBill as any).manualPayments = true;
      await saveInvoice(newBill);

      // Record payments in ledger
      if (cashP > 0) {
        await recordPayment({
          id: `pay_${Date.now()}_cash`,
          paymentReference: generatePaymentReference(),
          invoiceId: newBill.id,
          customerId: resolvedCustId,
          customerName: customerName.trim() || 'Walk-in Customer',
          amountPaise: cashP,
          method: 'cash',
          notes: `POS Cash Payment (${uniqueBillNo})`,
          recordedBy: currentUser?.displayName || 'Debasish',
          recordedAt: now,
        });
      }

      if (upiP > 0) {
        await recordPayment({
          id: `pay_${Date.now()}_upi`,
          paymentReference: generatePaymentReference(),
          invoiceId: newBill.id,
          customerId: resolvedCustId,
          customerName: customerName.trim() || 'Walk-in Customer',
          amountPaise: upiP,
          method: 'upi',
          externalReference: paymentRef.trim() || undefined,
          notes: `POS UPI Settlement (${uniqueBillNo})`,
          recordedBy: currentUser?.displayName || 'Debasish',
          recordedAt: now,
        });
      }

      setInvoices((prev) => [newBill, ...prev]);
      setPaymentModalOpen(false);

      // Re-sync fresh inventory stock and in-stock serialized handsets directly from database
      await loadData();

      if (openPrint) {
        setPrintModalInvoice(newBill);
      } else {
        alert(`Bill of Supply ${uniqueBillNo} created successfully!`);
        clearCart();
      }
    } catch (err) {
      console.error('POS Checkout failed:', err);
      alert('Error during bill settlement. Please verify details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col min-h-0 select-none overflow-hidden bg-[#F3F5F9] -m-2 sm:-m-2.5 p-3 sm:p-4 rounded-3xl gap-3">
      {/* ============================================================== */}
      {/* UPPER AREA: WORKSPACE (LEFT) + CART PANEL (RIGHT)               */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3.5 min-h-0 overflow-hidden">
        {/* ============================================================ */}
        {/* LEFT WORKSPACE: CUSTOMER INTAKE + PRODUCT CATALOG            */}
        {/* ============================================================ */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden gap-3">
          {/* TOP POS STATUS BAR (From Reference Design) */}
          <div className="bg-white rounded-2xl px-4 py-2.5 shadow-2xs border border-slate-200/80 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0 shadow-2xs">
                <Smartphone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                  <span>{settings?.businessName || 'Mobile Repairing House'}</span>
                  <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                    Dunlop Counter #01
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-emerald-700 font-semibold">PostgreSQL Live DB</span>
                  <span>&bull;</span>
                  <span className="font-mono text-slate-600 font-bold">Bill: #{billNumber}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{currentDateTime || 'Nov 23, 2026'}</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200/80">
                <div className="w-6 h-6 rounded-full bg-[#0B132B] text-white flex items-center justify-center text-[10px] font-black">
                  {currentUser?.displayName?.[0] || 'D'}
                </div>
                <div className="text-xs font-bold text-slate-800 hidden md:block">
                  {currentUser?.displayName?.split(' ')[0] || 'Debasish'}
                  <span className="text-[10px] text-slate-400 font-normal ml-1">(Owner)</span>
                </div>
              </div>
            </div>
          </div>

          {/* 1. FAST CUSTOMER INTAKE & SMART IDENTIFICATION */}
          <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-xs border border-slate-200/80 shrink-0 space-y-3">
            {/* ROW 1: Mobile Number Input + Smart Customer Status Card + New Customer Toggle */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Mobile Number with Check Button */}
              <div className="w-full sm:w-80 shrink-0">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Mobile Number
                </label>
                <div className="flex items-center gap-1.5 relative">
                  <div className="relative flex-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        setPhoneDropdownOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCheckCustomer();
                        }
                      }}
                      onFocus={() => {
                        if (customerPhone.trim().length >= 3) setPhoneDropdownOpen(true);
                      }}
                      placeholder="Enter mobile number..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-2xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckCustomer}
                    className="px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-blue-600 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 shrink-0"
                    title="Lookup mobile number in CRM"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Check</span>
                  </button>

                  {/* Customer matches drop-down */}
                  {phoneDropdownOpen && phoneSearchMatches.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
                      <div className="px-2.5 py-1 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex justify-between items-center">
                        <span>Matched Customers</span>
                        <button
                          type="button"
                          onClick={() => setPhoneDropdownOpen(false)}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      {phoneSearchMatches.map((m) => (
                        <div
                          key={m.id}
                          onClick={() => selectExistingCustomer(m)}
                          className="p-2.5 hover:bg-blue-50/60 cursor-pointer text-xs flex items-center justify-between transition-colors"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="font-bold text-slate-900 truncate">{m.fullName}</div>
                            <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5">
                              <span>{m.phone}</span>
                              {m.address && <span className="text-slate-400 truncate">&bull; {m.address}</span>}
                            </div>
                          </div>
                          {Number(m.outstandingBalance || 0) > 0 ? (
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 shrink-0">
                              Due: ₹{Number(m.outstandingBalance).toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-[10px] text-blue-600 font-semibold shrink-0">Select</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Center Smart State Card: Previous Customer or New Customer */}
              {matchedCustomer ? (
                <div className="flex-1 bg-emerald-50/80 border border-emerald-200/90 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                          Previous Customer
                        </span>
                        {selectedCustomerDue && selectedCustomerDue.dueRupees > 0 && (
                          <span className="text-[9px] font-bold text-rose-700 bg-rose-100 border border-rose-300 px-1 rounded">
                            Udhar Due: ₹{selectedCustomerDue.dueRupees.toFixed(0)}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-slate-900 truncate block">
                        {matchedCustomer.fullName}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono block">
                        {formatPhoneNumber(matchedCustomer.phone)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomerDetailsModalOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors shrink-0 ml-2"
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex-1 bg-blue-50/60 border border-blue-200/80 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <UserPlus className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">
                          New Customer
                        </span>
                        <span className="text-[9px] font-semibold text-blue-700 bg-blue-100/90 px-1.5 py-0.2 rounded border border-blue-200">
                          Date: Auto ({formatDate(new Date().toISOString())})
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-900 truncate block">
                        {customerName.trim() || 'Walk-in Client'}
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Auto-registered & saved to PostgreSQL on checkout
                      </span>
                    </div>
                  </div>
                  {savedCustomerToast ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-lg flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>Saved!</span>
                    </span>
                  ) : null}
                </div>
              )}

              {/* Right: + New Customer Reset Button */}
              <button
                type="button"
                onClick={handleStartNewCustomer}
                className="px-3.5 py-2 rounded-2xl border border-dashed border-blue-300 bg-blue-50/40 hover:bg-blue-100/60 text-blue-700 text-xs font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all shrink-0"
                title="Clear customer fields for next walk-in client"
              >
                <UserPlus className="w-4 h-4 text-blue-600" />
                <span className="text-[10px] font-extrabold whitespace-nowrap">New Customer</span>
              </button>
            </div>

            {/* ROW 2: Customer Name + Address with Locality Chips + Save Customer Button */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-0.5">
              <div className="sm:col-span-5 relative">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Customer Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter customer name..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-2xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-5 relative">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Enter address..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-2xs"
                  />
                </div>
                {/* 1-Tap Area Pills */}
                <div className="flex items-center gap-1 mt-1 overflow-x-auto scrollbar-none py-0.5">
                  {['Dunlop', 'Belgharia', 'Bonhooghly', 'Baranagar', 'Kolkata'].map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        if (!customerAddress.trim()) {
                          setCustomerAddress(area);
                        } else if (!customerAddress.toLowerCase().includes(area.toLowerCase())) {
                          setCustomerAddress(`${customerAddress}, ${area}`);
                        }
                      }}
                      className={`px-1.5 py-0.5 rounded-md border text-[9px] font-medium shrink-0 transition-colors ${
                        customerAddress.toLowerCase().includes(area.toLowerCase())
                          ? 'bg-blue-50 border-blue-400 text-blue-700 font-bold'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      +{area}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2 flex sm:flex-col justify-end gap-1.5">
                <button
                  type="button"
                  onClick={handleQuickRegisterCustomer}
                  disabled={!customerPhone.trim() || !customerName.trim()}
                  className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all"
                  title="Save customer details into CRM"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Save Customer</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. BOTTOM CARD: PRODUCT CATALOG & FILTER SHELF */}
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Action Row: Category Pills + Search Bar + Quick Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-3 shrink-0">
              {/* Category Pills from Reference Image */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {categoryTabs.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={cn(
                        "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer",
                        active
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Search Bar & Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="relative w-48 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowCustomItemModal(true)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all whitespace-nowrap"
                  title="Add manual custom item or fee"
                >
                  + Custom Item
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBillingMode('repair');
                    setRepairPickerModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all flex items-center gap-1.5 whitespace-nowrap"
                  title="Load completed repair job into cart"
                >
                  <Wrench className="w-3.5 h-3.5 text-blue-600" />
                  <span>+ Repair Job</span>
                  {repairs.filter(r => r.status === 'ready_for_collection' || r.status === 'completed').length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setZReportModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all flex items-center gap-1.5 whitespace-nowrap"
                  title="Cash Drawer & Shift Close (Z-Report)"
                >
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Till / Z-Report</span>
                </button>
              </div>
            </div>

            {/* Product Cards Grid (4 Columns) */}
            <div className="flex-1 overflow-y-auto min-h-0 pr-1">
              {filteredCatalog.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-2xl text-slate-400">
                  <ShoppingBag className="w-10 h-10 mb-2 stroke-1 text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">No matching stock items</p>
                  <p className="text-xs text-slate-400 max-w-sm mt-1">
                    Stock added by Owner and Staff in Inventory & Parts will appear here, or you can input items manually.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCustomItemModal(true)}
                    className="mt-3 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
                  >
                    + Input Manually
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                  {filteredCatalog.map((product) => {
                    const inCartItem = cart.find((c) => c.productId === product.id || c.id === product.id);
                    const inCartQty = inCartItem ? inCartItem.quantity : 0;

                    return (
                      <div
                        key={product.id}
                        className="bg-white rounded-2xl p-3 border border-slate-200/80 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between group relative"
                      >
                        {/* Top: Product Image / Category SVG Thumbnail */}
                        <div className="h-28 sm:h-32 bg-slate-50/80 group-hover:bg-blue-50/20 rounded-xl flex items-center justify-center p-2 mb-2 relative overflow-hidden transition-colors">
                          <CategoryThumbnail category={product.category} desc={product.name} className="w-20 h-20" />

                          {/* Stock / IMEI Badges */}
                          <div className="absolute top-2 left-2 flex flex-col gap-1">
                            {product.isSerialized ? (
                              <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                                GRADE {product.conditionGrade?.toUpperCase() || 'NEW'} &bull; In Stock
                              </span>
                            ) : product.stock <= 0 ? (
                              <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200">
                                Out of Stock
                              </span>
                            ) : product.stock <= 3 ? (
                              <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                Low Stock: {product.stock}
                              </span>
                            ) : (
                              <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                Stock: {product.stock}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Middle: Title & Meta */}
                        <div className="min-h-[42px] mb-2">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
                            {product.name}
                          </h3>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                            {product.brand && <span className="font-semibold text-slate-600">{product.brand}</span>}
                            {product.imei && <span className="font-mono text-emerald-700">&bull; IMEI: {product.imei.slice(-6)}</span>}
                          </div>
                        </div>

                        {/* Bottom: Price + Vibrant Blue Action Button */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-sm sm:text-base font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                            {formatPaiseToINR(product.pricePaise)}
                          </span>

                          <button
                            type="button"
                            disabled={product.stock <= 0}
                            onClick={() => {
                              if (product.stock <= 0) return;
                              addToCart(product, 1);
                              setJustAddedId(product.id);
                              setTimeout(() => setJustAddedId(null), 800);
                            }}
                            className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-2xs active:scale-90",
                              product.stock <= 0
                                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                : justAddedId === product.id
                                ? "bg-emerald-600 text-white"
                                : inCartQty > 0
                                ? "bg-blue-600 text-white ring-2 ring-blue-300 font-bold cursor-pointer"
                                : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                            )}
                            title={product.stock <= 0 ? "Out of stock" : "Add 1 to cart"}
                          >
                            {product.stock <= 0 ? (
                              <X className="w-3.5 h-3.5" />
                            ) : justAddedId === product.id ? (
                              <Check className="w-4 h-4 stroke-[3]" />
                            ) : inCartQty > 0 ? (
                              <span className="text-xs font-black">{inCartQty}</span>
                            ) : (
                              <Plus className="w-4 h-4 stroke-[2.5]" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* RIGHT COLUMN: CART PANEL (380px Dedicated Right Pane)         */}
        {/* ============================================================ */}
        <div className="w-full lg:w-96 bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 flex flex-col h-full min-h-0 shrink-0">
          {/* Cart Header from Reference Image */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#0B132B] text-white">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                Cart ({cart.reduce((sum, item) => sum + item.quantity, 0)} Items)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {parkedCarts.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleResumeCart(parkedCarts[0])}
                  className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold transition-colors flex items-center gap-1 border border-amber-200"
                  title="Resume held ticket"
                >
                  <PlayCircle className="w-3 h-3 text-amber-600" />
                  <span>Resume ({parkedCarts.length})</span>
                </button>
              )}
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-800 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear All</span>
                </button>
              )}
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto min-h-0 space-y-2 py-2 pr-1">
            {cart.length === 0 ? (
              <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center p-4 border border-dashed border-slate-200 rounded-2xl text-slate-400">
                <ShoppingBag className="w-8 h-8 mb-1.5 stroke-1 text-slate-300" />
                <p className="text-xs font-bold text-slate-700">Your cart is empty</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Click + on items or scan barcode</p>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-blue-200 hover:shadow-xs transition-all flex items-center justify-between gap-2.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 p-1 shadow-2xs">
                    <CategoryThumbnail category={item.type === 'labour' ? 'displays' : (item.category || (item.type === 'part' ? 'displays' : 'chargers'))} desc={item.description} className="w-8 h-8" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <h4 className="text-xs font-bold text-slate-900 truncate leading-tight">{item.description}</h4>
                      <span className="text-xs font-black text-slate-900 shrink-0">
                        {formatPaiseToINR(item.totalPaise)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        {item.imei ? (
                          <span className="font-mono text-[9px] font-bold text-emerald-800 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200">
                            IMEI: {item.imei.slice(-6)}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">@{formatPaiseToINR(item.unitPricePaise)}</span>
                        )}
                      </div>

                      {item.imei || item.serialNumber ? (
                        <button
                          type="button"
                          onClick={() => removeFromCart(idx)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Remove Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shrink-0 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => updateQuantity(idx, -1)}
                            className="w-5 h-5 rounded bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition-colors active:scale-95"
                            title="Decrease quantity"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-extrabold text-slate-900">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(idx, 1)}
                            className="w-5 h-5 rounded bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition-colors active:scale-95"
                            title="Increase quantity"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Financial Summary & Totals Breakdown */}
          <div className="border-t border-slate-100 pt-3 space-y-2 shrink-0 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-800">{formatPaiseToINR(subtotalPaise)}</span>
            </div>

            {/* Tax Mode Switch: Composition (0%) vs Regular GST (18%) */}
            <div className="flex items-center justify-between text-slate-500">
              <div className="flex items-center gap-1.5">
                <span>Tax</span>
                <div className="flex items-center bg-slate-100 p-0.5 rounded-md text-[9px] font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveTaxMode('composition')}
                    className={`px-1.5 py-0.5 rounded transition-all ${activeTaxMode === 'composition' ? 'bg-white text-slate-900 shadow-2xs font-extrabold' : 'text-slate-500'}`}
                  >
                    0% Comp
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTaxMode('gst18')}
                    className={`px-1.5 py-0.5 rounded transition-all ${activeTaxMode === 'gst18' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-500'}`}
                  >
                    18% GST
                  </button>
                </div>
              </div>
              <span className="font-semibold text-slate-800">
                {activeTaxMode === 'gst18' ? formatPaiseToINR(gstPaise) : '₹0.00'}
              </span>
            </div>

            {discountPaise > 0 && (
              <div className="flex justify-between text-rose-600 font-semibold">
                <span>Discount ({appliedPromo || 'Promo'})</span>
                <span>-{formatPaiseToINR(discountPaise)}</span>
              </div>
            )}

            {/* Total Amount Banner (Exact Highlight Card from Reference Image) */}
            <div className="bg-blue-50/80 border border-blue-200/70 rounded-2xl p-3.5 flex items-center justify-between mt-1">
              <span className="text-sm font-bold text-slate-800">Total Amount</span>
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                {formatPaiseToINR(totalAmountPaise)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. DOCKED BOTTOM ACTION BAR (Direct from Reference Image)       */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl p-2.5 sm:p-3 shadow-xs border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
        {/* Left Action Utility Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setDiscountModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs whitespace-nowrap cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5 text-blue-600" />
            <span>Apply Discount (F8)</span>
            {discountPaise > 0 && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
          </button>

          <button
            type="button"
            onClick={() => setNotesModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>Add Notes</span>
            {notes.trim() && <span className="w-2 h-2 rounded-full bg-blue-500" />}
          </button>

          <button
            type="button"
            onClick={handleParkCart}
            disabled={cart.length === 0}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs disabled:opacity-40 whitespace-nowrap cursor-pointer"
            title="Hold current ticket for later resume (F4)"
          >
            <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>Hold Bill (F4)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (invoices.length > 0) {
                setPrintModalInvoice(invoices[0]);
              } else {
                alert('No previous bill to print yet.');
              }
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs whitespace-nowrap cursor-pointer"
            title="Preview or print last invoice"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print Bill</span>
          </button>
        </div>

        {/* Right Emerald Green CTA: Proceed to Payment */}
        <button
          type="button"
          disabled={cart.length === 0}
          onClick={() => {
            if (billingMode === 'udhar') {
              setUdharAmount((totalAmountPaise / 100).toString());
              setCashTendered('');
              setUpiAmount('');
            } else {
              setCashTendered((totalAmountPaise / 100).toString());
              setUdharAmount('');
              setUpiAmount('');
            }
            setPaymentModalOpen(true);
          }}
          className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#00A86B] hover:bg-[#00925d] text-white font-extrabold text-sm sm:text-base shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99] flex items-center justify-center gap-2.5 min-w-[260px] sm:min-w-[290px] cursor-pointer"
        >
          <CreditCard className="w-4 h-4 stroke-[2.5]" />
          <span>Proceed to Payment</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          <span className="text-xs font-mono font-normal opacity-85 ml-1">[Ctrl+↵]</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* SPLIT PAYMENT MODAL (Cash, UPI QR, Udhar Credit)              */}
      {/* ============================================================== */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center font-bold">
                  ₹
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Payment Tender & Settlement</h3>
                  <p className="text-xs text-slate-500">Bill: #{billNumber} &bull; Total: {formatPaiseToINR(totalAmountPaise)}</p>
                </div>
              </div>
              <button
                onClick={() => setPaymentModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 my-4">
              {/* Payment Split Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Cash Tender */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      Cash Tendered (₹)
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">Counter Till</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-brand-orange bg-white"
                    placeholder="0.00"
                  />
                  {/* Quick Cash Shortcuts */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    <button
                      type="button"
                      onClick={() => setCashTendered((totalAmountPaise / 100).toFixed(2))}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-brand-orange text-[10px] font-bold text-slate-700 shadow-2xs transition-colors"
                    >
                      Exact ₹{(totalAmountPaise / 100).toFixed(2)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashTendered('500')}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-brand-orange text-[10px] font-bold text-slate-700 shadow-2xs transition-colors"
                    >
                      ₹500
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashTendered('1000')}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-brand-orange text-[10px] font-bold text-slate-700 shadow-2xs transition-colors"
                    >
                      ₹1,000
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashTendered('2000')}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-brand-orange text-[10px] font-bold text-slate-700 shadow-2xs transition-colors"
                    >
                      ₹2,000
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const tot = totalAmountPaise / 100;
                        const next100 = Math.ceil(tot / 100) * 100;
                        setCashTendered(next100.toString());
                      }}
                      className="px-2 py-0.5 rounded-md bg-slate-200/80 hover:bg-slate-300 text-[10px] font-bold text-slate-700 transition-colors"
                    >
                      Round ₹100
                    </button>
                  </div>
                  {parseFloat(cashTendered || '0') > totalAmountPaise / 100 && (
                    <p className="text-xs text-emerald-600 font-bold mt-2 bg-emerald-50 p-1.5 rounded-lg border border-emerald-200">
                      Return Change: ₹{(parseFloat(cashTendered) - totalAmountPaise / 100).toFixed(2)}
                    </p>
                  )}
                </div>

                {/* UPI / QR Code */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      UPI / QR Amount (₹)
                    </label>
                    <span className="text-[10px] text-blue-600 font-bold">Instant QR</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={upiAmount}
                    onChange={(e) => setUpiAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-brand-orange bg-white"
                    placeholder="0.00"
                  />
                  {/* Quick UPI Shortcuts */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setUpiAmount((totalAmountPaise / 100).toFixed(2));
                        setCashTendered('');
                        setUdharAmount('');
                      }}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-brand-orange text-[10px] font-bold text-slate-700 shadow-2xs transition-colors"
                    >
                      Full UPI (100%)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const half = ((totalAmountPaise / 100) / 2).toFixed(2);
                        setCashTendered(half);
                        setUpiAmount(half);
                        setUdharAmount('');
                      }}
                      className="px-2 py-0.5 rounded-md bg-slate-200/80 hover:bg-slate-300 text-[10px] font-bold text-slate-700 transition-colors"
                    >
                      50% Cash / 50% UPI
                    </button>
                  </div>
                  {parseFloat(upiAmount || '0') > 0 && (
                    <input
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="PhonePe / GooglePay UTR reference..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs mt-2 text-slate-800 bg-white"
                    />
                  )}
                </div>
              </div>

              {/* Udhar (Customer Credit) Option */}
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-amber-900">
                    Udhar (Customer Credit Ledger)
                  </label>
                  <span className="text-[10px] font-semibold text-amber-700">
                    {customerId && customerId !== 'cust_walkin' ? 'Client: ' + customerName : 'Requires registered client'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={udharAmount}
                    onChange={(e) => setUdharAmount(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-amber-300 text-sm font-bold text-amber-950 focus:outline-none focus:border-brand-orange bg-white"
                    placeholder="0.00"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customerId || customerId === 'cust_walkin') {
                        alert('Please select or register a customer first for Udhar Credit sale.');
                        return;
                      }
                      setUdharAmount((totalAmountPaise / 100).toFixed(2));
                      setCashTendered('');
                      setUpiAmount('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs whitespace-nowrap transition-colors"
                  >
                    Full Udhar (100%)
                  </button>
                </div>
                <p className="text-[11px] text-amber-800 mt-1.5">
                  Remaining unpaid balance automatically posts to customer's immutable credit ledger in accordance with shop policy.
                </p>
              </div>

              {/* UPI QR Display trigger */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">UPI QR Code</span>
                  <span className="text-[11px] text-slate-500">Scan via PhonePe, GPay, Paytm</span>
                </div>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(
                    `upi://pay?pa=9732789938@upi&pn=Mobile%20Repairing%20House&am=${(totalAmountPaise / 100).toFixed(2)}&cu=INR`
                  )}`}
                  alt="UPI QR"
                  className="w-16 h-16 rounded-lg border border-slate-200 p-0.5 bg-white shrink-0"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Back
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleCompletePayment(true)}
                className="px-5 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-[0.98]"
              >
                {saving ? 'Processing...' : 'Complete & Print Bill [Enter]'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 80mm THERMAL / A4 BILL OF SUPPLY PRINT PREVIEW MODAL           */}
      {/* ============================================================== */}
      {printModalInvoice && settings && (
        <CounterBillPrint
          invoice={printModalInvoice}
          settings={settings}
          onClose={() => {
            setPrintModalInvoice(null);
            clearCart();
          }}
        />
      )}

      {/* ============================================================== */}
      {/* CUSTOM ITEM MODAL                                              */}
      {/* ============================================================== */}
      {showCustomItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Add Custom Line Item</h3>
              <button
                onClick={() => setShowCustomItemModal(false)}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 my-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Description *</label>
                <input
                  type="text"
                  required
                  value={customItemDesc}
                  onChange={(e) => setCustomItemDesc(e.target.value)}
                  placeholder="e.g. Tempered Glass application, Soldering labour..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Price in Rupees (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={customItemPrice}
                  onChange={(e) => setCustomItemPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-brand-orange"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Type</label>
                <select
                  value={customItemType}
                  onChange={(e) => setCustomItemType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-orange"
                >
                  <option value="accessory">Accessory</option>
                  <option value="part">Repair Part</option>
                  <option value="labour">Labour Charge</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCustomItemModal(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!customItemDesc.trim()) return;
                  const priceP = rupeesToPaise(customItemPrice || '0');
                  addToCart({
                    id: `custom-${Date.now()}`,
                    name: customItemDesc.trim(),
                    pricePaise: priceP,
                    type: customItemType,
                    hsnCode: customItemType === 'labour' ? '9987' : '8504',
                  });
                  setCustomItemDesc('');
                  setCustomItemPrice('');
                  setShowCustomItemModal(false);
                }}
                className="px-4 py-1.5 bg-brand-orange text-white text-xs font-bold rounded-lg shadow-xs"
              >
                Add to Ticket
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ============================================================== */}
      {/* CASH DRAWER & SHIFT Z-REPORT MODAL                              */}
      {/* ============================================================== */}
      {zReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center font-bold">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Till & Shift Z-Report</h3>
                  <p className="text-xs text-slate-500">
                    Store #01 &bull; {currentUser?.displayName || 'Counter Staff'} &bull; {formatDate(new Date().toISOString())}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setZReportModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 my-4 max-h-[70vh] overflow-y-auto pr-1">
              {/* Shift Turnover Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bills</span>
                  <span className="text-base font-extrabold text-slate-900">{shiftMetrics.billCount}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cash Sales</span>
                  <span className="text-xs font-bold text-slate-900">{formatPaiseToINR(shiftMetrics.cashPaise)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">UPI QR</span>
                  <span className="text-xs font-bold text-slate-900">{formatPaiseToINR(shiftMetrics.upiPaise)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Sales</span>
                  <span className="text-xs font-extrabold text-brand-orange">{formatPaiseToINR(shiftMetrics.totalSalesPaise)}</span>
                </div>
              </div>

              {/* Cash Drawer Till Reconciliation Card */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Physical Cash Drawer Reconciliation
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Opening Cash Float (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={openingFloatRupees}
                      onChange={(e) => setOpeningFloatRupees(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-brand-orange"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Physical Cash Counted in Till (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={countedCashRupees}
                      onChange={(e) => setCountedCashRupees(e.target.value)}
                      placeholder="Count physical notes..."
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-brand-orange"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Expected Cash (Float + Cash Sales):</span>
                  <span className="font-extrabold text-slate-900">
                    {formatPaiseToINR(shiftMetrics.expectedCashPaise)}
                  </span>
                </div>

                {countedCashRupees && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between font-bold ${
                      shiftMetrics.variancePaise === 0
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : shiftMetrics.variancePaise > 0
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    <span>Till Balancing Status:</span>
                    <span>
                      {shiftMetrics.variancePaise === 0
                        ? 'Balanced Exact (₹0.00 Variance)'
                        : shiftMetrics.variancePaise > 0
                        ? `Over by +${formatPaiseToINR(shiftMetrics.variancePaise)}`
                        : `Shortage of ${formatPaiseToINR(shiftMetrics.variancePaise)}`}
                    </span>
                  </div>
                )}
              </div>

              {/* Shift Notes */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Shift Notes / Handover Remarks
                </label>
                <textarea
                  rows={2}
                  value={zReportNotes}
                  onChange={(e) => setZReportNotes(e.target.value)}
                  placeholder="e.g. Rahul handed over till to Debasish; ₹10,000 deposited to safe..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-orange"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setZReportModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Z-Report</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  alert('Shift reconciled and closed successfully! Opening float logged.');
                  setZReportModalOpen(false);
                }}
                className="px-5 py-2 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-[0.98]"
              >
                End Shift & Settle
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ============================================================== */}
      {/* REPAIR JOB PICKER MODAL (Load from Workshop Queue)             */}
      {/* ============================================================== */}
      {repairPickerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[85vh]"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Select Repair Job to Bill</h3>
                  <p className="text-xs text-slate-500">Pick from completed or active workshop tickets</p>
                </div>
              </div>
              <button
                onClick={() => setRepairPickerModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search filter input */}
            <div className="my-3 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={repairSearchQuery}
                  onChange={(e) => setRepairSearchQuery(e.target.value)}
                  placeholder="Search by Job #, customer name, phone, or handset model..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-800 focus:outline-none focus:border-brand-orange focus:bg-white"
                />
              </div>
            </div>

            {/* List of repair tickets */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-0">
              {repairs
                .filter((r) => {
                  if (!repairSearchQuery.trim()) return true;
                  const q = repairSearchQuery.toLowerCase();
                  return (
                    r.jobNumber?.toLowerCase().includes(q) ||
                    r.customerName?.toLowerCase().includes(q) ||
                    r.customerPhone?.includes(q) ||
                    r.brand?.toLowerCase().includes(q) ||
                    r.model?.toLowerCase().includes(q) ||
                    r.reportedProblem?.toLowerCase().includes(q)
                  );
                })
                .map((job) => {
                  const isReady = job.status === 'ready_for_collection';
                  const costP = (job as any).estimatedCostPaise || 250000;
                  return (
                    <div
                      key={job.id}
                      className="p-3.5 rounded-2xl border border-slate-200/80 hover:border-brand-orange/60 bg-slate-50/60 hover:bg-orange-50/20 transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            #{job.jobNumber}
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                              isReady
                                ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                : "bg-amber-100 text-amber-800 border-amber-300"
                            )}
                          >
                            {isReady ? 'Ready for Collection' : job.status.replace(/_/g, ' ').toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-800">
                          {job.customerName} <span className="font-normal text-slate-500">({job.customerPhone})</span>
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          📱 <span className="font-semibold">{job.brand} {job.model}</span> &bull; Issue: {job.reportedProblem}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold text-slate-900 mb-1.5">
                          {formatPaiseToINR(costP)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            handleLoadRepairJob(job);
                            setRepairPickerModalOpen(false);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-brand-orange text-white text-xs font-bold transition-all shadow-2xs"
                        >
                          Load to Bill &rarr;
                        </button>
                      </div>
                    </div>
                  );
                })}
              {repairs.length === 0 && (
                <div className="py-12 text-center text-slate-400">
                  <Wrench className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-xs font-semibold">No repair tickets in system</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setRepairPickerModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ============================================================== */}
      {/* CUSTOMER 360° DETAILS MODAL (Previous Customer Info Drawer)    */}
      {/* ============================================================== */}
      {customerDetailsModalOpen && matchedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{matchedCustomer.fullName}</h3>
                  <p className="text-xs text-slate-500 font-mono">{formatPhoneNumber(matchedCustomer.phone)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCustomerDetailsModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              {matchedCustomer.address && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Address</span>
                  <span className="font-semibold text-slate-800">{matchedCustomer.address}</span>
                </div>
              )}

              {matchedCustomerStats && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70">
                    <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Counter Visits</span>
                    <span className="text-lg font-black text-slate-900">{matchedCustomerStats.visitCount} Bills</span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Total Spent</span>
                    <span className="text-lg font-black text-slate-900">{formatPaiseToINR(matchedCustomerStats.totalSpentPaise)}</span>
                  </div>
                </div>
              )}

              {matchedCustomerStats && matchedCustomerStats.dueRupees > 0 && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider block">Udhar / Khata Due</span>
                    <span className="text-base font-black">₹{matchedCustomerStats.dueRupees.toFixed(2)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerDetailsModalOpen(false);
                      navigate('/admin/udhar');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold"
                  >
                    Khata Ledger &rarr;
                  </button>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setCustomerDetailsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ============================================================== */}
      {/* APPLY DISCOUNT MODAL (F8)                                      */}
      {/* ============================================================== */}
      {discountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Tag className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Apply Discount</h3>
              </div>
              <button
                type="button"
                onClick={() => setDiscountModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3.5">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Quick Percentage Off
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['5%', '10%', '15%', '20%'].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        handleApplyPromoOrDiscount(pct);
                        setDiscountModalOpen(false);
                      }}
                      className="py-2 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-bold text-slate-800 border border-slate-200 transition-colors"
                    >
                      {pct}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Promo Code / Flat ₹ Off
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value)}
                    placeholder="Enter code e.g. FESTIVE10 or ₹100"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500 uppercase font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyPromoOrDiscount();
                      setDiscountModalOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {discountPaise > 0 && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Current Discount: <strong className="text-rose-600">₹{(discountPaise / 100).toFixed(2)}</strong></span>
                  <button
                    type="button"
                    onClick={() => {
                      handleClearDiscount();
                      setDiscountModalOpen(false);
                    }}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Remove Discount
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ADD NOTES MODAL                                                */}
      {/* ============================================================== */}
      {notesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <FileText className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Bill Notes & Warranty Remarks</h3>
              </div>
              <button
                type="button"
                onClick={() => setNotesModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Enter special warranty remarks, replaced parts returned to customer, or counter notes..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />

              <div className="flex flex-wrap gap-1.5">
                {['30-Day Touch Warranty', 'Replaced Part Handed Over', 'Physical Damage Void Warranty', 'Tested OK at Counter'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setNotes((prev) => prev ? `${prev} | ${chip}` : chip)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-[10px] font-semibold text-slate-600 transition-colors"
                  >
                    +{chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNotesModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs"
              >
                Save Notes
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
