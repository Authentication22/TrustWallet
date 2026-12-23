/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Copy, Check, ArrowLeft, ArrowRight, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { Language } from '../types';

interface MnemonicDisplayProps {
  mnemonic: string;
  onConfirm: (walletName: string) => void;
  onBack: () => void;
  lang: Language;
}

export default function MnemonicDisplay({ mnemonic, onConfirm, onBack, lang }: MnemonicDisplayProps) {
  const isFa = lang === 'fa';
  const [copied, setCopied] = useState(false);
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const [reveal, setReveal] = useState(true);
  const [walletName, setWalletName] = useState("");

  const words = mnemonic.split(' ');

  const texts = {
    title: isFa ? "عبارت بازیابی ۱۲ کلمه‌ای شما" : "Your 12-Word Recovery Phrase",
    warningTitle: isFa ? "⚠️ هشدار امنیتی بسیار مهم" : "⚠️ Extremely Important Security Warning",
    warningDesc: isFa
      ? "این کلمات را با دقت بالا یادداشت کنید. این کلمات به عنوان کلید خصوصی بازیابی ولت شما عمل می‌کنند. هر بار که این ۱۲ کلمه را وارد کنید، دارایی‌ها و تاریخچه تراکنش‌های والت شما مستقیماً از شبکه امن فایربیس بازیابی و بارگذاری می‌شوند."
      : "Write down these words carefully. They act as your private recovery key. Every time you enter these exact 12 words, this wallet's balances and transaction history will be fetched securely from the Firestore database.",
    copyBtn: isFa ? "کپی کردن کلمات" : "Copy to Clipboard",
    copied: isFa ? "کپی شد!" : "Copied!",
    checkboxLabel: isFa 
      ? "من کلمات بازیابی را در جای امنی یادداشت کرده‌ام." 
      : "I have written down these words and stored them safely.",
    walletNameLabel: isFa ? "نام کیف پول شما (اختیاری)" : "Your Wallet Name (Optional)",
    walletNamePlaceholder: isFa ? "مثال: کیف پول اصلی من" : "e.g. My Main Wallet",
    backBtn: isFa ? "بازگشت" : "Back",
    continueBtn: isFa ? "ایجاد و ورود به والت" : "Create & Enter Wallet",
    hideBtn: isFa ? "مخفی کردن کلمات" : "Hide words",
    revealBtn: isFa ? "نمایش کلمات" : "Show words"
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(mnemonic);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#1b1b1c] text-slate-100 font-sans relative" dir={isFa ? "rtl" : "ltr"}>
      
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-[#1a233a] bg-[#1b1b1c] sticky top-0 z-10">
        <button 
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-[#323235] text-slate-400 hover:text-white transition cursor-pointer border border-[#1a233a]"
        >
          <ArrowLeft className={`w-4 h-4 ${isFa ? 'rotate-180' : ''}`} />
        </button>
        <h2 className="text-sm font-medium text-white font-display">{texts.title}</h2>
      </div>

      <div className="flex-1 max-w-xl mx-auto w-full px-6 py-10 flex flex-col justify-between relative z-10">
        <div>
          {/* Top warning panel */}
          <div className="bg-rose-950/20 border border-rose-900/40 p-4.5 rounded-2xl text-rose-300 text-xs leading-relaxed mb-8">
            <h3 className="font-medium flex items-center gap-2 mb-1.5 font-display text-rose-400">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{texts.warningTitle}</span>
            </h3>
            <p className="opacity-90 font-medium">{texts.warningDesc}</p>
          </div>

          {/* Reveal toggle */}
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setReveal(!reveal)}
              className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1.5 cursor-pointer font-medium transition"
            >
              {reveal ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{texts.hideBtn}</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>{texts.revealBtn}</span>
                </>
              )}
            </button>
          </div>

          {/* 12-word grid */}
          <div className="relative">
            <div className={`grid grid-cols-3 gap-3 p-5 rounded-2xl bg-[#242426] border border-[#1a233a] transition-all duration-300 ${!reveal ? 'blur-md select-none opacity-40' : ''}`}>
              {words.map((word, idx) => (
                <div 
                  key={idx} 
                  className="flex items-center gap-2.5 px-3 py-3 rounded-xl bg-[#1b1b1c] border border-[#1a233a] hover:border-blue-500/20 transition-all shadow-sm"
                >
                  <span className="text-[10px] font-medium font-mono text-blue-400 bg-blue-500/10 w-5.5 h-5.5 rounded-full flex items-center justify-center shrink-0 border border-blue-500/15">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-medium tracking-wide text-white select-all font-mono">
                    {word}
                  </span>
                </div>
              ))}
            </div>

            {!reveal && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  onClick={() => setReveal(true)}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-xl shadow-md transition cursor-pointer active:scale-95 font-display"
                >
                  {texts.revealBtn}
                </button>
              </div>
            )}
          </div>

          {/* Copy button */}
          <div className="flex justify-center mt-6">
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#242426] border border-[#1a233a] hover:bg-[#323235] transition text-xs font-medium cursor-pointer active:scale-95 text-slate-300 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span className="text-emerald-400 font-display">{texts.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-blue-400" />
                  <span className="font-display">{texts.copyBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Checkbox and Confirm button */}
        <div className="mt-8 pt-6 border-t border-[#1a233a]">
          <div className="mb-6">
            <label className="block text-xs text-slate-400 mb-2 font-medium">
              {texts.walletNameLabel}
            </label>
            <input
              type="text"
              value={walletName}
              onChange={(e) => setWalletName(e.target.value)}
              placeholder={texts.walletNamePlaceholder}
              className="w-full bg-[#1b1b1c] text-white text-sm px-4 py-3.5 rounded-xl border border-[#1a233a] focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 outline-none transition"
              dir="auto"
            />
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#242426] hover:bg-[#323235] cursor-pointer select-none mb-6 border border-[#1a233a] transition">
            <input 
              type="checkbox"
              checked={hasConfirmed}
              onChange={(e) => setHasConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-blue-600 rounded cursor-pointer shrink-0 border-slate-700"
            />
            <span className="text-xs text-slate-300 leading-relaxed font-medium">
              {texts.checkboxLabel}
            </span>
          </label>

          <button
            onClick={() => onConfirm(walletName.trim())}
            disabled={!hasConfirmed}
            id="btn-confirm-mnemonic"
            className={`w-full py-4 rounded-xl font-medium flex items-center justify-center gap-2 transition font-display cursor-pointer ${
              hasConfirmed 
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md active:scale-98 hover:scale-[1.01]' 
                : 'bg-[#242426] text-slate-500 border border-[#1a233a] cursor-not-allowed opacity-60'
            }`}
          >
            <span>{texts.continueBtn}</span>
            <ArrowRight className={`w-4 h-4 ${isFa ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
