// Core transaction type
export interface Transaction {
  id: string;
  desc: string;
  amount: number;
  cat: Category;
  date: string;        // YYYY-MM-DD
  method: PaymentMethod;
  type: 'expense' | 'income';
  source: 'gmail' | 'sms' | 'manual';
  createdAt?: string;
}

// Category enum
export type Category =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'health'
  | 'subscriptions'
  | 'salary'
  | 'utilities'
  | 'other';

// Payment method enum
export type PaymentMethod =
  | 'UPI'
  | 'Credit Card'
  | 'Debit Card'
  | 'Cash'
  | 'Net Banking'
  | 'NEFT'
  | 'IMPS';

// Monthly summary for dashboard
export interface MonthSummary {
  month: number;
  year: number;
  totalSpent: number;
  totalIncome: number;
  savingsRate: number;
  transactionCount: number;
  topCategory: Category | null;
  subscriptionTotal: number;
  categoryBreakdown: Partial<Record<Category, number>>;
}

// Category metadata for UI
export interface CategoryMeta {
  emoji: string;
  label: string;
  color: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  food:           { emoji: '🍜', label: 'Food & Dining',  color: '#f06292' },
  transport:      { emoji: '🚗', label: 'Transport',       color: '#64b5f6' },
  shopping:       { emoji: '🛍️', label: 'Shopping',        color: '#ba68c8' },
  entertainment:  { emoji: '🎬', label: 'Entertainment',   color: '#ff8a65' },
  health:         { emoji: '💊', label: 'Health',          color: '#4db6ac' },
  subscriptions:  { emoji: '📱', label: 'Subscriptions',   color: '#ffd54f' },
  salary:         { emoji: '💰', label: 'Income',          color: '#81c784' },
  utilities:      { emoji: '⚡', label: 'Utilities',       color: '#90a4ae' },
  other:          { emoji: '📦', label: 'Other',           color: '#78909c' },
};

// Subscription detection result
export interface DetectedSubscription {
  merchant: string;
  amount: number;
  frequency: 'monthly' | 'weekly' | 'annual';
  annualCost: number;
  lastCharged: string;
  confidence: 'high' | 'medium' | 'low';
}

// Chat message
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

// Gmail sync status
export interface GmailSyncStatus {
  connected: boolean;
  lastSyncAt: string | null;
  emailsScanned: number;
  transactionsImported: number;
}

// App state
export interface AppState {
  transactions: Transaction[];
  monthlyIncome: number;
  gmailStatus: GmailSyncStatus;
  currentMonth: number;
  currentYear: number;
}
