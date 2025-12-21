import React, { useState, useEffect } from 'react';
import { useAppContext } from '../AppContext';
import { dataService } from '../services';
import { Card, Button, Input } from '../components/ui';
import { Settings } from '../types';

const SettingsPage: React.FC = () => {
  const { state, dispatch, refreshData } = useAppContext();
  const [formState, setFormState] = useState<Settings>(state.settings);
  const [salesmenInput, setSalesmenInput] = useState<string>('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success'>('idle');
  const [tableCounts, setTableCounts] = useState({ customers: 0, products: 0, sales: 0 });

  useEffect(() => {
    setFormState(state.settings);
    setSalesmenInput((state.settings.authorizedSalesmen || []).join(', '));
    fetchCounts();
  }, [state.settings]);

  const fetchCounts = async () => {
    const counts = await dataService.getTableCounts();
    setTableCounts(counts);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prevState => ({ ...prevState, [name]: value }));
  };

  const handleSalesmenChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setSalesmenInput(e.target.value);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const authorizedSalesmen = salesmenInput
      .split(',')
      .map(id => id.trim())
      .filter(id => id.length > 0);

    const updatedSettings = { ...formState, authorizedSalesmen };
    await dataService.saveSettings(updatedSettings);
    dispatch({ type: 'SET_SETTINGS', payload: updatedSettings });
    setSaveStatus('success');
    setTimeout(() => setSaveStatus('idle'), 3000);
  };

  const handleClearSales = async () => {
    if (window.confirm("CRITICAL ACTION: Are you sure you want to PERMANENTLY delete all sales records? Product stock levels will NOT be reverted.")) {
        await dataService.clearSales();
        await refreshData();
        await fetchCounts();
        alert("Sales table cleared successfully.");
    }
  };

  const handleFactoryReset = async () => {
    if (window.confirm("DANGER: This will delete ALL data (Customers, Products, Sales, Settings) and reset the app to its initial state. This action cannot be undone.")) {
        await dataService.factoryReset();
        // Redirect or Reload to trigger splash and re-init
        window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Settings</h1>
      
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <form onSubmit={handleSave} className="space-y-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">General Configuration</h2>
            <div>
              <label htmlFor="companyName" className="block text-sm font-medium text-gray-700 mb-1">
                Company Name
              </label>
              <Input
                type="text"
                id="companyName"
                name="companyName"
                value={formState.companyName}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="companyAddress" className="block text-sm font-medium text-gray-700 mb-1">
                Company Address
              </label>
              <textarea
                id="companyAddress"
                name="companyAddress"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                value={formState.companyAddress}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="currency" className="block text-sm font-medium text-gray-700 mb-1">
                Currency Symbol
              </label>
              <Input
                type="text"
                id="currency"
                name="currency"
                value={formState.currency}
                onChange={handleChange}
                className="w-24"
              />
            </div>

            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-lg font-medium text-gray-800 mb-4">Salesman IDs</h3>
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                  Authorized IDs (Comma Separated)
                  </label>
                  <textarea
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="SID-001, SID-002, SID-003"
                  value={salesmenInput}
                  onChange={handleSalesmenChange}
                  />
                  <p className="mt-2 text-xs text-gray-500">
                  These IDs will be included in the Master Data ZIP for salesmen to select on their devices.
                  </p>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-4">
              <Button type="submit">Save Settings</Button>
              {saveStatus === 'success' && (
                <p className="text-sm text-green-600 font-medium">Saved!</p>
              )}
            </div>
          </form>
        </Card>

        <div className="space-y-6">
            <Card className="border-t-4 border-orange-500">
                <h2 className="text-xl font-bold text-gray-800 mb-4">System & Data Management</h2>
                
                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-gray-50 p-3 rounded-lg text-center border border-gray-100">
                        <div className="text-xs text-gray-500 uppercase font-bold tracking-wider">Customers</div>
                        <div className="text-xl font-bold text-gray-800">{tableCounts.customers}</div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg text-center border border-gray-100">
                        <div className="text-xs text-gray-500 uppercase font-bold tracking-wider">Products</div>
                        <div className="text-xl font-bold text-gray-800">{tableCounts.products}</div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg text-center border border-gray-100">
                        <div className="text-xs text-gray-500 uppercase font-bold tracking-wider">Sales</div>
                        <div className="text-xl font-bold text-gray-800">{tableCounts.sales}</div>
                    </div>
                </div>

                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-gray-600 uppercase tracking-widest mb-2">Maintenance Tools</h3>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <Button variant="secondary" onClick={handleClearSales} className="flex-1">
                            Clear Sales Data
                        </Button>
                        <Button variant="danger" onClick={handleFactoryReset} className="flex-1">
                            Factory Reset
                        </Button>
                    </div>
                    <p className="text-xs text-gray-500 italic mt-2">
                        Use "Clear Sales Data" to wipe imported records for re-testing. Use "Factory Reset" to start completely fresh.
                    </p>
                </div>

                <div className="mt-8">
                    <h3 className="text-sm font-bold text-gray-600 uppercase tracking-widest mb-2">Database Metadata (JSON)</h3>
                    <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-48">
                        {JSON.stringify(state.settings, null, 2)}
                    </pre>
                </div>
            </Card>
            
            <Card className="bg-blue-50 border border-blue-100">
                <h3 className="text-blue-800 font-bold mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path></svg>
                    Data Privacy Notice
                </h3>
                <p className="text-sm text-blue-700">
                    All data is stored locally in your browser's IndexedDB. No data is transmitted to external servers. Clearing your browser cache or site data will remove all AV Admin records.
                </p>
            </Card>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;