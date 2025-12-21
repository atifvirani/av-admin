import React, { useMemo } from 'react';
import { useAppContext } from '../AppContext';
import { Card, Table, Button } from '../components/ui';
import { DownloadIcon } from '../components/Icons';
import { exportService } from '../services';

const ReportsPage: React.FC = () => {
    const { state } = useAppContext();
    const { sales, products, customers, settings } = state;

    const salesmanActivity = useMemo(() => {
        return sales.map(receipt => ({
            id: String(receipt.id),
            salesman: receipt.salesmanId,
            date: new Date(receipt.date).toLocaleDateString(),
            customer: customers.find(c => c.id === receipt.customerId)?.name || receipt.customerId,
            items: receipt.items.length,
            value: `${settings.currency}${receipt.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        }));
    }, [sales, customers, settings]);
    
    const productSummary = useMemo(() => {
        const summary: { [sku: string]: { name: string, quantity: number, value: number } } = {};
        
        sales.forEach(receipt => {
            receipt.items.forEach(item => {
                const sku = item.sku.toLowerCase();
                const product = products.find(p => p.sku === sku);
                const productName = product ? product.baseName : `Legacy (${sku})`;
                const unitPrice = product ? product.unitPrice : 0; 
                
                if (!summary[sku]) {
                    summary[sku] = { name: productName, quantity: 0, value: 0 };
                }
                summary[sku].quantity += item.quantity;
                summary[sku].value += item.quantity * unitPrice;
            });
        });
        
        return Object.entries(summary).map(([sku, data]) => ({
            sku,
            name: data.name,
            totalQuantity: data.quantity,
            totalValue: `${settings.currency}${data.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
        }));
    }, [sales, products, settings]);

    type SalesmanActivityData = typeof salesmanActivity[number];
    type ProductSummaryData = typeof productSummary[number];

    const activityColumns: { header: string; accessor: keyof SalesmanActivityData }[] = [
        { header: 'Salesman', accessor: 'salesman' },
        { header: 'Date', accessor: 'date' },
        { header: 'Customer', accessor: 'customer' },
        { header: 'Items Sold', accessor: 'items' },
        { header: 'Total Value', accessor: 'value' },
    ];
    
    const productColumns: { header: string; accessor: keyof ProductSummaryData }[] = [
        { header: 'SKU', accessor: 'sku' },
        { header: 'Product Name', accessor: 'name' },
        { header: 'Total Sold (Pkts)', accessor: 'totalQuantity' },
        { header: 'Total Revenue', accessor: 'totalValue' },
    ];

    const handleAdvancedExport = () => {
        exportService.exportSalesReportsToExcel(sales, customers, products, settings.currency);
    };

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-800">Reports</h1>
                <Button onClick={handleAdvancedExport}>
                    <DownloadIcon className="h-4 w-4" /> Full Excel Export
                </Button>
            </div>

            <Card className="!p-0 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-800">Salesman Activity</h2>
                    <Button variant="secondary" size="sm" onClick={() => exportService.exportToCSV(salesmanActivity, 'salesman_activity')}>
                        CSV
                    </Button>
                </div>
                <Table<SalesmanActivityData>
                    columns={activityColumns} 
                    data={salesmanActivity}
                    getKey={(item) => item.id}
                />
            </Card>

            <Card className="!p-0 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-800">Product Performance</h2>
                     <Button variant="secondary" size="sm" onClick={() => exportService.exportToCSV(productSummary, 'product_summary')}>
                        CSV
                    </Button>
                </div>
                <Table<ProductSummaryData>
                    columns={productColumns} 
                    data={productSummary}
                    getKey={(item) => item.sku}
                />
            </Card>
        </div>
    );
};

export default ReportsPage;