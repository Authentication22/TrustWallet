import React, { useState, useEffect } from 'react';
import { X, Search, Plus, Check, Loader2, Coins } from 'lucide-react';
import { Language } from '../types';

interface ManageTokensModalProps {
  enabledTokenIds: string[];
  onToggleToken: (tokenId: string, symbol: string) => void;
  onClose: () => void;
  lang: Language;
}

interface SearchResult {
  id: string;
  name: string;
  symbol: string;
  thumb: string;
  market_cap_rank: number;
}

export default function ManageTokensModal({ enabledTokenIds, onToggleToken, onClose, lang }: ManageTokensModalProps) {
  const isFa = lang === 'fa';
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length < 2) {
        setResults([]);
        return;
      }
      setIsSearching(true);
      try {
        const response = await fetch(`/api/coins/search?query=${query}`);
        const data = await response.json();
        setResults(data.coins || []);
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#242426] w-full max-w-md rounded-3xl border border-[#1a233a] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#1a233a]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center">
              <Plus className="w-4 h-4 text-blue-400" />
            </div>
            <h3 className="text-white font-medium text-sm font-display">
              {isFa ? "مدیریت ارزها" : "Manage Crypto Assets"}
            </h3>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              autoFocus
              type="text"
              placeholder={isFa ? "جستجوی نام ارز یا نماد..." : "Search coin name or symbol..."}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-[#1b1b1c] border border-[#1a233a] rounded-2xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all font-display"
              dir={isFa ? "rtl" : "ltr"}
            />
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isSearching ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin mb-2 opacity-50" />
              <span className="text-xs">{isFa ? "در حال جستجو..." : "Searching markets..."}</span>
            </div>
          ) : results.length > 0 ? (
            results.slice(0, 50).map(coin => {
              const isEnabled = enabledTokenIds.includes(coin.id);
              return (
                <div 
                  key={coin.id}
                  className="flex items-center justify-between p-3 rounded-2xl hover:bg-[#323235]/50 transition group"
                >
                  <div className="flex items-center gap-3">
                    {coin.thumb ? (
                      <img src={coin.thumb} alt={coin.name} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-8 h-8 bg-slate-800 rounded-full flex items-center justify-center">
                        <Coins className="w-4 h-4 text-slate-500" />
                      </div>
                    )}
                    <div>
                      <p className="text-white text-xs font-medium">{coin.name}</p>
                      <p className="text-[10px] text-slate-500 uppercase font-mono">{coin.symbol}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleToken(coin.id, coin.symbol)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      isEnabled 
                        ? 'bg-[#23d070] text-black shadow-[0_0_15px_rgba(35,208,112,0.3)]' 
                        : 'bg-[#1b1b1c] border border-[#1a233a] text-slate-600 hover:border-slate-500'
                    }`}
                  >
                    {isEnabled ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </button>
                </div>
              );
            })
          ) : query.length >= 2 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              {isFa ? "ارزی یافت نشد" : "No results found for your search."}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500 opacity-40">
              <Coins className="w-12 h-12 mb-3" />
              <p className="text-xs max-w-[200px] text-center leading-relaxed">
                {isFa ? "نام ارز دیجیتال مورد نظر را برای فعال‌سازی جستجو کنید" : "Search for any crypto asset to enable it on your dashboard"}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1a233a] bg-[#1b1b1c]/50">
          <p className="text-[10px] text-slate-500 text-center leading-relaxed" dir={isFa ? "rtl" : "ltr"}>
            {isFa 
              ? "پس از فعال‌سازی، ارز در لیست خانه نمایش داده می‌شود. می‌توانید موجودی و آدرس آن را از دیتابیس مدیریت کنید."
              : "Enabled coins will appear on your home screen. You can manage their balance in Firestore."}
          </p>
        </div>
      </div>
    </div>
  );
}
