import React, { useState, useRef } from 'react';
import { Invoice, BusinessSettings } from '../../types';
import { formatDate, formatDateTime, formatPhoneNumber } from '../../lib/utils';
import { formatPaiseToINR, paiseToWordsINR } from '../../lib/money';
import {
  Printer,
  Receipt,
  Phone,
  MessageSquare,
  Check,
  Copy,
  MapPin,
  X,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../ui/Button';

interface CounterBillPrintProps {
  invoice: Invoice;
  settings: BusinessSettings;
  onClose?: () => void;
}

export const CounterBillPrint: React.FC<CounterBillPrintProps> = ({ invoice, settings, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [paperFormat, setPaperFormat] = useState<'a5' | 'a4'>('a5');
  const printContainerRef = useRef<HTMLDivElement>(null);

  const isPaidInFull = invoice.balanceDuePaise <= 0;
  const isPartial = invoice.amountPaidPaise > 0 && invoice.balanceDuePaise > 0;

  const shopName = settings.businessName || 'Mobile Repairing House';
  const shopPhone = settings.phone || '+91 97327 89938';
  const shopAddress =
    settings.fullAddress ||
    'Bhajan Complex, 139, Barrackpore Trunk Road, Dunlop, Saket Nagar, Bonhooghly, Kolkata 700108';

  // Format WhatsApp share message
  const handleWhatsAppShare = () => {
    const rawPhone = (invoice.customerPhone || '').replace(/\D/g, '');
    const phoneWithCountry = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;

    const itemListText = invoice.items
      .map((it, idx) => `  ${idx + 1}. ${it.description} (x${it.quantity}) - ${formatPaiseToINR(it.totalPaise)}`)
      .join('\n');

    const msg = `*${shopName.toUpperCase()} • APPLE & SMARTPHONE CARE*
*Official Bill of Supply (GST Composition Scheme)*
--------------------------------------------
*Invoice No:* ${invoice.invoiceNumber}
*Date:* ${formatDateTime(invoice.issuedAt)}
*Customer:* ${invoice.customerName}
${invoice.customerPhone ? `*Phone:* ${invoice.customerPhone}\n` : ''}${invoice.customerAddress ? `*Address:* ${invoice.customerAddress}\n` : ''}${invoice.jobNumber ? `*Job Reference:* ${invoice.jobNumber}\n` : ''}
*Itemized Summary:*
${itemListText}
--------------------------------------------
*Subtotal:* ${formatPaiseToINR(invoice.subtotalPaise)}
${invoice.discountPaise > 0 ? `*Discount Applied:* -${formatPaiseToINR(invoice.discountPaise)}\n` : ''}*TOTAL AMOUNT:* ${formatPaiseToINR(invoice.totalPaise)}
*Amount Paid:* ${formatPaiseToINR(invoice.amountPaidPaise)}
*Balance Due:* ${formatPaiseToINR(invoice.balanceDuePaise)}
*Status:* ${isPaidInFull ? 'PAID IN FULL ✅' : isPartial ? 'PARTIALLY PAID ⚠️' : 'UDHAR / DUE ❌'}
--------------------------------------------
*Store Location:* ${shopAddress}
*Helpline / WhatsApp:* ${shopPhone}
*Thank you for choosing ${shopName}!*`;

    const encodedMsg = encodeURIComponent(msg);
    const waUrl = phoneWithCountry
      ? `https://wa.me/${phoneWithCountry}?text=${encodedMsg}`
      : `https://wa.me/?text=${encodedMsg}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  // High-DPI Isolated Print Engine guaranteed for Exact A5 Single-Page Output
  const handleExactPrint = () => {
    if (!printContainerRef.current) {
      window.print();
      return;
    }

    const billHtml = printContainerRef.current.innerHTML;

    // Remove any previous print iframe
    const oldIframe = document.getElementById('pos-isolated-print-frame');
    if (oldIframe) oldIframe.remove();

    // Create invisible print iframe
    const iframe = document.createElement('iframe');
    iframe.id = 'pos-isolated-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.top = '-9999px';
    iframe.style.left = '-9999px';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    const pageCss =
      paperFormat === 'a4'
        ? `@page { size: A4 portrait; margin: 8mm 10mm; } .bill-container { max-width: 190mm !important; }`
        : `@page { size: A5 portrait; margin: 4mm 5mm; } .bill-container { max-width: 140mm !important; max-height: 202mm !important; }`;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Invoice_${invoice.invoiceNumber}_Rajib_da_Mobile_Repairing_House</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700;800&display=swap" rel="stylesheet">
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            ${pageCss}
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              color: #0f172a !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif;
              width: 100% !important;
              height: 100% !important;
            }
            .bill-container {
              width: 100% !important;
              margin: 0 auto !important;
              page-break-inside: avoid !important;
              page-break-after: avoid !important;
            }
            .no-print {
              display: none !important;
            }
            tr, td, th {
              page-break-inside: avoid !important;
            }
          </style>
        </head>
        <body class="p-0">
          <div class="bill-container">
            ${billHtml}
          </div>
        </body>
      </html>
    `);
    doc.close();

    // Wait briefly for images (especially stamp image) to load into iframe DOM before opening print dialog
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.warn('Iframe print error, falling back to window.print:', err);
        window.print();
      }
    }, 450);
  };

  const handleCopyBillNo = () => {
    navigator.clipboard.writeText(invoice.invoiceNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="printable-bill-root text-slate-900 font-sans">
      {/* Top Action Bar (Clean, Professional, Non-tabbed Action Row) */}
      <div className="no-print bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            <Receipt className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                Official Bill of Supply
              </span>
              <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {invoice.invoiceNumber}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
              Customer: <strong className="text-slate-800">{invoice.customerName}</strong>
              {invoice.customerPhone && <span> &bull; {invoice.customerPhone}</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Paper Format Selector */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPaperFormat('a5')}
              className={`px-3 py-1 rounded-lg transition-all ${
                paperFormat === 'a5'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              A5 Standard
            </button>
            <button
              type="button"
              onClick={() => setPaperFormat('a4')}
              className={`px-3 py-1 rounded-lg transition-all ${
                paperFormat === 'a4'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              A4 Sheet
            </button>
          </div>

          {/* Copy Bill Number */}
          <Button
            size="sm"
            variant="outline"
            className="text-xs"
            leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            onClick={handleCopyBillNo}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>

          {/* WhatsApp Share */}
          <Button
            size="sm"
            variant="outline"
            className="text-xs bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 font-semibold"
            leftIcon={<MessageSquare className="w-3.5 h-3.5 text-emerald-600" />}
            onClick={handleWhatsAppShare}
            title="Send formatted receipt on WhatsApp"
          >
            WhatsApp Bill
          </Button>

          {/* Print Button */}
          <Button
            size="sm"
            variant="primary"
            className="text-xs bg-[#0B132B] hover:bg-slate-800 text-white font-bold shadow-xs px-4"
            leftIcon={<Printer className="w-3.5 h-3.5" />}
            onClick={handleExactPrint}
          >
            Print Bill
          </Button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 transition-colors"
              title="Close Print Preview"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* PROFESSIONAL RETAIL TAX INVOICE / BILL OF SUPPLY DOCUMENT      */}
      {/* Sharp, ruled, corporate format with authentic stamp seal       */}
      {/* ============================================================== */}
      <div
        ref={printContainerRef}
        className={`bill-container mx-auto transition-all ${
          paperFormat === 'a4' ? 'max-w-[760px]' : 'max-w-[620px]'
        }`}
      >
        <div className="bg-white border-2 border-slate-900 p-4 sm:p-5 text-slate-900 text-[10px] leading-tight font-sans shadow-xs">
          {/* ============================================================ */}
          {/* 1. DOCUMENT HEADER: BUSINESS IDENTITY & STATUTORY TITLE     */}
          {/* ============================================================ */}
          <div className="border-b-2 border-slate-900 pb-3 mb-3">
            <div className="flex justify-between items-start gap-4">
              {/* Left Brand Block */}
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-12 h-12 border border-slate-900 p-1 flex items-center justify-center shrink-0 bg-white">
                  <img
                    src="/images/logo-transparent.png"
                    alt="Logo"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      if (!target.src.includes('logo.png')) {
                        target.src = '/images/logo.png';
                      }
                    }}
                  />
                </div>
                <div className="space-y-0.5">
                  <h1 className="text-base sm:text-lg font-black text-slate-950 uppercase tracking-tight leading-none">
                    {shopName}
                  </h1>
                  <p className="text-[9px] font-bold text-slate-700 uppercase tracking-wide">
                    Apple iPhone, iPad & Multi-Brand Smartphone Care &bull; Chip-Level Repair
                  </p>
                  <p className="text-[8.5px] text-slate-600 leading-tight max-w-sm">
                    {shopAddress}
                  </p>
                  <div className="text-[8.5px] font-semibold text-slate-800 pt-0.5">
                    Phone/WhatsApp: <strong>{shopPhone}</strong>
                  </div>
                </div>
              </div>

              {/* Right Statutory Invoice Box */}
              <div className="text-right shrink-0 border-l border-slate-300 pl-3 space-y-0.5">
                <div className="text-xs font-black uppercase tracking-wider text-slate-950">
                  Bill of Supply
                </div>
                <div className="text-[7.5px] text-slate-500 font-medium italic">
                  Composition taxable person, not eligible to collect tax on supplies
                </div>
                <div className="pt-1">
                  <span className="text-[8px] text-slate-500 uppercase tracking-widest block">Invoice No.</span>
                  <span className="text-sm font-mono font-black text-slate-950">
                    {invoice.invoiceNumber}
                  </span>
                </div>
                <div className="text-[8.5px] font-mono text-slate-600">
                  Date: <strong>{formatDate(invoice.issuedAt)}</strong> &bull; {new Date(invoice.issuedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="text-[8px] text-slate-600">
                  Place of Supply: <strong>West Bengal (19)</strong>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* 2. BILLED TO & TRANSACTION DETAILS TABLE                     */}
          {/* ============================================================ */}
          <div className="border border-slate-900 mb-3 grid grid-cols-2 divide-x divide-slate-900 text-[9px]">
            {/* Customer Details */}
            <div className="p-2 space-y-0.5">
              <span className="text-[7.5px] font-black uppercase tracking-widest text-slate-500 block">
                Billed To (Client / Customer):
              </span>
              <div className="text-xs font-bold text-slate-950 truncate">
                {invoice.customerName}
              </div>
              {invoice.customerPhone && (
                <div className="font-mono text-slate-700">
                  Mobile: <strong>{formatPhoneNumber(invoice.customerPhone)}</strong>
                </div>
              )}
              {invoice.customerAddress && (
                <div className="text-slate-600 leading-tight">
                  Address: {invoice.customerAddress}
                </div>
              )}
              {invoice.notes && (
                <div className="text-[8px] text-slate-500 italic pt-0.5">
                  Remarks: {invoice.notes}
                </div>
              )}
            </div>

            {/* Reference & Counter Details */}
            <div className="p-2 space-y-0.5">
              <span className="text-[7.5px] font-black uppercase tracking-widest text-slate-500 block">
                Supply Reference & Terms:
              </span>
              <div className="flex justify-between">
                <span className="text-slate-600">Payment Mode:</span>
                <span className="font-mono font-bold uppercase text-slate-950">{invoice.paymentMethod || 'Cash'}</span>
              </div>
              {invoice.jobNumber && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Repair Job Ref:</span>
                  <span className="font-mono font-bold text-blue-700">{invoice.jobNumber}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Payment Status:</span>
                <span className={`font-mono font-bold uppercase text-[8.5px] ${isPaidInFull ? 'text-emerald-700' : isPartial ? 'text-amber-700' : 'text-rose-700'}`}>
                  {isPaidInFull ? 'PAID IN FULL' : isPartial ? 'PARTIAL PAYMENT' : 'UDHAR CREDIT'}
                </span>
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* 3. ITEMIZED PARTICULARS TABLE (Ruled Solid Table)            */}
          {/* ============================================================ */}
          <div className="border border-slate-900 mb-3 overflow-hidden">
            <table className="w-full text-left text-[9.5px] border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-900 text-slate-950 uppercase text-[8px] font-black tracking-wider">
                  <th className="py-1.5 px-2 text-center w-8 border-r border-slate-900 font-mono">Sl.</th>
                  <th className="py-1.5 px-2.5 border-r border-slate-900">Description of Goods / Services</th>
                  <th className="py-1.5 px-2 text-center w-16 border-r border-slate-900">HSN/SAC</th>
                  <th className="py-1.5 px-2 text-center w-10 border-r border-slate-900 font-mono">Qty</th>
                  <th className="py-1.5 px-2.5 text-right w-20 border-r border-slate-900 font-mono">Rate (₹)</th>
                  <th className="py-1.5 px-2.5 text-right w-24 font-mono">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {invoice.items.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="py-1.5 px-2 text-center text-slate-500 font-mono text-[8.5px] border-r border-slate-300">
                      {index + 1}
                    </td>
                    <td className="py-1.5 px-2.5 border-r border-slate-300">
                      <div className="font-bold text-slate-950 text-[9.5px] leading-tight">
                        {item.description}
                      </div>
                      {(item as any).imei ? (
                        <div className="font-mono text-[8px] font-bold text-slate-700 mt-0.5">
                          IMEI / S/N: {(item as any).imei}
                        </div>
                      ) : (
                        <div className="text-[7.5px] text-slate-500">
                          {item.type === 'labour'
                            ? 'Diagnostic & Component-Level Workshop Service'
                            : item.type === 'part'
                            ? 'Tested Hardware Component'
                            : 'Standard Mobile Accessory'}
                        </div>
                      )}
                    </td>
                    <td className="py-1.5 px-2 text-center text-slate-600 font-mono text-[8.5px] border-r border-slate-300">
                      {item.hsnCode || (item.type === 'labour' ? '9987' : '8517')}
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono font-bold text-slate-900 border-r border-slate-300">
                      {item.quantity}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-mono text-slate-700 border-r border-slate-300">
                      {formatPaiseToINR(item.unitPricePaise)}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-950">
                      {formatPaiseToINR(item.totalPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ============================================================ */}
          {/* 4. TOTALS, SETTLEMENT & TAX SUMMARY SECTION                  */}
          {/* ============================================================ */}
          <div className="border border-slate-900 mb-3 grid grid-cols-12 divide-x divide-slate-900">
            {/* Left Box: Amount in Words, Bank/UPI & Terms */}
            <div className="col-span-6 sm:col-span-7 p-2.5 space-y-2 flex flex-col justify-between">
              <div>
                <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-widest block">
                  Amount Chargeable (in words):
                </span>
                <p className="text-[9px] font-bold text-slate-900 italic leading-snug">
                  {paiseToWordsINR(invoice.totalPaise)}
                </p>
              </div>

              {/* Standard Terms */}
              <div className="pt-2 border-t border-slate-200 text-[7.5px] text-slate-600 leading-tight space-y-0.5">
                <strong className="text-slate-800 uppercase tracking-wider text-[7px] block">Terms & Conditions of Supply:</strong>
                <div>&bull; 30 days testing warranty on replacement screens & batteries unless specified.</div>
                <div>&bull; Physical damage, water/liquid logging, or third-party tampering voids all warranty.</div>
                <div>&bull; Goods once sold are subject to standard exchange policy with this original bill.</div>
              </div>
            </div>

            {/* Right Box: Financial Breakdown */}
            <div className="col-span-6 sm:col-span-5 p-2.5 space-y-1.5 text-[9.5px]">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatPaiseToINR(invoice.subtotalPaise)}
                </span>
              </div>

              {invoice.discountPaise > 0 && (
                <div className="flex justify-between text-rose-700 font-semibold">
                  <span>Discount:</span>
                  <span className="font-mono">-{formatPaiseToINR(invoice.discountPaise)}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-500 text-[8.5px]">
                <span>Tax (Composition 0%):</span>
                <span className="font-mono">₹0.00</span>
              </div>

              {/* Prominent Total Ruled Box */}
              <div className="border-t-2 border-b-2 border-slate-900 py-1.5 my-1 flex justify-between items-center">
                <span className="text-xs font-black uppercase text-slate-950">Grand Total:</span>
                <span className="text-sm font-mono font-black text-slate-950">
                  {formatPaiseToINR(invoice.totalPaise)}
                </span>
              </div>

              <div className="flex justify-between text-slate-700 text-[9px]">
                <span>Amount Paid:</span>
                <span className="font-mono font-bold text-slate-950">
                  {formatPaiseToINR(invoice.amountPaidPaise)}
                </span>
              </div>

              <div className="flex justify-between text-[9px] font-bold pt-0.5 border-t border-slate-200">
                <span>Balance Due:</span>
                <span
                  className={`font-mono font-black ${
                    invoice.balanceDuePaise > 0 ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {formatPaiseToINR(invoice.balanceDuePaise)}
                </span>
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* 5. SIGNATURE & AUTHENTIC RUBBER STAMP FOOTER                 */}
          {/* ============================================================ */}
          <div className="pt-2 flex justify-between items-end text-[9px]">
            {/* Customer Signature Block */}
            <div className="w-40 text-left">
              <div className="h-10 border-b border-dashed border-slate-400 mb-1 flex items-end">
                {/* Physical customer signature line */}
              </div>
              <span className="text-[8px] font-bold text-slate-800 uppercase tracking-wider block">
                Customer Signature
              </span>
              <span className="text-[7.5px] text-slate-400 block">
                Received in Good Working Condition
              </span>
            </div>

            {/* Authorised Signatory with Official Rubber Stamp */}
            <div className="w-64 text-right flex flex-col items-end">
              <span className="text-[9px] font-black text-slate-950 uppercase tracking-tight block">
                For MOBILE REPAIRING HOUSE
              </span>

              {/* Official Rubber Stamp Image provided by User */}
              <div className="relative my-0.5 pr-2 select-none pointer-events-none">
                <img
                  src="/images/shop-rubber-stamp.png"
                  alt="Mobile Repairing House Proprietor Stamp"
                  className="h-14 sm:h-16 w-auto object-contain filter drop-shadow-xs transform -rotate-1"
                  style={{ mixBlendMode: 'multiply' }}
                  loading="eager"
                />
              </div>

              <div className="w-44 border-b border-slate-900 mb-1"></div>
              <span className="text-[8.5px] font-black text-slate-950 uppercase tracking-widest block">
                Authorised Signatory
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
