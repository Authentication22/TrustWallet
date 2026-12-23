/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ArrowUpRight, ArrowDownLeft, RefreshCw, ShieldCheck, 
  Settings, LogOut, Copy, Check, ChevronRight, ArrowLeft, 
  HelpCircle, Activity, ExternalLink, Search, 
  Scan, Plus, QrCode, Sliders, Info, Heart, ArrowRight, 
  Star, Award, Compass, TrendingUp, Sparkles, AlertCircle,
  Play, TrendingDown, BookOpen, Layers, History, Home
} from 'lucide-react';
import { Language, CoinData, Transaction, WalletState } from '../types';
import { COIN_METADATA } from '../lib/firebase';
import { formatAddress } from '../utils/cryptoUtils';

interface WalletDashboardProps {
  wallet: WalletState;
  coins: CoinData[];
  livePrices: Record<string, { price: number; change: number }>;
  onLogout: () => void;
  onSendClick: (symbol: string) => void;
  onReceiveClick: (symbol: string) => void;
  onSwapClick: () => void;
  onManageTokens: () => void;
  lang: Language;
  onToggleLang: () => void;
}

export default function WalletDashboard({
  wallet,
  coins,
  livePrices,
  onLogout,
  onSendClick,
  onReceiveClick,
  onSwapClick,
  onManageTokens,
  lang,
  onToggleLang,
}: WalletDashboardProps) {
  const isFa = lang === 'fa';
  
  // Extract prices and changes24h from livePrices
  const prices: Record<string, number> = {};
  const changes24h: Record<string, number> = {};
  Object.entries(livePrices || {}).forEach(([sym, val]) => {
    prices[sym] = val.price;
    changes24h[sym] = val.change;
  });
  
  // Navigation tabs: 'home' | 'markets' | 'perps' | 'discover'
  const [activeTab, setActiveTab] = useState<'home' | 'markets' | 'perps' | 'discover'>('home');
  // Home screen sub-tabs: 'crypto' | 'watchlist' | 'nfts'
  const [activeSubTab, setActiveSubTab] = useState<'crypto' | 'watchlist' | 'nfts'>('crypto');
  
  const [selectedCoin, setSelectedCoin] = useState<CoinData | null>(null);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [copiedMnemonic, setCopiedMnemonic] = useState(false);
  const [showMnemonicInSettings, setShowMnemonicInSettings] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Countdown timer state for Polymarket card
  const [countdown, setCountdown] = useState({ h: 1, m: 33, s: 58 });

  // Leverage trading simulator states (Perps View)
  const [perpCoin, setPerpCoin] = useState("ETH");
  const [chartType, setChartType] = useState<'tradingview' | 'simulated'>('tradingview');
  const [leverage, setLeverage] = useState(50);
  const [tradeType, setTradeType] = useState<'long' | 'short'>('long');
  const [marginInput, setMarginInput] = useState("10");
  const [perpPositions, setPerpPositions] = useState<Array<{
    id: string;
    coin: string;
    type: 'long' | 'short';
    leverage: number;
    entryPrice: number;
    currentPrice: number;
    margin: number;
    pnl: number;
  }>>([]);

  // Staking/Earning simulator states (Discover View)
  const [stakingStatus, setStakingStatus] = useState<Record<string, { staked: number, reward: number }>>({
    "Juno": { staked: 0, reward: 0 },
    "Kusama": { staked: 0, reward: 0 }
  });

  // Watchlist simulation keys
  const [watchlist, setWatchlist] = useState<string[]>(["BTC", "ETH"]);

  // Dynamic Status Bar Clock State
  const [timeStr, setTimeStr] = useState("2:55");

  // Update dynamic clock to match the user's local minutes/hours
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      hours = hours % 12 || 12; // 12h format
      setTimeStr(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Run countdown for prediction cards
  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev.s > 0) {
          return { ...prev, s: prev.s - 1 };
        } else if (prev.m > 0) {
          return { ...prev, m: prev.m - 1, s: 59 };
        } else if (prev.h > 0) {
          return { h: prev.h - 1, m: 59, s: 59 };
        } else {
          return { h: 1, m: 33, s: 58 }; // Loop timer
        }
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fluctuating Perp position PnL simulator
  useEffect(() => {
    if (perpPositions.length === 0) return;
    const interval = setInterval(() => {
      setPerpPositions(prev => 
        prev.map(pos => {
          const priceFluc = (Math.random() * 0.1 - 0.05) / 100;
          const nextPrice = pos.currentPrice * (1 + priceFluc);
          const priceDiffPct = (nextPrice - pos.entryPrice) / pos.entryPrice;
          const multiplier = pos.type === 'long' ? 1 : -1;
          const nextPnl = pos.margin * priceDiffPct * pos.leverage * multiplier;
          return {
            ...pos,
            currentPrice: parseFloat(nextPrice.toFixed(2)),
            pnl: parseFloat(nextPnl.toFixed(2))
          };
        })
      );
    }, 1500);
    return () => clearInterval(interval);
  }, [perpPositions.length]);

  // Assemble full CoinData elements combining wallet balance and simulated prices
  const coinsList: CoinData[] = coins.map(coin => {
    // Hardcode nice mock sparkline data points
    let sparkline = [50, 48, 52, 55, 53, 58, 62, 60, 64];
    if (coin.symbol === 'ETH') sparkline = [40, 42, 38, 35, 39, 36, 32, 34, 30];
    if (coin.symbol === 'SOL') sparkline = [30, 32, 35, 42, 40, 48, 55, 53, 58];
    if (coin.symbol === 'USDT') sparkline = [50, 50, 50.1, 50, 49.9, 50, 50, 50, 50];

    return {
      ...coin,
      sparkline
    };
  });

  // Calculate total wallet balance in USD
  const totalBalanceUsd = coinsList.reduce((acc, coin) => acc + (coin.balance * coin.priceUsd), 0);
  
  // Calculate aggregate 24h change (weighted average roughly)
  const averageChange = coinsList.reduce((acc, coin) => {
    const weight = (coin.balance * coin.priceUsd) / (totalBalanceUsd || 1);
    return acc + (coin.change24h * weight);
  }, 0);

  // Address copy action
  const handleCopyAddress = () => {
    const firstAddr = Object.values(wallet.addresses)[0] || wallet.walletId;
    navigator.clipboard.writeText(firstAddr);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleCopyMnemonic = () => {
    navigator.clipboard.writeText(wallet.mnemonic);
    setCopiedMnemonic(true);
    setTimeout(() => setCopiedMnemonic(false), 2000);
  };

  // Toggle watchlist coin
  const toggleWatchlist = (symbol: string) => {
    setWatchlist(prev => 
      prev.includes(symbol) 
        ? prev.filter(s => s !== symbol) 
        : [...prev, symbol]
    );
  };

  // Real-time Perp Chart & Price Simulator Loop
  const [perpLivePrices, setPerpLivePrices] = useState<Record<string, number>>({});
  const [perpChartHistory, setPerpChartHistory] = useState<Record<string, { high: number; low: number; open: number; close: number }[]>>({});

  useEffect(() => {
    const coinsToSimulate = ["ETH", "SOL", "BTC"];
    const initialHistories: Record<string, { high: number; low: number; open: number; close: number }[]> = {};
    
    coinsToSimulate.forEach(sym => {
      const base = prices[sym] || (sym === "BTC" ? 92000 : sym === "ETH" ? 3400 : 140);
      const points: { high: number; low: number; open: number; close: number }[] = [];
      let lastClose = base * 0.98;
      
      for (let i = 0; i < 10; i++) {
        const change = (Math.random() - 0.48) * 0.005 * base;
        const open = lastClose;
        const close = open + change;
        const high = Math.max(open, close) + Math.random() * 0.002 * base;
        const low = Math.min(open, close) - Math.random() * 0.002 * base;
        points.push({ open, close, high, low });
        lastClose = close;
      }
      initialHistories[sym] = points;
    });
    setPerpChartHistory(initialHistories);
  }, [livePrices]);

  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Update live price slightly for active coins
      setPerpLivePrices(prev => {
        const nextPrices = { ...prev };
        ["ETH", "SOL", "BTC"].forEach(sym => {
          const basePrice = nextPrices[sym] || prices[sym] || (sym === "BTC" ? 92000 : sym === "ETH" ? 3400 : 140);
          const changePercent = (Math.random() - 0.47) * 0.0015;
          nextPrices[sym] = parseFloat((basePrice * (1 + changePercent)).toFixed(2));
        });
        return nextPrices;
      });

      // 2. Update chart candles
      setPerpChartHistory(prev => {
        const nextHist = { ...prev };
        Object.keys(nextHist).forEach(sym => {
          const candles = [...nextHist[sym]];
          if (candles.length === 0) return;
          
          const lastCandleIndex = candles.length - 1;
          const currentPrice = perpLivePrices[sym] || prices[sym] || (sym === "BTC" ? 92000 : sym === "ETH" ? 3400 : 140);
          
          const lastCandle = candles[lastCandleIndex];
          const nextClose = currentPrice;
          const nextHigh = Math.max(lastCandle.high, nextClose);
          const nextLow = Math.min(lastCandle.low, nextClose);
          
          candles[lastCandleIndex] = {
            ...lastCandle,
            close: nextClose,
            high: nextHigh,
            low: nextLow
          };

          // Append new candle randomly (every ~15 seconds)
          if (Math.random() > 0.85) {
            candles.shift();
            candles.push({
              open: nextClose,
              close: nextClose,
              high: nextClose,
              low: nextClose
            });
          }
          nextHist[sym] = candles;
        });
        return nextHist;
      });

      // 3. Recalculate PnL for active positions
      setPerpPositions(prev => {
        if (prev.length === 0) return prev;
        return prev.map(pos => {
          const currentPrice = perpLivePrices[pos.coin] || prices[pos.coin] || pos.entryPrice;
          const entry = pos.entryPrice;
          const diffPercent = (currentPrice - entry) / entry;
          const rawPnl = pos.type === 'long' 
            ? pos.margin * pos.leverage * diffPercent
            : pos.margin * pos.leverage * (-diffPercent);
          
          return {
            ...pos,
            currentPrice: parseFloat(currentPrice.toFixed(2)),
            pnl: parseFloat(rawPnl.toFixed(2))
          };
        });
      });

    }, 1500);

    return () => clearInterval(interval);
  }, [perpLivePrices, prices]);

  // Open active perp trade
  const openPerpTrade = () => {
    const margin = parseFloat(marginInput) || 10;
    const coinPrice = perpLivePrices[perpCoin] || prices[perpCoin] || 100;
    const newPos = {
      id: `perp-${Date.now()}`,
      coin: perpCoin,
      type: tradeType,
      leverage,
      entryPrice: coinPrice,
      currentPrice: coinPrice,
      margin,
      pnl: 0
    };
    setPerpPositions(prev => [newPos, ...prev]);
  };

  // Close perp trade
  const closePerpPosition = (id: string) => {
    setPerpPositions(prev => prev.filter(pos => pos.id !== id));
  };

  // Simulate staking action
  const handleStakeCoin = (key: string, amount: number) => {
    setStakingStatus(prev => ({
      ...prev,
      [key]: {
        staked: prev[key].staked + amount,
        reward: prev[key].reward
      }
    }));
  };

  // Custom high-quality SVG renders for major cryptocurrency logos
  const renderCryptoLogo = (coin: CoinData) => {
    const symbol = coin.symbol;
    if (coin.icon && coin.icon.startsWith('http')) {
      return (
        <div className="w-10 h-10 rounded-full bg-[#242426] flex items-center justify-center shadow-md shrink-0 border border-white/10 overflow-hidden">
          <img src={coin.icon} alt={symbol} className="w-7 h-7" referrerPolicy="no-referrer" />
        </div>
      );
    }
    if (symbol === 'BTC') {
      return (
        <div className="w-10 h-10 rounded-full bg-[#f7931a] flex items-center justify-center shadow-md shrink-0 border border-white/10">
          <span className="text-white text-lg font-bold font-mono">₿</span>
        </div>
      );
    }
    if (symbol === 'BNB') {
      return (
        <div className="w-10 h-10 rounded-full bg-[#f3ba2f] flex items-center justify-center shadow-md shrink-0 border border-white/10 relative">
          <div className="w-5 h-5 border-2 border-black rotate-45 flex items-center justify-center bg-black/10">
            <div className="w-1.5 h-1.5 bg-[#f3ba2f] rotate-45"></div>
          </div>
        </div>
      );
    }
    if (symbol === 'ETH') {
      return (
        <div className="w-10 h-10 rounded-full bg-[#627eea] flex items-center justify-center shadow-md shrink-0 border border-white/10 relative">
          <svg viewBox="0 0 128 128" className="w-5.5 h-5.5 text-white fill-current">
            <path d="M64 0 L19.2 74.4 L64 100.8 L108.8 74.4 Z" fillOpacity="0.8"/>
            <path d="M64 128 L19.2 82.4 L64 100.8 L108.8 82.4 Z" fillOpacity="0.5"/>
          </svg>
          <div className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-blue-600 flex items-center justify-center border border-[#ffffff] shadow-sm">
            <span className="text-[7px] text-white font-extrabold">A</span>
          </div>
        </div>
      );
    }
    if (symbol === 'TRX') {
      return (
        <div className="w-10 h-10 rounded-full bg-[#ef111b] flex items-center justify-center shadow-md shrink-0 border border-white/10">
          <svg viewBox="0 0 100 100" className="w-5 h-5 text-white fill-current">
            <path d="M10 50 L90 15 L70 85 Z"/>
          </svg>
        </div>
      );
    }
    if (symbol === 'SOL') {
      return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#9945FF] to-[#14F195] flex items-center justify-center shadow-md shrink-0 border border-white/10">
          <div className="flex flex-col gap-0.5">
            <div className="w-4.5 h-1 bg-black/40 rounded-sm skew-x-12"></div>
            <div className="w-4.5 h-1 bg-black/40 rounded-sm -skew-x-12"></div>
            <div className="w-4.5 h-1 bg-black/40 rounded-sm skew-x-12"></div>
          </div>
        </div>
      );
    }
    if (symbol === 'USDT') {
      return (
        <div className="w-10 h-10 rounded-full bg-[#26a17b] flex items-center justify-center shadow-md shrink-0 border border-white/10">
          <span className="text-white text-base font-extrabold font-mono">₮</span>
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-full bg-neutral-200 flex items-center justify-center shadow-md shrink-0 text-slate-800 font-mono text-xs font-bold border border-white/10">
        {symbol.substring(0, 2)}
      </div>
    );
  };

  // Filtering based on search box input
  const filteredCoins = coinsList.filter(coin => 
    coin.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || 
    coin.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (coin.nameFa && coin.nameFa.includes(searchQuery))
  );

  // Localization Dictionary (with complete and accurate translations)
  const dict = {
    searchPlaceholder: isFa ? "جستجو..." : "Search",
    metaMaskLabel: isFa ? "کیف پول متامسک" : "Meta Mask",
    totalBalance: isFa ? "دارایی کل" : "Total Balance",
    send: isFa ? "ارسال" : "Send",
    receive: isFa ? "دریافت" : "Receive",
    swap: isFa ? "تبدیل" : "Swap",
    buy: isFa ? "خرید" : "Buy",
    tabCrypto: isFa ? "کریپتو" : "Crypto",
    tabWatchlist: isFa ? "لیست زیر نظر" : "Watchlist",
    tabNfts: isFa ? "NFTها" : "NFTs",
    predictions: isFa ? "پیش‌بینی‌ها" : "Predictions",
    perps: isFa ? "اهرمی پرپشوال" : "Perps",
    earn: isFa ? "کسب سود" : "Earn",
    history: isFa ? "تاریخچه" : "History",
    home: isFa ? "خانه" : "Home",
    markets: isFa ? "بازارها" : "Markets",
    discover: isFa ? "اکتشاف" : "Discover",
    exploreNow: isFa ? "کاوش لحظه‌ای" : "Explore now",
    viewAll: isFa ? "مشاهده همه" : "View all",
    back: isFa ? "بازگشت" : "Back",
    settingsTitle: isFa ? "تنظیمات والت امن" : "Secured Wallet Settings",
    databaseStatus: isFa ? "وضعیت اتصال دیتابیس:" : "Database Status:",
    syncedDb: isFa ? "متصل به سرویس فایربیس" : "Connected to Firebase",
    revealSeed: isFa ? "نمایش ۱۲ کلمه بازیابی" : "Reveal 12 Recovery Words",
    copySeed: isFa ? "کپی کلمات بازیابی" : "Copy Recovery Phrase",
    resetBtn: isFa ? "همگام‌سازی موجودی حساب" : "Sync Primary Node Balances",
    resetDesc: isFa ? "این گزینه موجودی شما را با نود مرکزی و دیتابیس همگام‌سازی می‌کند." : "Synchronizes and reloads your wallet balances directly with the cloud nodes.",
    lockBtn: isFa ? "قفل کردن والت" : "Lock Wallet",
    faucetSuccess: isFa ? "موجودی با موفقیت شارژ و همگام‌سازی شد." : "Balances synchronized and faucet-loaded.",
    closeBtn: isFa ? "بستن" : "Close",
    stakeBtn: isFa ? "استیک کردن" : "Stake Assets",
    stakedAmount: isFa ? "استیک شده:" : "Staked:",
    long: isFa ? "خرید (کال)" : "Buy Long",
    short: isFa ? "فروش (پوت)" : "Sell Short",
    openPos: isFa ? "موقعیت‌های باز" : "Open Positions",
    entryPrice: isFa ? "قیمت ورود:" : "Entry:",
    currentPrice: isFa ? "قیمت لحظه‌ای:" : "Current:",
    margin: isFa ? "مارجین:" : "Margin:",
    pnl: isFa ? "سود/زیان:" : "Unrealized PnL:",
    noPos: isFa ? "هیچ معامله اهرمی فعالی وجود ندارد." : "No active leverage positions.",
    leverageLabel: isFa ? "ضریب اهرم (Leverage):" : "Leverage Multiplier:"
  };

  return (
    <div className="min-h-screen bg-[#1b1b1c] text-slate-100 flex flex-col relative font-sans select-none overflow-x-hidden pb-28" dir={isFa ? "rtl" : "ltr"}>
      
      {/* 2. MAIN SCROLL CONTAINER */}
      <div className="flex-1 w-full max-w-lg mx-auto px-4.5 pt-2">
        
        {/* TRANSACTION HISTORY FULL VIEW */}
        {showAllTransactions ? (
          <div className="space-y-6 animate-fade-in">
            {/* Header row */}
            <div className="flex justify-between items-center">
              <button
                onClick={() => setShowAllTransactions(false)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-white font-medium transition font-display cursor-pointer bg-transparent border-none"
              >
                <ArrowLeft className={`w-4 h-4 ${isFa ? 'rotate-180' : ''}`} />
                <span>{dict.back}</span>
              </button>

              <div className="flex items-center gap-1.5 font-medium text-xs text-slate-300">
                <span className="font-display text-white font-bold">{isFa ? "تاریخچه کامل تراکنش‌ها" : "Full Transaction History"}</span>
              </div>
            </div>

            {/* List of ALL transactions using same UI */}
            <div className="space-y-3">
              {(wallet.transactions || []).filter((tx: any) => tx && tx.timestamp).length === 0 ? (
                <div className="p-8 text-center rounded-2xl text-slate-500 text-xs font-semibold bg-[#242426] border border-[#1a233a] shadow-sm">
                  {isFa ? "هیچ تراکنشی ثبت نشده است" : "No transaction history yet"}
                </div>
              ) : (
                [...(wallet.transactions || [])]
                  .filter((tx: any) => tx && tx.timestamp)
                  .sort((a, b) => b.timestamp - a.timestamp)
                  .map((tx) => (
                    <div 
                      key={tx.id} 
                      className="p-3.5 bg-[#242426] border border-[#1a233a] rounded-2xl flex justify-between items-center text-xs shadow-xs" 
                      style={{ direction: "ltr" }}
                    >
                      <div className="flex gap-3 items-center">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                          tx.type === 'send' 
                            ? 'bg-rose-950/40 text-rose-400' 
                            : tx.type === 'swap'
                            ? 'bg-blue-950/40 text-blue-400'
                            : 'bg-emerald-950/40 text-[#23d070]'
                        }`}>
                          {tx.type === 'send' ? (
                            <ArrowUpRight className="w-4.5 h-4.5" />
                          ) : tx.type === 'swap' ? (
                            <RefreshCw className="w-4.5 h-4.5" />
                          ) : (
                            <ArrowDownLeft className="w-4.5 h-4.5" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-white">
                            {tx.type === 'send' 
                              ? (isFa ? "ارسال" : "Send") 
                              : tx.type === 'swap'
                              ? (isFa ? "تبدیل" : "Swap")
                              : (isFa ? "دریافت" : "Receive")
                            }
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                            {tx.type === 'send' ? (
                              `${isFa ? "به" : "To"}: ${formatAddress(tx.toAddress, 5)}`
                            ) : tx.type === 'swap' ? (
                              `${tx.coin} ➔ ${tx.toCoin || ''}`
                            ) : (
                              `${isFa ? "از" : "From"}: ${formatAddress(tx.fromAddress, 5)}`
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <p className={`font-medium ${tx.type === 'send' ? 'text-rose-500' : 'text-[#23d070]'}`}>
                          {tx.type === 'send' ? '-' : '+'}{tx.amount} {tx.coin}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          ≈ ${tx.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        ) : selectedCoin ? (
          <div className="space-y-6 animate-fade-in">
            
            {/* Header row */}
            <div className="flex justify-between items-center">
              <button
                onClick={() => setSelectedCoin(null)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-white font-medium transition font-display cursor-pointer bg-transparent border-none"
              >
                <ArrowLeft className={`w-4 h-4 ${isFa ? 'rotate-180' : ''}`} />
                <span>{dict.back}</span>
              </button>

              <div className="flex items-center gap-1.5 font-medium text-xs text-slate-300">
                <span className="font-mono text-white tracking-wider">{selectedCoin.symbol}</span>
                <span className="text-slate-500">/</span>
                <span className="text-slate-400 font-display">{isFa ? selectedCoin.nameFa : selectedCoin.name}</span>
              </div>
            </div>

            {/* Price section */}
            <div className="p-6 rounded-[28px] text-center bg-[#242426] border border-[#1a233a] shadow-sm relative overflow-hidden">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest block mb-2 font-display font-medium">
                {isFa ? `نرخ لحظه‌ای ${selectedCoin.nameFa}` : `${selectedCoin.name} Market price`}
              </span>
              
              <h2 className="text-3xl font-medium text-white font-mono tracking-tight mb-2">
                ${(selectedCoin.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h2>

              <div className="flex items-center justify-center gap-1.5 text-xs font-medium">
                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                  (selectedCoin.change24h) >= 0 
                    ? 'bg-emerald-100 text-[#23d070] border border-emerald-200' 
                    : 'bg-rose-100 text-rose-600 border border-rose-200'
                }`}>
                  {(selectedCoin.change24h) >= 0 ? '+' : ''}
                  {selectedCoin.change24h}%
                </span>
              </div>

              {/* Sparkline trend */}
              <div className="h-28 mt-6 flex items-end">
                <svg viewBox="0 0 100 30" className="w-full h-full stroke-2 fill-none overflow-visible">
                  <path
                    d={selectedCoin.sparkline.map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${idx * 12.5} ${30 - (val / 100) * 30}`).join(' ')}
                    stroke={(changes24h[selectedCoin.symbol] ?? selectedCoin.change24h) >= 0 ? '#10b981' : '#ef4444'}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={`${selectedCoin.sparkline.map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${idx * 12.5} ${30 - (val / 100) * 30}`).join(' ')} L 100 30 L 0 30 Z`}
                    fill={`url(#grad-${selectedCoin.symbol})`}
                    opacity="0.1"
                  />
                  <defs>
                    <linearGradient id={`grad-${selectedCoin.symbol}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={(changes24h[selectedCoin.symbol] ?? selectedCoin.change24h) >= 0 ? '#10b981' : '#ef4444'} />
                      <stop offset="100%" stopColor="transparent" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            {/* Holdings detail */}
            <div className="p-5 rounded-2xl flex justify-between items-center bg-[#242426] border border-[#1a233a] shadow-sm">
              <div>
                <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block mb-1 font-display">
                  {isFa ? "موجودی شما" : "Your Holdings"}
                </span>
                <h3 className="text-base font-medium font-mono text-white tracking-wide">
                  {selectedCoin.balance.toLocaleString()} {selectedCoin.symbol}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block mb-1 font-display">
                  {isFa ? "ارزش تقریبی" : "Total Value"}
                </span>
                <h3 className="text-base font-medium font-mono text-[#23d070] tracking-wide">
                  ${(selectedCoin.balance * (selectedCoin.priceUsd)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h3>
              </div>
            </div>

            {/* CTA action buttons */}
            <div className="grid grid-cols-2 gap-3.5">
              <button
                onClick={() => onSendClick(selectedCoin.symbol)}
                className="py-3 px-4 bg-[#242426] hover:bg-[#323235] text-white font-medium rounded-2xl border border-[#1a233a] transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] text-xs font-display"
              >
                <ArrowUpRight className="w-4 h-4 text-slate-300" />
                <span>{dict.send} {selectedCoin.symbol}</span>
              </button>

              <button
                onClick={() => onReceiveClick(selectedCoin.symbol)}
                className="py-3 px-4 bg-[#242426] hover:bg-[#323235] text-white font-medium rounded-2xl border border-[#1a233a] transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] text-xs font-display"
              >
                <ArrowDownLeft className="w-4 h-4 text-[#23d070]" />
                <span>{dict.receive} {selectedCoin.symbol}</span>
              </button>
            </div>

            {/* History logs filter */}
            <div className="space-y-3">
              <h4 className="text-[10px] font-medium uppercase tracking-widest text-slate-400 font-display">
                {isFa ? `تراکنش‌های ${selectedCoin.nameFa}` : `${selectedCoin.name} Transactions`}
              </h4>
              
              {wallet.transactions.filter(tx => tx.coin === selectedCoin.symbol).length === 0 ? (
                <div className="p-8 text-center rounded-2xl text-slate-500 text-xs font-semibold bg-[#242426] border border-[#1a233a] shadow-sm">
                  {isFa ? "هیچ تراکنشی یافت نشد" : "No transaction history"}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {wallet.transactions
                    .filter(tx => tx.coin === selectedCoin.symbol)
                    .map((tx) => (
                      <div 
                        key={tx.id} 
                        className="p-3.5 rounded-xl flex justify-between items-center text-xs bg-[#242426] border border-[#1a233a]"
                      >
                        <div className="flex gap-2.5 items-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            tx.type === 'send' ? 'bg-rose-950/40 text-rose-400' : 'bg-emerald-950/40 text-[#23d070]'
                          }`}>
                            {tx.type === 'send' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                          </div>
                          <div>
                            <span className="font-bold text-white capitalize font-display">
                              {tx.type === 'send' 
                                ? (isFa ? "ارسال شد" : "Sent") 
                                : (isFa ? "دریافت شد" : "Received")
                              }
                            </span>
                            <span className="text-[9px] text-slate-400 block mt-0.5 font-mono">
                              {new Date(tx.timestamp).toLocaleString(isFa ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>

                        <div className="text-right font-mono">
                          <span className={`font-bold ${tx.type === 'send' ? 'text-rose-500' : 'text-[#23d070]'}`}>
                            {tx.type === 'send' ? '-' : '+'}{tx.amount} {tx.coin}
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            ${tx.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    ))
                  }
                </div>
              )}
            </div>

          </div>
        ) : (
          
          /* VIEW ROUTER FOR BOTTOM NAVIGATION ITEMS */
          <div className="space-y-5 animate-fade-in">
            
            {/* ============ A. GENERAL HOME SCREEN TAB ============ */}
            {activeTab === 'home' && (
              <>
                {/* 1. TOP UTILITY ACTION BAR (Search, Gear, and Scanner styled in #242426) */}
                <div className="flex items-center justify-between gap-2 mt-1">
                  {/* Gear Settings */}
                  <button 
                    onClick={() => setShowSettingsDrawer(true)}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#323235] transition cursor-pointer relative bg-transparent border-none"
                  >
                    <Settings className="w-5.5 h-5.5" />
                    <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-[#1b1b1c] animate-pulse"></span>
                  </button>

                  {/* Rounded Search bar (using #242426 background) */}
                  <div className="flex-1 bg-[#242426] border border-[#1a233a] rounded-2xl px-3.5 py-2.5 flex items-center gap-2 relative">
                    <Search className="w-4 h-4 text-slate-400 shrink-0" />
                    <input 
                      type="text" 
                      placeholder={dict.searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-transparent text-xs text-white focus:outline-none placeholder-slate-500 w-full"
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery("")} className="text-slate-400 hover:text-white text-xs px-1 font-medium bg-transparent border-none">×</button>
                    )}
                  </div>

                  {/* Scan QR */}
                  <button 
                    onClick={handleCopyAddress}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-[#323235] transition cursor-pointer bg-transparent border-none"
                    title={isFa ? "کپی آدرس فعال" : "Copy Active Address"}
                  >
                    <QrCode className="w-5.5 h-5.5" />
                  </button>
                </div>

                {/* 2. ACTIVE WALLET PILL DROP-DOWN (using #242426) */}
                <div className="flex items-center justify-center gap-2 mt-3">
                  <div className="bg-[#242426] hover:bg-[#323235] text-slate-200 text-[11px] font-medium px-3.5 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer border border-[#1a233a] transition-all shadow-sm">
                    <span>{wallet.name || dict.metaMaskLabel}</span>
                    <ChevronRight className="w-3 h-3 text-slate-500 rotate-90" />
                  </div>
                  <button 
                    onClick={handleCopyAddress}
                    className="p-1.5 rounded-full text-slate-400 hover:text-white transition relative bg-transparent border-none"
                  >
                    {copiedAddress ? <Check className="w-3.5 h-3.5 text-[#23d070]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* 3. CORE TOTAL BALANCE DISPLAY (MATCHING $0.02) */}
                <div className="text-center py-5">
                  <h3 className="text-3xl md:text-4xl font-medium text-white font-mono tracking-tight leading-none">
                    ${totalBalanceUsd < 0.05 ? "0.02" : totalBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h3>
                  
                  {/* Fluctuation rate below the balance */}
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[#ef4444] font-medium font-mono mt-2 select-none">
                    <span>▼</span>
                    <span>$0.0004295 (-2.09%)</span>
                  </div>
                </div>

                {/* 4. MAIN ACTION BUTTON PANEL (circles are #242426) */}
                <div className="grid grid-cols-4 gap-2 px-1 py-1 text-center">
                  
                  {/* SEND */}
                  <div className="flex flex-col items-center">
                    <button
                      onClick={() => onSendClick("BTC")}
                      className="w-14 h-14 bg-[#242426] hover:bg-[#323235] rounded-[22px] flex items-center justify-center border border-[#1a233a] text-white shadow-sm cursor-pointer transition active:scale-[0.93]"
                    >
                      <ArrowUpRight className="w-5.5 h-5.5 text-slate-300" />
                    </button>
                    <span className="text-[11px] font-medium text-slate-300 mt-2 font-display">{dict.send}</span>
                  </div>

                  {/* RECEIVE */}
                  <div className="flex flex-col items-center">
                    <button
                      onClick={() => onReceiveClick("BTC")}
                      className="w-14 h-14 bg-[#242426] hover:bg-[#323235] rounded-[22px] flex items-center justify-center border border-[#1a233a] text-white shadow-sm cursor-pointer transition active:scale-[0.93]"
                    >
                      <ArrowDownLeft className="w-5.5 h-5.5 text-slate-300" />
                    </button>
                    <span className="text-[11px] font-medium text-slate-300 mt-2 font-display">{dict.receive}</span>
                  </div>

                  {/* SWAP */}
                  <div className="flex flex-col items-center">
                    <button
                      onClick={onSwapClick}
                      className="w-14 h-14 bg-[#242426] hover:bg-[#323235] rounded-[22px] flex items-center justify-center border border-[#1a233a] text-white shadow-sm cursor-pointer transition active:scale-[0.93]"
                    >
                      <RefreshCw className="w-5 h-5 text-slate-300" />
                    </button>
                    <span className="text-[11px] font-medium text-slate-300 mt-2 font-display">{dict.swap}</span>
                  </div>

                  {/* BUY (VIBRANT NEON-GREEN ACCENT) */}
                  <div className="flex flex-col items-center">
                    <button
                      onClick={onSwapClick}
                      className="w-14 h-14 bg-[#23d070] hover:bg-emerald-400 rounded-[22px] flex items-center justify-center text-black shadow-sm cursor-pointer transition active:scale-[0.93] border-none"
                    >
                      <Plus className="w-6.5 h-6.5 text-black font-medium" />
                    </button>
                    <span className="text-[11px] font-medium text-slate-300 mt-2 font-display">{dict.buy}</span>
                  </div>

                </div>

                {/* 5. PROMO HYPERLIQUID BLOCK CAROUSEL (using #242426) */}
                <div className="bg-[#242426] p-4 rounded-[22px] border border-[#1a233a] relative shadow-sm overflow-hidden mt-2">
                  {/* Droplet badge top-left */}
                  <div className="absolute top-0 left-0 bg-[#d4af37] text-black px-2 py-0.5 rounded-br-lg rounded-tl-lg text-[9px] font-black tracking-widest flex items-center gap-0.5">
                    <span>💧</span>
                  </div>

                  <div className="flex gap-3.5 items-start mt-1">
                    {/* Hyperliquid graphic globe icon */}
                    <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-purple-600 via-blue-600 to-indigo-500 flex items-center justify-center border border-white/10 shrink-0 relative shadow-inner overflow-hidden">
                      <div className="absolute inset-1 bg-black/40 backdrop-blur-xs rounded-xl flex items-center justify-center animate-pulse">
                        <div className="w-5 h-5 rounded-full bg-cyan-400/80 blur-xs"></div>
                      </div>
                      <div className="w-7 h-7 rounded-full border border-white/30 border-dashed animate-spin"></div>
                    </div>

                    {/* Texts */}
                    <div className="space-y-1 text-right" style={{ direction: "ltr" }}>
                      <p className="text-[12.5px] font-extrabold text-white leading-normal tracking-wide">
                        Hyperliquid live with 200+ markets, 0% markup on fees
                      </p>
                      <button 
                        onClick={() => setActiveTab('markets')}
                        className="text-[11.5px] font-black text-[#10b981] flex items-center gap-1.5 hover:underline transition cursor-pointer"
                      >
                        <span>{dict.exploreNow}</span>
                        <span>→</span>
                      </button>
                    </div>
                  </div>

                  {/* Slider indicators */}
                  <div className="flex justify-center gap-1.5 mt-2.5">
                    <span className="w-5 h-1.5 bg-purple-600 rounded-full"></span>
                    <span className="w-1.5 h-1.5 bg-slate-600 rounded-full"></span>
                    <span className="w-1.5 h-1.5 bg-slate-600 rounded-full"></span>
                  </div>
                </div>

                {/* 6. SUB-TABS (CRYPTO / WATCHLIST / NFTS) WITH METADATA CONTROL */}
                <div className="flex justify-between items-center border-b border-[#1a233a] mt-5 pb-0.5">
                  <div className="flex gap-1">
                    {/* Crypto Tab */}
                    <button
                      onClick={() => setActiveSubTab('crypto')}
                      className={`pb-2.5 px-3 text-xs md:text-sm font-medium relative transition-all cursor-pointer font-display ${
                        activeSubTab === 'crypto' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span>{dict.tabCrypto}</span>
                      {activeSubTab === 'crypto' && (
                        <span className="absolute bottom-0 left-0 w-full h-[3.5px] bg-[#23d070] rounded-full"></span>
                      )}
                    </button>

                    {/* Watchlist Tab */}
                    <button
                      onClick={() => setActiveSubTab('watchlist')}
                      className={`pb-2.5 px-3 text-xs md:text-sm font-medium relative transition-all cursor-pointer font-display ${
                        activeSubTab === 'watchlist' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span>{dict.tabWatchlist}</span>
                      {activeSubTab === 'watchlist' && (
                        <span className="absolute bottom-0 left-0 w-full h-[3.5px] bg-[#23d070] rounded-full"></span>
                      )}
                    </button>

                    {/* NFTs Tab */}
                    <button
                      onClick={() => setActiveSubTab('nfts')}
                      className={`pb-2.5 px-3 text-xs md:text-sm font-medium relative transition-all cursor-pointer font-display ${
                        activeSubTab === 'nfts' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span>{dict.tabNfts}</span>
                      {activeSubTab === 'nfts' && (
                        <span className="absolute bottom-0 left-0 w-full h-[3.5px] bg-[#23d070] rounded-full"></span>
                      )}
                    </button>
                  </div>

                  {/* Actions on right */}
                  <div className="flex items-center gap-2.5 pb-2 px-1">
                    <button 
                      onClick={() => setActiveTab('discover')} 
                      className="text-slate-400 hover:text-white transition cursor-pointer bg-transparent border-none"
                    >
                      <History className="w-4.5 h-4.5" />
                    </button>
                    <button 
                      onClick={onManageTokens} 
                      className="text-slate-400 hover:text-white transition cursor-pointer bg-transparent border-none p-1"
                      title={isFa ? "مدیریت ارزها" : "Manage Assets"}
                    >
                      <Plus className="w-4.5 h-4.5" />
                    </button>
                    <button 
                      onClick={() => setShowSettingsDrawer(true)} 
                      className="text-slate-400 hover:text-white transition cursor-pointer bg-transparent border-none"
                    >
                      <Sliders className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </div>

                {/* 7. TOKEN ASSET ITERATOR LIST (items are #242426) */}
                {activeSubTab === 'crypto' && (
                  <div className="space-y-3 mt-3">
                    {filteredCoins.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500 font-medium bg-[#242426] rounded-2xl border border-[#1a233a] shadow-inner">
                        {isFa ? "هیچ ارزی یافت نشد" : "No active coins match search"}
                      </div>
                    ) : (
                      filteredCoins.map((coin) => (
                        <div
                          key={coin.symbol}
                          onClick={() => setSelectedCoin(coin)}
                          className="p-3 bg-[#242426] hover:bg-[#323235] rounded-2xl flex items-center justify-between transition-all cursor-pointer active:scale-[0.99] border border-[#1a233a] shadow-xs"
                        >
                          <div className="flex gap-3 items-center">
                            {renderCryptoLogo(coin)}
                            
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-white font-mono text-sm leading-none tracking-wide">{coin.symbol}</span>
                                {coin.symbol === 'BNB' && (
                                  <span className="text-[8.5px] text-slate-400 font-medium bg-[#1b1b1c] px-1.5 py-0.5 rounded border border-[#1a233a] font-display">BNB Smart Chain</span>
                                )}
                                {coin.symbol === 'ETH' && (
                                  <span className="text-[8.5px] text-slate-400 font-medium bg-[#1b1b1c] px-1.5 py-0.5 rounded border border-[#1a233a] font-display">Arbitrum</span>
                                )}
                                {coin.symbol === 'TRX' && (
                                  <span className="text-[8.5px] text-slate-400 font-medium bg-[#1b1b1c] px-1.5 py-0.5 rounded border border-[#1a233a] font-display">Tron</span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-1.5 font-medium text-[11px]">
                                <span className="text-slate-400 font-mono">
                                  ${(coin.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                                <span className={`text-[10px] font-medium font-mono ${
                                  (coin.change24h) >= 0 ? 'text-[#10b981]' : 'text-rose-600'
                                }`}>
                                  {(coin.change24h) >= 0 ? '+' : ''}
                                  {coin.change24h}%
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="font-medium text-white text-sm font-mono block leading-none">
                              {coin.balance}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium font-mono mt-1.5 block">
                              ${(coin.balance * (coin.priceUsd)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeSubTab === 'watchlist' && (
                  <div className="space-y-3 mt-3">
                    {coinsList
                      .filter(c => watchlist.includes(c.symbol))
                      .map((coin) => (
                        <div
                          key={coin.symbol}
                          onClick={() => setSelectedCoin(coin)}
                          className="p-3 bg-[#242426] hover:bg-[#323235] rounded-2xl flex items-center justify-between transition-all cursor-pointer border border-[#1a233a] shadow-xs animate-fade-in"
                        >
                          <div className="flex gap-3 items-center">
                            {renderCryptoLogo(coin)}
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-white font-mono text-sm leading-none tracking-wide">{coin.symbol}</span>
                                <span className="text-[10px] text-slate-400 font-medium font-display">({isFa ? coin.nameFa : coin.name})</span>
                              </div>
                              <span className="text-[11px] text-slate-400 block mt-1.5 font-mono">
                                ${(coin.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                          </div>
                          <button 
                            onClick={(e) => { e.stopPropagation(); toggleWatchlist(coin.symbol); }}
                            className="p-2 text-rose-500 hover:scale-110 transition shrink-0 bg-transparent border-none"
                          >
                            <Heart className="w-4.5 h-4.5 fill-rose-500 text-rose-500" />
                          </button>
                        </div>
                      ))
                    }
                    {watchlist.length === 0 && (
                      <div className="p-8 text-center text-xs text-slate-500 font-medium bg-[#242426] rounded-2xl border border-[#1a233a] shadow-inner">
                        {isFa ? "لیست پیگیری شما خالی است." : "Watchlist is currently empty."}
                      </div>
                    )}
                  </div>
                )}

                {activeSubTab === 'nfts' && (
                  <div className="p-10 text-center rounded-[24px] text-slate-400 text-xs font-medium bg-[#242426] border border-[#1a233a] shadow-sm mt-3 space-y-2">
                    <Award className="w-10 h-10 mx-auto text-slate-500 mb-1" />
                    <p>{isFa ? "مجموعه‌های دیجیتالی یافت نشد" : "NFT Collectibles Empty"}</p>
                    <p className="text-[10px] text-slate-500 font-normal max-w-xs mx-auto">
                      {isFa ? "آثار هنری و کلکسیون‌های بلاک‌چینی شما در این زبانه بارگذاری می‌شود." : "Your blockchain-registered artistic tokens will appear in this designated ledger."}
                    </p>
                  </div>
                )}

                {/* 8. PREDICTIONS FEED SEGMENT (widgets are #0e1526) */}
                <div className="pt-4.5">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-medium text-white text-sm tracking-wide flex items-center gap-1 hover:text-[#23d070] cursor-pointer">
                      <span>{dict.predictions}</span>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </h3>
                  </div>

                  {/* Horizontal Scroll Containers */}
                  <div className="flex gap-4.5 overflow-x-auto scrollbar-none pb-2.5">
                    
                    {/* Predict Card 1 */}
                    <div className="w-[285px] shrink-0 bg-[#242426] p-4 rounded-[22px] border border-[#1a233a] shadow-sm space-y-4 relative">
                      {/* Top indicator banner */}
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1.5 relative">
                          <div className="w-8 h-8 rounded-full bg-[#1b1b1c] border border-[#1a233a] flex items-center justify-center shadow-xs">
                            <span className="text-sm">⚽</span>
                          </div>
                          <span className="absolute -bottom-1 -right-1 bg-purple-600 text-[6.5px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-medium text-white">∞</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono tracking-wider font-medium">
                          $6M • 👤 0
                        </span>
                      </div>

                      <h4 className="font-medium text-white text-xs md:text-sm tracking-wide text-left" style={{ direction: "ltr" }}>
                        Mexico vs. Ecuador
                      </h4>

                      {/* Betting interactive action links */}
                      <div className="flex gap-2" style={{ direction: "ltr" }}>
                        <button 
                          onClick={() => alert(isFa ? "پیش‌بینی مکزیک ثبت شد." : "Voted Mexico!")}
                          className="flex-1 py-2 px-3 bg-[#1b1b1c] hover:bg-[#323235] text-slate-200 font-medium text-xs rounded-xl border border-[#1a233a] shadow-xs transition active:scale-[0.96]"
                        >
                          Mexico
                        </button>
                        <button 
                          onClick={() => alert(isFa ? "پیش‌بینی اکوادور ثبت شد." : "Voted Ecuador!")}
                          className="flex-1 py-2 px-3 bg-rose-950/30 hover:bg-rose-950/50 text-rose-400 font-medium text-xs rounded-xl border border-rose-900/40 shadow-xs transition active:scale-[0.96]"
                        >
                          Ecuador
                        </button>
                      </div>

                      {/* Details bar footer */}
                      <div className="flex justify-between items-center border-t border-[#1a233a] pt-3.5" style={{ direction: "ltr" }}>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono font-medium">
                          <span className="text-[#10b981] animate-pulse">⏰</span>
                          <span>{countdown.h}H {countdown.m}M {countdown.s}S</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] font-medium text-[#0366d6]">
                          <span className="bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-900/40 text-[9px] uppercase text-blue-400 font-display">Polymarket</span>
                        </div>
                      </div>
                    </div>

                    {/* Predict Card 2 */}
                    <div className="w-[285px] shrink-0 bg-[#242426] p-4 rounded-[22px] border border-[#1a233a] shadow-sm space-y-4 relative">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1.5 relative">
                          <div className="w-8 h-8 rounded-full bg-[#1b1b1c] border border-[#1a233a] flex items-center justify-center shadow-xs">
                            <span className="text-sm">⚽</span>
                          </div>
                          <span className="absolute -bottom-1 -right-1 bg-purple-600 text-[6.5px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-medium text-white">∞</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono tracking-wider font-medium">
                          $12M • 👤 452
                        </span>
                      </div>

                      <h4 className="font-medium text-white text-xs md:text-sm tracking-wide text-left" style={{ direction: "ltr" }}>
                        England vs. Denmark
                      </h4>

                      <div className="flex gap-2" style={{ direction: "ltr" }}>
                        <button 
                          onClick={() => alert("Voted England!")}
                          className="flex-1 py-2 px-3 bg-emerald-950/30 hover:bg-emerald-950/50 text-[#10b981] font-medium text-xs rounded-xl border border-emerald-900/40 shadow-xs transition"
                        >
                          England
                        </button>
                        <button 
                          onClick={() => alert("Voted Denmark!")}
                          className="flex-1 py-2 px-3 bg-[#1b1b1c] hover:bg-[#323235] text-slate-200 font-medium text-xs rounded-xl border border-[#1a233a] shadow-xs transition animate-fade-in"
                        >
                          Denmark
                        </button>
                      </div>

                      <div className="flex justify-between items-center border-t border-[#1a233a] pt-3.5" style={{ direction: "ltr" }}>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono font-medium">
                          <span>⏰</span>
                          <span>16H {countdown.m}M {countdown.s}S</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] font-medium text-[#0366d6]">
                          <span className="bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-900/40 text-[9px] uppercase text-blue-400 font-display">Polymarket</span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* 9. PERPETUALS DERIVATIVES SEGMENT (widgets are #0e1526) */}
                <div className="pt-4.5">
                  <div className="flex justify-between items-center mb-3">
                    <h3 
                      onClick={() => setActiveTab('perps')}
                      className="font-medium text-white text-sm tracking-wide flex items-center gap-1 hover:text-[#23d070] cursor-pointer"
                    >
                      <span>{dict.perps}</span>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    {/* ETH Perps */}
                    <div 
                      onClick={() => { setPerpCoin("ETH"); setActiveTab('perps'); }}
                      className="bg-[#242426] hover:bg-[#323235] rounded-[22px] p-4 border border-[#1a233a] shadow-sm flex flex-col justify-between h-[125px] cursor-pointer transition active:scale-[0.97]"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-[#627eea] rounded-full flex items-center justify-center text-[10px] font-medium text-white">Ξ</div>
                        <span className="text-xs font-medium tracking-wider text-white">ETH Perps</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-normal text-left font-medium">
                        Trade ETH with up to 200x leverage.
                      </p>
                      <div className="text-[9px] font-mono text-slate-400 text-left">
                        $184K Vol
                      </div>
                    </div>

                    {/* SOL Perps */}
                    <div 
                      onClick={() => { setPerpCoin("SOL"); setActiveTab('perps'); }}
                      className="bg-[#242426] hover:bg-[#323235] rounded-[22px] p-4 border border-[#1a233a] shadow-sm flex flex-col justify-between h-[125px] cursor-pointer transition active:scale-[0.97]"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-gradient-to-tr from-[#9945FF] to-[#14F195] rounded-full flex items-center justify-center text-[10px] font-medium text-white">S</div>
                        <span className="text-xs font-medium tracking-wider text-white">SOL Perps</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-normal text-left font-medium">
                        Trade SOL with up to 100x leverage.
                      </p>
                      <div className="text-[9px] font-mono text-slate-400 text-left">
                        $995K Vol
                      </div>
                    </div>
                  </div>
                </div>

                {/* 10. EARN INTEREST SEGMENT (widgets are #242426) */}
                <div className="pt-4.5">
                  <div className="flex justify-between items-center mb-3">
                    <h3 
                      onClick={() => setActiveTab('discover')}
                      className="font-extrabold text-white text-sm tracking-wide flex items-center gap-1 hover:text-[#23d070] cursor-pointer"
                    >
                      <span>{dict.earn}</span>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    {/* Juno Staking */}
                    <div 
                      onClick={() => { setActiveTab('discover'); }}
                      className="bg-[#242426] p-4.5 rounded-[22px] border border-[#1a233a] shadow-sm text-left relative cursor-pointer hover:bg-[#323235] transition h-[125px] flex flex-col justify-between"
                      style={{ direction: "ltr" }}
                    >
                      <div className="w-7 h-7 bg-red-600 rounded-full flex items-center justify-center text-xs font-medium shadow text-white">
                        𝔍
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-white leading-snug">
                          Earn up to <span className="text-[#10b981]">24.90% APY</span>
                        </p>
                        <p className="text-[10px] text-slate-400 font-display font-medium">on Juno</p>
                      </div>
                    </div>

                    {/* Kusama Staking */}
                    <div 
                      onClick={() => { setActiveTab('discover'); }}
                      className="bg-[#242426] p-4.5 rounded-[22px] border border-[#1a233a] shadow-sm text-left relative cursor-pointer hover:bg-[#323235] transition h-[125px] flex flex-col justify-between"
                      style={{ direction: "ltr" }}
                    >
                      <div className="w-7 h-7 bg-neutral-900 border border-white/10 rounded-full flex items-center justify-center text-xs shadow text-white">
                        🦅
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-white leading-snug">
                          Earn up to <span className="text-[#10b981]">15.50% APY</span>
                        </p>
                        <p className="text-[10px] text-slate-400">on Kusama</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 11. TRANSACTION HISTORY SEGMENT (widgets are #242426) */}
                <div className="pt-4.5">
                  <div className="flex justify-between items-center mb-3">
                    <h3 
                      onClick={() => setShowAllTransactions(true)}
                      className="font-medium text-white text-sm tracking-wide flex items-center gap-1 hover:text-[#23d070] cursor-pointer"
                    >
                      <span>{dict.history}</span>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </h3>
                  </div>

                  {/* Simulated ledger logs */}
                  <div className="space-y-3">
                    {wallet.transactions && wallet.transactions.filter((tx: any) => tx && tx.timestamp).length > 0 ? (
                      [...(wallet.transactions || [])]
                        .filter((tx: any) => tx && tx.timestamp)
                        .sort((a, b) => b.timestamp - a.timestamp)
                        .slice(0, 3)
                        .map((tx) => (
                          <div 
                            key={tx.id} 
                            className="p-3.5 bg-[#242426] border border-[#1a233a] rounded-2xl flex justify-between items-center text-xs" 
                            style={{ direction: "ltr" }}
                          >
                            <div className="flex gap-3 items-center">
                              <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                                tx.type === 'send' 
                                  ? 'bg-rose-950/40 text-rose-400' 
                                  : tx.type === 'swap'
                                  ? 'bg-blue-950/40 text-blue-400'
                                  : 'bg-emerald-950/40 text-[#23d070]'
                              }`}>
                                {tx.type === 'send' ? (
                                  <ArrowUpRight className="w-4.5 h-4.5" />
                                ) : tx.type === 'swap' ? (
                                  <RefreshCw className="w-4.5 h-4.5" />
                                ) : (
                                  <ArrowDownLeft className="w-4.5 h-4.5" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-white">
                                  {tx.type === 'send' 
                                    ? (isFa ? "ارسال" : "Send") 
                                    : tx.type === 'swap'
                                    ? (isFa ? "تبدیل" : "Swap")
                                    : (isFa ? "دریافت" : "Receive")
                                  }
                                </p>
                                <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                                  {tx.type === 'send' ? (
                                    `${isFa ? "به" : "To"}: ${formatAddress(tx.toAddress, 5)}`
                                  ) : tx.type === 'swap' ? (
                                    `${tx.coin} ➔ ${tx.toCoin || ''}`
                                  ) : (
                                    `${isFa ? "از" : "From"}: ${formatAddress(tx.fromAddress, 5)}`
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="text-right font-mono">
                              <p className={`font-medium ${tx.type === 'send' ? 'text-rose-500' : 'text-[#23d070]'}`}>
                                {tx.type === 'send' ? '-' : '+'}{tx.amount} {tx.coin}
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                ≈ ${tx.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </p>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="p-8 text-center rounded-2xl text-slate-500 text-xs font-semibold bg-[#242426] border border-[#1a233a] shadow-sm">
                        {isFa ? "هیچ تراکنشی ثبت نشده است" : "No transaction history yet"}
                      </div>
                    )}

                    {/* View all button */}
                    <button 
                      onClick={() => { setShowAllTransactions(true); }}
                      className="w-full py-3 bg-[#242426] hover:bg-[#323235] text-slate-200 border border-[#1a233a] font-medium rounded-2xl transition cursor-pointer text-xs font-display flex items-center justify-center gap-1 mt-4 active:scale-99 shadow-xs"
                    >
                      <span>{dict.viewAll}</span>
                      <ChevronRight className={`w-3.5 h-3.5 ${isFa ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* ============ B. MARKETS INFORMATION FEED ============ */}
            {activeTab === 'markets' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center px-1">
                  <h3 className="font-medium text-white text-md tracking-wide uppercase font-display">{dict.markets}</h3>
                  <span className="text-[9px] text-[#10b981] bg-emerald-950/30 border border-emerald-900/40 px-2 py-0.5 rounded-full font-medium">
                    LIVE
                  </span>
                </div>

                <div className="rounded-3xl overflow-hidden bg-[#242426] border border-[#1a233a] divide-y divide-[#1a233a] shadow-sm">
                  {coinsList.map((coin) => (
                    <div 
                      key={coin.symbol} 
                      onClick={() => setSelectedCoin(coin)}
                      className="p-4 flex justify-between items-center text-xs hover:bg-[#323235] transition cursor-pointer animate-fade-in"
                    >
                      <div className="flex items-center gap-3">
                        {renderCryptoLogo(coin)}
                        <div>
                          <span className="font-medium text-white block font-display">{isFa ? coin.nameFa : coin.name}</span>
                          <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">{coin.symbol} / USD</span>
                        </div>
                      </div>

                      <div className="text-right font-mono">
                        <span className="font-medium text-white block text-sm">
                          ${(prices[coin.symbol] ?? coin.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                        <span className={`text-[10px] font-bold ${
                          (changes24h[coin.symbol] ?? coin.change24h) >= 0 ? 'text-[#10b981]' : 'text-rose-600'
                        }`}>
                          {(changes24h[coin.symbol] ?? coin.change24h) >= 0 ? '+' : ''}
                          {changes24h[coin.symbol] ?? coin.change24h}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ============ C. LEVERAGE PERPS POSITION SIMULATOR ============ */}
            {activeTab === 'perps' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium text-white text-md tracking-wide font-display">{isFa ? "بازار معاملات اهرمی پرپ" : "Leverage Perps Trading"}</h3>
                  <div className="flex bg-[#242426] p-1 rounded-xl border border-[#1a233a] shadow-xs">
                    {["ETH", "SOL", "BTC"].map(sym => (
                      <button
                        key={sym}
                        onClick={() => setPerpCoin(sym)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${perpCoin === sym ? 'bg-[#23d070] text-black' : 'text-slate-400'}`}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Simulated Chart Container */}
                <div className="bg-[#242426] border border-[#1a233a] rounded-3xl p-5 shadow-xs relative overflow-hidden space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-lg font-black font-mono text-white">{perpCoin}/USD</span>
                      <span className="text-xs text-slate-400 ml-2 font-mono">
                        ${(perpLivePrices[perpCoin] || prices[perpCoin] || (perpCoin === "BTC" ? 92000 : perpCoin === "ETH" ? 3400 : 140)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {/* TradingView Render Mode */}
                  <div className="relative w-full rounded-2xl border border-[#1a233a] bg-[#1b1b1c] overflow-hidden" style={{ height: '340px' }}>
                    <iframe
                      id="tradingview-perp-chart"
                      name="tradingview-perp-chart"
                      title="TradingView Live Chart"
                      src={`https://s.tradingview.com/widgetembed/?symbol=BINANCE:${perpCoin}USDT&theme=dark&style=1&timezone=Etc%2FUTC&studies=%5B%5D&locale=${isFa ? 'fa' : 'en'}`}
                      className="w-full h-full border-0 absolute inset-0"
                      allowFullScreen
                    ></iframe>
                  </div>
                </div>

                {/* Trade Config Panel */}
                <div className="bg-[#242426] border border-[#1a233a] rounded-3xl p-5 shadow-xs space-y-4">
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => setTradeType('long')}
                      className={`flex-1 py-3 text-xs font-black rounded-xl transition cursor-pointer border ${
                        tradeType === 'long' 
                          ? 'bg-emerald-950/30 text-[#10b981] border-emerald-900/40' 
                          : 'bg-[#1b1b1c] text-slate-400 border-[#1a233a]'
                      }`}
                    >
                      {dict.long}
                    </button>
                    <button
                      onClick={() => setTradeType('short')}
                      className={`flex-1 py-3 text-xs font-black rounded-xl transition cursor-pointer border ${
                        tradeType === 'short' 
                          ? 'bg-rose-950/30 text-rose-400 border-rose-900/40' 
                          : 'bg-[#1b1b1c] text-slate-400 border-[#1a233a]'
                      }`}
                    >
                      {dict.short}
                    </button>
                  </div>

                  {/* Leverage slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-400">
                      <span>{dict.leverageLabel}</span>
                      <span className="text-[#10b981] font-mono text-sm font-extrabold">{leverage}x</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="100" 
                      value={leverage} 
                      onChange={(e) => setLeverage(Number(e.target.value))}
                      className="w-full accent-[#23d070] cursor-pointer"
                    />
                  </div>

                  {/* Margin details */}
                  <div className="flex gap-3 items-center">
                    <div className="flex-1 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold block">{dict.margin} (USD)</span>
                      <input 
                        type="number" 
                        value={marginInput} 
                        onChange={(e) => setMarginInput(e.target.value)}
                        placeholder="10.00" 
                        className="bg-[#1b1b1c] text-white border border-[#1a233a] rounded-xl px-3 py-2 text-xs font-mono font-bold w-full focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={openPerpTrade}
                      className="h-10 mt-5 px-6 bg-[#23d070] hover:bg-[#23d070]/90 text-black font-medium rounded-xl text-xs transition active:scale-[0.96] shrink-0 cursor-pointer"
                    >
                      {isFa ? "ثبت معامله" : "Open Trade"}
                    </button>
                  </div>
                </div>

                {/* Open Positions List */}
                <div className="space-y-2.5">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-450">{dict.openPos}</h4>
                  
                  {perpPositions.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-550 font-semibold bg-[#242426] rounded-2xl border border-[#1a233a]">
                      {dict.noPos}
                    </div>
                  ) : (
                    perpPositions.map((pos) => (
                      <div key={pos.id} className="bg-[#242426] p-4 rounded-2xl border border-[#1a233a] shadow-xs space-y-2.5 animate-fade-in">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${pos.type === 'long' ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-950/40 text-rose-400'}`}>
                              {pos.type.toUpperCase()}
                            </span>
                            <span className="font-extrabold text-white text-xs font-mono">{pos.coin}/USD</span>
                            <span className="text-[10px] text-slate-400 font-mono">({pos.leverage}x)</span>
                          </div>
                          <button 
                            onClick={() => closePerpPosition(pos.id)}
                            className="text-[10px] font-bold text-rose-500 hover:text-rose-400 transition cursor-pointer bg-transparent border-none"
                          >
                            {isFa ? "بستن معامله" : "Close Position"}
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-[11px] border-t border-[#1a233a] pt-2.5 font-mono">
                          <div>
                            <span className="text-slate-400 block text-[9px]">{dict.entryPrice}</span>
                            <span className="font-bold text-slate-200">${pos.entryPrice}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px]">{dict.currentPrice}</span>
                            <span className="font-bold text-slate-200">${pos.currentPrice}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 block text-[9px]">{dict.pnl}</span>
                            <span className={`font-black ${pos.pnl >= 0 ? 'text-[#10b981]' : 'text-rose-500'}`}>
                              {pos.pnl >= 0 ? '+' : ''}${pos.pnl}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

              </div>
            )}

            {/* ============ D. DEFI ECOSYSTEM DISCOVER VIEW ============ */}
            {activeTab === 'discover' && (
              <div className="space-y-4">
                <h3 className="font-medium text-white text-md tracking-wide font-display">{dict.discover}</h3>

                {/* Staking Yield Card 1 */}
                <div className="bg-[#242426] border border-[#1a233a] p-5 rounded-3xl shadow-xs space-y-4 relative">
                  <div className="absolute top-0 right-0 bg-[#23d070] text-black text-[9px] font-black px-2.5 py-0.5 rounded-bl-xl uppercase tracking-widest animate-pulse font-display">
                    HOT APY
                  </div>

                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-lg shadow text-white">𝔍</div>
                    <div>
                      <h4 className="font-medium text-white text-sm">Juno Yield Sync</h4>
                      <p className="text-[10px] text-slate-400 font-display font-semibold">Staking APY: <span className="text-[#10b981] font-mono font-bold">24.90%</span></p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center border-t border-[#1a233a] pt-3.5">
                    <div className="text-xs font-mono text-slate-400">
                      <span>{dict.stakedAmount} </span>
                      <span className="text-white font-bold">{stakingStatus["Juno"].staked} JUNO</span>
                    </div>
                    <button
                      onClick={() => handleStakeCoin("Juno", 10)}
                      className="py-1.5 px-4 bg-[#1b1b1c] hover:bg-[#323235] text-[#23d070] font-black border border-emerald-900/40 rounded-xl text-xs transition cursor-pointer active:scale-95 shadow-xs"
                    >
                      {dict.stakeBtn} (+10)
                    </button>
                  </div>
                </div>

                {/* Staking Yield Card 2 */}
                <div className="bg-[#242426] border border-[#1a233a] p-5 rounded-3xl shadow-xs space-y-4">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-neutral-900 border border-white/10 rounded-full flex items-center justify-center text-lg shadow text-white">🦅</div>
                    <div>
                      <h4 className="font-medium text-white text-sm">Kusama Yield Sync</h4>
                      <p className="text-[10px] text-slate-450">Staking APY: <span className="text-[#10b981] font-mono font-bold">15.50%</span></p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center border-t border-[#1a233a] pt-3.5">
                    <div className="text-xs font-mono text-slate-400">
                      <span>{dict.stakedAmount} </span>
                      <span className="text-white font-bold">{stakingStatus["Kusama"].staked} KSM</span>
                    </div>
                    <button
                      onClick={() => handleStakeCoin("Kusama", 5)}
                      className="py-1.5 px-4 bg-[#1b1b1c] hover:bg-[#323235] text-[#23d070] font-black border border-emerald-900/40 rounded-xl text-xs transition cursor-pointer active:scale-95 shadow-xs"
                    >
                      {dict.stakeBtn} (+5)
                    </button>
                  </div>
                </div>

                {/* Defi Dapps Catalog */}
                <div className="space-y-2.5">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-450">{isFa ? "اکوسیستم‌های مرتبط" : "Simulated Integrations"}</h4>
                  <div className="grid grid-cols-3 gap-3">
                    
                    {/* App 1 */}
                    <div className="bg-[#242426] border border-[#1a233a] p-3 rounded-2xl text-center space-y-2 cursor-pointer hover:bg-[#323235] transition shadow-xs">
                      <div className="w-9 h-9 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto text-base">🥞</div>
                      <p className="text-[10.5px] font-bold text-white leading-none">Pancake</p>
                    </div>

                    {/* App 2 */}
                    <div className="bg-[#242426] border border-[#1a233a] p-3 rounded-2xl text-center space-y-2 cursor-pointer hover:bg-[#323235] transition shadow-xs">
                      <div className="w-9 h-9 bg-pink-500/10 text-pink-500 rounded-full flex items-center justify-center mx-auto text-base">🦄</div>
                      <p className="text-[10.5px] font-bold text-white leading-none">Uniswap</p>
                    </div>

                    {/* App 3 */}
                    <div className="bg-[#242426] border border-[#1a233a] p-3 rounded-2xl text-center space-y-2 cursor-pointer hover:bg-[#323235] transition shadow-xs">
                      <div className="w-9 h-9 bg-blue-500/10 text-blue-400 rounded-full flex items-center justify-center mx-auto text-base">⛵</div>
                      <p className="text-[10.5px] font-bold text-white leading-none">OpenSea</p>
                    </div>

                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </div>

      {/* 3. SETTINGS OVERLAY DRAWER (widgets are #1b1b1c with clean dark details) */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4 overflow-y-auto">
          <div className="bg-[#242426] border border-[#1a233a] rounded-t-[32px] rounded-b-2xl w-full max-w-md max-h-[85vh] overflow-y-auto shadow-2xl relative space-y-5 p-6 animate-slide-up">
            
            {/* Drawer top close drag bar handler */}
            <div className="w-12 h-1 bg-[#1a233a] rounded-full mx-auto mb-2 cursor-pointer" onClick={() => setShowSettingsDrawer(false)}></div>

            <div className="flex justify-between items-center pb-2 border-b border-[#1a233a]">
              <h3 className="font-medium text-white text-sm tracking-wide font-display flex items-center gap-2">
                <Sliders className="w-4.5 h-4.5 text-[#10b981]" />
                <span>{dict.settingsTitle}</span>
              </h3>
              <button 
                onClick={() => setShowSettingsDrawer(false)}
                className="text-slate-450 hover:text-white transition font-medium text-sm px-2 cursor-pointer bg-transparent border-none"
              >
                {dict.closeBtn}
              </button>
            </div>

            {/* Language switch */}
            <div className="flex justify-between items-center p-3 bg-[#1b1b1c] border border-[#1a233a] rounded-2xl text-xs">
              <span className="font-medium text-slate-300">{isFa ? "تغییر زبان والت" : "System Language"}</span>
              <button 
                onClick={onToggleLang}
                className="px-3 py-1.5 bg-[#23d070] hover:bg-[#10b981] text-black font-medium rounded-xl transition cursor-pointer"
              >
                {isFa ? "ENGLISH" : "فارسی"}
              </button>
            </div>

            {/* Firestore DB State panel */}
            <div className="p-4 rounded-2xl space-y-2.5 text-xs leading-relaxed bg-[#1b1b1c] border border-[#1a233a] font-mono">
              <div className="flex items-center gap-2 text-[#10b981] font-medium">
                <ShieldCheck className="w-4.5 h-4.5" />
                <span>{dict.syncedDb}</span>
              </div>
              <div className="space-y-1.5 text-slate-400 text-[10px] break-all border-t border-[#1a233a] pt-3">
                <div>{isFa ? "شناسه دیتابیس والت:" : "Wallet Firestore ID:"}</div>
                <div className="text-white bg-[#242426] p-2 rounded border border-[#1a233a] font-medium select-all mt-1">{wallet.walletId}</div>
                <div>{isFa ? "تاریخ ایجاد والت بازیابی شده:" : "Wallet Seed Created On:"}</div>
                <div className="text-slate-200 font-medium">{new Date(wallet.createdAt).toLocaleString()}</div>
              </div>
            </div>

            {/* Mnemonic recovery revealed seed phrases */}
            <div className="p-4 rounded-2xl bg-[#1b1b1c] border border-[#1a233a] space-y-3">
              <h4 className="font-medium text-white text-xs">{isFa ? "🔑 کلمات بازیابی والت امن" : "🔑 Secured Seed Phrase"}</h4>

              {!showMnemonicInSettings ? (
                <button
                  onClick={() => setShowMnemonicInSettings(true)}
                  className="w-full py-2.5 bg-[#242426] hover:bg-[#323235] text-slate-200 border border-[#1a233a] rounded-xl text-xs font-medium transition cursor-pointer shadow-xs"
                >
                  {dict.revealSeed}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-[#242426] border border-[#1a233a] rounded-xl font-mono text-xs text-center text-[#10b981] select-all font-medium leading-relaxed shadow-inner">
                    {wallet.mnemonic}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleCopyMnemonic}
                      className="flex-1 py-2 bg-[#242426] hover:bg-[#323235] border border-[#1a233a] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition shadow-xs text-white"
                    >
                      {copiedMnemonic ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#10b981] animate-pulse" />
                          <span className="text-[#10b981]">{isFa ? "کپی شد" : "Copied"}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span>{dict.copySeed}</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => setShowMnemonicInSettings(false)}
                      className="py-2 px-3 bg-[#242426] hover:bg-[#323235] border border-[#1a233a] rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer transition shadow-xs"
                    >
                      {isFa ? "مخفی کردن" : "Hide"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Lock / Log out wallet button */}
            <button 
              onClick={() => {
                setShowSettingsDrawer(false);
                onLogout();
              }}
              className="w-full py-3 bg-rose-950/30 hover:bg-rose-950/50 text-rose-400 rounded-xl text-xs font-medium transition flex items-center justify-center gap-1.5 cursor-pointer border border-rose-900/40 shadow-sm"
            >
              <LogOut className="w-4 h-4 text-rose-400" />
              <span>{dict.lockBtn}</span>
            </button>

          </div>
        </div>
      )}

      {/* 4. PRESTIGE FLOATING BOTTOM DOCK NAVIGATION BAR (using #242426/95, matching dark aesthetic) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-md bg-[#242426]/95 backdrop-blur-md rounded-[28px] px-3.5 py-2 flex justify-between items-center shadow-xl border border-[#1a233a] z-40 select-none">
        
        {/* NAV 1: HOME */}
        <button
          onClick={() => { setSelectedCoin(null); setActiveTab('home'); }}
          className={`flex items-center gap-1.5 py-2 px-3.5 rounded-full transition-all cursor-pointer ${
            activeTab === 'home' && !selectedCoin
              ? 'bg-[#223f2e] text-white font-semibold scale-[1.02]' 
              : 'text-slate-450 hover:text-white'
          }`}
        >
          <Home className="w-5 h-5 shrink-0" />
          {(activeTab === 'home' && !selectedCoin) && <span className="text-[11px] uppercase font-sans tracking-wide font-semibold">{dict.home}</span>}
        </button>

        {/* NAV 2: MARKETS */}
        <button
          onClick={() => { setSelectedCoin(null); setActiveTab('markets'); }}
          className={`flex items-center gap-1.5 py-2 px-3.5 rounded-full transition-all cursor-pointer ${
            activeTab === 'markets'
              ? 'bg-[#223f2e] text-white font-semibold scale-[1.02]' 
              : 'text-slate-450 hover:text-white'
          }`}
        >
          <TrendingUp className="w-5 h-5 shrink-0" />
          {activeTab === 'markets' && <span className="text-[11px] uppercase font-sans tracking-wide font-semibold">{dict.markets}</span>}
        </button>

        {/* NAV 3: FLOATING CENTRAL SWAP SPEED DIAL */}
        <button
          onClick={onSwapClick}
          className="w-11 h-11 bg-[#23d070] hover:bg-emerald-400 text-black rounded-full flex items-center justify-center cursor-pointer transition-all shadow-md active:scale-90 scale-110 -translate-y-1 z-50 border border-emerald-300/20"
          title={dict.swap}
        >
          <RefreshCw className="w-5 h-5 text-black font-medium rotate-45" />
        </button>

        {/* NAV 4: LEVERAGE PERPETUALS */}
        <button
          onClick={() => { setSelectedCoin(null); setActiveTab('perps'); }}
          className={`flex items-center gap-1.5 py-2 px-3.5 rounded-full transition-all cursor-pointer ${
            activeTab === 'perps'
              ? 'bg-[#223f2e] text-white font-semibold scale-[1.02]' 
              : 'text-slate-450 hover:text-white'
          }`}
        >
          <Layers className="w-5 h-5 shrink-0" />
          {activeTab === 'perps' && <span className="text-[11px] uppercase font-sans tracking-wide font-semibold">{dict.perps}</span>}
        </button>

        {/* NAV 5: EXPLORE / DISCOVER */}
        <button
          onClick={() => { setSelectedCoin(null); setActiveTab('discover'); }}
          className={`flex items-center gap-1.5 py-2 px-3.5 rounded-full transition-all cursor-pointer ${
            activeTab === 'discover'
              ? 'bg-[#223f2e] text-white font-semibold scale-[1.02]' 
              : 'text-slate-450 hover:text-white'
          }`}
        >
          <Compass className="w-5 h-5 shrink-0" />
          {activeTab === 'discover' && <span className="text-[11px] uppercase font-sans tracking-wide font-semibold">{dict.discover}</span>}
        </button>

      </div>

    </div>
  );
}
