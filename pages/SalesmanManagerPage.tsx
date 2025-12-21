import React, { useMemo } from 'react';
import { useAppContext } from '../AppContext';
import { Card, Table } from '../components/ui';

interface SalesmanStats {
    id: string;
    totalBills: number;
    totalRevenue: number;
    lastActive: string;
    isAuthorized: boolean;
}

const SalesmanManagerPage: React.FC = () => {
    const { state } = useAppContext();
    const { sales, settings } = state;

    const salesmenStats = useMemo(() => {
        const statsMap = new Map<string, SalesmanStats>();
        // Default authorizedSalesmen to empty array if undefined
        const authorizedSet = new Set<string>(settings.authorizedSalesmen || []);

        sales.forEach(receipt => {
            const id = receipt.salesmanId;
            const current = statsMap.get(id) || {
                id,
                totalBills: 0,
                totalRevenue: 0,
                lastActive: receipt.date,
                isAuthorized: authorizedSet.has(id)
            };

            current.totalBills += 1;
            current.totalRevenue += receipt.totalValue;
            
            if (new Date(receipt.date) > new Date(current.lastActive)) {
                current.lastActive = receipt.date;
            }

            statsMap.set(id, current);
        });

        // Also include authorized salesmen who haven't made any sales yet
        authorizedSet.forEach((id: string) => {
            if (!statsMap.has(id)) {
                statsMap.set(id, {
                    id,
                    totalBills: 0,
                    totalRevenue: 0,
                    lastActive: 'Never',
                    isAuthorized: true
                });
            }
        });

        return Array.from(statsMap.values()).map(s => {
            let status = 'Authorized';
            if (!s.isAuthorized) {
                status = s.totalBills > 0 ? 'Unrecognized/Pending' : 'Unauthorized/Guest';
            }

            return {
                ...s,
                revenueDisplay: `${settings.currency}${s.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                status,
                lastActiveDate: s.lastActive === 'Never' ? 'Never' : new Date(s.lastActive).toLocaleDateString()
            };
        });
    }, [sales, settings]);

    type SalesmanTableData = typeof salesmenStats[number];

    const columns: { header: string; accessor: keyof SalesmanTableData }[] = [
        { header: 'Salesman ID', accessor: 'id' },
        { header: 'Status', accessor: 'status' },
        { header: 'Bills Processed', accessor: 'totalBills' },
        { header: 'Total Revenue', accessor: 'revenueDisplay' },
        { header: 'Last Activity', accessor: 'lastActiveDate' },
    ];

    const getRowClassName = (item: SalesmanTableData) => {
        // Highlight in yellow if salesman has made sales but is not in authorized list
        if (!item.isAuthorized && item.totalBills > 0) {
            return 'bg-yellow-100';
        }
        return '';
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-800">Salesman Manager</h1>
            </div>
            
            <Card className="bg-blue-50 border border-blue-100">
                <h3 className="text-blue-800 font-bold mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path></svg>
                    Identity & Recovery Info
                </h3>
                <p className="text-sm text-blue-700">
                    This page lists all salesman IDs detected in the system. If a salesman loses access, 
                    ensure their ID is listed in <strong>Settings</strong> to allow them to pick it from the recovery list in the salesman app.
                    Rows highlighted in yellow indicate salesman IDs that have imported sales but are not officially authorized.
                </p>
            </Card>

            <Table<SalesmanTableData>
                columns={columns}
                data={salesmenStats}
                getKey={(item) => item.id}
                getRowClassName={getRowClassName}
            />
        </div>
    );
};

export default SalesmanManagerPage;