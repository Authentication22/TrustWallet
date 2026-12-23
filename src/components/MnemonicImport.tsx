/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Clipboard, Trash2, KeyRound } from 'lucide-react';
import { Language } from '../types';
import { parseMnemonic } from '../utils/cryptoUtils';

interface MnemonicImportProps {
  onImport: (mnemonic: string) => void;
  onBack: () => void;
  lang: Language;
}

export default function MnemonicImport({ onImport, onBack, lang }: MnemonicImportProps) {
  const isFa = lang === 'fa';
  const [inputs, setInputs] = useState<string[]>(Array(12).fill(""));
  const [error, setError] = useState<string | null>(null);

  const texts = {
    title: isFa ? "وارد کردن عبارت بازیابی ۱۲ کلمه‌ای" : "Import Recovery Phrase",
    desc: isFa
      ? "برای بازیابی یا ورود به والت خود، ۱۲ کلمه خود را به ترتیب درست وارد کنید."
      : "To restore or enter your wallet, enter your 12 recovery words in the correct order.",
    inputPlaceholder: isFa ? "کلمه" : "word",
    pasteBtn: isFa ? "جایگذاری کل عبارت" : "Paste full phrase",
    clearBtn: isFa ? "پاک کردن همه" : "Clear All",
    importBtn: isFa ? "بارگذاری و ورود" : "Load & Enter Wallet",
    errorEmpty: isFa ? "لطفاً تمام ۱۲ کلمه را وارد کنید." : "Please fill in all 12 recovery words.",
    errorInvalid: isFa ? "برخی کلمات نامعتبر هستند. کلمات انگلیسی معتبر وارد کنید." : "Some words are invalid. Please check your spelling.",
    backBtn: isFa ? "بازگشت" : "Back"
  };

  const handleInputChange = (index: number, val: string) => {
    const updated = [...inputs];
    // Filter input to letters only
    updated[index] = val.trim().toLowerCase().replace(/[^a-z]/g, "");
    setInputs(updated);
    setError(null);
  };

  // Auto-focus to next input on Enter or Space
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && inputs[index]) {
      e.preventDefault();
      const nextInput = document.getElementById(`word-input-${index + 1}`);
      if (nextInput) {
        nextInput.focus();
      }
    }
  };

  const handlePasteFull = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const words = parseMnemonic(text);
      if (words.length >= 12) {
        const updated = words.slice(0, 12);
        setInputs(updated);
        setError(null);
      } else if (words.length > 0) {
        // Paste whatever we have starting from first input
        const updated = [...inputs];
        for (let i = 0; i < Math.min(words.length, 12); i++) {
          updated[i] = words[i];
        }
        setInputs(updated);
        setError(null);
      } else {
        setError(isFa ? "متن کپی شده معتبر نیست" : "Clipboard content is invalid");
      }
    } catch (err) {
      setError(isFa ? "دسترسی به کلیپ‌بورد امکان‌پذیر نیست" : "Unable to access clipboard");
    }
  };

  const handleClear = () => {
    setInputs(Array(12).fill(""));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalWords = inputs.map(w => w.trim().toLowerCase()).filter(w => w.length > 0);
    
    if (finalWords.length < 12) {
      setError(texts.errorEmpty);
      return;
    }

    // Call callback with full mnemonic
    onImport(finalWords.join(" "));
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
        <h2 className="text-sm font-bold text-white font-display">{texts.title}</h2>
      </div>

      <div className="flex-1 max-w-xl mx-auto w-full px-6 py-8 flex flex-col justify-between relative z-10">
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between">
          <div>
            {/* Header / Intro */}
            <div className="text-center mb-8">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/10 flex items-center justify-center mx-auto mb-3 border border-blue-500/15">
                <KeyRound className="w-6 h-6 text-blue-400" />
              </div>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed max-w-sm mx-auto font-medium">
                {texts.desc}
              </p>
            </div>

            {/* Quick Helper Tools */}
            <div className="flex justify-between items-center mb-6 px-1">
              <button
                type="button"
                onClick={handlePasteFull}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/15 transition cursor-pointer active:scale-95 font-display"
              >
                <Clipboard className="w-3.5 h-3.5" />
                <span>{texts.pasteBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-950/20 hover:bg-rose-900/30 text-rose-400 border border-rose-900/30 transition cursor-pointer active:scale-95 font-display"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{texts.clearBtn}</span>
              </button>
            </div>

            {/* Grid of Inputs */}
            <div className="grid grid-cols-3 gap-3">
              {inputs.map((word, idx) => (
                <div key={idx} className="relative flex flex-col">
                  <div className="flex items-center gap-1.5 px-2 py-2 rounded-xl bg-[#242426] border border-[#1a233a] focus-within:bg-[#323235] focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/10 transition-all duration-300">
                    <span className="text-[10px] font-bold font-mono text-blue-400 bg-blue-500/10 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border border-blue-500/15">
                      {idx + 1}
                    </span>
                    <input
                      id={`word-input-${idx}`}
                      type="text"
                      value={word}
                      onChange={(e) => handleInputChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      autoComplete="off"
                      autoCapitalize="off"
                      placeholder={`${texts.inputPlaceholder}`}
                      className="w-full bg-transparent border-none text-white focus:outline-none focus:ring-0 text-xs md:text-sm font-semibold font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Error Message */}
            {error && (
              <div className="mt-6 p-3 rounded-xl bg-rose-950/20 border border-rose-900/40 text-rose-400 text-xs text-center font-semibold">
                {error}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="mt-12 pt-6 border-t border-[#1a233a]">
            <button
              type="submit"
              id="btn-import-submit"
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 transition cursor-pointer transform active:scale-98 hover:scale-[1.01] font-display"
            >
              <span>{texts.importBtn}</span>
              <ArrowRight className={`w-4 h-4 ${isFa ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
