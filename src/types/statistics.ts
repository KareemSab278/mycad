export type AccountDailySale = {
  SALE_DATE: string;
  SALES_VALUE: string | number;
  UNITS_SOLD: string | number;
  TRANSACTION_COUNT: string | number;
};

export type MachineDailySale = {
  sale_date: string;
  total_sales: string | number;
};

export type AccountSales = {
  daily_sales: AccountDailySale[];
};

export type MachineSales = {
  daily_sales: MachineDailySale[];
};

export type DateRange = {
  from: string;
  to: string;
};

export type Sales = AccountSales | MachineSales;