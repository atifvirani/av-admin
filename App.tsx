import React from 'react';
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { AppProvider, useAppContext } from './AppContext';
import SplashScreen from './pages/SplashScreen';
import DashboardPage from './pages/DashboardPage';
import MasterDataPage from './pages/MasterDataPage';
import SalesPage from './pages/SalesPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import SalesmanManagerPage from './pages/SalesmanManagerPage';
import { HomeIcon, UsersIcon, PackageIcon, UploadCloudIcon, FileTextIcon, SettingsIcon } from './components/Icons';

// Add a specific icon for the salesman manager
const SalesmanIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M19 8v9"></path><path d="M22 11l-3-3-3 3"></path></svg>
);

const navLinks = [
    { to: "/", label: "Dashboard", icon: HomeIcon },
    { to: "/customers", label: "Customers", icon: UsersIcon },
    { to: "/products", label: "Products", icon: PackageIcon },
    { to: "/sales", label: "Sales Import", icon: UploadCloudIcon },
    { to: "/salesmen", label: "Salesman Manager", icon: SalesmanIcon },
    { to: "/reports", label: "Reports", icon: FileTextIcon },
    { to: "/settings", label: "Settings", icon: SettingsIcon },
];

const Sidebar: React.FC = () => (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-blue-600">AV Admin</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
            {navLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    className={({ isActive }) =>
                        `flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                        isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                        }`
                    }
                >
                    <Icon className="h-5 w-5 mr-3" />
                    {label}
                </NavLink>
            ))}
        </nav>
    </div>
);

const Header: React.FC = () => {
    const location = useLocation();
    const currentLink = navLinks.find(link => location.pathname === link.to || (link.to !== "/" && location.pathname.startsWith(link.to)));
    const title = currentLink?.label || "Dashboard";
    
    return (
         <header className="bg-white border-b border-gray-200 p-4">
             <h2 className="text-xl font-semibold text-gray-700">{title}</h2>
         </header>
    );
}

const Footer: React.FC = () => {
    const currentYear = new Date().getFullYear();
    return (
        <footer className="text-center p-4 text-sm text-gray-500 border-t border-gray-200 bg-white">
            &copy; 2025–{currentYear} Mohammed Atif. All rights reserved.
        </footer>
    );
};

const MainContent: React.FC = () => {
    const { state } = useAppContext();

    if (!state.initialized) {
        return <SplashScreen />;
    }

    return (
        <HashRouter>
            <div className="flex h-screen bg-gray-50">
                <Sidebar />
                <div className="flex-1 flex flex-col overflow-hidden">
                    <Header />
                    <main className="flex-1 overflow-x-hidden overflow-y-auto p-6">
                        <Routes>
                            <Route path="/" element={<DashboardPage />} />
                            <Route path="/customers" element={<MasterDataPage key="customers" />} />
                            <Route path="/products" element={<MasterDataPage key="products" />} />
                            <Route path="/sales" element={<SalesPage />} />
                            <Route path="/salesmen" element={<SalesmanManagerPage />} />
                            <Route path="/reports" element={<ReportsPage />} />
                            <Route path="/settings" element={<SettingsPage />} />
                        </Routes>
                    </main>
                    <Footer />
                </div>
            </div>
        </HashRouter>
    );
};

const App: React.FC = () => (
    <AppProvider>
        <MainContent />
    </AppProvider>
);

export default App;