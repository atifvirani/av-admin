import React, { useState } from 'react';
import { zipService } from '../services';
import { useAppContext } from '../AppContext';
import { Card, Button } from '../components/ui';
import { UploadCloudIcon } from '../components/Icons';

const SalesPage: React.FC = () => {
    const { refreshData } = useAppContext();
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importResult, setImportResult] = useState<string | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            setSelectedFile(event.target.files[0]);
            setImportResult(null);
        }
    };

    const handleImport = async () => {
        if (!selectedFile) return;
        setIsImporting(true);
        setImportResult(null);
        try {
            const { newSales, addedCustomers } = await zipService.importSalesData(selectedFile);
            await refreshData();
            setImportResult(`Successfully imported ${newSales.length} new receipts and added ${addedCustomers.length} new customers. Stock levels updated.`);
        } catch (error) {
            console.error(error);
            setImportResult('Import failed. Please check the file format or ZIP structure.');
        } finally {
            setIsImporting(false);
            setSelectedFile(null);
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-800">Import Sales Data</h1>
            <Card>
                <div className="max-w-xl mx-auto text-center py-6">
                    <UploadCloudIcon className="mx-auto h-12 w-12 text-blue-500" />
                    <h2 className="mt-2 text-lg font-medium text-gray-900">Upload Sales ZIP</h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Imports receipts and subtracts quantities from master stock.
                    </p>
                    <div className="mt-6">
                        <input
                            type="file"
                            id="file-upload"
                            className="hidden"
                            accept=".zip"
                            onChange={handleFileChange}
                            key={selectedFile ? selectedFile.name : 'empty'}
                        />
                        <Button onClick={() => document.getElementById('file-upload')?.click()} variant="secondary">
                            {selectedFile ? 'Change File' : 'Select ZIP File'}
                        </Button>
                    </div>
                    {selectedFile && (
                        <div className="mt-4 text-sm text-gray-600 font-mono bg-gray-50 p-2 rounded">
                            {selectedFile.name}
                        </div>
                    )}
                    <div className="mt-6">
                        <Button onClick={handleImport} disabled={!selectedFile || isImporting} className="w-full sm:w-auto px-12">
                            {isImporting ? 'Processing...' : 'Start Import'}
                        </Button>
                    </div>
                    {importResult && (
                        <div className={`mt-6 p-4 rounded-md text-sm font-medium ${importResult.includes('failed') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                            {importResult}
                        </div>
                    )}
                </div>
            </Card>
        </div>
    );
};

export default SalesPage;