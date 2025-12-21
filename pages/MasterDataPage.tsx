import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppContext } from '../AppContext';
import { Customer, Product } from '../types';
import { Button, Modal, Table, Input } from '../components/ui';
import { DownloadIcon, PlusIcon, EditIcon, Trash2Icon } from '../components/Icons';
import { dataService, zipService } from '../services';

type MasterDataType = 'customers' | 'products';

const MasterDataPage: React.FC = () => {
    const { state, refreshData } = useAppContext();
    const location = useLocation();
    const type: MasterDataType = location.pathname.includes('customers') ? 'customers' : 'products';

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState<Customer | Product | null>(null);
    const [modalError, setModalError] = useState<string | null>(null);

    // Filter out deleted products
    const data = type === 'customers' 
        ? state.customers 
        : state.products.filter(p => !p.deleted);

    const title = type === 'customers' ? 'Customers' : 'Products';
    const columns = type === 'customers'
        ? [{ header: 'ID', accessor: 'id' }, { header: 'Name', accessor: 'name' }, { header: 'Phone', accessor: 'phone' }, { header: 'Address', accessor: 'address' }]
        : [
            { header: 'SKU', accessor: 'sku' }, 
            { header: 'Name', accessor: 'baseName' }, 
            { header: 'Packet Size', accessor: 'packetSize' }, 
            { header: 'Unit', accessor: 'unitOfMeasure' }, 
            { header: 'Price', accessor: 'unitPrice' },
            { header: 'Stock', accessor: 'stockQuantity' }
        ];

    const handleOpenModal = (item: Customer | Product | null = null) => {
        setCurrentItem(item);
        setModalError(null);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentItem(null);
        setModalError(null);
    };
    
    const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setModalError(null);
        const formData = new FormData(e.currentTarget);
        const values = Object.fromEntries(formData.entries());

        if (type === 'customers') {
            const customer: Customer = { 
                id: values.id as string, 
                name: values.name as string, 
                phone: values.phone as string, 
                address: values.address as string 
            };
            await dataService.saveCustomer(customer);
        } else {
            const existingProduct = currentItem as Product | null;
            let finalStock = Number(values.stockQuantity);
            
            // If editing and adjustment is provided, calculate new stock
            const adjustment = parseInt(values.stockAdjustment as string);
            if (existingProduct && !isNaN(adjustment) && adjustment !== 0) {
                finalStock = existingProduct.stockQuantity + adjustment;
            }

            const product: Product = { 
                sku: (values.sku as string).toLowerCase(), 
                baseName: values.baseName as string, 
                packetSize: Number(values.packetSize), 
                unitOfMeasure: values.unitOfMeasure as any, 
                unitPrice: Number(values.unitPrice),
                stockQuantity: Math.max(0, finalStock),
                deleted: false
            };
            await dataService.saveProduct(product);
        }
        await refreshData();
        handleCloseModal();
    };

    const handleDelete = async (itemToDelete: Customer | Product) => {
        if (!window.confirm('Are you sure you want to remove this item?')) return;
        if (type === 'customers') {
            await dataService.deleteCustomer((itemToDelete as Customer).id);
        } else {
            // Soft delete
            await dataService.softDeleteProduct((itemToDelete as Product).sku);
        }
        await refreshData();
    };

    const renderActions = (item: Customer | Product) => (
        <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => handleOpenModal(item)}>
                <EditIcon className="h-4 w-4" />
                <span>Edit</span>
            </Button>
            <Button variant="danger" onClick={() => handleDelete(item)}>
                <Trash2Icon className="h-4 w-4"/>
                <span>Delete</span>
            </Button>
        </div>
    );
    
    const renderForm = () => {
        const item = currentItem as any;
        if (type === 'customers') {
            return <>
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700">Customer ID</label>
                    <Input name="id" defaultValue={item?.id} required disabled={!!item} />
                </div>
                <div className="mb-4"><label className="block text-sm font-medium text-gray-700">Name</label><Input name="name" defaultValue={item?.name} required /></div>
                <div className="mb-4"><label className="block text-sm font-medium text-gray-700">Phone</label><Input name="phone" defaultValue={item?.phone} required /></div>
                <div className="mb-4"><label className="block text-sm font-medium text-gray-700">Address</label><Input name="address" defaultValue={item?.address} required /></div>
            </>;
        }
        return <>
            <div className="mb-4"><label className="block text-sm font-medium text-gray-700">SKU</label><Input name="sku" defaultValue={item?.sku} required disabled={!!item} /></div>
            <div className="mb-4"><label className="block text-sm font-medium text-gray-700">Base Name</label><Input name="baseName" defaultValue={item?.baseName} required /></div>
            <div className="grid grid-cols-2 gap-4">
                <div className="mb-4"><label className="block text-sm font-medium text-gray-700">Packet Size</label><Input name="packetSize" type="number" step="any" defaultValue={item?.packetSize} required /></div>
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700">Unit</label>
                    <select name="unitOfMeasure" defaultValue={item?.unitOfMeasure || 'kg'} required className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                        <option value="kg">kg</option>
                        <option value="ltr">ltr</option>
                        <option value="pcs">pcs</option>
                    </select>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="mb-4"><label className="block text-sm font-medium text-gray-700">Unit Price</label><Input name="unitPrice" type="number" step="any" defaultValue={item?.unitPrice} required /></div>
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700">{item ? 'Current Stock' : 'Initial Stock'}</label>
                    <Input name="stockQuantity" type="number" defaultValue={item?.stockQuantity || 0} required readOnly={!!item} className={item ? 'bg-gray-50' : ''} />
                </div>
            </div>
            {item && (
                <div className="mb-4">
                    <label className="block text-sm font-medium text-blue-700 font-bold">Stock Adjustment (e.g. +50 or -20)</label>
                    <Input name="stockAdjustment" type="text" placeholder="0" className="border-blue-200 focus:ring-blue-400" />
                    <p className="text-xs text-gray-500 mt-1">Leaves stock as-is if 0 or empty.</p>
                </div>
            )}
        </>;
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-800">Manage {title}</h1>
                <div className="flex gap-2">
                    <Button onClick={() => handleOpenModal()}><PlusIcon className="h-4 w-4" /> New {type === 'customers' ? 'Customer' : 'Product'}</Button>
                    <Button variant="secondary" onClick={zipService.exportMasterData}><DownloadIcon className="h-4 w-4" /> Export Master</Button>
                </div>
            </div>
            <Table 
                columns={columns as any} 
                data={data} 
                renderActions={renderActions as any} 
                getKey={(item: Customer | Product) => type === 'customers' ? (item as Customer).id : (item as Product).sku}
            />
            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentItem ? `Edit ${title}` : `Add ${title}`}>
                <form onSubmit={handleSave} className="space-y-4">
                    {renderForm()}
                    {modalError && <p className="text-sm text-red-600 mt-2">{modalError}</p>}
                    <div className="flex justify-end gap-2 mt-6">
                        <Button type="button" variant="secondary" onClick={handleCloseModal}>Cancel</Button>
                        <Button type="submit">Save</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default MasterDataPage;