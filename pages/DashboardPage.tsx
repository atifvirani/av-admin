import React, { useMemo } from 'react';
import { useAppContext } from '../AppContext';
import { Card } from '../components/ui';

declare var Recharts: any;

const DashboardPage: React.FC = () => {
    const { state } = useAppContext();
    const { sales, settings, products } = state;

    const lowStockProducts = useMemo(() => {
        return products.filter(p => !p.deleted && (p.stockQuantity || 0) < 10);
    }, [products]);

    const kpis = useMemo(() => {
        const totalSalesValue = sales.reduce((sum, receipt) => sum + (receipt.totalValue || 0), 0);
        const totalBills = sales.length;

        const salesmanSales: { [key: string]: number } = {};
        sales.forEach(receipt => {
            const sid = receipt.salesmanId || 'Unknown';
            salesmanSales[sid] = (salesmanSales[sid] || 0) + (receipt.totalValue || 0);
        });

        const topSalesmen = Object.entries(salesmanSales)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3)
            .map(([name, value]) => ({ name, value }));
            
        return { totalSalesValue, totalBills, topSalesmen };
    }, [sales]);

    const renderChart = () => {
        if (typeof Recharts === 'undefined') {
            return <div className="text-center text-gray-500 py-10">Loading chart components...</div>;
        }
        const { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } = Recharts;
        if (kpis.topSalesmen.length === 0) {
            return <div className="text-center text-gray-500 py-10">No sales data to visualize.</div>;
        }
        return (
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={kpis.topSalesmen}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value: number) => `${settings.currency}${value.toFixed(2)}`} />
                    <Legend />
                    <Bar dataKey="value" fill="#3B82F6" name="Total Revenue" />
                </BarChart>
            </ResponsiveContainer>
        );
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-800">Dashboard Overview</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <h3 className="text-gray-500 font-medium">Gross Revenue</h3>
                    <p className="text-3xl font-bold text-gray-800 mt-2">
                        {settings.currency}{kpis.totalSalesValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </p>
                </Card>
                <Card>
                    <h3 className="text-gray-500 font-medium">Total Transactions</h3>
                    <p className="text-3xl font-bold text-gray-800 mt-2">{kpis.totalBills}</p>
                </Card>
                <Card>
                    <h3 className="text-gray-500 font-medium">Top Performer</h3>
                    <p className="text-3xl font-bold text-gray-800 mt-2 truncate">
                        {kpis.topSalesmen.length > 0 ? kpis.topSalesmen[0].name : 'N/A'}
                    </p>
                </Card>
            </div>

            {lowStockProducts.length > 0 && (
                <Card className="border-l-4 border-red-500 bg-red-50">
                    <h3 className="text-red-800 font-bold mb-3 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path></svg>
                        Low Stock Alerts
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {lowStockProducts.map(p => (
                            <div key={p.sku} className="text-sm bg-white p-2 rounded shadow-sm border border-red-100 flex justify-between items-center">
                                <span className="font-semibold text-gray-700">{p.baseName}</span>
                                <span className="text-red-600 font-bold">{p.stockQuantity} Pkt</span>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            <Card>
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Top 3 Salesmen Performance</h3>
                {renderChart()}
            </Card>
        </div>
    );
};

export default DashboardPage;