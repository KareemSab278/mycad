export type AccountDailySale = {
  sale_date: string;
  sales_value: number;
  units_sold: number;
  transaction_count: number;
};

export type MachineDailySale = {
  sale_date: string;
  total_sales: number;
};

export type AccountSales = {
  daily_sales: AccountDailySale[];
};

export type MachineSales = {
  daily_sales: MachineDailySale[];
};

export type Sales = AccountSales | MachineSales;