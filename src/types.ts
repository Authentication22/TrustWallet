/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CoinData {
  symbol: string;
  name: string;
  nameFa: string;
  balance: number;
  priceUsd: number;
  change24h: number; // percentage change, e.g., 2.45 or -1.2
  address: string;
  icon: string; // lucide icon name or emoji
  color: string; // tailwind color class
  sparkline: number[]; // mini graph data points
  id?: string; // CoinGecko ID
}

export interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'swap';
  coin: string;
  amount: number;
  amountUsd: number;
  fromAddress: string;
  toAddress: string;
  toCoin?: string; // for swap
  toAmount?: number; // for swap
  timestamp: number;
  status: 'completed' | 'pending' | 'failed';
  txHash: string;
}

export interface WalletState {
  mnemonic: string;
  walletId: string; // hashed mnemonic
  createdAt: number;
  balances: Record<string, number>;
  addresses: Record<string, string>;
  transactions: Transaction[];
  name?: string;
  enabledTokens?: string[]; // IDs of coins from CoinGecko enabled by user
}

export type Language = 'fa' | 'en';
