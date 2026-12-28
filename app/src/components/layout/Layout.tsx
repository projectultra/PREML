import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

interface LayoutProps {
    children: React.ReactNode;
}

const navItems = [
    { path: '/', label: 'Explorer' },
    { path: '/methodology', label: 'Methodology' },
    { path: '/dataset', label: 'Dataset' },
    { path: '/publications', label: 'Publications' },
    { path: '/about', label: 'About' },
];

const Layout: React.FC<LayoutProps> = ({ children }) => {
    const location = useLocation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <div className="min-h-screen flex flex-col bg-white text-neutral-900">
            {/* Minimal Editorial Header */}
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
                <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
                    <div className="flex h-16 items-center justify-between gap-6">
                        <div className="flex items-center gap-10">
                            <Link
                                to="/"
                                className="font-serif text-xl tracking-tight text-neutral-900 hover:opacity-70 transition-opacity shrink-0"
                            >
                                PREML
                            </Link>

                            <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
                                {navItems.map((item) => {
                                    const isActive = location.pathname === item.path;
                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            className={`text-sm transition-colors py-5 border-b ${
                                                isActive
                                                    ? 'text-neutral-900 font-medium border-neutral-900'
                                                    : 'text-neutral-500 hover:text-neutral-900 border-transparent'
                                            }`}
                                        >
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>

                        <div className="flex items-center gap-4">
                            <a
                                href="https://link.springer.com/article/10.1007/s12036-026-10144-5"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hidden sm:inline-block text-xs font-mono text-neutral-500 hover:text-neutral-900 transition-colors"
                            >
                                J. Astrophys. Astr. 47, 28 (2026)
                            </a>
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((prev) => !prev)}
                                className="md:hidden p-1.5 text-neutral-700 hover:text-neutral-900"
                                aria-label="Toggle navigation menu"
                                aria-expanded={mobileMenuOpen}
                            >
                                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <nav className="md:hidden border-t border-neutral-200 bg-white px-5 py-4 space-y-1" aria-label="Mobile navigation">
                        {navItems.map((item) => {
                            const isActive = location.pathname === item.path;
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`block py-2 text-sm ${
                                        isActive ? 'text-neutral-900 font-medium' : 'text-neutral-500'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                        <a
                            href="https://link.springer.com/article/10.1007/s12036-026-10144-5"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block pt-3 mt-2 border-t border-neutral-100 text-xs font-mono text-neutral-600"
                        >
                            J. Astrophys. Astr. 47, 28 (2026)
                        </a>
                    </nav>
                )}
            </header>

            {/* Main Content */}
            <main className="flex-1 max-w-7xl mx-auto w-full px-5 sm:px-8 lg:px-10 py-10 lg:py-14">
                {children}
            </main>

            {/* Footer */}
            <footer className="border-t border-neutral-200 bg-white mt-auto">
                <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs text-neutral-500">
                    <p>
                        <span className="font-serif text-sm text-neutral-900 mr-2">PREML</span>
                        Photometric Redshift Estimation with Machine Learning
                    </p>
                    <div className="flex items-center gap-6">
                        <a
                            href="https://github.com/projectultra/PREML"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-neutral-900 transition-colors"
                        >
                            GitHub
                        </a>
                        <a
                            href="https://zenodo.org/record/15426393"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-neutral-900 transition-colors"
                        >
                            Zenodo
                        </a>
                        <a
                            href="https://link.springer.com/article/10.1007/s12036-026-10144-5"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-neutral-900 transition-colors"
                        >
                            Journal
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Layout;
