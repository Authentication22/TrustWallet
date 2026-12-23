/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, ArrowUpDown, Loader2, RefreshCw, CheckCircle2, Sparkles } from 'lucide-react';
import { Language, CoinData } from '../types';
import { generateTxHash } from '../utils/cryptoUtils';

interface SwapModalProps {
  coins: CoinData[];
  onClose: () => void;
  onSwapSuccess: (fromSymbol: string, toSymbol: string, fromAmount: number, toAmount: number, txHash: string) => Promise<void>;
  lang: Language;
}

export default function SwapModal({ coins, onClose, onSwapSuccess, lang }: SwapModalProps) {
  const isFa = lang === 'fa';
  const [fromSymbol, setFromSymbol] = useState("ETH");
  const [toSymbol, setToSymbol] = useState("USDT");
  const [fromAmountStr, setFromAmountStr] = useState("");
  const [status, setStatus] = useState<'idle' | 'validating' | 'saving' | 'success'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [generatedHash, setGeneratedHash] = useState("");

  const fromCoin = coins.find(c => c.symbol === fromSymbol) || coins[0];
  const toCoin = coins.find(c => c.symbol === toSymbol) || coins[1];

  const fromAmount = parseFloat(fromAmountStr) || 0;
  
  // Calculate exchange rate
  // rate = fromCoin.priceUsd / toCoin.priceUsd
  const rate = fromCoin.priceUsd / toCoin.priceUsd;
  const toAmount = fromAmount * rate;

  const texts = {
    title: isFa ? "تبدیل فوری ارزها (Swap)" : "Instant Token Swap (EVM/BSC)",
    fromLabel: isFa ? "پرداخت می‌کنید (From)" : "You Pay (From)",
    toLabel: isFa ? "دریافت می‌کنید (To)" : "You Receive (To)",
    balance: isFa ? "موجودی:" : "Balance:",
    maxBtn: isFa ? "حداکثر" : "MAX",
    rateLabel: isFa ? "نرخ تبدیل شبکه:" : "Exchange Rate:",
    errorSame: isFa ? "نمی‌توانید یک ارز را به خودش تبدیل کنید!" : "Cannot swap a token to itself!",
    errorAmount: isFa ? "مقدار وارد شده نامعتبر است" : "Invalid amount entered",
    errorBalance: isFa ? "موجودی ارز پرداختی کافی نیست" : "Insufficient funds in pay balance",
    swapBtn: isFa ? "تأیید و تبدیل فوری" : "Approve & Swap Instant",
    loading1: isFa ? "در حال دریافت نرخ‌های زنده شبکه..." : "Fetching real-time exchange rates...",
    loading2: isFa ? "در حال به‌روزرسانی مانده حساب..." : "Executing transaction block on ledger...",
    successTitle: isFa ? "تبدیل با موفقیت انجام شد!" : "Instant Swap Successful!",
    successSub: isFa
      ? "تراکنش با موفقیت انجام شد و موجودی کیف پول شما تغییر یافت."
      : "Your wallet balances have been updated and synced successfully with the ledger.",
    feeLabel: isFa ? "کارمزد تبدیل (بدون اسلیپیج):" : "Slippage & Swap Fee:",
    feeFree: isFa ? "رایگان" : "0% (Zero Fee)",
    closeBtn: isFa ? "بستن" : "Close"
  };

  const handleMax = () => {
    setFromAmountStr(fromCoin.balance.toString());
    setError(null);
  };

  const handleSwapDirection = () => {
    setFromSymbol(toSymbol);
    setToSymbol(fromSymbol);
    setFromAmountStr("");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fromSymbol === toSymbol) {
      setError(texts.errorSame);
      return;
    }

    if (fromAmount <= 0 || isNaN(fromAmount)) {
      setError(texts.errorAmount);
      return;
    }

    if (fromAmount > fromCoin.balance) {
      setError(texts.errorBalance);
      return;
    }

    // Step 1: Simulated Analysis
    setStatus('validating');
    await new Promise(r => setTimeout(r, 1200));

    // Step 2: Saving to DB
    setStatus('saving');
    const txHash = generateTxHash();
    setGeneratedHash(txHash);

    try {
      await onSwapSuccess(fromSymbol, toSymbol, fromAmount, toAmount, txHash);
      setStatus('success');
    } catch (err) {
      setError(isFa ? "خطا در ارتباط با دیتابیس فایربیس" : "Failed to sync balances with Firebase");
      setStatus('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 font-sans overflow-y-auto" dir={isFa ? "rtl" : "ltr"}>
      <div className="bg-[#242426] border border-[#1a233a] rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl relative my-auto">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#1b1b1c] text-slate-400 hover:text-white hover:bg-[#323235] transition cursor-pointer z-10 border border-[#1a233a]"
        >
          <X className="w-4 h-4" />
        </button>

        {status === 'idle' && (
          <div className="p-6">
            <h3 className="text-sm font-medium text-white mb-6 flex items-center gap-2 font-display uppercase tracking-wide">
              <RefreshCw className="w-4 h-4 text-purple-400 animate-spin" />
              <span>{texts.title}</span>
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Pay block (FROM) */}
              <div className="bg-[#1b1b1c] p-4 rounded-2xl border border-[#1a233a] shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-display">{texts.fromLabel}</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {texts.balance} <span className="text-slate-200 font-medium">{fromCoin.balance.toLocaleString()}</span>
                  </span>
                </div>

                <div className="flex gap-3 items-center">
                  <select
                    value={fromSymbol}
                    onChange={(e) => {
                      setFromSymbol(e.target.value);
                      setError(null);
                    }}
                    className="bg-[#242426] text-white border border-[#1a233a] rounded-xl px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:border-purple-600 cursor-pointer font-display shadow-sm"
                  >
                    {coins.map(c => (
                      <option key={c.symbol} value={c.symbol}>{c.symbol} - {isFa ? c.nameFa : c.name}</option>
                    ))}
                  </select>

                  <div className="relative flex-1">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={fromAmountStr}
                      onChange={(e) => {
                        setFromAmountStr(e.target.value);
                        setError(null);
                      }}
                      placeholder="0.00"
                      className="w-full pl-3 pr-14 py-2 bg-[#242426] border border-[#1a233a] rounded-xl text-white text-sm md:text-base font-medium focus:outline-none focus:border-purple-600 font-mono shadow-inner"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleMax}
                      className="absolute right-2 top-2 px-2 py-0.5 text-[10px] font-medium rounded bg-[#242426] text-purple-400 border border-[#1a233a] hover:bg-[#323235] cursor-pointer font-display shadow-sm"
                    >
                      {texts.maxBtn}
                    </button>
                  </div>
                </div>
              </div>

              {/* Swap direction toggle graphic */}
              <div className="flex justify-center -my-2.5 relative z-10">
                <button
                  type="button"
                  onClick={handleSwapDirection}
                  className="p-2.5 rounded-full bg-[#242426] border border-[#1a233a] text-purple-400 hover:text-purple-300 hover:bg-[#323235] transition shadow-md hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
              </div>

              {/* Receive block (TO) */}
              <div className="bg-[#1b1b1c] p-4 rounded-2xl border border-[#1a233a] shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-display">{texts.toLabel}</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {texts.balance} <span className="text-slate-200 font-medium">{toCoin.balance.toLocaleString()}</span>
                  </span>
                </div>

                <div className="flex gap-3 items-center">
                  <select
                    value={toSymbol}
                    onChange={(e) => {
                      setToSymbol(e.target.value);
                      setError(null);
                    }}
                    className="bg-[#242426] text-white border border-[#1a233a] rounded-xl px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:border-purple-600 cursor-pointer font-display shadow-sm"
                  >
                    {coins.map(c => (
                      <option key={c.symbol} value={c.symbol}>{c.symbol} - {isFa ? c.nameFa : c.name}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={toAmount > 0 ? toAmount.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 }) : ""}
                    disabled
                    placeholder="0.00"
                    className="flex-1 px-3 py-2 bg-[#242426]/60 border border-[#1a233a] rounded-xl text-slate-400 text-sm md:text-base font-medium font-mono cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Exchange rate summary */}
              {fromSymbol !== toSymbol && (
                <div className="flex justify-between items-center px-3 py-2 bg-[#1b1b1c] border border-[#1a233a] rounded-xl text-[10px] text-slate-300 font-mono shadow-inner">
                  <span className="font-display text-[9px] font-medium text-slate-500 uppercase tracking-wider">{texts.rateLabel}</span>
                  <span className="text-white font-medium">
                    1 {fromSymbol} = {rate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })} {toSymbol}
                  </span>
                </div>
              )}

              {/* Error Box */}
              {error && (
                <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-900/40 text-rose-400 text-xs text-center font-medium">
                  {error}
                </div>
              )}

              {/* Action Button */}
              <button
                type="submit"
                id="btn-swap-confirm"
                className="w-full py-3.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-md transition transform active:scale-98 text-xs font-display flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{texts.swapBtn}</span>
              </button>

            </form>
          </div>
        )}

        {/* Loading details */}
        {(status === 'validating' || status === 'saving') && (
          <div className="p-10 flex flex-col items-center justify-center text-center space-y-6 bg-[#242426]">
            <Loader2 className="w-10 h-10 text-purple-400 animate-spin" />
            <div>
              <h4 className="font-medium text-white text-sm font-display uppercase tracking-wide">
                {status === 'validating' ? texts.loading1 : texts.loading2}
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 font-mono">
                {status === 'validating' ? "Checking slippage and pool liquidity..." : "Updating ledger signatures..."}
              </p>
            </div>
          </div>
        )}

        {/* Success */}
        {status === 'success' && (
          <div className="p-6 text-center bg-[#242426]">
            
            <div className="w-16 h-16 rounded-full bg-purple-950/20 border border-purple-900/40 flex items-center justify-center mx-auto mb-4 relative">
              <CheckCircle2 className="w-8 h-8 text-purple-400" />
              <Sparkles className="w-3.5 h-3.5 text-purple-400 absolute top-0 right-0 animate-pulse" />
            </div>

            <h3 className="text-sm font-medium text-white mb-2 font-display">{texts.successTitle}</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed px-2 mb-6 font-display font-medium">{texts.successSub}</p>

            <div className="bg-[#1b1b1c] border border-[#1a233a] rounded-2xl p-4 text-xs text-slate-300 space-y-3 mb-6 text-right font-sans shadow-sm" dir={isFa ? "rtl" : "ltr"}>
              
              <div className="flex justify-between items-center border-b border-[#1a233a] pb-2">
                <span className="font-display text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isFa ? "پرداختی شما:" : "You Swapped:"}</span>
                <span className="font-medium text-rose-400 font-mono">{fromAmount} {fromSymbol}</span>
              </div>

              <div className="flex justify-between items-center border-b border-[#1a233a] pb-2">
                <span className="font-display text-[10px] font-medium text-slate-500 uppercase tracking-wider">{isFa ? "دریافت شما:" : "You Received:"}</span>
                <span className="font-medium text-emerald-400 font-mono">
                  {toAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })} {toSymbol}
                </span>
              </div>

              <div className="flex justify-between items-center border-b border-[#1a233a] pb-2">
                <span className="font-display text-[10px] font-medium text-slate-500 uppercase tracking-wider">{texts.feeLabel}</span>
                <span className="font-medium text-emerald-400 font-display">{texts.feeFree}</span>
              </div>

              <div className="flex flex-col gap-1.5 pt-1 text-right">
                <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-display">{isFa ? "شناسه تراکنش (TxHash):" : "TxHash:"}</span>
                <span className="font-mono text-[9px] text-white bg-[#242426] p-2.5 rounded-lg break-all select-all text-left border border-[#1a233a] leading-relaxed tracking-wide shadow-inner">
                  {generatedHash}
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              id="btn-swap-close"
              className="w-full py-3 bg-[#1b1b1c] hover:bg-[#323235] text-slate-300 border border-[#1a233a] font-medium rounded-xl transition cursor-pointer text-xs font-display shadow-sm"
            >
              {texts.closeBtn}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
