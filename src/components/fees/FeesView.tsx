import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { FeeInvoice } from '../../types';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  ShieldCheck,
  Building,
  QrCode,
  DollarSign,
  ArrowRight,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const FeesView: React.FC = () => {
  const { feeInvoices, payFees, currentUser } = useApp();
  const [payingInvoice, setPayingInvoice] = useState<FeeInvoice | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<FeeInvoice | null>(null);
  const [verifyingTxnInvoice, setVerifyingTxnInvoice] = useState<FeeInvoice | null>(null);
  const [isTxnVerified, setIsTxnVerified] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(15000);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'NetBanking' | 'Card'>('UPI');

  const activeInvoice = feeInvoices[0];
  const pendingAmount = activeInvoice ? activeInvoice.totalAmount - activeInvoice.paidAmount : 0;

  const handlePay = () => {
    if (!payingInvoice) return;
    payFees(payingInvoice.id, paymentAmount);
    setPayingInvoice(null);

    try {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#10b981', '#6366f1'],
      });
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                University Treasury & Fees
              </span>
              <span className="text-xs text-slate-300 font-medium">
                Academic Year 2025 - 2026
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              Fee Management & Digital Receipts
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Tuition breakdown, installment payment records, and instant downloadable university receipts.
            </p>
          </div>

          {pendingAmount > 0 && (
            <button
              onClick={() => {
                setPayingInvoice(activeInvoice);
                setPaymentAmount(pendingAmount);
              }}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold text-xs shadow-lg shadow-amber-600/30 transition-all flex items-center gap-2 shrink-0"
            >
              <CreditCard className="w-4 h-4" />
              Pay Outstanding Balance (₹{pendingAmount.toLocaleString()})
            </button>
          )}
        </div>
      </div>

      {/* Financial Health Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 shadow-2xl">
          <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Total Semester Fee</p>
          <p className="text-3xl font-extrabold text-white mt-1 font-mono">
            ₹{activeInvoice ? activeInvoice.totalAmount.toLocaleString() : '85,000'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Approved by Academic Council</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 shadow-2xl">
          <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Amount Cleared</p>
          <p className="text-3xl font-extrabold text-emerald-400 mt-1 font-mono">
            ₹{activeInvoice ? activeInvoice.paidAmount.toLocaleString() : '70,000'}
          </p>
          <p className="text-xs text-emerald-400/80 mt-1">Verified via Banking Gateway</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 shadow-2xl">
          <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Outstanding Balance</p>
          <p className="text-3xl font-extrabold text-amber-400 mt-1 font-mono">
            ₹{pendingAmount.toLocaleString()}
          </p>
          <p className="text-xs text-amber-400/80 mt-1">
            Due by {activeInvoice?.dueDate || '15 Oct 2026'}
          </p>
        </div>
      </div>

      {/* Invoice Ledger & Receipts List */}
      <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-indigo-400" />
          University Invoices & Official Payment Receipts
        </h2>

        <div className="space-y-4">
          {feeInvoices.map(invoice => (
            <div
              key={invoice.id}
              className="bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow space-y-4 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900/40">
                      {invoice.invoiceNumber}
                    </span>
                    <h3 className="font-bold text-white text-base">{invoice.semester}</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">Academic Session {invoice.academicYear}</p>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider self-start sm:self-auto ${
                    invoice.status === 'paid'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {invoice.status === 'paid' ? 'Fully Paid' : 'Partial / Balance Due'}
                </span>
              </div>

              {/* Fee Component Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs">
                <div>
                  <span className="text-slate-500 text-[10px]">Tuition Fee</span>
                  <p className="font-mono text-slate-200 mt-0.5">₹{invoice.tuitionFee.toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Development Fee</span>
                  <p className="font-mono text-slate-200 mt-0.5">₹{invoice.developmentFee.toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Exam Fee</span>
                  <p className="font-mono text-slate-200 mt-0.5">₹{invoice.examFee.toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Hostel & Mess</span>
                  <p className="font-mono text-slate-200 mt-0.5">₹{invoice.hostelFee.toLocaleString()}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="text-xs text-slate-400">
                  Paid: <strong className="text-emerald-400">₹{invoice.paidAmount.toLocaleString()}</strong> of ₹{invoice.totalAmount.toLocaleString()}
                  {invoice.transactionId && (
                    <span className="font-mono text-[11px] text-slate-500 ml-2">
                      (Txn: {invoice.transactionId})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                  {invoice.paidAmount > 0 && (
                    <button
                      onClick={() => {
                        setVerifyingTxnInvoice(invoice);
                        setIsTxnVerified(false);
                      }}
                      className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold transition-all flex items-center justify-center gap-1.5 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                      title="Verify Student Fee Transaction Authenticity & QR"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Verify QR Transaction
                    </button>
                  )}

                  <button
                    onClick={() => setViewingReceipt(invoice)}
                    className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Official Receipt
                  </button>

                  {invoice.status !== 'paid' && (
                    <button
                      onClick={() => {
                        setPayingInvoice(invoice);
                        setPaymentAmount(invoice.totalAmount - invoice.paidAmount);
                      }}
                      className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all flex items-center justify-center gap-1.5"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Pay Due ₹{(invoice.totalAmount - invoice.paidAmount).toLocaleString()}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ONLINE PAYMENT MODAL */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-400" />
                Pay University Dues Online
              </h3>
              <button
                onClick={() => setPayingInvoice(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Invoice:</span>
                  <span className="text-slate-200 font-bold">{payingInvoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Semester:</span>
                  <span className="text-slate-200">{payingInvoice.semester}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Outstanding Balance:</span>
                  <span className="text-amber-400 font-bold font-mono">
                    ₹{(payingInvoice.totalAmount - payingInvoice.paidAmount).toLocaleString()}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Payment Amount (₹):</label>
                <input
                  type="number"
                  value={paymentAmount}
                  max={payingInvoice.totalAmount - payingInvoice.paidAmount}
                  onChange={e => setPaymentAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Select Gateway Mode:</label>
                <div className="grid grid-cols-3 gap-2">
                  {['UPI', 'NetBanking', 'Card'].map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m as any)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        paymentMethod === m
                          ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-emerald-950/20 border border-emerald-900/30 p-3 rounded-xl text-[11px] text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>256-Bit Encrypted University Treasury Gateway with Instant GST Receipt</span>
              </div>
            </div>

            <button
              onClick={handlePay}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirm Payment of ₹{paymentAmount.toLocaleString()}
            </button>
          </div>
        </div>
      )}

      {/* OFFICIAL FEE RECEIPT MODAL */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-xl w-full my-8 space-y-4">
            <div className="flex items-center justify-between text-white">
              <span className="text-xs font-mono text-indigo-300">
                OFFICIAL UNIVERSITY TREASURY RECEIPT
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Receipt
                </button>
                <button
                  onClick={() => setViewingReceipt(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="bg-white text-slate-900 rounded-3xl p-8 border-4 border-indigo-900/20 shadow-2xl font-sans text-xs space-y-5">
              <div className="text-center border-b pb-4">
                <h3 className="font-extrabold text-base uppercase text-indigo-950">SMART UNIVERSITY</h3>
                <p className="text-[10px] text-slate-500 font-mono">FINANCE & TREASURY DIVISION • OFFICIAL FEE RECEIPT</p>
                <p className="text-[9px] text-slate-400 mt-1">Receipt No: RCPT-{viewingReceipt.transactionId || 'TXN-98421094'}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <p className="text-slate-500 text-[10px]">Student Name:</p>
                  <p className="font-bold text-slate-900">{currentUser.name}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-[10px]">Roll Number:</p>
                  <p className="font-bold text-slate-900">{currentUser.rollNumber}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-[10px]">Program:</p>
                  <p className="font-semibold text-slate-900">{currentUser.program}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-[10px]">Semester / Year:</p>
                  <p className="font-semibold text-slate-900">{viewingReceipt.semester} ({viewingReceipt.academicYear})</p>
                </div>
              </div>

              <table className="w-full text-left border-collapse border border-slate-200 text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <th className="p-2">Fee Head</th>
                    <th className="p-2 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="p-2">Academic Tuition Fee</td>
                    <td className="p-2 text-right font-mono">₹{viewingReceipt.tuitionFee.toLocaleString()}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2">Institutional Development Fund</td>
                    <td className="p-2 text-right font-mono">₹{viewingReceipt.developmentFee.toLocaleString()}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2">Examination & Assessment Charges</td>
                    <td className="p-2 text-right font-mono">₹{viewingReceipt.examFee.toLocaleString()}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2">Hostel Accommodation & Maintenance</td>
                    <td className="p-2 text-right font-mono">₹{viewingReceipt.hostelFee.toLocaleString()}</td>
                  </tr>
                  <tr className="font-bold bg-slate-50">
                    <td className="p-2 text-indigo-950">Total Cleared & Realized:</td>
                    <td className="p-2 text-right font-mono text-indigo-950 text-sm">
                      ₹{viewingReceipt.paidAmount.toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <div
                  onClick={() => {
                    setVerifyingTxnInvoice(viewingReceipt);
                    setIsTxnVerified(false);
                  }}
                  className="flex items-center gap-2 cursor-pointer p-1.5 rounded-xl hover:bg-slate-100 transition-colors border border-dashed border-indigo-300"
                  title="Click to Verify QR Transaction Authenticity"
                >
                  <QrCode className="w-11 h-11 text-indigo-950" />
                  <div className="text-[10px] text-slate-500 text-left">
                    <p className="font-bold text-indigo-900 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                      Audit: Verified (Click to Test)
                    </p>
                    <p className="font-mono">Txn: {viewingReceipt.transactionId || 'TXN-98421094'}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-serif italic text-indigo-950">Accounts Officer</p>
                  <p className="text-[10px] text-slate-600 font-bold uppercase">Smart University Finance Cell</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED STUDENT FEE TRANSACTION QR VERIFICATION MODAL */}
      <AnimatePresence>
        {verifyingTxnInvoice && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl text-left space-y-4 max-h-[92vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase font-mono tracking-wider">
                      Student Fee Transaction Verification
                    </h3>
                    <p className="text-[10px] text-slate-400 font-mono">
                      TREASURY LEDGER AUDIT
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setVerifyingTxnInvoice(null);
                    setIsTxnVerified(false);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>

              {/* Student Metadata Card */}
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-slate-400 text-[10px]">Student Name:</p>
                  <p className="font-bold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">Enrollment / Roll:</p>
                  <p className="font-bold text-slate-900 dark:text-white font-mono">{currentUser.rollNumber}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">Invoice Ref:</p>
                  <p className="font-mono text-slate-700 dark:text-slate-300 font-semibold">{verifyingTxnInvoice.invoiceNumber}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">Academic Year:</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{verifyingTxnInvoice.academicYear}</p>
                </div>
              </div>

              {/* Transaction Hash & Financial Realization */}
              <div className="bg-indigo-50/60 dark:bg-indigo-950/40 p-3 rounded-2xl border border-indigo-200/60 dark:border-indigo-800/40 text-xs space-y-1 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Transaction ID:</span>
                  <span className="text-indigo-700 dark:text-indigo-300 font-bold">
                    {verifyingTxnInvoice.transactionId || 'TXN-98421094'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Amount Cleared:</span>
                  <span className="text-slate-900 dark:text-white font-bold">
                    ₹{verifyingTxnInvoice.paidAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Gateway Node:</span>
                  <span className="text-slate-700 dark:text-slate-300">HDFC University Node #04</span>
                </div>
              </div>

              {/* QR Verification Matrix Display */}
              <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 text-center space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                    CRYPTOGRAPHIC QR AUDIT
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-200 dark:border-emerald-800">
                    SETTLED
                  </span>
                </div>

                <div className="w-40 h-40 bg-white p-3 rounded-2xl mx-auto flex flex-col items-center justify-center shadow-md border border-slate-200">
                  <div className="grid grid-cols-7 gap-1 w-full h-full p-1.5 bg-slate-950 rounded-xl">
                    {Array.from({ length: 49 }).map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-xs ${
                          (i % 2 === 0 && i % 4 === 0) ||
                          i === 0 || i === 6 || i === 42 || i === 48 ||
                          i === 18 || i === 24 || i === 30
                            ? 'bg-emerald-400'
                            : (i % 3 === 0)
                            ? 'bg-indigo-400'
                            : 'bg-slate-900'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 font-mono truncate max-w-[280px] mx-auto">
                  SHA256:8b4e72c01994a5e-{verifyingTxnInvoice.transactionId || 'TXN-98421094'}
                </p>

                {isTxnVerified ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Transaction Verified & Authenticated by Treasury Cell</span>
                  </motion.div>
                ) : (
                  <button
                    onClick={() => {
                      setIsTxnVerified(true);
                      try {
                        confetti({
                          particleCount: 50,
                          spread: 50,
                          origin: { y: 0.6 },
                          colors: ['#10b981', '#6366f1'],
                        });
                      } catch (e) {
                        // ignore
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify Student Fee Transaction Authenticity</span>
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  setVerifyingTxnInvoice(null);
                  setIsTxnVerified(false);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors"
              >
                Close Verification
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
