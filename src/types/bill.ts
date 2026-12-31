export type BillFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'one-time' | 'custom';

export interface BillType {
  id: string;
  name: string;
  description?: string;
  color?: string;
  created_at: string;
}

export type AccountKind = 'current' | 'savings' | 'credit_card';

export interface BillAccount {
  id: string;
  name: string;
  color?: string | null;
  sort_order: number;
  account_kind: AccountKind;
  current_balance: number;
  credit_limit?: number | null;
  apr?: number | null;
  promo_end_date?: string | null;
  /** The one account whose bills feed the dashboard Bills tile. */
  show_on_dashboard?: boolean;
  created_at: string;
}

export interface Income {
  id: string;
  name: string;
  amount: number;
  active: boolean;
  expiry_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BillOverride {
  id: string;
  bill_id: string;
  /** Pay period key "YYYY-MM", named after the month the period ends in. */
  pay_period: string;
  /** What the bill costs in total for that pay period. */
  amount: number;
  note?: string | null;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  bill_type_id: string | null;
  account_id?: string | null;
  frequency: BillFrequency;
  payment_day?: number | null;
  payment_date?: string | null;
  weekly_days?: string[] | null;
  custom_count?: number | null;
  expiry_date?: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
  bill_type?: BillType;
  account?: BillAccount | null;
  overrides?: BillOverride[] | null;
}

export type BillInput = Omit<Bill, 'id' | 'created_at' | 'updated_at' | 'bill_type' | 'account' | 'overrides'>;

export interface MonthlyBillCalculation {
  bill: Bill;
  paymentCount: number;
  individualAmount: number;
  totalAmount: number;
  effectiveDate?: Date;
  /** Set when a one-month change replaces the usual total for this period. */
  override?: BillOverride;
  /** What the period would have cost without the change. */
  standardTotalAmount?: number;
}

export interface TypeBreakdown {
  typeId: string | null;
  typeName: string;
  typeColor: string;
  total: number;
  calculations: MonthlyBillCalculation[];
}

export interface AccountBreakdown {
  accountId: string | null;
  accountName: string;
  accountColor: string;
  total: number;
  calculations: MonthlyBillCalculation[];
  typeBreakdowns: TypeBreakdown[];
}

export interface PayPeriodSummary {
  calculations: MonthlyBillCalculation[];
  grandTotal: number;
  startDate: Date;
  endDate: Date;
  incomeTotal: number;
  incomes: Income[];
  difference: number;
  accountBreakdowns: AccountBreakdown[];
}
