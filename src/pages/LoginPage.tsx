import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Mail, Lock, Zap, AlertCircle } from 'lucide-react';

export function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { signIn } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const { error } = await signIn(email, password);
        if (error) {
            setError(error.message === 'Invalid login credentials'
                ? 'Email o contraseña incorrectos'
                : error.message
            );
        } else {
            navigate('/');
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--color-surface-alt)] dark:bg-[var(--color-surface-dark)]">
            <div className="w-full max-w-md animate-fade-in">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)] shadow-lg mb-4">
                        <Zap className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)]">
                        Property Pulse
                    </h1>
                    <p className="mt-2 text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                        Extraé datos de propiedades al instante
                    </p>
                </div>

                {/* Form */}
                <div className="card p-8">
                    <h2 className="text-xl font-semibold mb-6 text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)]">
                        Iniciar sesión
                    </h2>

                    {error && (
                        <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-[var(--color-danger)] text-sm">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1.5 text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                                Email
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--color-text-secondary)]" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    className="input input-icon"
                                    placeholder="tu@email.com"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1.5 text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                                Contraseña
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--color-text-secondary)]" />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    className="input input-icon"
                                    placeholder="••••••••"
                                    required
                                    minLength={6}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary w-full py-3 text-base"
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <div className="spinner !w-5 !h-5 !border-white/30 !border-t-white" />
                                    Ingresando...
                                </span>
                            ) : (
                                'Ingresar'
                            )}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                        ¿No tenés cuenta?{' '}
                        <Link to="/register" className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium">
                            Registrate
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
