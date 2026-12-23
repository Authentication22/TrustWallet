/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Wallet, Loader2, Sparkles, ArrowRight, RefreshCw } from 'lucide-react';
import { Language, CoinData, WalletState } from '../types';
import SimulatedQR from './SimulatedQR';
import { generateTxHash, generateAddressForCoin } from '../utils/cryptoUtils';

interface ReceiveModalProps {
  wallet: WalletState;
  coins: CoinData[];
  selectedSymbol: string;
  onClose: () => void;
  onReceiveSuccess: (coinSymbol: string, amount: number, sender: string, txHash: string) => Promise<void>;
  lang: Language;
}

const getMockSenderAddress = (coinSymbol: string): string => {
  switch (coinSymbol) {
    case 'BTC': return 'bc1q7y48h6p88vdx0a5e8f4t9g7u3w2z1m5x9k';
    case 'ETH':
    case 'BNB':
    case 'USDT': return '0x5c88df9ea0a9b3c704637363239a2beedc3195fc';
    case 'SOL': return 'SOL9Yx8z7WUXz7W9Yx8z7WUXz7W9Yx8z7WUXz7W';
    case 'TRX': return 'TX5XiRxbkncpkeTX5XiRxbkncpkeTX5XiRx';
    default: return '0x5c88df9ea0a9b3c704637363239a2beedc3195fc';
  }
};

export default function ReceiveModal({ wallet, coins, selectedSymbol, onClose, onReceiveSuccess, lang }: ReceiveModalProps) {
  const isFa = lang === 'fa';
  const [symbol, setSymbol] = useState(selectedSymbol);
  const [copied, setCopied] = useState(false);

  // Simulation states
  const [showSimulate, setShowSimulate] = useState(false);
  const [simulateAmount, setSimulateAmount] = useState("10.0");
  const [simulateSender, setSimulateSender] = useState("");
  const [simulateStatus, setSimulateStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [simulateError, setSimulateError] = useState<string | null>(null);
  const [generatedHash, setGeneratedHash] = useState("");

  const activeCoin = coins.find(c => c.symbol === symbol) || coins[0];
  const depositAddress = wallet.addresses[symbol] || generateAddressForCoin(wallet.walletId, symbol);

  useEffect(() => {
    setSimulateSender(getMockSenderAddress(symbol));
    setSimulateStatus('idle');
    setSimulateError(null);
  }, [symbol]);

  const texts = {
    title: isFa ? "دریافت ارز دیجیتال" : "Receive Crypto Assets",
    selectCoin: isFa ? "انتخاب ارز" : "Select Currency",
    addressLabel: isFa ? "آدرس واریز شما" : "Your Deposit Address",
    copyBtn: isFa ? "کپی آدرس" : "Copy Address",
    copied: isFa ? "آدرس کپی شد!" : "Copied!",
    disclaimer: isFa
      ? `فقط ${activeCoin?.nameFa || symbol} (${symbol}) را به این آدرس ارسال کنید. ارسال توکن‌های دیگر ممکن است منجر به از دست رفتن آن‌ها شود.`
      : `Send only ${activeCoin?.name || symbol} (${symbol}) to this address. Sending any other tokens may result in permanent loss of assets.`,
    demoNotice: isFa
      ? "🔒 آدرس فوق مربوط به شبکه اختصاصی و رمزنگاری‌شده شما بوده و تراکنش‌ها به صورت لحظه‌ای همگام‌سازی می‌شوند."
      : "🔒 Secure Deposit Address. Transactions are automatically verified and synchronized on the blockchain network.",
    closeBtn: isFa ? "بستن" : "Close",
    simulateTitle: isFa ? "شبیه‌سازی واریز به این والت" : "Simulate Deposit to This Wallet",
    simulateDesc: isFa ? "می‌توانید موجودی والت خود را در دیتابیس با شبیه‌سازی یک انتقال ورودی افزایش دهید." : "Increase your wallet balance in the database by simulating an incoming transaction.",
    senderLabel: isFa ? "آدرس کیف پول فرستنده" : "Sender Wallet Address",
    amountLabel: isFa ? "مقدار دریافتی" : "Amount to Receive",
    depositBtn: isFa ? "شارژ موجودی و واریز آزمایشی" : "Deposit & Charge Balance",
    loadingStatus: isFa ? "در حال تایید تراکنش در شبکه بلاکچین..." : "Confirming incoming block ledger transaction...",
    successTitle: isFa ? "شارژ حساب با موفقیت انجام شد!" : "Deposit Received Successfully!",
    successDesc: isFa ? "تراکنش واریزی دریافتی ثبت گردید و موجودی شما در دیتابیس افزایش یافت." : "The incoming transfer was registered. Your database balance is successfully updated.",
    errorAddress: isFa ? "آدرس معتبر نیست (حداقل ۲۰ کاراکتر)" : "Invalid address format (min 20 characters)",
    errorAmount: isFa ? "مقدار وارد شده نامعتبر است" : "Invalid amount to receive",
    txHashLabel: isFa ? "شناسه تراکنش ثبت شده:" : "Registered TxHash:"
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(depositAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulateError(null);

    const amountNum = parseFloat(simulateAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setSimulateError(texts.errorAmount);
      return;
    }

    if (simulateSender.trim().length < 20) {
      setSimulateError(texts.errorAddress);
      return;
    }

    setSimulateStatus('loading');
    await new Promise(resolve => setTimeout(resolve, 1200));

    const txHash = generateTxHash();
    setGeneratedHash(txHash);

    try {
      await onReceiveSuccess(symbol, amountNum, simulateSender.trim(), txHash);
      setSimulateStatus('success');
    } catch (err) {
      setSimulateError(isFa ? "خطا در برقراری ارتباط با فایربیس" : "Firebase synchronization error");
      setSimulateStatus('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 font-sans overflow-y-auto" dir={isFa ? "rtl" : "ltr"}>
      <div className="bg-[#242426] border border-[#1a233a] rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl relative my-auto">
        
        {/* Close button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#1b1b1c] text-slate-400 hover:text-white hover:bg-[#323235] transition cursor-pointer z-10 border border-[#1a233a]"
        >
          <X className="w-4 h-4" />
        </button>
 
        <div className="p-6">
          {/* Header */}
          <h3 className="text-sm font-extrabold text-white mb-6 flex items-center gap-2 font-display uppercase tracking-wide">
            <Wallet className="w-4 h-4 text-blue-400" />
            <span>{texts.title}</span>
          </h3>
 
          {/* Coin selector */}
          <div className="mb-6">
            <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider font-display">{texts.selectCoin}</label>
            <div className="grid grid-cols-3 gap-2">
              {coins.map((coin) => (
                <button
                  key={coin.symbol}
                  onClick={() => {
                    setSymbol(coin.symbol);
                    setCopied(false);
                  }}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition cursor-pointer ${
                    symbol === coin.symbol 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                    : 'bg-[#1b1b1c] border-[#1a233a] text-slate-400 hover:bg-[#323235] hover:border-[#1e2d4d]'
                  }`}
                >
                  <span className="text-xs font-extrabold font-mono">{coin.symbol}</span>
                  <span className="text-[9px] opacity-75 mt-0.5 font-display">{isFa ? coin.nameFa : coin.name}</span>
                </button>
              ))}
            </div>
          </div>
 
          {/* QR and Details */}
          <div className="flex flex-col items-center justify-center py-4 bg-[#1b1b1c] rounded-2xl border border-[#1a233a] p-4 shadow-inner">
            
            {/* Deterministic QR Graphic */}
            <div className="mb-4">
              <SimulatedQR value={depositAddress} size={130} />
            </div>
 
            {/* Network Badge */}
            <div className="px-2.5 py-1 rounded bg-blue-950/40 border border-blue-900/40 text-blue-400 text-[9px] font-bold font-mono mb-3 tracking-wider">
              {symbol} MAIN NETWORK
            </div>
 
            {/* Address Input Copy Box */}
            <div className="w-full relative mb-4">
              <div className="w-full text-center bg-[#242426] border border-[#1a233a] px-4 py-3 rounded-xl font-mono text-[10px] md:text-xs text-white break-all select-all shadow-sm">
                {depositAddress}
              </div>
            </div>
 
            {/* Copy button */}
            <button
              onClick={handleCopy}
              id="btn-copy-receive-address"
              className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer w-full font-display"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 animate-pulse" />
                  <span>{texts.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{texts.copyBtn}</span>
                </>
              )}
            </button>
          </div>

          {/* SIMULATE INCOME TRANSFER BOX (Interactive recharge) */}
          <div className="mt-4 border border-[#1a233a] bg-[#1b1b1c] rounded-2xl overflow-hidden">
            <button 
              type="button"
              onClick={() => setShowSimulate(!showSimulate)}
              className="w-full px-4 py-3 flex justify-between items-center text-xs font-bold text-emerald-400 hover:bg-[#242426] transition cursor-pointer font-display border-b border-[#1a233a]/50"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 animate-pulse" />
                {texts.simulateTitle}
              </span>
              <span className="text-slate-500 font-mono text-[10px]">{showSimulate ? "▲" : "▼"}</span>
            </button>

            {showSimulate && (
              <div className="p-4 space-y-4">
                {simulateStatus === 'idle' && (
                  <form onSubmit={handleSimulateDeposit} className="space-y-3.5 text-right" dir={isFa ? "rtl" : "ltr"}>
                    <p className="text-[10px] text-slate-400 leading-relaxed font-display">
                      {texts.simulateDesc}
                    </p>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider font-display">
                        {texts.amountLabel} ({symbol})
                      </label>
                      <input 
                        type="number"
                        step="any"
                        value={simulateAmount}
                        onChange={(e) => setSimulateAmount(e.target.value)}
                        className="w-full px-3 py-2 bg-[#242426] border border-[#1a233a] rounded-xl text-white text-xs font-bold font-mono focus:outline-none focus:border-blue-500"
                        placeholder="1.50"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider font-display text-right">
                        {texts.senderLabel}
                      </label>
                      <input 
                        type="text"
                        value={simulateSender}
                        onChange={(e) => setSimulateSender(e.target.value)}
                        className="w-full px-3 py-2 bg-[#242426] border border-[#1a233a] rounded-xl text-white text-[10px] font-mono focus:outline-none focus:border-blue-500 text-left"
                        placeholder="Sender address"
                        required
                      />
                    </div>

                    {simulateError && (
                      <div className="p-2.5 rounded-lg bg-rose-950/25 border border-rose-900/40 text-rose-400 text-[10px] font-semibold text-center">
                        {simulateError}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition active:scale-95 font-display flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>{texts.depositBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5 animate-bounce-horizontal" />
                    </button>
                  </form>
                )}

                {simulateStatus === 'loading' && (
                  <div className="py-4 flex flex-col items-center justify-center text-center space-y-3">
                    <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
                    <p className="text-[10px] font-bold text-slate-300 font-display">{texts.loadingStatus}</p>
                  </div>
                )}

                {simulateStatus === 'success' && (
                  <div className="py-2 text-center space-y-3" dir={isFa ? "rtl" : "ltr"}>
                    <div className="w-10 h-10 rounded-full bg-emerald-950/40 border border-emerald-900/50 flex items-center justify-center mx-auto mb-2">
                      <Check className="w-5 h-5 text-emerald-400" />
                    </div>
                    <h4 className="text-xs font-bold text-white text-center font-display">{texts.successTitle}</h4>
                    <p className="text-[10px] text-slate-400 leading-relaxed font-display text-center">{texts.successDesc}</p>
                    
                    <div className="bg-[#242426] border border-[#1a233a] rounded-xl p-3 text-[10px] space-y-2 text-right">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">{isFa ? "مقدار واریز:" : "Deposit amount:"}</span>
                        <span className="font-bold text-emerald-400 font-mono">+{simulateAmount} {symbol}</span>
                      </div>
                      <div className="flex flex-col gap-1 text-right pt-1.5 border-t border-[#1a233a]/40">
                        <span className="text-slate-500 font-display">{texts.txHashLabel}</span>
                        <span className="font-mono text-[8px] text-slate-300 bg-[#1b1b1c] p-2 rounded border border-[#1a233a]/50 break-all text-left">
                          {generatedHash}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSimulateStatus('idle')}
                      className="w-full py-1.5 bg-[#242426] hover:bg-[#323235] text-slate-300 border border-[#1a233a] rounded-lg text-[10px] font-bold transition font-display cursor-pointer"
                    >
                      {isFa ? "واریز مجدد" : "Deposit Again"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
 
          {/* Description / Disclaimer */}
          <div className="mt-5 space-y-3">
            <p className="text-[10px] md:text-xs text-slate-400 leading-relaxed text-center font-display font-medium">
              {texts.disclaimer}
            </p>
            <div className="p-2.5 rounded-lg bg-[#1b1b1c] border border-[#1a233a] text-[10px] text-slate-300 text-center font-semibold leading-relaxed font-display">
              {texts.demoNotice}
            </div>
          </div>
 
          {/* Close button */}
          <div className="mt-6">
            <button
              onClick={onClose}
              id="btn-receive-close"
              className="w-full py-3 bg-[#1b1b1c] hover:bg-[#323235] text-slate-300 border border-[#1a233a] font-bold rounded-xl transition cursor-pointer text-xs font-display"
            >
              {texts.closeBtn}
            </button>
          </div>
 
        </div>
 
      </div>
    </div>
  );
}
