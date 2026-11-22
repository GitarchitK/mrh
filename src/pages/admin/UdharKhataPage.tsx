import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Phone,
  User,
  Share2,
  Download,
  PlusCircle,
  FileText,
  Clock,
  Sparkles,
  TrendingDown,
  ChevronRight,
  ShieldAlert,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { Customer } from '../../types';
import { formatPaiseToINR, rupeesToPaise } from '../../lib/money';
import { formatDate, formatDateTime, formatPhoneNumber } from '../../lib/utils';
import { M3Button } from '../../components/ui/M3Button';
import { M3Card, M3CardHeader, M3CardTitle, M3CardContent } from '../../components/ui/M3Card';
import { M3Badge } from '../../components/ui/M3Badge';
import { useAuth } from '../../context/AuthContext';

interface CustomerLedgerEntry {
  id: string;
  customerId: string;
  entryType: 'debit' | 'credit';
  amountPaise: number;
  runningBalancePaise: number;
  referenceType: string;
  referenceId?: string;
  notes?: string;
  recordedBy?: string;
  createdAt: string;
}

export const UdharKhataPage: React.FC = () => {
  const { currentUser, isOwner } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [agingFilter, setAgingFilter] = useState<'all' | '0_7' | '8_30' | '31_60' | '60_plus'>('all');

  // Selected customer for detail drawer
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<CustomerLedgerEntry[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Repayment Modal
  const [repayModalOpen, setRepayModalOpen] = useState(false);
  const [repayAmountRupees, setRepayAmountRupees] = useState('');
  const [repayMethod, setRepayMethod] = useState<'cash' | 'upi' | 'card'>('cash');
  const [repayReference, setRepayReference] = useState('');
  const [repayNotes, setRepayNotes] = useState('');
  const [submittingRepay, setSubmittingRepay] = useState(false);
  const [repaySuccess, setRepaySuccess] = useState('');
  const [repayError, setRepayError] = useState('');

  // Fetch all customers on mount
  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<Customer[]>('/customers?limit=500');
      setCustomers(data);
    } catch (err) {
      console.error('Failed to load customers for Udhar Khata:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Fetch ledger entries when a customer is selected
  useEffect(() => {
    if (!selectedCustomer) {
      setLedgerEntries([]);
      return;
    }

    const fetchLedger = async () => {
      setLedgerLoading(true);
      try {
        const entries = await apiRequest<CustomerLedgerEntry[]>(`/customers/${selectedCustomer.id}/ledger`);
        setLedgerEntries(entries);
      } catch (err) {
        console.warn('Could not fetch customer ledger:', err);
        setLedgerEntries([]);
      } finally {
        setLedgerLoading(false);
      }
    };

    fetchLedger();
  }, [selectedCustomer]);

  // Aggregate metrics
  const { totalOutstandingPaise, customersWithDuesCount, overdueCount } = useMemo(() => {
    let total = 0;
    let withDues = 0;
    let overdue = 0;

    customers.forEach((c) => {
      const bal = Number(c.outstandingBalance || 0);
      if (bal > 0) {
        total += Math.round(bal * 100);
        withDues++;
        // Check days since creation / last update
        const days = Math.floor((Date.now() - new Date(c.updatedAt || c.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        if (days > 30) overdue++;
      }
    });

    return { totalOutstandingPaise: total, customersWithDuesCount: withDues, overdueCount: overdue };
  }, [customers]);

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    return customers
      .filter((c) => {
        const bal = Number(c.outstandingBalance || 0);
        const matchesSearch =
          !search ||
          c.fullName.toLowerCase().includes(search.toLowerCase()) ||
          c.phone.includes(search) ||
          (c as any).ledgerCode?.toLowerCase().includes(search.toLowerCase());

        if (!matchesSearch) return false;

        // Aging filter
        if (agingFilter === 'all') return bal > 0 || search.length > 0;

        const days = Math.floor((Date.now() - new Date(c.updatedAt || c.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        if (agingFilter === '0_7') return bal > 0 && days <= 7;
        if (agingFilter === '8_30') return bal > 0 && days >= 8 && days <= 30;
        if (agingFilter === '31_60') return bal > 0 && days >= 31 && days <= 60;
        if (agingFilter === '60_plus') return bal > 0 && days > 60;

        return true;
      })
      .sort((a, b) => Number(b.outstandingBalance || 0) - Number(a.outstandingBalance || 0));
  }, [customers, search, agingFilter]);

  // Handle Repayment Submission
  const handleRepaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    const amountRupees = parseFloat(repayAmountRupees);
    if (isNaN(amountRupees) || amountRupees <= 0) {
      setRepayError('Please enter a valid positive payment amount.');
      return;
    }

    const amountPaise = rupeesToPaise(amountRupees);
    setSubmittingRepay(true);
    setRepayError('');
    setRepaySuccess('');

    try {
      const res = await apiRequest<{ success: boolean; newBalancePaise: number; error?: string }>(
        `/customers/${selectedCustomer.id}/ledger/repay`,
        {
          method: 'POST',
          body: JSON.stringify({
            amountPaise,
            method: repayMethod,
            externalReference: repayReference.trim() || undefined,
            notes: repayNotes.trim() || undefined,
            recordedBy: currentUser?.displayName || 'Cashier',
          }),
        }
      );

      if (res.success) {
        setRepaySuccess(`Repayment of ₹${amountRupees.toFixed(2)} recorded successfully!`);
        // Update customer in state
        const updatedBal = res.newBalancePaise / 100;
        setSelectedCustomer((prev) => (prev ? { ...prev, outstandingBalance: updatedBal } : null));
        setCustomers((prev) =>
          prev.map((c) => (c.id === selectedCustomer.id ? { ...c, outstandingBalance: updatedBal } : c))
        );
        // Refresh ledger entries
        const freshEntries = await apiRequest<CustomerLedgerEntry[]>(`/customers/${selectedCustomer.id}/ledger`);
        setLedgerEntries(freshEntries);

        setTimeout(() => {
          setRepayModalOpen(false);
          setRepayAmountRupees('');
          setRepayReference('');
          setRepayNotes('');
          setRepaySuccess('');
        }, 1500);
      } else {
        setRepayError(res.error || 'Failed to record repayment.');
      }
    } catch (err: any) {
      setRepayError(err.message || 'Error communicating with server.');
    } finally {
      setSubmittingRepay(false);
    }
  };

  // WhatsApp balance message link
  const getWhatsAppReminderUrl = (c: Customer) => {
    const bal = Number(c.outstandingBalance || 0).toFixed(2);
    const msg = encodeURIComponent(
      `Namaskar ${c.fullName},\nThis is a polite reminder from Rajib da Mobile Repairing House (Dunlop, Kolkata).\nYour outstanding credit balance at our counter is ₹${bal}.\nKindly settle at your earliest convenience via Cash or UPI.\nThank you! (Phone: +91 97327 89938)`
    );
    const cleanPhone = c.phone.replace(/\D/g, '');
    const fullPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    return `https://wa.me/${fullPhone}?text=${msg}`;
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-m3-outline-variant/30">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-m3-md bg-m3-primary text-m3-on-primary">
              <CreditCard className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-m3-on-surface tracking-tight">
              Udhar Khata (Customer Credit Ledger)
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-m3-on-surface-variant mt-1">
            Double-entry credit ledger, aging buckets, partial settlements, and WhatsApp reminders
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <M3Button
            variant="tonal"
            size="sm"
            onClick={fetchCustomers}
            leftIcon={<Clock className="w-4 h-4" />}
          >
            Refresh
          </M3Button>
        </div>
      </div>

      {/* Aggregate Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <M3Card variant="elevated" className="border-l-4 border-l-m3-secondary">
          <M3CardHeader>
            <span className="text-xs font-semibold text-m3-on-surface-variant uppercase tracking-wider">
              Total Outstanding Due
            </span>
            <span className="p-2 rounded-full bg-m3-secondary-container text-m3-on-secondary-container">
              <TrendingDown className="w-4 h-4" />
            </span>
          </M3CardHeader>
          <M3CardContent>
            <div className="text-2xl sm:text-3xl font-extrabold text-m3-on-surface tracking-tight">
              {formatPaiseToINR(totalOutstandingPaise)}
            </div>
            <p className="text-xs text-m3-on-surface-variant mt-1.5">
              Accumulated counter credit across all customers
            </p>
          </M3CardContent>
        </M3Card>

        <M3Card variant="elevated" className="border-l-4 border-l-m3-primary">
          <M3CardHeader>
            <span className="text-xs font-semibold text-m3-on-surface-variant uppercase tracking-wider">
              Customers With Dues
            </span>
            <span className="p-2 rounded-full bg-m3-primary-container text-m3-on-primary-container">
              <User className="w-4 h-4" />
            </span>
          </M3CardHeader>
          <M3CardContent>
            <div className="text-2xl sm:text-3xl font-extrabold text-m3-on-surface tracking-tight">
              {customersWithDuesCount} <span className="text-sm font-normal text-m3-on-surface-variant">accounts</span>
            </div>
            <p className="text-xs text-m3-on-surface-variant mt-1.5">
              Out of {customers.length} total registered customers
            </p>
          </M3CardContent>
        </M3Card>

        <M3Card variant="elevated" className="border-l-4 border-l-m3-error">
          <M3CardHeader>
            <span className="text-xs font-semibold text-m3-on-surface-variant uppercase tracking-wider">
              Overdue (&gt; 30 Days)
            </span>
            <span className="p-2 rounded-full bg-m3-error-container text-m3-on-error-container">
              <ShieldAlert className="w-4 h-4" />
            </span>
          </M3CardHeader>
          <M3CardContent>
            <div className="text-2xl sm:text-3xl font-extrabold text-m3-error tracking-tight">
              {overdueCount} <span className="text-sm font-normal text-m3-on-surface-variant">pending</span>
            </div>
            <p className="text-xs text-m3-on-surface-variant mt-1.5">
              Requires immediate follow-up via WhatsApp
            </p>
          </M3CardContent>
        </M3Card>
      </div>

      {/* Main Content Area: Customer List + Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Customer Ledger Directory (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search & Filter Bar */}
          <M3Card variant="outlined" className="p-4 bg-m3-surface-container-lowest">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-m3-outline" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by customer name, phone (98300...), or code..."
                  className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-m3-md bg-m3-surface-container-low border border-m3-outline-variant/60 text-m3-on-surface focus:outline-none focus:border-m3-primary"
                />
              </div>

              {/* Aging Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setAgingFilter('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-m3-full whitespace-nowrap transition-colors ${
                    agingFilter === 'all'
                      ? 'bg-m3-primary text-m3-on-primary'
                      : 'bg-m3-surface-container-high text-m3-on-surface-variant hover:bg-m3-surface-container'
                  }`}
                >
                  All Dues
                </button>
                <button
                  type="button"
                  onClick={() => setAgingFilter('0_7')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-m3-full whitespace-nowrap transition-colors ${
                    agingFilter === '0_7'
                      ? 'bg-m3-primary text-m3-on-primary'
                      : 'bg-m3-surface-container-high text-m3-on-surface-variant hover:bg-m3-surface-container'
                  }`}
                >
                  0–7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setAgingFilter('8_30')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-m3-full whitespace-nowrap transition-colors ${
                    agingFilter === '8_30'
                      ? 'bg-m3-primary text-m3-on-primary'
                      : 'bg-m3-surface-container-high text-m3-on-surface-variant hover:bg-m3-surface-container'
                  }`}
                >
                  8–30 Days
                </button>
                <button
                  type="button"
                  onClick={() => setAgingFilter('60_plus')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-m3-full whitespace-nowrap transition-colors ${
                    agingFilter === '60_plus'
                      ? 'bg-m3-error text-m3-on-error'
                      : 'bg-m3-surface-container-high text-m3-on-surface-variant hover:bg-m3-surface-container'
                  }`}
                >
                  &gt;60 Days
                </button>
              </div>
            </div>
          </M3Card>

          {/* Customer Rows Table */}
          <M3Card variant="elevated">
            {loading ? (
              <div className="p-12 text-center text-xs text-m3-on-surface-variant">
                <div className="w-8 h-8 rounded-full border-2 border-m3-primary border-t-transparent animate-spin mx-auto mb-2" />
                Loading customer ledger records...
              </div>
            ) : filteredCustomers.length === 0 ? (
              <div className="p-12 text-center text-xs text-m3-on-surface-variant">
                No customer accounts found matching your criteria.
              </div>
            ) : (
              <div className="divide-y divide-m3-outline-variant/30 max-h-[580px] overflow-y-auto">
                {filteredCustomers.map((c) => {
                  const bal = Number(c.outstandingBalance || 0);
                  const isSelected = selectedCustomer?.id === c.id;
                  const days = Math.floor(
                    (Date.now() - new Date(c.updatedAt || c.createdAt).getTime()) / (1000 * 60 * 60 * 24)
                  );

                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedCustomer(c)}
                      className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-m3-primary-container/60 border-l-4 border-l-m3-primary'
                          : 'hover:bg-m3-surface-container-low'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 ${
                            bal > 0 ? 'bg-m3-secondary-container text-m3-on-secondary-container' : 'bg-m3-surface-container text-m3-on-surface-variant'
                          }`}
                        >
                          {c.fullName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-m3-on-surface truncate">
                              {c.fullName}
                            </span>
                            {(c as any).ledgerCode && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-m3-xs bg-m3-surface-container font-mono text-m3-on-surface-variant">
                                {(c as any).ledgerCode}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-m3-on-surface-variant mt-0.5">
                            <span className="flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3" />
                              {formatPhoneNumber(c.phone)}
                            </span>
                            {bal > 0 && (
                              <span className="text-[11px] text-m3-error font-medium">
                                {days} days overdue
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm sm:text-base font-bold ${
                            bal > 0 ? 'text-m3-secondary' : 'text-m3-success'
                          }`}
                        >
                          {formatPaiseToINR(Math.round(bal * 100))}
                        </div>
                        <span className="text-[10px] text-m3-on-surface-variant">
                          {bal > 0 ? 'Balance Due' : 'All Clear'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </M3Card>
        </div>

        {/* Right Column: Customer Dossier & Double-Entry Ledger (5 cols) */}
        <div className="lg:col-span-5 sticky top-4">
          {selectedCustomer ? (
            <M3Card variant="elevated" className="border-t-4 border-t-m3-primary">
              <M3CardHeader>
                <div>
                  <M3CardTitle className="text-lg">{selectedCustomer.fullName}</M3CardTitle>
                  <p className="text-xs text-m3-on-surface-variant flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3" /> {selectedCustomer.phone}
                  </p>
                </div>
                <M3Badge tone={Number(selectedCustomer.outstandingBalance || 0) > 0 ? 'error' : 'success'} dot>
                  {Number(selectedCustomer.outstandingBalance || 0) > 0 ? 'Due Active' : 'Settled'}
                </M3Badge>
              </M3CardHeader>

              <M3CardContent className="space-y-4">
                {/* Balance & Actions Banner */}
                <div className="p-4 rounded-m3-lg bg-m3-surface-container-low border border-m3-outline-variant/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-m3-on-surface-variant font-medium">Current Balance Due</span>
                    <div className="text-2xl font-black text-m3-secondary mt-0.5">
                      {formatPaiseToINR(Math.round(Number(selectedCustomer.outstandingBalance || 0) * 100))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <M3Button
                      variant="filled"
                      size="sm"
                      onClick={() => {
                        setRepayAmountRupees(Number(selectedCustomer.outstandingBalance || 0).toString());
                        setRepayModalOpen(true);
                      }}
                      leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
                    >
                      Record Payment
                    </M3Button>
                    <a
                      href={getWhatsAppReminderUrl(selectedCustomer)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-m3-full bg-[#25D366] text-white hover:brightness-105 transition-all text-center"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      WhatsApp Reminder
                    </a>
                  </div>
                </div>

                {/* Customer Details info */}
                <div className="text-xs space-y-1.5 text-m3-on-surface-variant pb-2 border-b border-m3-outline-variant/30">
                  <p><span className="font-semibold text-m3-on-surface">Address:</span> {selectedCustomer.address || 'Kolkata, WB'}</p>
                  {selectedCustomer.notes && (
                    <p><span className="font-semibold text-m3-on-surface">Notes:</span> {selectedCustomer.notes}</p>
                  )}
                </div>

                {/* Double-Entry Ledger Timeline */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-m3-on-surface">
                      Immutable Ledger Timeline
                    </h4>
                    <span className="text-[11px] text-m3-on-surface-variant">
                      {ledgerEntries.length} transactions
                    </span>
                  </div>

                  {ledgerLoading ? (
                    <div className="p-6 text-center text-xs text-m3-on-surface-variant">
                      Loading ledger entries...
                    </div>
                  ) : ledgerEntries.length === 0 ? (
                    <div className="p-6 rounded-m3-md bg-m3-surface-container-low text-center text-xs text-m3-on-surface-variant">
                      No ledger transactions recorded yet for this customer.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {ledgerEntries.map((entry) => {
                        const isDebit = entry.entryType === 'debit';
                        return (
                          <div
                            key={entry.id}
                            className={`p-3 rounded-m3-md border text-xs flex items-center justify-between ${
                              isDebit
                                ? 'bg-m3-secondary-container/40 border-m3-secondary/20'
                                : 'bg-m3-success-container/40 border-m3-success/20'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                {isDebit ? (
                                  <ArrowUpRight className="w-3.5 h-3.5 text-m3-secondary shrink-0" />
                                ) : (
                                  <ArrowDownLeft className="w-3.5 h-3.5 text-m3-success shrink-0" />
                                )}
                                <span className="font-semibold text-m3-on-surface uppercase">
                                  {entry.referenceType}
                                </span>
                                {entry.referenceId && (
                                  <span className="font-mono text-[10px] text-m3-on-surface-variant">
                                    #{entry.referenceId}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-m3-on-surface-variant">
                                {formatDateTime(entry.createdAt)} {entry.recordedBy ? `• by ${entry.recordedBy}` : ''}
                              </p>
                              {entry.notes && (
                                <p className="text-[10px] text-m3-on-surface-variant italic">{entry.notes}</p>
                              )}
                            </div>

                            <div className="text-right">
                              <span
                                className={`font-bold ${
                                  isDebit ? 'text-m3-secondary' : 'text-m3-success'
                                }`}
                              >
                                {isDebit ? '+' : '-'}
                                {formatPaiseToINR(entry.amountPaise)}
                              </span>
                              <p className="text-[10px] text-m3-on-surface-variant">
                                Bal: {formatPaiseToINR(entry.runningBalancePaise)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </M3CardContent>
            </M3Card>
          ) : (
            <M3Card variant="outlined" className="p-8 text-center text-m3-on-surface-variant bg-m3-surface-container-low">
              <User className="w-10 h-10 mx-auto mb-2 text-m3-outline opacity-60" />
              <p className="text-sm font-semibold text-m3-on-surface">No Customer Selected</p>
              <p className="text-xs mt-1">
                Click any customer row on the left to view their detailed double-entry credit ledger, payment history, and WhatsApp reminder options.
              </p>
            </M3Card>
          )}
        </div>
      </div>

      {/* Repayment Modal */}
      {repayModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md rounded-m3-xl bg-m3-surface-container-lowest p-6 shadow-m3-elevation-4 border border-m3-outline-variant/40"
          >
            <div className="flex items-center justify-between pb-3 border-b border-m3-outline-variant/30">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-m3-md bg-m3-success-container text-m3-on-success-container">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-m3-on-surface">Record Udhar Repayment</h3>
                  <p className="text-xs text-m3-on-surface-variant">{selectedCustomer.fullName}</p>
                </div>
              </div>
              <button
                onClick={() => setRepayModalOpen(false)}
                className="p-1 rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRepaySubmit} className="space-y-4 my-4">
              {/* Current Due Banner */}
              <div className="p-3 rounded-m3-md bg-m3-surface-container-low flex items-center justify-between text-xs">
                <span className="text-m3-on-surface-variant">Outstanding Debt:</span>
                <span className="font-bold text-m3-secondary text-sm">
                  {formatPaiseToINR(Math.round(Number(selectedCustomer.outstandingBalance || 0) * 100))}
                </span>
              </div>

              {/* Amount Input */}
              <div>
                <label className="block text-xs font-medium text-m3-on-surface mb-1">
                  Repayment Amount Received (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-m3-outline">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={repayAmountRupees}
                    onChange={(e) => setRepayAmountRupees(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 rounded-m3-md border border-m3-outline-variant text-base font-bold text-m3-on-surface focus:outline-none focus:border-m3-primary"
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Payment Mode Selector */}
              <div>
                <label className="block text-xs font-medium text-m3-on-surface mb-1">Payment Mode *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['cash', 'upi', 'card'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setRepayMethod(m)}
                      className={`py-2 text-xs font-semibold rounded-m3-md uppercase transition-all ${
                        repayMethod === m
                          ? 'bg-m3-primary text-m3-on-primary shadow-xs'
                          : 'bg-m3-surface-container text-m3-on-surface-variant hover:bg-m3-surface-container-high'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reference / UTR */}
              {repayMethod !== 'cash' && (
                <div>
                  <label className="block text-xs font-medium text-m3-on-surface mb-1">
                    UPI UTR / Bank Reference No.
                  </label>
                  <input
                    type="text"
                    value={repayReference}
                    onChange={(e) => setRepayReference(e.target.value)}
                    placeholder="e.g. PhonePe UTR 8291048291..."
                    className="w-full px-3.5 py-2 rounded-m3-md border border-m3-outline-variant text-xs text-m3-on-surface focus:outline-none focus:border-m3-primary"
                  />
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-m3-on-surface mb-1">Settlement Notes (Optional)</label>
                <input
                  type="text"
                  value={repayNotes}
                  onChange={(e) => setRepayNotes(e.target.value)}
                  placeholder="e.g. Handed cash at counter..."
                  className="w-full px-3.5 py-2 rounded-m3-md border border-m3-outline-variant text-xs text-m3-on-surface focus:outline-none focus:border-m3-primary"
                />
              </div>

              {repayError && (
                <p className="text-xs text-m3-error flex items-center gap-1.5 font-medium">
                  <AlertCircle className="w-4 h-4" /> {repayError}
                </p>
              )}

              {repaySuccess && (
                <p className="text-xs text-m3-success flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4" /> {repaySuccess}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-m3-outline-variant/30">
                <M3Button
                  variant="text"
                  size="sm"
                  type="button"
                  onClick={() => setRepayModalOpen(false)}
                  disabled={submittingRepay}
                >
                  Cancel
                </M3Button>
                <M3Button
                  variant="filled"
                  size="md"
                  type="submit"
                  isLoading={submittingRepay}
                >
                  Confirm Settlement
                </M3Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
