export type InvoiceAmount = string | number | null;

export type InvoiceRecord = {
  invoice_id: string | number;
  account_id: string;
  company_name: string;
  period_start: string | number;
  period_end: string | number;
  ex_vat_total: InvoiceAmount;
  vat_total: InvoiceAmount;
  total: InvoiceAmount;
  order_no: string | null;
  vat_rate: InvoiceAmount;
  split_credit: InvoiceAmount;
};

export type InvoiceDetail = Pick<
  InvoiceRecord,
  | 'invoice_id'
  | 'account_id'
  | 'company_name'
  | 'period_start'
  | 'period_end'
  | 'ex_vat_total'
  | 'vat_total'
  | 'total'
  | 'order_no'
  | 'vat_rate'
  | 'split_credit'
> & {
  address1: string | null;
  address2: string | null;
  address3: string | null;
  address4: string | null;
  postcode: string | null;
  lines: {
    item_type: string | number;
    quantity: string | number;
    description: string | null;
    value: InvoiceAmount;
    machine_id: string | number | null;
  }[];
};

export type InvoiceSort =
  | 'invoice_desc'
  | 'invoice_asc'
  | 'date_desc'
  | 'date_asc'
  | 'account_asc'
  | 'account_desc';

export type InvoicePageSize = 25 | 50 | 100;

export type InvoiceFilters = {
  account?: string;
  from?: string;
  to?: string;
  number?: string;
  page?: number;
  page_size?: InvoicePageSize;
  sort?: InvoiceSort;
};

export type InvoicePage = {
  invoices: InvoiceRecord[];
  next_before: string | null;
  page: number;
  next_page: number | null;
};
