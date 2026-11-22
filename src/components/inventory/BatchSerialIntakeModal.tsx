import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Barcode,
  ClipboardPaste,
  CheckCircle2,
  AlertCircle,
  Trash2,
  X,
  Plus,
  PackageCheck,
  Sparkles,
  Layers,
  ArrowRight,
  Headphones,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { InventoryProduct, SerializedUnit } from '../../types';
import { batchIngestSerializedUnits } from '../../services/db';
import { formatPaiseToINR, rupeesToPaise } from '../../lib/money';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';

// Web Audio API beep for barcode scan feedback
function playScanAudio(success = true) {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(success ? 880 : 300, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + (success ? 0.12 : 0.22));
    osc.start();
    osc.stop(ctx.currentTime + (success ? 0.12 : 0.22));
  } catch {}
}

interface BatchSerialIntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: InventoryProduct[];
  preselectedProduct?: InventoryProduct | null;
  onSuccess?: () => void;
}

export const BatchSerialIntakeModal: React.FC<BatchSerialIntakeModalProps> = ({
  isOpen,
  onClose,
  products,
  preselectedProduct,
  onSuccess,
}) => {
  const [selectedProductId, setSelectedProductId] = useState<string>(
    preselectedProduct?.id || products[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<'barcode' | 'paste'>('barcode');

  // Method A (Barcode gun state)
  const [barcodeScanInput, setBarcodeScanInput] = useState('');
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Method B (Multi-line paste state)
  const [pasteRawText, setPasteRawText] = useState('');

  // Common Scanned Serials Deck
  const [scannedSerials, setScannedSerials] = useState<string[]>([]);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  // Batch Pricing & Supplier Metadata
  const [costRupees, setCostRupees] = useState('');
  const [sellingRupees, setSellingRupees] = useState('');
  const [supplierName, setSupplierName] = useState('Supertron Infotech (Kolkata)');
  const [purchaseRef, setPurchaseRef] = useState('');
  const [saving, setSaving] = useState(false);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  // Synchronize when preselectedProduct changes
  useEffect(() => {
    if (preselectedProduct) {
      setSelectedProductId(preselectedProduct.id);
      if (preselectedProduct.purchaseCostPaise) {
        setCostRupees((preselectedProduct.purchaseCostPaise / 100).toString());
      }
      if (preselectedProduct.sellingPricePaise) {
        setSellingRupees((preselectedProduct.sellingPricePaise / 100).toString());
      }
    }
  }, [preselectedProduct]);

  // Keep focus on barcode input when in Barcode Gun mode
  useEffect(() => {
    if (isOpen && activeTab === 'barcode') {
      const timer = setTimeout(() => {
        barcodeInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen, activeTab]);

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  // Update prices when product dropdown changes
  const handleProductSelect = (id: string) => {
    setSelectedProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      if (prod.purchaseCostPaise) setCostRupees((prod.purchaseCostPaise / 100).toString());
      if (prod.sellingPricePaise) setSellingRupees((prod.sellingPricePaise / 100).toString());
    }
  };

  // Method A: Barcode Gun Submit Handler (Triggered on Enter key from scanner)
  const handleBarcodeGunSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWarningMsg(null);
    const raw = barcodeScanInput.trim().toUpperCase();
    if (!raw) return;

    // Check for duplicate in current batch
    if (scannedSerials.includes(raw)) {
      playScanAudio(false);
      setWarningMsg(`Serial "${raw}" is already scanned in this batch!`);
      setBarcodeScanInput('');
      return;
    }

    // Add to batch
    playScanAudio(true);
    setScannedSerials((prev) => [raw, ...prev]);
    setBarcodeScanInput('');

    // Keep focus ready for next box (Box 1 -> Beep -> Box 2 -> Beep)
    barcodeInputRef.current?.focus();
  };

  // Method B: Multi-Line Paste Extractor
  const handleExtractFromPaste = () => {
    setWarningMsg(null);
    if (!pasteRawText.trim()) return;

    // Split by newline, comma, semicolon or tabs
    const lines = pasteRawText
      .split(/[\r\n,;]+/)
      .map((l) => l.trim().toUpperCase())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      alert('No valid serial numbers detected in pasted text.');
      return;
    }

    // Deduplicate against themselves and existing scanned
    const newItems: string[] = [];
    const duplicates: string[] = [];

    lines.forEach((s) => {
      if (scannedSerials.includes(s) || newItems.includes(s)) {
        duplicates.push(s);
      } else {
        newItems.push(s);
      }
    });

    if (newItems.length > 0) {
      playScanAudio(true);
      setScannedSerials((prev) => [...newItems, ...prev]);
      setPasteRawText('');
      if (duplicates.length > 0) {
        setWarningMsg(`Extracted ${newItems.length} unique serials (${duplicates.length} duplicate items ignored).`);
      } else {
        setWarningMsg(`Extracted all ${newItems.length} serials successfully!`);
      }
    } else {
      playScanAudio(false);
      alert('All pasted serial numbers are already added in this batch.');
    }
  };

  const removeSerial = (index: number) => {
    setScannedSerials((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAllSerials = () => {
    if (window.confirm('Clear all scanned serial numbers?')) {
      setScannedSerials([]);
      setWarningMsg(null);
    }
  };

  // Submit and Ingest Batch into Neon Postgres
  const handleSaveBatch = async () => {
    if (!selectedProductId) {
      alert('Please select an inventory product.');
      return;
    }
    if (scannedSerials.length === 0) {
      alert('Please scan or paste at least one serial number.');
      return;
    }

    setSaving(true);
    try {
      const res = await batchIngestSerializedUnits({
        productId: selectedProductId,
        serialNumbers: scannedSerials,
        supplierId: supplierName,
        purchaseReference: purchaseRef.trim() || undefined,
        costPaise: costRupees ? rupeesToPaise(costRupees) : undefined,
        sellingPricePaise: sellingRupees ? rupeesToPaise(sellingRupees) : undefined,
        notes: `Distributor: ${supplierName}${purchaseRef ? ` • Bill #${purchaseRef}` : ''}`,
      });

      setSuccessCount(res.count);
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
        setSuccessCount(null);
        setScannedSerials([]);
      }, 1600);
    } catch (err: any) {
      console.error('Batch intake error:', err);
      alert(err.message || 'Error saving serial batch. Please verify duplicates.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center font-bold">
              <Barcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Batch Serial Ingestion (Stock Intake)
              </h3>
              <p className="text-xs text-slate-500">
                Fast counter intake via Barcode Gun or Multi-Line Paste
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Splash */}
        {successCount !== null ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="text-lg font-black text-slate-900">
              Successfully Ingested {successCount} Serialized Units!
            </h4>
            <p className="text-xs text-slate-500">
              Stock for <strong>{selectedProduct?.name}</strong> incremented by +{successCount}.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-4 my-3 pr-1 min-h-0 text-xs">
            {/* Step 1: Select Inventory Product */}
            <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">
                  Target Product (Headphones / Phones / Accessories)
                </label>
                {selectedProduct && (
                  <span className="text-[10px] font-bold text-slate-500">
                    Current Stock: <strong className="text-slate-900">{selectedProduct.quantityAvailable}</strong> &rarr; After: <strong className="text-emerald-700">{selectedProduct.quantityAvailable + scannedSerials.length}</strong>
                  </span>
                )}
              </div>
              <select
                value={selectedProductId}
                onChange={(e) => handleProductSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-brand-orange shadow-2xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.brand || 'General'} &bull; SKU: {p.sku} &bull; Stock: {p.quantityAvailable})
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Dual Mode Switcher (Method A vs Method B) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Choose Ingestion Method</span>
                <span className="text-[11px] font-mono font-bold text-brand-orange bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
                  {scannedSerials.length} Units In Batch
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('barcode')}
                  className={cn(
                    "py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-all",
                    activeTab === 'barcode'
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Barcode className="w-4 h-4 text-brand-orange" />
                  <span>Method A: USB Barcode Gun</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('paste')}
                  className={cn(
                    "py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-all",
                    activeTab === 'paste'
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <ClipboardPaste className="w-4 h-4 text-blue-600" />
                  <span>Method B: Multi-Line Paste</span>
                </button>
              </div>

              {/* METHOD A: USB BARCODE GUN RAPID SCAN */}
              {activeTab === 'barcode' && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50/50 to-slate-50 border border-orange-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Scanner Ready &bull; Autofocused
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Box 1 &rarr; BEEP &rarr; Box 2 &rarr; BEEP
                    </span>
                  </div>

                  <form onSubmit={handleBarcodeGunSubmit} className="relative">
                    <Barcode className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      ref={barcodeInputRef}
                      type="text"
                      value={barcodeScanInput}
                      onChange={(e) => setBarcodeScanInput(e.target.value)}
                      placeholder="Point gun at serial barcode & squeeze trigger..."
                      className="w-full pl-9 pr-24 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 shadow-xs"
                    />
                    <button
                      type="submit"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg bg-slate-900 hover:bg-brand-orange text-white text-[11px] font-bold shadow-2xs transition-colors"
                    >
                      + Add Box
                    </button>
                  </form>
                  <p className="text-[10px] text-slate-500">
                    The USB barcode gun automatically presses [Enter] after scanning. Ingest 10 boAt headphones in 15 seconds without touching the mouse!
                  </p>
                </div>
              )}

              {/* METHOD B: MULTI-LINE PASTE */}
              {activeTab === 'paste' && (
                <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <ClipboardPaste className="w-3.5 h-3.5 text-blue-600" />
                      Paste Serial List from WhatsApp or Invoice
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      1 Serial per line
                    </span>
                  </div>

                  <textarea
                    rows={4}
                    value={pasteRawText}
                    onChange={(e) => setPasteRawText(e.target.value)}
                    placeholder={`Paste 10 lines from distributor here, e.g.:\nBT255P-26A-001\nBT255P-26A-002\nBT255P-26A-003`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                  />

                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-slate-500">
                      Auto-trims spaces, commas, and strips empty lines.
                    </span>
                    <button
                      type="button"
                      onClick={handleExtractFromPaste}
                      className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition-colors"
                    >
                      Load Serials to Batch &rarr;
                    </button>
                  </div>
                </div>
              )}

              {/* Warning / Feedback Notification */}
              {warningMsg && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-semibold">{warningMsg}</span>
                </div>
              )}
            </div>

            {/* Step 3: Scanned Deck / Review Chips */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Scanned Units Deck ({scannedSerials.length})
                </span>
                {scannedSerials.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllSerials}
                    className="text-[11px] text-rose-600 hover:underline font-semibold"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {scannedSerials.length === 0 ? (
                <div className="py-6 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  <Barcode className="w-6 h-6 mx-auto mb-1 opacity-50" />
                  <p className="text-[11px]">No serial numbers added yet.</p>
                  <p className="text-[10px]">Use the barcode gun or paste list above.</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {scannedSerials.map((serial, idx) => (
                    <span
                      key={`${serial}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-900 border border-slate-200 text-[11px] font-mono font-bold transition-colors group"
                    >
                      <span className="text-[9px] text-slate-400 font-sans">
                        #{scannedSerials.length - idx}
                      </span>
                      <span>{serial}</span>
                      <button
                        type="button"
                        onClick={() => removeSerial(idx)}
                        className="text-slate-400 hover:text-rose-600 ml-0.5"
                        title="Remove unit"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Step 4: Purchase & Cost Metadata */}
            <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold text-slate-800">
                Purchase Order & Ledger Details (GRN)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Cost Price Per Box (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={costRupees}
                    onChange={(e) => setCostRupees(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-brand-orange"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Selling Price Per Box (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={sellingRupees}
                    onChange={(e) => setSellingRupees(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-brand-orange"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Distributor / Supplier
                  </label>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g. Supertron, Chandni Chowk Wholesale..."
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-brand-orange"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Distributor Bill / Challan Reference #
                  </label>
                  <input
                    type="text"
                    value={purchaseRef}
                    onChange={(e) => setPurchaseRef(e.target.value)}
                    placeholder="e.g. INV-ST-94821"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-mono text-slate-800 focus:outline-none focus:border-brand-orange"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer Actions */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
          >
            Cancel
          </button>

          {successCount === null && (
            <button
              type="button"
              disabled={saving || scannedSerials.length === 0}
              onClick={handleSaveBatch}
              className="px-5 py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold rounded-xl shadow-md transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-98 flex items-center gap-1.5"
            >
              <PackageCheck className="w-4 h-4" />
              <span>
                {saving
                  ? 'Ingesting Stock...'
                  : `Ingest ${scannedSerials.length} Units (+${scannedSerials.length} Stock)`}
              </span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
