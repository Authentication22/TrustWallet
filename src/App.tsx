/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Plus } from 'lucide-react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { ref, onValue, set } from 'firebase/database';

import { Language, WalletState, Transaction, CoinData } from './types';
import { generateMnemonic, generateAddressForCoin } from './utils/cryptoUtils';
import { 
  createOrGetWallet, 
  createLocalWalletState,
  backgroundSyncWallet,
  addTransactionToWallet, 
  getWalletFromFirestore,
  COIN_METADATA,
  db,
  rtdb,
  DEFAULT_ENABLED_TOKENS
} from './lib/firebase';

import WalletWelcome from './components/WalletWelcome';
import MnemonicDisplay from './components/MnemonicDisplay';
import MnemonicImport from './components/MnemonicImport';
import WalletDashboard from './components/WalletDashboard';
import SendModal from './components/SendModal';
import ReceiveModal from './components/ReceiveModal';
import SwapModal from './components/SwapModal';
import ManageTokensModal from './components/ManageTokensModal';

const LOCAL_STORAGE_MNEMONIC_KEY = "trust_wallet_sim_mnemonic";
const LOCAL_STORAGE_LANG_KEY = "trust_wallet_sim_lang";

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_LANG_KEY);
    return (saved === 'en' || saved === 'fa') ? saved : 'fa';
  });

  const [screen, setScreen] = useState<'welcome' | 'create-mnemonic' | 'import-mnemonic' | 'dashboard'>('welcome');
  const [activeWallet, setActiveWallet] = useState<WalletState | null>(null);
  const [temporaryMnemonic, setTemporaryMnemonic] = useState<string | null>(null);
  const [livePrices, setLivePrices] = useState<Record<string, { price: number; change: number }>>({});
  const [tokenMarkets, setTokenMarkets] = useState<any[]>([]);

  // Active modal controls
  const [sendCoinSymbol, setSendCoinSymbol] = useState<string | null>(null);
  const [receiveCoinSymbol, setReceiveCoinSymbol] = useState<string | null>(null);
  const [isSwapOpen, setIsSwapOpen] = useState(false);
  const [isManageTokensOpen, setIsManageTokensOpen] = useState(false);

  const isFa = lang === 'fa';

  // Fetch full market data for enabled tokens
  useEffect(() => {
    const fetchMarkets = async () => {
      const enabledIds = activeWallet?.enabledTokens || DEFAULT_ENABLED_TOKENS;
      if (!enabledIds || enabledIds.length === 0) return;
      
      try {
        const response = await fetch(`/api/coins/markets?ids=${enabledIds.join(',')}`);
        const data = await response.json();
        if (Array.isArray(data)) {
          setTokenMarkets(data);
          
          // Also update livePrices map for quick access
          const priceMap: Record<string, { price: number; change: number }> = {};
          data.forEach(coin => {
            priceMap[coin.symbol.toUpperCase()] = { 
              price: coin.current_price, 
              change: coin.price_change_percentage_24h 
            };
          });
          setLivePrices(priceMap);
        }
      } catch (error) {
        console.error("Error fetching market data:", error);
      }
    };

    fetchMarkets();
    const interval = setInterval(fetchMarkets, 60000);
    return () => clearInterval(interval);
  }, [activeWallet?.enabledTokens]);

  // Helper to get updated coin data merging metadata with live prices and token list
  const getMergedCoinData = (): CoinData[] => {
    // Create a list based on tokenMarkets (from API)
    return tokenMarkets.map(coin => {
      const symbol = coin.symbol.toUpperCase();
      const meta = COIN_METADATA[symbol];
      
      return {
        id: coin.id,
        symbol,
        name: coin.name,
        nameFa: meta?.nameFa || coin.name,
        balance: activeWallet?.balances[symbol] ?? 0,
        priceUsd: coin.current_price,
        change24h: coin.price_change_percentage_24h,
        address: activeWallet?.addresses[symbol] ?? "",
        icon: coin.image, // Use real icon from API
        color: meta?.color || "from-slate-500 to-slate-700",
        sparkline: []
      };
    });
  };

    // Toggle token in Firestore
  const handleToggleToken = async (tokenId: string, symbol?: string) => {
    if (!activeWallet) return;
    
    const currentEnabled = activeWallet.enabledTokens || [...DEFAULT_ENABLED_TOKENS];
    let nextEnabled: string[];
    const coinSymbol = symbol?.toUpperCase();
    
    const updates: Record<string, any> = {};
    
    if (currentEnabled.includes(tokenId)) {
      nextEnabled = currentEnabled.filter(id => id !== tokenId);
    } else {
      nextEnabled = [...currentEnabled, tokenId];
      
      // Generate address and set initial balance of 0 if it doesn't already exist
      if (coinSymbol) {
        const currentBalances = activeWallet.balances || {};
        const currentAddresses = activeWallet.addresses || {};
        
        if (!(coinSymbol in currentBalances)) {
          updates[`balances.${coinSymbol}`] = 0;
        }
        if (!(coinSymbol in currentAddresses)) {
          const generatedAddr = generateAddressForCoin(activeWallet.walletId, coinSymbol);
          updates[`addresses.${coinSymbol}`] = generatedAddr;
        }
      }
    }
    
    updates.enabledTokens = nextEnabled;
    
    // 1. Attempt Firestore update
    try {
      const docRef = doc(db, 'simulated_wallets', activeWallet.walletId);
      await updateDoc(docRef, updates);
    } catch (err) {
      console.warn("Firestore updateDoc failed in handleToggleToken:", err);
    }
    
    // 2. Update Realtime Database synchronously
    if (rtdb) {
      try {
        const nextBalances = { ...(activeWallet.balances || {}) };
        const nextAddresses = { ...(activeWallet.addresses || {}) };
        
        if (coinSymbol && !currentEnabled.includes(tokenId)) {
          if (!(coinSymbol in nextBalances)) nextBalances[coinSymbol] = 0;
          if (!(coinSymbol in nextAddresses)) nextAddresses[coinSymbol] = generateAddressForCoin(activeWallet.walletId, coinSymbol);
        }
        
        const balancesRef = ref(rtdb, `wallets/${activeWallet.walletId}/balances`);
        const addressesRef = ref(rtdb, `wallets/${activeWallet.walletId}/addresses`);
        const enabledRef = ref(rtdb, `wallets/${activeWallet.walletId}/enabledTokens`);
        
        set(balancesRef, nextBalances).catch(e => console.warn("RTDB balances update failed:", e));
        set(addressesRef, nextAddresses).catch(e => console.warn("RTDB addresses update failed:", e));
        set(enabledRef, nextEnabled).catch(e => console.warn("RTDB enabledTokens update failed:", e));
      } catch (rtdbErr) {
        console.warn("RTDB reference setup failed:", rtdbErr);
      }
    }
  };

  // Persist language choices
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_LANG_KEY, lang);
  }, [lang]);

  // Listen to Firestore real-time updates for the active wallet
  useEffect(() => {
    if (!activeWallet?.walletId || rtdb) return; // Skip Firestore listener if RTDB is active to avoid conflicts

    const docRef = doc(db, 'simulated_wallets', activeWallet.walletId);
    
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as WalletState;
        setActiveWallet(data);
      }
    }, (error) => {
      console.error("Firestore real-time sync error: ", error);
    });

    return () => unsubscribe();
  }, [activeWallet?.walletId]);

  // Listen to Realtime Database updates for the active wallet
  useEffect(() => {
    if (!activeWallet?.walletId || !rtdb) return;

    const walletId = activeWallet.walletId;
    const walletRef = ref(rtdb, `wallets/${walletId}`);

    const unsubscribe = onValue(walletRef, (snapshot) => {
      if (snapshot.exists()) {
        const rtdbData = snapshot.val();
        setActiveWallet(prev => {
          if (!prev || prev.walletId !== walletId) return prev;
          
          const transactionsArray = (Array.isArray(rtdbData.transactions)
            ? rtdbData.transactions
            : (rtdbData.transactions ? Object.values(rtdbData.transactions) : [])).filter((tx: any) => tx && typeof tx === 'object' && tx.timestamp);

          // Use RTDB as the single absolute authority for addresses, balances, enabledTokens, and transactions
          return {
            ...prev,
            balances: rtdbData.balances || prev.balances || {},
            addresses: rtdbData.addresses || prev.addresses || {},
            transactions: transactionsArray,
            enabledTokens: rtdbData.enabledTokens || prev.enabledTokens || [],
            name: rtdbData.name || prev.name || "Wallet 1"
          };
        });
      } else {
        // If the wallet does not exist in Realtime Database yet, initialize it
        set(walletRef, {
          balances: activeWallet.balances,
          addresses: activeWallet.addresses,
          mnemonic: activeWallet.mnemonic,
          createdAt: activeWallet.createdAt,
          name: activeWallet.name || "Wallet 1",
          transactions: activeWallet.transactions || [],
          enabledTokens: activeWallet.enabledTokens || []
        }).catch(err => console.warn("Error initializing wallet in RTDB:", err));
      }
    }, (error) => {
      console.error("Realtime Database sync error: ", error);
    });

    return () => unsubscribe();
  }, [activeWallet?.walletId]);

  // Check for existing wallet session on startup
  useEffect(() => {
    const checkSession = () => {
      const savedMnemonic = localStorage.getItem(LOCAL_STORAGE_MNEMONIC_KEY);
      if (savedMnemonic) {
        try {
          // Initialize instantly
          const localWallet = createLocalWalletState(savedMnemonic);
          setActiveWallet(localWallet);
          setScreen('dashboard');
          
          // Sync background data
          backgroundSyncWallet(localWallet).then(syncedWallet => {
            if (syncedWallet) {
              setActiveWallet(prev => {
                // Ensure user hasn't logged out or switched wallets during sync
                if (!prev || prev.walletId !== syncedWallet.walletId) return prev;
                return {
                  ...prev,
                  balances: { ...prev.balances, ...syncedWallet.balances },
                  addresses: { ...prev.addresses, ...syncedWallet.addresses },
                  enabledTokens: syncedWallet.enabledTokens || prev.enabledTokens,
                  transactions: syncedWallet.transactions || prev.transactions
                };
              });
            }
          }).catch(error => {
            console.warn("Background restore sync error:", error);
          });
        } catch (error) {
          console.error("Failed to restore wallet session:", error);
          localStorage.removeItem(LOCAL_STORAGE_MNEMONIC_KEY);
        }
      }
    };
    checkSession();
  }, []);

  const handleToggleLang = () => {
    setLang(prev => prev === 'fa' ? 'en' : 'fa');
  };

  // Triggering new wallet creation
  const handleSelectCreate = () => {
    const freshMnemonic = generateMnemonic();
    setTemporaryMnemonic(freshMnemonic);
    setScreen('create-mnemonic');
  };

  const handleConfirmNewWallet = (walletName?: string) => {
    if (!temporaryMnemonic) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_MNEMONIC_KEY, temporaryMnemonic);
      
      // Initialize instantly
      const localWallet = createLocalWalletState(temporaryMnemonic, walletName);
      setActiveWallet(localWallet);
      setScreen('dashboard');
      setTemporaryMnemonic(null);

      // Sync background data
      backgroundSyncWallet(localWallet).then(syncedWallet => {
        if (syncedWallet) {
          setActiveWallet(prev => {
            if (!prev || prev.walletId !== syncedWallet.walletId) return prev;
            return {
              ...prev,
              balances: { ...prev.balances, ...syncedWallet.balances },
              addresses: { ...prev.addresses, ...syncedWallet.addresses },
              enabledTokens: syncedWallet.enabledTokens || prev.enabledTokens,
              transactions: syncedWallet.transactions || prev.transactions,
              name: syncedWallet.name || prev.name
            };
          });
        }
      }).catch(err => console.warn("Background creation sync error:", err));
    } catch (error) {
      console.error("Error creating wallet:", error);
    }
  };

  // Importing wallet with custom recovery words
  const handleImportWallet = (mnemonicPhrase: string) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_MNEMONIC_KEY, mnemonicPhrase);
      
      // Initialize instantly
      const localWallet = createLocalWalletState(mnemonicPhrase);
      setActiveWallet(localWallet);
      setScreen('dashboard');

      // Sync background data
      backgroundSyncWallet(localWallet).then(syncedWallet => {
        if (syncedWallet) {
          setActiveWallet(prev => {
            if (!prev || prev.walletId !== syncedWallet.walletId) return prev;
            return {
              ...prev,
              balances: { ...prev.balances, ...syncedWallet.balances },
              addresses: { ...prev.addresses, ...syncedWallet.addresses },
              enabledTokens: syncedWallet.enabledTokens || prev.enabledTokens,
              transactions: syncedWallet.transactions || prev.transactions
            };
          });
        }
      }).catch(err => console.warn("Background import sync error:", err));
    } catch (error) {
      console.error("Error importing wallet:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(LOCAL_STORAGE_MNEMONIC_KEY);
    setActiveWallet(null);
    setScreen('welcome');
  };

  // Transaction sending logic
  const handleSendSuccess = async (coinSymbol: string, amount: number, recipient: string, txHash: string) => {
    if (!activeWallet) return;

    const currentBalance = activeWallet.balances[coinSymbol] ?? 0;
    const currentPrice = livePrices[coinSymbol]?.price ?? COIN_METADATA[coinSymbol]?.price ?? 1;
    const nextBalances = {
      ...activeWallet.balances,
      [coinSymbol]: parseFloat((currentBalance - amount).toFixed(6))
    };

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'send',
      coin: coinSymbol,
      amount,
      amountUsd: amount * currentPrice,
      fromAddress: activeWallet.addresses[coinSymbol] ?? "",
      toAddress: recipient,
      timestamp: Date.now(),
      status: 'completed',
      txHash
    };

    // Optimistically update React state instantly
    setActiveWallet(prev => {
      if (!prev) return null;
      return {
        ...prev,
        balances: nextBalances,
        transactions: [newTx, ...(prev.transactions || [])]
      };
    });

    // Save transaction to DB and update balances
    await addTransactionToWallet(activeWallet.walletId, newTx, nextBalances);
  };

  // Transaction receiving logic (Simulated deposit)
  const handleReceiveSuccess = async (coinSymbol: string, amount: number, sender: string, txHash: string) => {
    if (!activeWallet) return;

    const currentBalance = activeWallet.balances[coinSymbol] ?? 0;
    const currentPrice = livePrices[coinSymbol]?.price ?? COIN_METADATA[coinSymbol]?.price ?? 1;
    const nextBalances = {
      ...activeWallet.balances,
      [coinSymbol]: parseFloat((currentBalance + amount).toFixed(6))
    };

    const newTx: Transaction = {
      id: `tx-recv-${Date.now()}`,
      type: 'receive',
      coin: coinSymbol,
      amount,
      amountUsd: amount * currentPrice,
      fromAddress: sender,
      toAddress: activeWallet.addresses[coinSymbol] ?? "",
      timestamp: Date.now(),
      status: 'completed',
      txHash
    };

    // Optimistically update React state instantly
    setActiveWallet(prev => {
      if (!prev) return null;
      return {
        ...prev,
        balances: nextBalances,
        transactions: [newTx, ...(prev.transactions || [])]
      };
    });

    // Save transaction to DB and update balances
    await addTransactionToWallet(activeWallet.walletId, newTx, nextBalances);
  };

  // Swap logic
  const handleSwapSuccess = async (fromSymbol: string, toSymbol: string, fromAmount: number, toAmount: number, txHash: string) => {
    if (!activeWallet) return;

    const fromBalance = activeWallet.balances[fromSymbol] ?? 0;
    const fromPrice = livePrices[fromSymbol]?.price ?? COIN_METADATA[fromSymbol]?.price ?? 1;
    const toBalance = activeWallet.balances[toSymbol] ?? 0;

    const nextBalances = {
      ...activeWallet.balances,
      [fromSymbol]: parseFloat((fromBalance - fromAmount).toFixed(6)),
      [toSymbol]: parseFloat((toBalance + toAmount).toFixed(6))
    };

    const newTx: Transaction = {
      id: `tx-swap-${Date.now()}`,
      type: 'swap',
      coin: fromSymbol,
      amount: fromAmount,
      amountUsd: fromAmount * fromPrice,
      fromAddress: activeWallet.addresses[fromSymbol] ?? "",
      toAddress: activeWallet.addresses[toSymbol] ?? "",
      toCoin: toSymbol,
      toAmount: toAmount,
      timestamp: Date.now(),
      status: 'completed',
      txHash
    };

    // Optimistically update React state instantly
    setActiveWallet(prev => {
      if (!prev) return null;
      return {
        ...prev,
        balances: nextBalances,
        transactions: [newTx, ...(prev.transactions || [])]
      };
    });

    await addTransactionToWallet(activeWallet.walletId, newTx, nextBalances);
  };

  return (
    <div className="min-h-screen bg-[#1b1b1c] text-slate-100">
      
      {/* Route Switcher */}
      {screen === 'welcome' && (
        <WalletWelcome
          onSelectCreate={handleSelectCreate}
          onSelectImport={() => setScreen('import-mnemonic')}
          lang={lang}
          onToggleLang={handleToggleLang}
        />
      )}

      {screen === 'create-mnemonic' && temporaryMnemonic && (
        <MnemonicDisplay
          mnemonic={temporaryMnemonic}
          onConfirm={handleConfirmNewWallet}
          onBack={() => {
            setScreen('welcome');
            setTemporaryMnemonic(null);
          }}
          lang={lang}
        />
      )}

      {screen === 'import-mnemonic' && (
        <MnemonicImport
          onImport={handleImportWallet}
          onBack={() => setScreen('welcome')}
          lang={lang}
        />
      )}

      {screen === 'dashboard' && activeWallet && (
        <>
          <WalletDashboard
            wallet={activeWallet}
            coins={getMergedCoinData()}
            livePrices={livePrices}
            onLogout={handleLogout}
            onSendClick={(symbol) => setSendCoinSymbol(symbol)}
            onReceiveClick={(symbol) => setReceiveCoinSymbol(symbol)}
            onSwapClick={() => setIsSwapOpen(true)}
            onManageTokens={() => setIsManageTokensOpen(true)}
            lang={lang}
            onToggleLang={handleToggleLang}
          />

          {/* MANAGE TOKENS SEARCH POPUP */}
          {isManageTokensOpen && (
            <ManageTokensModal
              enabledTokenIds={activeWallet.enabledTokens || DEFAULT_ENABLED_TOKENS}
              onToggleToken={handleToggleToken}
              onClose={() => setIsManageTokensOpen(false)}
              lang={lang}
            />
          )}

          {/* SEND TRANSACTIONS POPUP */}
          {sendCoinSymbol && (
            <SendModal
              coins={getMergedCoinData()}
              selectedSymbol={sendCoinSymbol}
              onClose={() => setSendCoinSymbol(null)}
              onSendSuccess={handleSendSuccess}
              lang={lang}
            />
          )}

          {/* RECEIVE TRANSACTIONS POPUP */}
          {receiveCoinSymbol && (
            <ReceiveModal
              wallet={activeWallet}
              coins={getMergedCoinData()}
              selectedSymbol={receiveCoinSymbol}
              onClose={() => setReceiveCoinSymbol(null)}
              onReceiveSuccess={handleReceiveSuccess}
              lang={lang}
            />
          )}

          {/* SWAP TRANSACTIONS POPUP */}
          {isSwapOpen && (
            <SwapModal
              coins={getMergedCoinData()}
              onClose={() => setIsSwapOpen(false)}
              onSwapSuccess={handleSwapSuccess}
              lang={lang}
            />
          )}
        </>
      )}

    </div>
  );
}
