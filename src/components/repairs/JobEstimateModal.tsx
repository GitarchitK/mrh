import React, { useState, useEffect } from 'react';
import { PlusCircle, Trash2, Send, MessageSquare } from 'lucide-react';
import { Estimate, EstimateLineItem, RepairJob } from '../../types';
import { saveEstimate, updateRepairJob } from '../../services/db';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input, Textarea } from '../ui/Input';
import { formatPaiseToINR, paiseToRupees, rupeesToPaise, calculateTotalsPaise } from '../../lib/money';
import { generateEstimateNumber, generateTrackingToken } from '../../lib/reference';
import { createWhatsAppUrl, WhatsAppTemplates } from '../../lib/whatsapp';

interface JobEstimateModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: RepairJob;
  existingEstimate: Estimate | null;
  actorName: string;
  onSaved: () => Promise<void>;
}

interface EditableItem {
  id: string;
  description: string;
  type: 'part' | 'labour';
  quantity: number;
  unitPriceRupees: string;
}

export const JobEstimateModal: React.FC<JobEstimateModalProps> = ({
  isOpen,
  onClose,
  job,
  existingEstimate,
  actorName,
  onSaved,
}) => {
  const [items, setItems] = useState<EditableItem[]>([]);
  const [discountRupees, setDiscountRupees] = useState('0');
  const [advanceRupees, setAdvanceRupees] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setAdvanceRupees(job.advancePaidPaise ? String(paiseToRupees(job.advancePaidPaise)) : '0');

    if (existingEstimate && existingEstimate.items.length > 0) {
      setItems(
        existingEstimate.items.map((it) => ({
          id: it.id,
          description: it.description,
          type: it.type,
          quantity: it.quantity,
          unitPriceRupees: String(paiseToRupees(it.unitPricePaise)),
        }))
      );
      setDiscountRupees(String(paiseToRupees(existingEstimate.discountPaise || 0)));
      setNotes(existingEstimate.notes || '');
    } else {
      const initialDesc = `${job.brand} ${job.model} - ${job.reportedProblem}`;
      const initialPrice = job.estimatedCostPaise ? String(paiseToRupees(job.estimatedCostPaise)) : '';
      setItems([
        {
          id: String(Date.now()),
          description: initialDesc,
          type: 'labour',
          quantity: 1,
          unitPriceRupees: initialPrice,
        },
      ]);
      setDiscountRupees('0');
      setNotes('');
    }
  }, [isOpen, existingEstimate, job]);

  const subtotalPaise = items.reduce((acc, item) => {
    return acc + rupeesToPaise(item.unitPriceRupees || 0) * Math.max(1, item.quantity);
  }, 0);
  const discountPaise = rupeesToPaise(discountRupees || 0);
  const { totalPaise } = calculateTotalsPaise(subtotalPaise, discountPaise);
  const advancePaise = rupeesToPaise(advanceRupees || 0);
  const balancePaise = Math.max(0, totalPaise - advancePaise);

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), description: '', type: 'part', quantity: 1, unitPriceRupees: '' },
    ]);
  };

  const handleRemoveItem = (idx: number) => {
    if (items.length > 1) {
      setItems((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  const handleItemChange = (idx: number, field: keyof EditableItem, value: string | number) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it)));
  };

  const handleSave = async (sendViaWhatsApp: boolean) => {
    if (totalPaise <= 0) {
      setError('Please enter a valid estimate amount greater than ₹0.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const lineItems: EstimateLineItem[] = items.map((item) => {
        const uPricePaise = rupeesToPaise(item.unitPriceRupees || 0);
        const qty = Math.max(1, item.quantity);
        return {
          id: item.id,
          description: item.description.trim() || 'Repair Service',
          type: item.type,
          quantity: qty,
          unitPricePaise: uPricePaise,
          totalPaise: uPricePaise * qty,
        };
      });

      const now = new Date().toISOString();
      const approvalToken = existingEstimate?.approvalToken || generateTrackingToken();
      const estimateToSave: Estimate = {
        id: existingEstimate?.id || `est_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        estimateNumber: existingEstimate?.estimateNumber || generateEstimateNumber(),
        repairJobId: job.id,
        jobNumber: job.jobNumber,
        customerId: job.customerId,
        customerName: job.customerName,
        customerPhone: job.customerPhone,
        items: lineItems,
        subtotalPaise,
        discountPaise,
        taxPaise: 0,
        totalPaise,
        status: existingEstimate?.status === 'approved' ? 'revised' : 'issued',
        revision: existingEstimate ? existingEstimate.revision + (existingEstimate.status === 'approved' ? 1 : 0) : 1,
        approvalToken,
        notes: notes.trim() || undefined,
        issuedAt: existingEstimate?.issuedAt || now,
        validUntilDays: existingEstimate?.validUntilDays || 7,
        createdBy: existingEstimate?.createdBy || actorName,
        createdAt: existingEstimate?.createdAt || now,
        updatedAt: now,
      };

      await saveEstimate(estimateToSave);
      await updateRepairJob(job.id, {
        estimateId: estimateToSave.id,
        estimatedCostPaise: totalPaise,
        advancePaidPaise: advancePaise,
      });

      if (sendViaWhatsApp) {
        const approvalUrl = `${window.location.origin}/estimate-approval/${approvalToken}`;
        const waUrl = createWhatsAppUrl(
          WhatsAppTemplates.jobsheetEstimate({
            jobNumber: job.jobNumber,
            customerName: job.customerName,
            device: `${job.brand} ${job.model}`,
            reportedProblem: job.reportedProblem,
            estimatedTotal: formatPaiseToINR(totalPaise),
            advancePaid: advancePaise > 0 ? formatPaiseToINR(advancePaise) : undefined,
            balancePayable: advancePaise > 0 ? formatPaiseToINR(balancePaise) : undefined,
            approvalLink: approvalUrl,
          }),
          job.customerPhone
        );
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }

      await onSaved();
      onClose();
    } catch (err) {
      console.error('Failed to save job estimate:', err);
      setError('Failed to save estimate. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={existingEstimate ? `Update Estimate (${existingEstimate.estimateNumber})` : 'Send Estimate to Customer'}
      description={`Prepare itemized estimate for ${job.customerName} (${job.jobNumber} • ${job.brand} ${job.model}).`}
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-brand-navy uppercase tracking-wider">
              Quotation Line Items
            </span>
            <button
              type="button"
              onClick={handleAddItem}
              className="text-xs font-bold text-brand-orange hover:underline inline-flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center gap-2 bg-brand-light/60 p-2.5 rounded-xl border border-brand-border text-xs"
              >
                <input
                  placeholder="Item description (e.g. OLED Display, Charging IC)"
                  value={item.description}
                  onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                  className="flex-1 bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs text-brand-text focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={item.type}
                    onChange={(e) => handleItemChange(idx, 'type', e.target.value as 'part' | 'labour')}
                    className="w-24 bg-white border border-brand-border rounded-lg px-2 py-1.5 text-xs text-brand-text focus:outline-none"
                  >
                    <option value="part">Part</option>
                    <option value="labour">Labour</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value, 10) || 1)}
                    className="w-16 bg-white border border-brand-border rounded-lg px-2 py-1.5 text-xs text-brand-text text-center focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="₹ Rate"
                    value={item.unitPriceRupees}
                    onChange={(e) => handleItemChange(idx, 'unitPriceRupees', e.target.value)}
                    className="w-24 bg-white border border-brand-border rounded-lg px-2 py-1.5 text-xs text-brand-text text-right font-medium focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    disabled={items.length <= 1}
                    className="p-1.5 text-brand-secondary hover:text-rose-600 disabled:opacity-30"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Advance Paid (₹)"
            type="number"
            min="0"
            value={advanceRupees}
            onChange={(e) => setAdvanceRupees(e.target.value)}
          />
          <Input
            label="Discount (₹)"
            type="number"
            min="0"
            value={discountRupees}
            onChange={(e) => setDiscountRupees(e.target.value)}
          />
        </div>

        <div className="bg-brand-light p-4 rounded-xl border border-brand-border space-y-1.5 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-brand-secondary">Subtotal:</span>
            <span className="font-bold text-brand-navy">{formatPaiseToINR(subtotalPaise)}</span>
          </div>
          {discountPaise > 0 && (
            <div className="flex justify-between items-center text-emerald-700">
              <span>Discount:</span>
              <span>-{formatPaiseToINR(discountPaise)}</span>
            </div>
          )}
          <div className="pt-1.5 border-t border-brand-border flex justify-between items-center text-sm font-black text-brand-navy">
            <span>Total Estimate to Customer:</span>
            <span className="text-brand-orange text-base">{formatPaiseToINR(totalPaise)}</span>
          </div>
          {advancePaise > 0 && (
            <div className="flex justify-between items-center text-[11px] text-emerald-700 font-semibold">
              <span>Est. Balance after Advance ({formatPaiseToINR(advancePaise)}):</span>
              <span>{formatPaiseToINR(balancePaise)}</span>
            </div>
          )}
        </div>

        <Textarea
          label="Customer Advice / Warranty Note (Optional)"
          placeholder="e.g. Original display assembly with 30-day replacement warranty..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="pt-2 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleSave(false)}
            isLoading={saving}
            leftIcon={<Send className="w-3.5 h-3.5" />}
          >
            Save &amp; Issue Estimate
          </Button>
          <Button
            type="button"
            variant="glow"
            onClick={() => handleSave(true)}
            isLoading={saving}
            leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
          >
            Issue &amp; Send on WhatsApp
          </Button>
        </div>
      </div>
    </Modal>
  );
};
