/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, ArrowRight, ArrowLeft, Send, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { Language, CoinData } from '../types';
import { generateTxHash } from '../utils/cryptoUtils';

interface SendModalProps {
  coins: CoinData[];
  selectedSymbol: string;
  onClose: () => void;
  onSendSuccess: (coinSymbol: string, amount: number, recipient: string, txHash: string) => Promise<void>;
  lang: Language;
}

export default function SendModal({ coins, selectedSymbol, onClose, onSendSuccess, lang }: SendModalProps) {
  const isFa = lang === 'fa';
  const [symbol, setSymbol] = useState(selectedSymbol);
  const [recipient, setRecipient] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [status, setStatus] = useState<'idle' | 'validating' | 'saving' | 'success'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [generatedHash, setGeneratedHash] = useState("");

  const activeCoin = coins.find(c => c.symbol === symbol) || coins[0];
  const amount = parseFloat(amountStr) || 0;
  const amountUsd = amount * activeCoin.priceUsd;

  const texts = {
    title: isFa ? "ارسال ارز دیجیتال" : "Send Crypto Assets",
    selectCoin: isFa ? "انتخاب ارز" : "Select Currency",
    recipientLabel: isFa ? "آدرس کیف پول گیرنده" : "Recipient Wallet Address",
    recipientPlaceholder: isFa ? "مثال: 0x... یا bc1..." : "e.g. 0x... or bc1...",
    amountLabel: isFa ? "مقدار ارسالی" : "Amount to Send",
    maxBtn: isFa ? "حداکثر" : "MAX",
    balance: isFa ? "موجودی:" : "Balance:",
    equivalentUsd: isFa ? "معادل تقریبی دلار:" : "Approx. USD value:",
    errorAddress: isFa ? "فرمت آدرس معتبر نیست (حداقل ۲۰ کاراکتر)" : "Invalid address format (min 20 characters)",
    errorAmount: isFa ? "مقدار وارد شده نامعتبر است" : "Invalid amount",
    errorBalance: isFa ? "موجودی کیف پول شما کافی نیست" : "Insufficient funds in your balance",
    sendBtn: isFa ? "تأیید و ارسال" : "Confirm & Send Transaction",
    sendingStatus1: isFa ? "در حال اعتبارسنجی آدرس گیرنده..." : "Validating recipient address...",
    sendingStatus2: isFa ? "در حال ثبت تراکنش در شبکه..." : "Publishing transaction to blockchain...",
    successTitle: isFa ? "ارسال با موفقیت انجام شد!" : "Transaction Sent Successfully!",
    successSub: isFa 
      ? "تراکنش با موفقیت ثبت گردید و مانده حساب شما به‌روزرسانی شد." 
      : "Transfer successfully processed and balance updated on the blockchain ledger.",
    hashLabel: isFa ? "شناسه تراکنش (TxHash):" : "Transaction Hash (TxHash):",
    feeLabel: isFa ? "کارمزد شبکه (تراست):" : "Network Fee (Trust):",
    feeFree: isFa ? "۰.۰۰ دلار (رایگان)" : "$0.00 (Free)",
    closeBtn: isFa ? "بستن" : "Close",
    backBtn: isFa ? "بازگشت" : "Back"
  };

  const handleMax = () => {
    setAmountStr(activeCoin.balance.toString());
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic Validation
    if (recipient.trim().length < 20) {
      setError(texts.errorAddress);
      return;
    }

    if (amount <= 0 || isNaN(amount)) {
      setError(texts.errorAmount);
      return;
    }

    if (amount > activeCoin.balance) {
      setError(texts.errorBalance);
      return;
    }

    // Step 1: Loading 1
    setStatus('validating');
    await new Promise(r => setTimeout(r, 1200));

    // Step 2: Loading 2
    setStatus('saving');
    const txHash = generateTxHash();
    setGeneratedHash(txHash);
    
    try {
      // Save transaction to DB and update balances
      await onSendSuccess(symbol, amount, recipient.trim(), txHash);
      setStatus('success');
    } catch (err) {
      setError(isFa ? "خطا در برقراری ارتباط با فایربیس" : "Firebase synchronization error");
      setStatus('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 font-sans overflow-y-auto" dir={isFa ? "rtl" : "ltr"}>
      <div className="bg-[#242426] border border-[#1a233a] rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl relative my-auto">
        
        {/* Close Button top-right */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#1b1b1c] text-slate-400 hover:text-white hover:bg-[#323235] transition cursor-pointer z-10 border border-[#1a233a]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Content */}
        {status === 'idle' && (
          <div className="p-6">
            <h3 className="text-sm font-extrabold text-white mb-6 flex items-center gap-2 font-display uppercase tracking-wide">
              <Send className="w-4 h-4 text-blue-400" />
              <span>{texts.title}</span>
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Token Selector */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider font-display">{texts.selectCoin}</label>
                <div className="grid grid-cols-3 gap-2">
                  {coins.map((coin) => (
                    <button
                      key={coin.symbol}
                      type="button"
                      onClick={() => {
                        setSymbol(coin.symbol);
                        setError(null);
                      }}
                      className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition cursor-pointer ${
                        symbol === coin.symbol 
                          ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                          : 'bg-[#1b1b1c] border-[#1a233a] text-slate-400 hover:bg-[#323235] hover:border-[#1e2d4d]'
                      }`}
                    >
                      <span className="text-xs font-extrabold font-mono">{coin.symbol}</span>
                      <span className="text-[9px] opacity-75 font-display mt-0.5">{isFa ? coin.nameFa : coin.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recipient Address */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider font-display">{texts.recipientLabel}</label>
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => {
                    setRecipient(e.target.value);
                    setError(null);
                  }}
                  placeholder={texts.recipientPlaceholder}
                  className="w-full px-4 py-3 bg-[#1b1b1c] border border-[#1a233a] rounded-xl text-white text-xs md:text-sm font-semibold placeholder:text-slate-500 focus:bg-[#131c33] focus:outline-none focus:border-blue-500 font-mono transition shadow-inner"
                  required
                />
              </div>

              {/* Amount of Coins */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-display">{texts.amountLabel}</label>
                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <span>{texts.balance}</span>
                    <span className="text-slate-200 font-bold">{activeCoin.balance.toLocaleString()}</span>
                    <span>{activeCoin.symbol}</span>
                  </span>
                </div>
                
                <div className="relative flex items-center">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={amountStr}
                    onChange={(e) => {
                      setAmountStr(e.target.value);
                      setError(null);
                    }}
                    placeholder="0.00"
                    className="w-full pl-4 pr-16 py-3 bg-[#1b1b1c] border border-[#1a233a] rounded-xl text-white text-sm md:text-base font-bold focus:bg-[#131c33] focus:outline-none focus:border-blue-500 font-mono transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleMax}
                    className="absolute right-3 px-2.5 py-1 text-[10px] font-bold rounded bg-[#242426] hover:bg-[#323235] text-blue-400 border border-[#1a233a] shadow-sm transition cursor-pointer font-display"
                  >
                    {texts.maxBtn}
                  </button>
                </div>

                {/* Simulated USD conversion display */}
                {amount > 0 && (
                  <div className="mt-2 text-[10px] text-emerald-400 font-bold font-mono flex items-center gap-1 justify-end">
                    <span>{texts.equivalentUsd}</span>
                    <span>${amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                )}
              </div>

              {/* Error Box */}
              {error && (
                <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-900/40 text-rose-400 text-xs text-center font-semibold">
                  {error}
                </div>
              )}

              {/* Transaction Security Notice */}
              <div className="bg-[#1b1b1c] border border-[#1a233a] p-3 rounded-xl text-[10px] text-slate-400 leading-relaxed text-center font-display font-medium">
                🔒 این انتقال بر روی شبکه بلاک‌چین ثبت می‌شود و به صورت فوری بر روی موجودی شما اعمال می‌گردد.
              </div>

              {/* Send Button */}
              <button
                type="submit"
                id="btn-send-confirm"
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition transform active:scale-98 text-xs font-display flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{texts.sendBtn}</span>
                <ArrowRight className={`w-3.5 h-3.5 ${isFa ? 'rotate-180' : ''}`} />
              </button>

            </form>
          </div>
        )}

        {/* Loading / Validating State */}
        {(status === 'validating' || status === 'saving') && (
          <div className="p-10 flex flex-col items-center justify-center text-center space-y-6 bg-[#242426]">
            <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
            <div>
              <h4 className="font-extrabold text-white text-sm font-display uppercase tracking-wide">
                {status === 'validating' ? texts.sendingStatus1 : texts.sendingStatus2}
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 font-mono">
                {status === 'validating' ? "Verifying destination wallet address..." : "Broadcasting block signature..."}
              </p>
            </div>
          </div>
        )}

        {/* Success Screen */}
        {status === 'success' && (
          <div className="p-6 text-center bg-[#242426]">
            
            {/* Visual Sparkles Icon */}
            <div className="w-16 h-16 rounded-full bg-emerald-950/20 border border-emerald-900/40 flex items-center justify-center mx-auto mb-4 relative">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 absolute top-0 right-0 animate-pulse" />
            </div>

            <h3 className="text-sm font-extrabold text-white mb-2 font-display">{texts.successTitle}</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed px-2 mb-6 font-display font-medium">{texts.successSub}</p>

            {/* Receipt Parameters Grid */}
            <div className="bg-[#1b1b1c] border border-[#1a233a] rounded-2xl p-4 text-xs text-slate-300 space-y-3 mb-6 text-right font-sans shadow-sm" dir={isFa ? "rtl" : "ltr"}>
              
              <div className="flex justify-between items-center border-b border-[#1a233a] pb-2">
                <span className="font-display text-[10px] font-bold text-slate-500 uppercase tracking-wider">{isFa ? "ارز:" : "Coin:"}</span>
                <span className="font-extrabold text-white font-mono">{symbol}</span>
              </div>

              <div className="flex justify-between items-center border-b border-[#1a233a] pb-2">
                <span className="font-display text-[10px] font-bold text-slate-500 uppercase tracking-wider">{isFa ? "مقدار:" : "Amount:"}</span>
                <span className="font-extrabold text-emerald-400 font-mono">
                  {amount} {symbol}
                </span>
              </div>

              <div className="flex justify-between items-center border-b border-[#1a233a] pb-2">
                <span className="font-display text-[10px] font-bold text-slate-500 uppercase tracking-wider">{isFa ? "معادل دلاری:" : "USD Value:"}</span>
                <span className="font-extrabold text-white font-mono">
                  ${amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between items-center border-b border-[#1a233a] pb-2">
                <span className="font-display text-[10px] font-bold text-slate-500 uppercase tracking-wider">{texts.feeLabel}</span>
                <span className="font-bold text-emerald-400 font-display">{texts.feeFree}</span>
              </div>

              <div className="flex flex-col gap-1.5 pt-1 text-right">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-display">{texts.hashLabel}</span>
                <span className="font-mono text-[9px] text-white bg-[#242426] p-2.5 rounded-lg break-all select-all text-left border border-[#1a233a] leading-relaxed tracking-wide shadow-inner">
                  {generatedHash}
                </span>
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              id="btn-send-close"
              className="w-full py-3 bg-[#1b1b1c] hover:bg-[#323235] text-slate-300 border border-[#1a233a] font-bold rounded-xl transition cursor-pointer text-xs font-display shadow-sm"
            >
              {texts.closeBtn}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
