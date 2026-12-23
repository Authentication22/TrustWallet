/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, Flame, Coins, Database, RefreshCw, Languages } from 'lucide-react';
import { Language } from '../types';

interface WalletWelcomeProps {
  onSelectCreate: () => void;
  onSelectImport: () => void;
  lang: Language;
  onToggleLang: () => void;
}

export default function WalletWelcome({ onSelectCreate, onSelectImport, lang, onToggleLang }: WalletWelcomeProps) {
  const isFa = lang === 'fa';

  const texts = {
    title: isFa ? "کیف پول تراست ولت" : "Trust Wallet",
    subtitle: isFa 
      ? "کیف پول امن، سریع و غیرمتمرکز بر روی شبکه بومی فایربیس" 
      : "Secure, fast, and decentralized wallet powered by Firebase Infrastructure",
    disclaimerTitle: isFa ? "🔒 سیستم امنیتی و همگام‌سازی" : "🔒 Secure Sync & Protection",
    disclaimerDesc: isFa
      ? "این نرم‌افزار مجهز به سیستم رمزنگاری پیشرفته بوده و تمام کلمات کلیدی، تراکنش‌ها و موجودی شما به صورت کاملاً اختصاصی و محافظت‌شده در بستر ابری فایر استور همگام‌سازی و ذخیره می‌گردد."
      : "Our wallet utilizes advanced cryptography. All recovery phrases, asset balances, and transactions are synchronized and protected using highly secure cloud-hosted Firestore database infrastructure.",
    createBtn: isFa ? "ساخت یک کیف پول جدید" : "Create a new wallet",
    importBtn: isFa ? "من از قبل کیف پول دارم" : "I already have a wallet",
    importSub: isFa ? "وارد کردن با کلمات ۱۲ تایی بازیابی" : "Import with a 12-word recovery phrase",
    featuresTitle: isFa ? "ویژگی‌های کلیدی کیف پول" : "Core Features",
    feature1Title: isFa ? "بازیابی قطعی و امن" : "Deterministic Secure Recovery",
    feature1Desc: isFa 
      ? "کلمات ۱۲ گانه بازیابی، حساب اختصاصی شما را در شبکه با حداکثر امنیت فراخوانی می‌کنند." 
      : "Your unique 12-word phrase generates and retrieves your specific wallet address and balances securely.",
    feature2Title: isFa ? "تراکنش‌های آنی و انتقال" : "Instant Transactions & Transfers",
    feature2Desc: isFa 
      ? "انجام فرآیندهای ارسال، دریافت و تبدیل (Swap) به صورت لحظه‌ای و با کارمزد صفر." 
      : "Highly optimized send, receive, and swap operations with immediate real-time balance updates.",
    feature3Title: isFa ? "همگام‌سازی ابری فایربیس" : "Firebase Real-time Sync",
    feature3Desc: isFa 
      ? "موجودی و تاریخچه انتقال شما به طور دائمی و ایمن در فضای ابری فایر استور همگام‌سازی می‌شود." 
      : "Your assets and transfer logs are synced persistently and securely in Firestore cloud database.",
    feature4Title: isFa ? "رابط کاربری بومی تراست ولت" : "Native Trust Wallet Interface",
    feature4Desc: isFa 
      ? "رابط کاربری چشم‌نواز سرمه‌ای رنگ با پشتیبانی کامل از زبان فارسی و انگلیسی." 
      : "Premium dark-blue aesthetic matching the native Trust Wallet, with multi-language support."
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#1b1b1c] text-slate-100 font-sans relative" dir={isFa ? "rtl" : "ltr"}>
      
      {/* Top Header Controls */}
      <div className="flex justify-between items-center px-6 py-4 border-b border-[#1a233a] bg-[#1b1b1c] sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-md border border-blue-500/25">
            <ShieldCheck className="w-5.5 h-5.5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-medium tracking-wider text-white font-display">TRUST WALLET</h1>
            <p className="text-[9px] text-emerald-400 font-mono tracking-widest">SECURED CORE V1.2</p>
          </div>
        </div>

        <button 
          onClick={onToggleLang}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#242426] border border-[#1a233a] hover:bg-[#323235] transition text-xs font-medium cursor-pointer text-slate-300 hover:text-white"
        >
          <Languages className="w-3.5 h-3.5 text-blue-400" />
          <span>{isFa ? "English" : "فارسی"}</span>
        </button>
      </div>

      {/* Main Hero Layout */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-6 py-12 flex flex-col items-center justify-center relative z-10">
        
        {/* Shield graphic */}
        <div className="relative mb-8">
          <div className="w-24 h-24 rounded-3xl bg-blue-600 flex items-center justify-center shadow-lg relative border border-blue-500">
            <ShieldCheck className="w-12 h-12 text-white" />
            <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white text-[8px] px-2 py-0.5 rounded-full font-medium uppercase tracking-wider shadow border border-emerald-500">
              FIRESTORE
            </div>
          </div>
        </div>

        {/* Hero Headlines */}
        <div className="text-center max-w-xl mb-10">
          <h2 className="text-3xl md:text-4xl font-medium text-white tracking-tight mb-3 font-display">
            {texts.title}
          </h2>
          <p className="text-slate-400 text-sm md:text-base leading-relaxed font-medium">
            {texts.subtitle}
          </p>
        </div>

        {/* Disclaimer Banner */}
        <div className="w-full mb-10 bg-[#242426] border border-[#1a233a] p-4.5 rounded-2xl text-slate-300 text-xs md:text-sm leading-relaxed max-w-2xl shadow-lg">
          <p className="font-medium mb-1.5 flex items-center gap-2 text-white font-display">
            <span>{texts.disclaimerTitle}</span>
          </p>
          <p className="opacity-95 font-medium">{texts.disclaimerDesc}</p>
        </div>

        {/* Action Buttons */}
        <div className="w-full max-w-sm flex flex-col gap-4 mb-14">
          <button
            onClick={onSelectCreate}
            id="btn-create-wallet"
            className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl shadow-md transition-all transform hover:scale-[1.01] active:scale-99 text-sm md:text-base cursor-pointer text-center font-display"
          >
            {texts.createBtn}
          </button>

          <button
            onClick={onSelectImport}
            id="btn-import-wallet"
            className="w-full py-3 px-6 bg-[#242426] hover:bg-[#323235] text-slate-300 border border-[#1a233a] font-medium rounded-xl transition-all transform hover:scale-[1.01] active:scale-99 text-sm md:text-base cursor-pointer text-center"
          >
            <div className="font-display text-white">{texts.importBtn}</div>
            <div className="text-[10px] text-slate-400 font-normal mt-1">{texts.importSub}</div>
          </button>
        </div>

        {/* Features Grid */}
        <div className="w-full border-t border-[#1a233a] pt-12">
          <h3 className="text-center text-xs font-medium uppercase tracking-widest text-slate-500 mb-8 font-display">
            {texts.featuresTitle}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div className="flex gap-4 p-5 rounded-2xl border border-[#1a233a] bg-[#242426] transition hover:bg-[#323235]">
              <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center shrink-0 border border-blue-500/20">
                <RefreshCw className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h4 className="font-medium text-white text-sm mb-1 font-display">{texts.feature1Title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed font-medium">{texts.feature1Desc}</p>
              </div>
            </div>

            <div className="flex gap-4 p-5 rounded-2xl border border-[#1a233a] bg-[#242426] transition hover:bg-[#323235]">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0 border border-purple-500/20">
                <Coins className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h4 className="font-medium text-white text-sm mb-1 font-display">{texts.feature2Title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed font-medium">{texts.feature2Desc}</p>
              </div>
            </div>

            <div className="flex gap-4 p-5 rounded-2xl border border-[#1a233a] bg-[#242426] transition hover:bg-[#323235]">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
                <Database className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h4 className="font-medium text-white text-sm mb-1 font-display">{texts.feature3Title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed font-medium">{texts.feature3Desc}</p>
              </div>
            </div>

            <div className="flex gap-4 p-5 rounded-2xl border border-[#1a233a] bg-[#242426] transition hover:bg-[#323235]">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0 border border-amber-500/20">
                <Flame className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h4 className="font-medium text-white text-sm mb-1 font-display">{texts.feature4Title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed font-medium">{texts.feature4Desc}</p>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Footer copyright */}
      <div className="py-6 border-t border-[#1a233a] text-center text-[11px] text-slate-400 bg-[#242426]">
        <p>© {new Date().getFullYear()} Trust Wallet. Secured & Encrypted with Enterprise Cloud Sync.</p>
      </div>
    </div>
  );
}
