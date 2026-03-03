import { useState } from 'react';
import { PropertyData, ExtractionResult } from '../lib/types';
import { extractProperty, saveProperty } from '../lib/extraction';
import { exportToCSV, exportToJSON } from '../lib/export';
import { useAuth } from '../hooks/useAuth';
import { PropertyCard } from '../components/extraction/PropertyCard';
import {
    Search, FileSpreadsheet, FileJson, AlertCircle,
    LinkIcon, Sparkles,
} from 'lucide-react';

export function HomePage() {
    const { user } = useAuth();
    const [urlInput, setUrlInput] = useState('');
    const [results, setResults] = useState<ExtractionResult[]>([]);
    const [extracting, setExtracting] = useState(false);
    const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const handleExtract = async () => {
        const urls = urlInput
            .split('\n')
            .map(u => u.trim())
            .filter(u => u.length > 0);

        if (urls.length === 0) return;

        setExtracting(true);

        // Initialize all as loading
        const initialResults: ExtractionResult[] = urls.map(url => ({
            url,
            status: 'loading' as const,
        }));
        setResults(initialResults);

        // Process each URL
        for (let i = 0; i < urls.length; i++) {
            const result = await extractProperty(urls[i]);
            setResults(prev => {
                const updated = [...prev];
                updated[i] = result;
                return updated;
            });
        }

        setExtracting(false);
    };

    const handleSave = async (property: PropertyData) => {
        if (!user) return;
        const { id, error } = await saveProperty(property, user.id);
        if (error) {
            showToast(`Error al guardar: ${error}`, 'error');
        } else if (id) {
            setSavedIds(prev => new Set(prev).add(property.sourceUrl));
            showToast('Propiedad guardada exitosamente');
        }
    };

    const successResults = results.filter(r => r.status === 'success' && r.data);
    const successProperties = successResults.map(r => r.data!);

    const handleExportCSV = () => {
        if (successProperties.length === 0) return;
        exportToCSV(successProperties);
        showToast('CSV exportado');
    };

    const handleExportJSON = () => {
        if (successProperties.length === 0) return;
        exportToJSON(successProperties);
        showToast('JSON exportado');
    };

    return (
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
            {/* URL Input Panel */}
            <div className="card p-6 sm:p-8 mb-8">
                <div className="flex items-center gap-3 mb-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dark)]">
                        <LinkIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)]">
                            Extraer datos de propiedades
                        </h2>
                        <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                            Pegá una o más URLs de propiedades (una por línea)
                        </p>
                    </div>
                </div>

                <textarea
                    value={urlInput}
                    onChange={e => setUrlInput(e.target.value)}
                    placeholder="https://www.remax.com.ar/listings/departamento-en-venta-...&#10;https://www.remax.com.ar/listings/casa-en-venta-...&#10;&#10;Soporta múltiples URLs, una por línea"
                    className="input min-h-[120px] resize-y font-mono text-sm mb-4"
                    rows={4}
                />

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        onClick={handleExtract}
                        disabled={extracting || !urlInput.trim()}
                        className="btn btn-primary px-6 py-3"
                    >
                        {extracting ? (
                            <span className="flex items-center gap-2">
                                <div className="spinner !w-5 !h-5 !border-white/30 !border-t-white" />
                                Extrayendo...
                            </span>
                        ) : (
                            <>
                                <Search className="h-5 w-5" />
                                Extraer datos
                            </>
                        )}
                    </button>

                    {successProperties.length > 0 && (
                        <>
                            <button onClick={handleExportCSV} className="btn btn-secondary">
                                <FileSpreadsheet className="h-4 w-4" />
                                Exportar CSV
                            </button>
                            <button onClick={handleExportJSON} className="btn btn-secondary">
                                <FileJson className="h-4 w-4" />
                                Exportar JSON
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Results */}
            {results.length === 0 && !extracting && (
                <EmptyState />
            )}

            <div className="space-y-6">
                {results.map((result, i) => (
                    <div key={result.url + i}>
                        {result.status === 'loading' && (
                            <div className="card p-8 flex items-center justify-center gap-3">
                                <div className="spinner" />
                                <div>
                                    <p className="font-medium text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)]">
                                        Extrayendo datos...
                                    </p>
                                    <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] truncate max-w-md">
                                        {result.url}
                                    </p>
                                </div>
                            </div>
                        )}

                        {result.status === 'error' && (
                            <div className="card p-6 border-[var(--color-danger)]/30">
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="h-5 w-5 text-[var(--color-danger)] flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-medium text-[var(--color-danger)]">
                                            No se pudo extraer la propiedad
                                        </p>
                                        <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
                                            {result.error}
                                        </p>
                                        <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1 font-mono truncate">
                                            {result.url}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {result.status === 'success' && result.data && (
                            <PropertyCard
                                property={result.data}
                                onSave={handleSave}
                                saved={savedIds.has(result.data.sourceUrl)}
                                index={i}
                            />
                        )}
                    </div>
                ))}
            </div>

            {/* Toast */}
            {toast && (
                <div className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
                    {toast.message}
                </div>
            )}
        </div>
    );
}

function EmptyState() {
    return (
        <div className="text-center py-16">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-primary-dark)]/10 mb-5">
                <Sparkles className="h-8 w-8 text-[var(--color-primary)]" />
            </div>
            <h3 className="text-xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)] mb-2">
                ¡Empezá a extraer!
            </h3>
            <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] max-w-md mx-auto leading-relaxed">
                Pegá las URLs de las propiedades que quieras analizar en el campo de arriba.
                Soportamos <strong>remax.com.ar</strong> y más portales próximamente.
            </p>
            <div className="mt-6 p-4 rounded-xl bg-[var(--color-surface-alt)] dark:bg-[var(--color-surface-dark-alt)] max-w-md mx-auto text-left">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] mb-2">
                    Ejemplo de URL
                </p>
                <code className="text-sm text-[var(--color-primary)] break-all">
                    https://www.remax.com.ar/listings/casa-en-venta-city-bell-3-dormitorios-2
                </code>
            </div>
        </div>
    );
}
