import { Customer, Product, Receipt, Settings } from './types';
import { db } from './db';

declare var JSZip: any;
declare var XLSX: any;

const DEFAULT_SETTINGS: Settings = {
  companyName: 'AV Solutions Inc.',
  companyAddress: '123 Business Rd, Suite 100, Business City',
  currency: '₹',
  authorizedSalesmen: [],
};

export const dataService = {
  init: async (): Promise<{ customers: Customer[]; products: Product[]; sales: Receipt[]; settings: Settings }> => {
    let customers = await db.customers.toArray();
    let products = await db.products.toArray();
    let sales = await db.sales.toArray();
    let settingsRecord = await db.settings.get('config');

    if (customers.length === 0) {
      customers = [
        { id: 'CUST-001', name: 'Global Mart', phone: '123-456-7890', address: '123 Market St' },
        { id: 'CUST-002', name: 'Quick Stop', phone: '987-654-3210', address: '456 Corner Ave' },
      ];
      await db.customers.bulkAdd(customers);
    }

    if (products.length === 0) {
      products = [
        { sku: 'prod-a1', baseName: 'Whole Milk', packetSize: 1, unitOfMeasure: 'ltr', unitPrice: 1.5, stockQuantity: 100, deleted: false },
        { sku: 'prod-b2', baseName: 'Cheddar Cheese', packetSize: 0.5, unitOfMeasure: 'kg', unitPrice: 10, stockQuantity: 50, deleted: false },
        { sku: 'prod-c3', baseName: 'Free-range Eggs', packetSize: 12, unitOfMeasure: 'pcs', unitPrice: 4, stockQuantity: 200, deleted: false },
      ];
      await db.products.bulkAdd(products);
    }

    const settings = settingsRecord ? { 
      companyName: settingsRecord.companyName, 
      companyAddress: settingsRecord.companyAddress, 
      currency: settingsRecord.currency,
      authorizedSalesmen: settingsRecord.authorizedSalesmen || []
    } : DEFAULT_SETTINGS;

    if (!settingsRecord) {
      await db.settings.put({ ...DEFAULT_SETTINGS, id: 'config' });
    }
    
    return { customers, products, sales, settings };
  },

  getCustomers: () => db.customers.toArray(),
  getProducts: () => db.products.toArray(),
  getSales: () => db.sales.toArray(),
  getSettings: async () => {
    const s = await db.settings.get('config');
    return s ? { 
      companyName: s.companyName, 
      companyAddress: s.companyAddress, 
      currency: s.currency,
      authorizedSalesmen: s.authorizedSalesmen || []
    } : DEFAULT_SETTINGS;
  },

  getTableCounts: async () => {
    return {
      customers: await db.customers.count(),
      products: await db.products.count(),
      sales: await db.sales.count(),
    };
  },

  saveCustomer: (customer: Customer) => db.customers.put(customer),
  deleteCustomer: (id: string) => db.customers.delete(id),
  
  saveProduct: (product: Product) => {
    const normalized = { ...product, sku: product.sku.toLowerCase() };
    return db.products.put(normalized);
  },
  softDeleteProduct: (sku: string) => db.products.update(sku.toLowerCase(), { deleted: true }),

  saveReceipt: (receipt: Receipt) => db.sales.put(receipt),
  saveSettings: (settings: Settings) => db.settings.put({ ...settings, id: 'config' }),

  clearSales: async () => {
    await db.sales.clear();
  },

  factoryReset: async () => {
    await db.customers.clear();
    await db.products.clear();
    await db.sales.clear();
    await db.settings.clear();
  },
};

export const zipService = {
  exportMasterData: async (): Promise<void> => {
    const customers = await db.customers.toArray();
    const products = await db.products.filter(p => !p.deleted).toArray();
    const settings = await dataService.getSettings();

    const zip = new JSZip();
    zip.file("customers.json", JSON.stringify(customers, null, 2));
    zip.file("products.json", JSON.stringify(products, null, 2));
    zip.file("authorized_salesmen.json", JSON.stringify(settings.authorizedSalesmen || [], null, 2));

    const content = await zip.generateAsync({ type: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(content);
    link.download = "av_master_data.zip";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  importSalesData: async (file: File): Promise<{ newSales: Receipt[], addedCustomers: Customer[] }> => {
    const zip = await JSZip.loadAsync(file);
    
    // Helper to find files regardless of their internal ZIP path
    const findFileInZip = (name: string) => {
        return Object.keys(zip.files).find(path => path.endsWith(name));
    };

    let addedCustomers: Customer[] = [];
    let newSales: Receipt[] = [];

    await db.transaction('rw', [db.customers, db.products, db.sales], async () => {
        const existingReceipts = await db.sales.toArray();
        const existingReceiptIds = new Set(existingReceipts.map(r => r.receiptNumber));

        // 1. Process new customers
        const customersPath = findFileInZip('new_customers.json');
        if (customersPath) {
            const content = await zip.file(customersPath).async('string');
            const incomingCustomers = JSON.parse(content) as Customer[];
            for (const cust of incomingCustomers) {
                const exists = await db.customers.get(cust.id);
                if (!exists) {
                    await db.customers.add(cust);
                    addedCustomers.push(cust);
                }
            }
        }

        // 2. Process receipts
        const receiptsPath = findFileInZip('receipts.json');
        if (receiptsPath) {
            const content = await zip.file(receiptsPath).async('string');
            const incomingReceipts = JSON.parse(content) as any[];

            for (const raw of incomingReceipts) {
                // Deduplicate using Global Receipt Number string, ignoring numeric IDs
                if (existingReceiptIds.has(raw.receiptNumber)) {
                    console.log(`Skipping duplicate receipt: ${raw.receiptNumber}`);
                    continue;
                }

                [cite_start]// Robust Field Mapping to match Sales App export structure [cite: 14, 16]
                const receipt: Receipt = {
                    receiptNumber: raw.receiptNumber,
                    salesmanId: raw.salesmanId,
                    date: raw.date || raw.createdAt, 
                    customerId: raw.customerId,
                    items: (raw.items || []).map((item: any) => ({
                        sku: (item.sku || item.productSku || "").toLowerCase(),
                        quantity: Number(item.quantity || 0)
                    })),
                    totalValue: Number(raw.totalValue || raw.total || 0)
                };

                [cite_start]// Update Master Stock levels based on sold quantities [cite: 16]
                for (const item of receipt.items) {
                    if (!item.sku) continue;
                    const product = await db.products.get(item.sku);
                    if (product) {
                        const newStock = (product.stockQuantity || 0) - item.quantity;
                        await db.products.update(item.sku, { stockQuantity: Math.max(0, newStock) });
                    }
                }

                [cite_start]// Auto-create missing customers using receipt snapshot [cite: 16]
                const custExists = await db.customers.get(receipt.customerId);
                if (!custExists) {
                    const snap = raw.customerSnapshot;
                    const newCust: Customer = {
                        id: receipt.customerId,
                        name: snap?.name || `Imported (${receipt.customerId})`,
                        phone: snap?.phone || 'N/A',
                        address: snap?.address || 'N/A',
                    };
                    await db.customers.add(newCust);
                    addedCustomers.push(newCust);
                }

                await db.sales.add(receipt);
                newSales.push(receipt);
                existingReceiptIds.add(receipt.receiptNumber);
            }
        }
    });
    
    return { newSales, addedCustomers };
  }
};

export const exportService = {
  exportToCSV: (data: any[], filename: string): void => {
    if (data.length === 0) return;
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => JSON.stringify(row[header], (_, value) => value === null ? '' : value)).join(',')
      )
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  },

  exportSalesReportsToExcel: (sales: Receipt[], customers: Customer[], products: Product[], currency: string): void => {
    if (sales.length === 0) {
      alert("No sales data to export.");
      return;
    }

    try {
        const customerSalesData = sales.flatMap(receipt => {
          const customer = customers.find(c => c.id === receipt.customerId);
          return receipt.items.map(item => {
            const product = products.find(p => p.sku === item.sku.toLowerCase());
            const productName = product ? product.baseName : `Legacy SKU (${item.sku})`;
            const unitPrice = product ? product.unitPrice : 0;
            const packetSize = product ? product.packetSize : 0;
            const unitOfMeasure = product ? product.unitOfMeasure : '';

            let quantityInUnits: number | string = 'N/A';
            if (unitOfMeasure === 'kg' || unitOfMeasure === 'ltr') {
              quantityInUnits = item.quantity * packetSize;
            } else if (unitOfMeasure === 'pcs') {
                quantityInUnits = item.quantity;
            }

            return {
              'Salesman ID': receipt.salesmanId,
              'Receipt #': receipt.receiptNumber,
              'Date (ISO)': receipt.date,
              'Date (Local)': new Date(receipt.date).toLocaleDateString(),
              'Customer': customer?.name || receipt.customerId,
              'Product': productName,
              'Qty (Pkt)': item.quantity,
              'Qty (Unit)': quantityInUnits,
              [`Price (${currency})`]: unitPrice,
              [`Total (${currency})`]: item.quantity * unitPrice,
            };
          });
        });

        if (customerSalesData.length > 5000) {
            alert("Processing large dataset for Excel export...");
        }

        const productSummaryMap = new Map<string, { packets: number }>();
        sales.forEach(receipt => {
          receipt.items.forEach(item => {
            const sku = item.sku.toLowerCase();
            const existing = productSummaryMap.get(sku) || { packets: 0 };
            productSummaryMap.set(sku, { packets: existing.packets + item.quantity });
          });
        });

        const productSummaryData = Array.from(productSummaryMap.entries()).map(([sku, data]) => {
          const product = products.find(p => p.sku === sku);
          const baseName = product ? product.baseName : `Deleted (${sku})`;
          const packetSize = product ? product.packetSize : 0;
          const unitOfMeasure = product ? product.unitOfMeasure : '-';
          const stock = product ? product.stockQuantity : 0;

          let totalUnits: number | string = 'N/A';
          if (unitOfMeasure === 'kg' || unitOfMeasure === 'ltr') {
            totalUnits = data.packets * packetSize;
          } else if (unitOfMeasure === 'pcs') {
              totalUnits = data.packets;
          }

          return {
            'Product': baseName,
            'SKU': sku,
            'Sold (Pkts)': data.packets,
            'Sold (Total Units)': totalUnits,
            'Remaining Stock': stock,
          };
        });
        
        const wb = XLSX.utils.book_new();
        const ws1 = XLSX.utils.json_to_sheet(customerSalesData);
        const ws2 = XLSX.utils.json_to_sheet(productSummaryData);
        XLSX.utils.book_append_sheet(wb, ws1, "Detailed Sales History");
        XLSX.utils.book_append_sheet(wb, ws2, "Product Performance Stats");
        XLSX.writeFile(wb, "AV_Admin_Consolidated_Report.xlsx");
    } catch (error) {
        console.error("Excel Export Error:", error);
        alert("Failed to generate Excel file.");
    }
  }
};