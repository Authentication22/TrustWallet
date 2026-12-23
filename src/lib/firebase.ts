/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { getDatabase, ref, get, set, update } from 'firebase/database';
import { WalletState, Transaction } from '../types';
import { stableHash, generateAddresses } from '../utils/cryptoUtils';

// Import config directly to ensure correctness
const firebaseConfig = {
  apiKey: "AIzaSyB-K-sAC1BOpjNkfjY9sfEcoFJYxEaY5Hg",
  authDomain: "exchange-edc38.firebaseapp.com",
  databaseURL: "https://exchange-edc38-default-rtdb.firebaseio.com",
  projectId: "exchange-edc38",
  storageBucket: "exchange-edc38.firebasestorage.app",
  messagingSenderId: "704637363239",
  appId: "1:704637363239:web:83aaeebeedc3195fccda02",
  measurementId: "G-RF96KSEVSZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore & Realtime Database
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

// Collection name for wallets
const WALLETS_COLLECTION = "simulated_wallets";

// Initial mock balances for new wallets - set to 0 as per user request to manage via database manually
export const DEFAULT_BALANCES: Record<string, number> = {
  BTC: 0,
  ETH: 0,
  BNB: 0,
  USDT: 0,
  SOL: 0,
  TRX: 0
};

// Coin names and colors for visuals
export const COIN_METADATA: Record<string, { name: string; nameFa: string; icon: string; color: string; price: number; initialChange: number; id: string }> = {
  BTC: { name: "Bitcoin", nameFa: "بیت‌کوین", icon: "Bitcoin", color: "from-amber-500 to-yellow-600", price: 92450.00, initialChange: 2.45, id: "bitcoin" },
  ETH: { name: "Ethereum", nameFa: "اتریوم", icon: "Coins", color: "from-indigo-500 to-purple-600", price: 3450.00, initialChange: -1.22, id: "ethereum" },
  BNB: { name: "BNB", nameFa: "بی‌ان‌بی", icon: "Coins", color: "from-yellow-400 to-amber-500", price: 585.50, initialChange: 0.85, id: "binancecoin" },
  USDT: { name: "Tether", nameFa: "تتر", icon: "CircleDollarSign", color: "from-emerald-500 to-teal-600", price: 1.00, initialChange: 0.01, id: "tether" },
  SOL: { name: "Solana", nameFa: "سولانا", icon: "Zap", color: "from-purple-500 to-pink-500", price: 142.30, initialChange: 4.82, id: "solana" },
  TRX: { name: "TRON", nameFa: "ترون", icon: "TrendingUp", color: "from-red-500 to-orange-600", price: 0.125, initialChange: -0.45, id: "tron" }
};

export const DEFAULT_ENABLED_TOKENS = ["bitcoin", "ethereum", "binancecoin", "tether", "solana", "tron"];

/**
 * Get a wallet document by wallet ID (stable hash of mnemonic)
 */
export async function getWalletFromFirestore(walletId: string): Promise<WalletState | null> {
  const localKey = `simulated_wallet_${walletId}`;
  
  // 1. If RTDB is available, try RTDB first
  if (rtdb) {
    try {
      const walletRef = ref(rtdb, `wallets/${walletId}`);
      const snapshot = await get(walletRef);
      if (snapshot.exists()) {
        const rtdbData = snapshot.val();
        const walletState: WalletState = {
          walletId,
          mnemonic: rtdbData.mnemonic || "",
          createdAt: rtdbData.createdAt || Date.now(),
          balances: rtdbData.balances || {},
          addresses: rtdbData.addresses || {},
          transactions: (Array.isArray(rtdbData.transactions) 
            ? rtdbData.transactions 
            : (rtdbData.transactions ? Object.values(rtdbData.transactions) : [])).filter((tx: any) => tx && typeof tx === 'object' && tx.timestamp),
          name: rtdbData.name || "Wallet 1",
          enabledTokens: rtdbData.enabledTokens || []
        };
        localStorage.setItem(localKey, JSON.stringify(walletState));
        return walletState;
      }
    } catch (rtdbErr) {
      console.warn("Error fetching wallet from RTDB:", rtdbErr);
    }
  }

  // 2. Fallback to Firestore
  try {
    const docRef = doc(db, WALLETS_COLLECTION, walletId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as WalletState;
      localStorage.setItem(localKey, JSON.stringify(data));
      return data;
    }
  } catch (error) {
    console.warn("Error fetching wallet from Firestore (using local fallback if available):", error);
  }

  // Fallback to localStorage
  const localData = localStorage.getItem(localKey);
  if (localData) {
    try {
      return JSON.parse(localData) as WalletState;
    } catch (e) {
      return null;
    }
  }
  return null;
}

/**
 * Save or update a wallet document in Firestore
 */
export async function saveWalletToFirestore(wallet: WalletState): Promise<void> {
  const localKey = `simulated_wallet_${wallet.walletId}`;
  // Always update local cache first
  localStorage.setItem(localKey, JSON.stringify(wallet));

  try {
    const docRef = doc(db, WALLETS_COLLECTION, wallet.walletId);
    await setDoc(docRef, wallet);
  } catch (error) {
    console.warn("Error saving wallet to Firestore (saved locally instead):", error);
    // Do not throw so that offline/fallback clients can continue using the application
  }

  if (rtdb) {
    try {
      const walletRef = ref(rtdb, `wallets/${wallet.walletId}`);
      set(walletRef, {
        balances: wallet.balances,
        addresses: wallet.addresses,
        mnemonic: wallet.mnemonic,
        createdAt: wallet.createdAt,
        name: wallet.name || "Wallet 1",
        transactions: wallet.transactions || []
      }).catch(error => {
        console.warn("RTDB async background save failed:", error);
      });
    } catch (error) {
      console.warn("Error setting up Realtime Database reference:", error);
    }
  }
}

/**
 * Create local wallet state synchronously (extremely fast, zero database blocking)
 */
export function createLocalWalletState(mnemonicStr: string, walletName?: string): WalletState {
  const normalizedMnemonic = mnemonicStr.trim().toLowerCase().replace(/\s+/g, " ");
  const walletId = stableHash(normalizedMnemonic);
  
  const localKey = `simulated_wallet_${walletId}`;
  const localData = localStorage.getItem(localKey);
  if (localData) {
    try {
      const parsed = JSON.parse(localData) as WalletState;
      if (walletName && parsed.name !== walletName) {
        parsed.name = walletName;
        localStorage.setItem(localKey, JSON.stringify(parsed));
      }
      return parsed;
    } catch (e) {
      // ignore
    }
  }

  const addresses = generateAddresses(walletId);
  const newWallet: WalletState = {
    mnemonic: normalizedMnemonic,
    walletId,
    createdAt: Date.now(),
    balances: { ...DEFAULT_BALANCES },
    addresses,
    transactions: [],
    name: walletName || "Wallet 1",
    enabledTokens: [...DEFAULT_ENABLED_TOKENS]
  };

  // Cache in localStorage synchronously
  localStorage.setItem(localKey, JSON.stringify(newWallet));
  return newWallet;
}

/**
 * Background sync function that fetches from Firestore / RTDB, or writes if missing
 */
export async function backgroundSyncWallet(localWallet: WalletState): Promise<WalletState> {
  const { walletId } = localWallet;
  
  // 1. If RTDB is available, let's sync/get from RTDB first!
  if (rtdb) {
    try {
      const walletRef = ref(rtdb, `wallets/${walletId}`);
      const snapshot = await get(walletRef);
      if (snapshot.exists()) {
        const rtdbData = snapshot.val();
        const walletState: WalletState = {
          walletId,
          mnemonic: rtdbData.mnemonic || localWallet.mnemonic,
          createdAt: rtdbData.createdAt || localWallet.createdAt,
          balances: rtdbData.balances || localWallet.balances,
          addresses: rtdbData.addresses || localWallet.addresses,
          transactions: (Array.isArray(rtdbData.transactions) 
            ? rtdbData.transactions 
            : (rtdbData.transactions ? Object.values(rtdbData.transactions) : localWallet.transactions || [])).filter((tx: any) => tx && typeof tx === 'object' && tx.timestamp),
          name: rtdbData.name || localWallet.name || "Wallet 1",
          enabledTokens: rtdbData.enabledTokens || localWallet.enabledTokens || []
        };
        const localKey = `simulated_wallet_${walletId}`;
        localStorage.setItem(localKey, JSON.stringify(walletState));
        return walletState;
      } else {
        // Initialize in RTDB
        await set(walletRef, {
          balances: localWallet.balances,
          addresses: localWallet.addresses,
          mnemonic: localWallet.mnemonic,
          createdAt: localWallet.createdAt,
          name: localWallet.name || "Wallet 1",
          transactions: localWallet.transactions || [],
          enabledTokens: localWallet.enabledTokens || []
        });
      }
    } catch (rtdbErr) {
      console.warn("Error syncing wallet with RTDB:", rtdbErr);
    }
  }

  try {
    // 2. Check if Firestore has the wallet
    const docRef = doc(db, WALLETS_COLLECTION, walletId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data() as WalletState;
      const localKey = `simulated_wallet_${walletId}`;
      localStorage.setItem(localKey, JSON.stringify(data));
      return data;
    }
    
    // 3. If it doesn't exist in Firestore, save the localWallet state
    await saveWalletToFirestore(localWallet);
  } catch (err) {
    console.warn("Background sync error, continuing offline:", err);
  }
  
  return localWallet;
}

/**
 * Create or retrieve a simulated wallet based on a mnemonic phrase
 */
export async function createOrGetWallet(mnemonicStr: string): Promise<WalletState> {
  const normalizedMnemonic = mnemonicStr.trim().toLowerCase().replace(/\s+/g, " ");
  const walletId = stableHash(normalizedMnemonic);
  
  // Try to load existing
  const existingWallet = await getWalletFromFirestore(walletId);
  if (existingWallet) {
    return existingWallet;
  }
  
  // Generate deterministic addresses and create new state
  const addresses = generateAddresses(walletId);
  
  // Start with empty transaction history for manual management
  const welcomeTransactions: Transaction[] = [];

  const newWallet: WalletState = {
    mnemonic: normalizedMnemonic,
    walletId,
    createdAt: Date.now(),
    balances: { ...DEFAULT_BALANCES },
    addresses,
    transactions: welcomeTransactions,
    name: "Wallet 1",
    enabledTokens: [...DEFAULT_ENABLED_TOKENS]
  };

  await saveWalletToFirestore(newWallet);
  return newWallet;
}

/**
 * Add a transaction to the wallet and update Firestore
 */
export async function addTransactionToWallet(walletId: string, transaction: Transaction, updatedBalances: Record<string, number>): Promise<void> {
  const localKey = `simulated_wallet_${walletId}`;
  let currentWallet: WalletState | null = null;

  // 1. If RTDB is available, try to fetch the absolute latest wallet data from RTDB first!
  if (rtdb) {
    try {
      const walletRef = ref(rtdb, `wallets/${walletId}`);
      const snapshot = await get(walletRef);
      if (snapshot.exists()) {
        const rtdbData = snapshot.val();
        currentWallet = {
          walletId,
          mnemonic: rtdbData.mnemonic || "",
          createdAt: rtdbData.createdAt || Date.now(),
          balances: rtdbData.balances || {},
          addresses: rtdbData.addresses || {},
          transactions: (Array.isArray(rtdbData.transactions) 
            ? rtdbData.transactions 
            : (rtdbData.transactions ? Object.values(rtdbData.transactions) : [])).filter((tx: any) => tx && typeof tx === 'object' && tx.timestamp),
          name: rtdbData.name || "Wallet 1",
          enabledTokens: rtdbData.enabledTokens || []
        };
      }
    } catch (rtdbErr) {
      console.warn("Could not fetch current wallet from RTDB for transaction update:", rtdbErr);
    }
  }

  // 2. Try to read current wallet state from local cache if RTDB fetched nothing
  if (!currentWallet) {
    const localData = localStorage.getItem(localKey);
    if (localData) {
      try {
        currentWallet = JSON.parse(localData) as WalletState;
      } catch (e) {
        currentWallet = null;
      }
    }
  }

  // 3. If not in cache/RTDB, try Firestore
  if (!currentWallet) {
    try {
      const docRef = doc(db, WALLETS_COLLECTION, walletId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        currentWallet = docSnap.data() as WalletState;
      }
    } catch (error) {
      console.warn("Could not fetch current wallet for transaction update from Firestore:", error);
    }
  }

  // 4. If still null, create fallback state
  if (!currentWallet) {
    currentWallet = {
      walletId,
      mnemonic: "",
      createdAt: Date.now(),
      balances: updatedBalances,
      addresses: {},
      transactions: [],
      name: "Wallet 1",
      enabledTokens: []
    };
  }

  const transactions = [transaction, ...(currentWallet.transactions || [])].filter((tx: any) => tx && typeof tx === 'object' && tx.timestamp);
  const updatedWallet = {
    ...currentWallet,
    balances: updatedBalances,
    transactions
  };

  // 1. Save to cache
  localStorage.setItem(localKey, JSON.stringify(updatedWallet));

  // 2. Attempt Firestore update (non-blocking in the background)
  try {
    const docRef = doc(db, WALLETS_COLLECTION, walletId);
    updateDoc(docRef, {
      transactions,
      balances: updatedBalances
    }).catch(fsErr => {
      console.warn("Firestore updateDoc failed in background:", fsErr);
    });
  } catch (err) {
    console.warn("Firestore setup failed in background:", err);
  }

  // 3. Attempt Realtime Database update (non-blocking in the background)
  if (rtdb) {
    try {
      const walletRef = ref(rtdb, `wallets/${walletId}`);
      update(walletRef, {
        balances: updatedBalances,
        transactions
      }).catch(rtdbErr => {
        console.warn("RTDB update failed in background:", rtdbErr);
      });
    } catch (rtdbErr) {
      console.warn("RTDB setup failed in background:", rtdbErr);
    }
  }
}
