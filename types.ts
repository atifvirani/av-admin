export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
}

export interface Product {
  sku: string; // Used as primary key, normalized to lowercase
  baseName: string;
  packetSize: number;
  unitOfMeasure: 'kg' | 'ltr' | 'pcs';
  unitPrice: number;
  stockQuantity: number;
  deleted?: boolean;
}

export interface ReceiptItem {
  sku: string;
  quantity: number;
}

export interface Receipt {
  id?: number; // Auto-incrementing internal ID
  receiptNumber: string; // Unique ID from sales device
  salesmanId: string;
  date: string; // ISO 8601 format
  customerId: string;
  items: ReceiptItem[];
  totalValue: number;
}

export interface Settings {
  companyName: string;
  companyAddress: string;
  currency: string;
  authorizedSalesmen?: string[]; // New: List of IDs authorized to use the salesman app
}