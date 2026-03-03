import { Sun, Moon, LogOut, History, Zap } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';

export function Header() {
    const { isDark, toggle } = useTheme();
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleSignOut = async () => {
        await signOut();
        navigate('/login');
    };

    return (
        <header className="no-print sticky top-0 z-50 border-b border-[var(--color-border)] bg-white/80 backdrop-blur-xl dark:bg-[var(--color-surface-dark)]/80 dark:border-[var(--color-border-dark)]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    {/* Logo */}
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2.5 cursor-pointer bg-transparent border-none"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)] shadow-md">
                            <Zap className="h-5 w-5 text-white" />
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] bg-clip-text text-transparent">
                            Property Pulse
                        </span>
                    </button>

                    {/* Right side */}
                    <div className="flex items-center gap-2">
                        {user && (
                            <>
                                <button
                                    onClick={() => navigate(location.pathname === '/history' ? '/' : '/history')}
                                    className="btn btn-ghost rounded-xl"
                                    title={location.pathname === '/history' ? 'Extraer' : 'Historial'}
                                >
                                    <History className="h-5 w-5" />
                                    <span className="hidden sm:inline text-sm">
                                        {location.pathname === '/history' ? 'Extraer' : 'Historial'}
                                    </span>
                                </button>

                                <span className="hidden md:inline text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                                    {user.email}
                                </span>
                            </>
                        )}

                        <button
                            onClick={toggle}
                            className="btn btn-ghost rounded-xl"
                            title={isDark ? 'Modo claro' : 'Modo oscuro'}
                        >
                            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        </button>

                        {user && (
                            <button
                                onClick={handleSignOut}
                                className="btn btn-ghost rounded-xl text-[var(--color-danger)]"
                                title="Cerrar sesión"
                            >
                                <LogOut className="h-5 w-5" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
