import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Customer, Product, Receipt, Settings } from './types';
import { dataService } from './services';

interface AppState {
  customers: Customer[];
  products: Product[];
  sales: Receipt[];
  settings: Settings;
  initialized: boolean;
}

type Action =
  | { type: 'INITIALIZE'; payload: { customers: Customer[]; products: Product[]; sales: Receipt[]; settings: Settings } }
  | { type: 'SET_CUSTOMERS'; payload: Customer[] }
  | { type: 'SET_PRODUCTS'; payload: Product[] }
  | { type: 'SET_SALES'; payload: Receipt[] }
  | { type: 'SET_SETTINGS'; payload: Settings };

const initialState: AppState = {
  customers: [],
  products: [],
  sales: [],
  settings: {
    companyName: '',
    companyAddress: '',
    currency: '₹',
  },
  initialized: false,
};

const AppReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'INITIALIZE':
      return { ...state, ...action.payload, initialized: true };
    case 'SET_CUSTOMERS':
      return { ...state, customers: action.payload };
    case 'SET_PRODUCTS':
      return { ...state, products: action.payload };
    case 'SET_SALES':
        return { ...state, sales: action.payload };
    case 'SET_SETTINGS':
        return { ...state, settings: action.payload };
    default:
      return state;
  }
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<Action>;
  refreshData: () => Promise<void>;
} | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(AppReducer, initialState);

  const refreshData = async () => {
    const data = {
      customers: await dataService.getCustomers(),
      products: await dataService.getProducts(),
      sales: await dataService.getSales(),
      settings: await dataService.getSettings(),
    };
    dispatch({ type: 'INITIALIZE', payload: data });
  };

  useEffect(() => {
    const init = async () => {
      const initialData = await dataService.init();
      setTimeout(() => {
        dispatch({ type: 'INITIALIZE', payload: initialData });
      }, 3000); // Reduced splash delay slightly for UX
    };
    init();
  }, []);

  return <AppContext.Provider value={{ state, dispatch, refreshData }}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};