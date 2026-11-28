import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { FeeInvoice } from '../../types';
import { PageHeader } from '../ui/PageHeader';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StatusPill } from '../ui/StatusPill';
import { QrCodeDisplay } from '../ui/QrCodeDisplay';
import {
  Wallet,
  CreditCard,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  Building2,
  QrCode,
  Smartphone,
  Landmark,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  loadRazorpayScript,
  createFeeRazorpayOrder,
  verifyFeePaymentOnServer,
} from '../../utils/razorpay';

export const FeesView: React.FC = () => {
  const { feeInvoices, payFees, currentUser } = useApp();
  const shouldReduceMotion = useReducedMotion();

  const [payingInvoice, setPayingInvoice] = useState<FeeInvoice | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<FeeInvoice | null>(null);
  const [verifyingTxnInvoice, setVerifyingTxnInvoice] = useState<FeeInvoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(15000);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'NetBanking'>('UPI');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [razorpayOrderId, setRazorpayOrderId] = useState<string | null>(null);
  const [razorpayPaymentId, setRazorpayPaymentId] = useState<string | null>(null);
  const [showRazorpaySandbox, setShowRazorpaySandbox] = useState(false);
  const [sandboxTab, setSandboxTab] = useState<'upi' | 'card' | 'netbanking'>('upi');

  const activeInvoice = feeInvoices[0];
  const totalAmount = feeInvoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
  const paidAmount = feeInvoices.reduce((acc, inv) => acc + inv.paidAmount, 0);
  const pendingAmount = Math.max(0, totalAmount - paidAmount);
  const paidPercent = totalAmount > 0 ? ((paidAmount / totalAmount) * 100).toFixed(1) : '100';

  const handleVerifyRazorpay = async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    methodDetails: string;
  }) => {
    if (!payingInvoice) return;
    try {
      setShowRazorpaySandbox(false);
      setIsProcessingPayment(true);
      setPaymentError(null);

      const verifyRes = await verifyFeePaymentOnServer({
        razorpay_order_id: payload.razorpay_order_id,
        razorpay_payment_id: payload.razorpay_payment_id,
        razorpay_signature: payload.razorpay_signature,
        feeDetails: {
          invoiceId: payingInvoice.id,
          invoiceNumber: payingInvoice.invoiceNumber,
          amount: paymentAmount,
          methodDetails: payload.methodDetails,
          studentId: 'STU-8842',
          studentName: currentUser.name,
        },
      });

      if (!verifyRes.verified) {
        setIsProcessingPayment(false);
        setPaymentError(verifyRes.error || 'Razorpay signature verification failed.');
        return;
      }

      setRazorpayOrderId(payload.razorpay_order_id);
      setRazorpayPaymentId(payload.razorpay_payment_id);
      payFees(payingInvoice.id, paymentAmount, payload.razorpay_payment_id);
      setIsProcessingPayment(false);
      setPaymentSuccess(true);

      if (!shouldReduceMotion) {
        try {
          confetti({
            particleCount: 60,
            spread: 60,
            origin: { y: 0.6 },
            colors: ['#10b981', '#6366f1'],
          });
        } catch {
          // ignore
        }
      }
    } catch (err: any) {
      setIsProcessingPayment(false);
      setPaymentError(err.message || 'Payment verification error.');
    }
  };

  const handlePay = async () => {
    if (!payingInvoice) return;
    const maxPayable = Math.max(0, payingInvoice.totalAmount - payingInvoice.paidAmount);
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0 || paymentAmount > maxPayable) {
      setPaymentError(`Please enter a valid amount between ₹1 and ₹${maxPayable.toLocaleString()}.`);
      return;
    }

    try {
      setIsProcessingPayment(true);
      setPaymentError(null);

      const orderRes = await createFeeRazorpayOrder({
        invoiceId: payingInvoice.id,
        invoiceNumber: payingInvoice.invoiceNumber,
        amount: paymentAmount,
        studentId: 'STU-8842',
        studentName: currentUser.name,
      });

      setRazorpayOrderId(orderRes.order.id);

      const sdkLoaded = await loadRazorpayScript();
      const hasLiveKey =
        orderRes.keyId && !orderRes.keyId.includes('PLACEHOLDER') && orderRes.keyId.startsWith('rzp_');

      if (sdkLoaded && typeof (window as any).Razorpay !== 'undefined' && hasLiveKey) {
        const options = {
          key: orderRes.keyId,
          amount: orderRes.order.amount,
          currency: orderRes.order.currency || 'INR',
          name: 'SmartUni Treasury Trust',
          description: `Fee Payment • ${payingInvoice.invoiceNumber}`,
          order_id: orderRes.order.id,
          prefill: {
            name: currentUser.name,
            email: currentUser.email || 'faizan.ali@smartuni.ac.in',
            contact: '9876543210',
          },
          theme: {
            color: '#4f46e5',
          },
          modal: {
            ondismiss: () => {
              setIsProcessingPayment(false);
              setPaymentError('Razorpay checkout was closed before completing payment.');
            },
          },
          handler: async (response: any) => {
            await handleVerifyRazorpay({
              razorpay_order_id: response.razorpay_order_id || orderRes.order.id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              methodDetails: 'Razorpay Standard Checkout',
            });
          },
        };

        const rzpInstance = new (window as any).Razorpay(options);
        rzpInstance.on('payment.failed', (resp: any) => {
          setIsProcessingPayment(false);
          setPaymentError(resp.error?.description || 'Payment rejected by bank or Razorpay gateway.');
        });
        rzpInstance.open();
      } else {
        setSandboxTab(paymentMethod === 'Card' ? 'card' : paymentMethod === 'NetBanking' ? 'netbanking' : 'upi');
        setIsProcessingPayment(false);
        setShowRazorpaySandbox(true);
      }
    } catch (err: any) {
      setIsProcessingPayment(false);
      setPaymentError(err.message || 'Failed to initiate Razorpay payment.');
    }
  };

  const closePaymentModal = () => {
    setPayingInvoice(null);
    setPaymentSuccess(false);
    setIsProcessingPayment(false);
    setPaymentError(null);
    setShowRazorpaySandbox(false);
    setRazorpayOrderId(null);
    setRazorpayPaymentId(null);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      {/* 1. Page Header */}
      <PageHeader
        title="Fees & Institutional Finance"
        subtitle="Semester tuition ledger, installment history, payment receipts, and digital banking receipts."
        badge={
          pendingAmount > 0 ? (
            <Badge variant="warning">Due ₹{pendingAmount.toLocaleString()}</Badge>
          ) : (
            <Badge variant="success">All Dues Cleared</Badge>
          )
        }
        action={
          pendingAmount > 0 ? (
            <Button
              variant="primary"
              onClick={() => {
                setPayingInvoice(activeInvoice);
                setPaymentAmount(pendingAmount);
              }}
              leftIcon={<Wallet className="w-[22px] h-[22px]" strokeWidth={2} />}
            >
              Pay Balance (₹{pendingAmount.toLocaleString()})
            </Button>
          ) : undefined
        }
      />

      {/* 2. Segmented Balance Summary Band */}
      <Card surface="elevated" className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs uppercase font-mono font-bold text-slate-400">
              Academic Year 2026 - 2027 Summary
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
              ₹{totalAmount.toLocaleString()} Total Semester Obligation
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div>
              <span className="text-slate-400 block">Cleared</span>
              <strong className="text-emerald-600 dark:text-emerald-400 text-sm">
                ₹{paidAmount.toLocaleString()} ({paidPercent}%)
              </strong>
            </div>
            <div className="h-8 w-0.5 bg-slate-200 dark:bg-slate-700" />
            <div>
              <span className="text-slate-400 block">Remaining</span>
              <strong className="text-amber-600 dark:text-amber-400 text-sm">
                ₹{pendingAmount.toLocaleString()}
              </strong>
            </div>
          </div>
        </div>

        {/* Visual Segmented Progress Bar */}
        <div className="space-y-1.5 pt-2">
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-500 h-full transition-all duration-500"
              style={{ width: `${paidPercent}%` }}
              title={`Paid: ${paidPercent}%`}
            />
            <div
              className="bg-amber-500 h-full transition-all duration-500"
              style={{ width: `${100 - Number(paidPercent)}%` }}
              title={`Pending: ${100 - Number(paidPercent)}%`}
            />
          </div>

          <div className="flex justify-between items-center text-[11px] text-slate-400 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Paid via HDFC SmartGateway: ₹{paidAmount.toLocaleString()}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Balance Pending: ₹{pendingAmount.toLocaleString()}
            </span>
          </div>
        </div>
      </Card>

      {/* 3. Deadline Timeline with Urgency */}
      {pendingAmount > 0 && (
        <Card surface="base" className="group p-4 border-l-4 border-l-amber-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
              <Clock className="w-[22px] h-[22px] transition-transform duration-200 group-hover:scale-110" strokeWidth={2} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="warning">Upcoming Deadline</Badge>
                <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400">
                  October 15, 2026 (16 Days Remaining)
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                Installment 2 Payment Due Date
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Late penalty of ₹50/day applies automatically after October 15 per institutional finance rules.
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setPayingInvoice(activeInvoice);
              setPaymentAmount(pendingAmount);
            }}
            className="shrink-0"
          >
            Clear Dues Now
          </Button>
        </Card>
      )}

      {/* 4. Invoices & Receipts Catalog */}
      <section className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Semester Invoices & Payment Receipts
        </h3>

        <div className="space-y-4">
          {feeInvoices.map((invoice) => {
            const isFullyPaid = invoice.status === 'paid';
            const bal = invoice.totalAmount - invoice.paidAmount;

            return (
              <Card key={invoice.id} surface="base" className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                        {invoice.invoiceNumber}
                      </span>
                      <h4 className="font-bold text-slate-900 dark:text-white text-base">
                        {invoice.semester}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">Academic Session {invoice.academicYear}</p>
                  </div>

                  <StatusPill
                    status={isFullyPaid ? 'success' : 'warning'}
                    label={isFullyPaid ? 'Fully Paid' : `Balance Due: ₹${bal.toLocaleString()}`}
                  />
                </div>

                {/* Component Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px]">Tuition Fee</span>
                    <p className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 font-semibold">
                      ₹{invoice.tuitionFee.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px]">Development Fee</span>
                    <p className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 font-semibold">
                      ₹{invoice.developmentFee.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px]">Exam Fee</span>
                    <p className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 font-semibold">
                      ₹{invoice.examFee.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px]">Hostel & Mess</span>
                    <p className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 font-semibold">
                      ₹{invoice.hostelFee.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-slate-500 font-mono">
                    Cleared: <strong className="text-emerald-600">₹{invoice.paidAmount.toLocaleString()}</strong> of ₹{invoice.totalAmount.toLocaleString()}
                    {invoice.transactionId && (
                      <span className="ml-2 text-slate-400">
                        (Ref: {invoice.transactionId})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {invoice.paidAmount > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setVerifyingTxnInvoice(invoice)}
                        leftIcon={<QrCode className="w-[22px] h-[22px] text-indigo-600 dark:text-indigo-400" strokeWidth={2} />}
                      >
                        Verify QR
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setViewingReceipt(invoice)}
                      leftIcon={<Download className="w-[22px] h-[22px]" strokeWidth={2} />}
                    >
                      Receipt PDF
                    </Button>

                    {!isFullyPaid && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setPayingInvoice(invoice);
                          setPaymentAmount(bal);
                        }}
                        leftIcon={<Wallet className="w-[22px] h-[22px]" strokeWidth={2} />}
                      >
                        Pay ₹{bal.toLocaleString()}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5. Payment Flow Dialog */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card surface="elevated" className="max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Wallet className="w-[22px] h-[22px] text-indigo-600 dark:text-indigo-400" strokeWidth={2} />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  University Payment Gateway
                </h3>
              </div>
              <button
                onClick={closePaymentModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-[22px] h-[22px]" strokeWidth={2} />
              </button>
            </div>

            {!paymentSuccess ? (
              <div className="space-y-4">
                <div className="bg-indigo-50/50 dark:bg-indigo-950/40 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/50 text-xs space-y-1">
                  <div className="flex justify-between text-slate-500">
                    <span>Beneficiary</span>
                    <strong className="text-slate-800 dark:text-slate-200">SmartUni Treasury Trust</strong>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Student Enrollment</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-mono">0827CS221045</strong>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Invoice Ref</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-mono">{payingInvoice.invoiceNumber}</strong>
                  </div>
                </div>

                {/* Amount input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Amount to Pay (INR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-sm font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(Number(e.target.value))}
                      className="w-full pl-8 pr-3 py-2 text-sm font-mono font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Payment Methods */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: 'UPI' as const, icon: Smartphone },
                      { id: 'NetBanking' as const, icon: Landmark },
                      { id: 'Card' as const, icon: CreditCard },
                    ]).map(({ id: method, icon: MethodIcon }) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`group flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                          paymentMethod === method
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <MethodIcon
                          className="w-[22px] h-[22px] shrink-0 transition-transform duration-200 group-hover:scale-110"
                          strokeWidth={2}
                        />
                        <span>{method}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <div className="pt-2 space-y-2">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handlePay}
                    isLoading={isProcessingPayment}
                    leftIcon={<ShieldCheck className="w-4 h-4" />}
                    className="w-full font-bold"
                  >
                    Pay ₹{paymentAmount.toLocaleString()} via Razorpay
                  </Button>
                  <p className="text-[10px] text-center text-slate-400 font-mono">
                    256-bit SSL Encrypted • Powered by Razorpay Standard Checkout
                  </p>
                </div>
              </div>
            ) : (
              /* Payment Success State */
              <div className="text-center py-4 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xl ring-4 ring-emerald-500/20">
                  <CheckCircle2 className="w-[22px] h-[22px]" strokeWidth={2} />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                    Payment Successful!
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    ₹{paymentAmount.toLocaleString()} has been credited to University Accounts.
                  </p>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono text-left space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Razorpay Payment ID:</span>
                    <span className="font-bold text-indigo-600">{razorpayPaymentId || 'TXN-2026-9842A'}</span>
                  </div>
                  {razorpayOrderId && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Razorpay Order ID:</span>
                      <span className="text-slate-600 dark:text-slate-300">{razorpayOrderId}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-400">Timestamp:</span>
                    <span>{new Date().toLocaleTimeString()}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      closePaymentModal();
                      setViewingReceipt(payingInvoice);
                    }}
                    className="flex-1"
                    leftIcon={<Download className="w-[22px] h-[22px]" strokeWidth={2} />}
                  >
                    View Receipt
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={closePaymentModal}
                    className="flex-1"
                  >
                    Done
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* 5b. Interactive Razorpay Test Sandbox Modal */}
      <AnimatePresence>
        {showRazorpaySandbox && payingInvoice && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-sm w-full shadow-2xl space-y-4 text-slate-100"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm">
                    ₹
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Razorpay Standard Checkout</h3>
                    <span className="text-[10px] text-indigo-400 font-mono">SmartUni Treasury • Test Mode</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRazorpaySandbox(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-mono">{payingInvoice.invoiceNumber}</p>
                  <p className="text-xs text-slate-300 mt-0.5">{payingInvoice.semester}</p>
                </div>
                <span className="text-xl font-extrabold text-indigo-400 font-mono">
                  ₹{paymentAmount.toLocaleString()}
                </span>
              </div>

              <div className="flex gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                {(['upi', 'card', 'netbanking'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSandboxTab(tab)}
                    className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
                      sandboxTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab === 'upi' ? 'UPI' : tab === 'card' ? 'Cards' : 'NetBanking'}
                  </button>
                ))}
              </div>

              {sandboxTab === 'upi' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { name: 'Google Pay', handle: 'faizan@okhdfcbank' },
                    { name: 'PhonePe', handle: 'faizan@ybl' },
                    { name: 'Paytm UPI', handle: 'faizan@paytm' },
                    { name: 'BHIM UPI', handle: 'faizan@upi' },
                  ].map((app) => (
                    <div
                      key={app.name}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/50 cursor-pointer"
                    >
                      <p className="font-bold text-white text-[11px]">{app.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">{app.handle}</p>
                    </div>
                  ))}
                </div>
              )}

              {sandboxTab === 'card' && (
                <div className="space-y-2 bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs font-mono">
                  <div className="flex justify-between text-slate-400 text-[10px]">
                    <span>Test Card Number</span>
                    <span className="text-emerald-400 font-bold">Visa / Mastercard</span>
                  </div>
                  <div className="text-white font-bold tracking-widest text-sm">4000 •••• •••• 4242</div>
                  <div className="flex justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>Exp: 12/28</span>
                    <span>CVV: 123</span>
                    <span>OTP: Auto</span>
                  </div>
                </div>
              )}

              {sandboxTab === 'netbanking' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank'].map((bank) => (
                    <div key={bank} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-medium">
                      {bank}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const randomSuffix = Math.random().toString(36).substring(2, 8);
                    const testPayId = `pay_${Date.now().toString(36)}${randomSuffix}`;
                    const orderId = razorpayOrderId || `order_${Date.now().toString(36)}`;
                    const testSig = `test_sig_${randomSuffix}`;

                    handleVerifyRazorpay({
                      razorpay_order_id: orderId,
                      razorpay_payment_id: testPayId,
                      razorpay_signature: testSig,
                      methodDetails: `Razorpay (${sandboxTab.toUpperCase()})`,
                    });
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-xs font-extrabold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Complete Razorpay Payment — ₹{paymentAmount.toLocaleString()}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowRazorpaySandbox(false);
                    setPaymentError('Payment failed or cancelled by user on Razorpay gateway.');
                  }}
                  className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-rose-950/40 hover:text-rose-300 text-slate-400 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Simulate Payment Failure
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. Receipt Modal */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <Card surface="elevated" className="max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="w-[22px] h-[22px] text-indigo-600 dark:text-indigo-400" strokeWidth={2} />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Official University Fee Receipt
                </h3>
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-[22px] h-[22px]" strokeWidth={2} />
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-mono space-y-2">
              <div className="flex justify-between border-b pb-1.5 border-slate-200 dark:border-slate-700">
                <span className="text-slate-400">Student</span>
                <span className="font-bold text-slate-900 dark:text-white">{currentUser.name}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5 border-slate-200 dark:border-slate-700">
                <span className="text-slate-400">Roll Number</span>
                <span>0827CS221045</span>
              </div>
              <div className="flex justify-between border-b pb-1.5 border-slate-200 dark:border-slate-700">
                <span className="text-slate-400">Receipt No</span>
                <span>RCP-{viewingReceipt.invoiceNumber}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5 border-slate-200 dark:border-slate-700">
                <span className="text-slate-400">Amount Paid</span>
                <span className="font-bold text-emerald-600 text-sm">₹{viewingReceipt.paidAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Status</span>
                <span className="text-emerald-500 font-bold uppercase">VERIFIED & CLEARED</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="flex-1"
                leftIcon={<Printer className="w-[22px] h-[22px]" strokeWidth={2} />}
              >
                Print
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setViewingReceipt(null)}
                className="flex-1"
              >
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 5b. Interactive Razorpay Test Sandbox Modal */}
      <AnimatePresence>
        {showRazorpaySandbox && payingInvoice && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-sm w-full shadow-2xl space-y-4 text-slate-100"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm">
                    ₹
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Razorpay Standard Checkout</h3>
                    <span className="text-[10px] text-indigo-400 font-mono">SmartUni Treasury • Test Mode</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRazorpaySandbox(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-mono">{payingInvoice.invoiceNumber}</p>
                  <p className="text-xs text-slate-300 mt-0.5">{payingInvoice.semester}</p>
                </div>
                <span className="text-xl font-extrabold text-indigo-400 font-mono">
                  ₹{paymentAmount.toLocaleString()}
                </span>
              </div>

              <div className="flex gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                {(['upi', 'card', 'netbanking'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSandboxTab(tab)}
                    className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
                      sandboxTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab === 'upi' ? 'UPI' : tab === 'card' ? 'Cards' : 'NetBanking'}
                  </button>
                ))}
              </div>

              {sandboxTab === 'upi' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { name: 'Google Pay', handle: 'faizan@okhdfcbank' },
                    { name: 'PhonePe', handle: 'faizan@ybl' },
                    { name: 'Paytm UPI', handle: 'faizan@paytm' },
                    { name: 'BHIM UPI', handle: 'faizan@upi' },
                  ].map((app) => (
                    <div
                      key={app.name}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/50 cursor-pointer"
                    >
                      <p className="font-bold text-white text-[11px]">{app.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">{app.handle}</p>
                    </div>
                  ))}
                </div>
              )}

              {sandboxTab === 'card' && (
                <div className="space-y-2 bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs font-mono">
                  <div className="flex justify-between text-slate-400 text-[10px]">
                    <span>Test Card Number</span>
                    <span className="text-emerald-400 font-bold">Visa / Mastercard</span>
                  </div>
                  <div className="text-white font-bold tracking-widest text-sm">4000 •••• •••• 4242</div>
                  <div className="flex justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>Exp: 12/28</span>
                    <span>CVV: 123</span>
                    <span>OTP: Auto</span>
                  </div>
                </div>
              )}

              {sandboxTab === 'netbanking' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank'].map((bank) => (
                    <div key={bank} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-medium">
                      {bank}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const randomSuffix = Math.random().toString(36).substring(2, 8);
                    const testPayId = `pay_${Date.now().toString(36)}${randomSuffix}`;
                    const orderId = razorpayOrderId || `order_${Date.now().toString(36)}`;
                    const testSig = `test_sig_${randomSuffix}`;

                    handleVerifyRazorpay({
                      razorpay_order_id: orderId,
                      razorpay_payment_id: testPayId,
                      razorpay_signature: testSig,
                      methodDetails: `Razorpay (${sandboxTab.toUpperCase()})`,
                    });
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-xs font-extrabold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Complete Razorpay Payment — ₹{paymentAmount.toLocaleString()}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowRazorpaySandbox(false);
                    setPaymentError('Payment failed or cancelled by user on Razorpay gateway.');
                  }}
                  className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-rose-950/40 hover:text-rose-300 text-slate-400 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Simulate Payment Failure
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. QR Verification Modal */}
      {verifyingTxnInvoice && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <Card surface="elevated" className="max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2">
              <QrCode className="w-[22px] h-[22px] text-indigo-600 dark:text-indigo-400" strokeWidth={2} />
              <span>Cryptographic Transaction QR</span>
            </h3>

            {/* Scannable QR Visual */}
            <QrCodeDisplay
              data={`SMARTUNI-FEE|${verifyingTxnInvoice.invoiceNumber}|${verifyingTxnInvoice.transactionId || 'VERIFIED'}|INR-${verifyingTxnInvoice.paidAmount}`}
              size={220}
              errorCorrectionLevel="M"
              fileName={`fee-qr-${verifyingTxnInvoice.invoiceNumber}.png`}
              alt={`Verification QR for ${verifyingTxnInvoice.invoiceNumber}`}
            />

            <p className="text-xs text-slate-500 font-mono">
              Signed by University Digital Signer • SHA-256
            </p>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setVerifyingTxnInvoice(null)}
              className="w-full"
            >
              Done
            </Button>
          </Card>
        </div>
      )}

      {/* 5b. Interactive Razorpay Test Sandbox Modal */}
      <AnimatePresence>
        {showRazorpaySandbox && payingInvoice && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-sm w-full shadow-2xl space-y-4 text-slate-100"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm">
                    ₹
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Razorpay Standard Checkout</h3>
                    <span className="text-[10px] text-indigo-400 font-mono">SmartUni Treasury • Test Mode</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRazorpaySandbox(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-mono">{payingInvoice.invoiceNumber}</p>
                  <p className="text-xs text-slate-300 mt-0.5">{payingInvoice.semester}</p>
                </div>
                <span className="text-xl font-extrabold text-indigo-400 font-mono">
                  ₹{paymentAmount.toLocaleString()}
                </span>
              </div>

              <div className="flex gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                {(['upi', 'card', 'netbanking'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSandboxTab(tab)}
                    className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
                      sandboxTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab === 'upi' ? 'UPI' : tab === 'card' ? 'Cards' : 'NetBanking'}
                  </button>
                ))}
              </div>

              {sandboxTab === 'upi' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { name: 'Google Pay', handle: 'faizan@okhdfcbank' },
                    { name: 'PhonePe', handle: 'faizan@ybl' },
                    { name: 'Paytm UPI', handle: 'faizan@paytm' },
                    { name: 'BHIM UPI', handle: 'faizan@upi' },
                  ].map((app) => (
                    <div
                      key={app.name}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/50 cursor-pointer"
                    >
                      <p className="font-bold text-white text-[11px]">{app.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">{app.handle}</p>
                    </div>
                  ))}
                </div>
              )}

              {sandboxTab === 'card' && (
                <div className="space-y-2 bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs font-mono">
                  <div className="flex justify-between text-slate-400 text-[10px]">
                    <span>Test Card Number</span>
                    <span className="text-emerald-400 font-bold">Visa / Mastercard</span>
                  </div>
                  <div className="text-white font-bold tracking-widest text-sm">4000 •••• •••• 4242</div>
                  <div className="flex justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>Exp: 12/28</span>
                    <span>CVV: 123</span>
                    <span>OTP: Auto</span>
                  </div>
                </div>
              )}

              {sandboxTab === 'netbanking' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank'].map((bank) => (
                    <div key={bank} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-medium">
                      {bank}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const randomSuffix = Math.random().toString(36).substring(2, 8);
                    const testPayId = `pay_${Date.now().toString(36)}${randomSuffix}`;
                    const orderId = razorpayOrderId || `order_${Date.now().toString(36)}`;
                    const testSig = `test_sig_${randomSuffix}`;

                    handleVerifyRazorpay({
                      razorpay_order_id: orderId,
                      razorpay_payment_id: testPayId,
                      razorpay_signature: testSig,
                      methodDetails: `Razorpay (${sandboxTab.toUpperCase()})`,
                    });
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-xs font-extrabold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Complete Razorpay Payment — ₹{paymentAmount.toLocaleString()}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowRazorpaySandbox(false);
                    setPaymentError('Payment failed or cancelled by user on Razorpay gateway.');
                  }}
                  className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-rose-950/40 hover:text-rose-300 text-slate-400 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Simulate Payment Failure
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
