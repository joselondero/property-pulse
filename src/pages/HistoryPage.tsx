import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { loadProperties, deleteProperty, updatePropertyFields } from '../lib/extraction';
import { exportToCSV, exportToJSON } from '../lib/export';
import { PropertyData } from '../lib/types';
import { PropertyCard } from '../components/extraction/PropertyCard';
import {
    FileSpreadsheet, FileJson, Trash2, Search,
    Archive, LayoutGrid, Table, ExternalLink, Eye, X,
} from 'lucide-react';

const ACCION_OPTIONS = ['crear', 'actualizar', 'ignorar', 'reservar', 'papelera', 'eliminar'];
const DESTACADA_OPTIONS = ['no', 'si'];

export function HistoryPage() {
    const { user } = useAuth();
    const [properties, setProperties] = useState<PropertyData[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [operationFilter, setOperationFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [viewingProperty, setViewingProperty] = useState<PropertyData | null>(null);

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    useEffect(() => {
        if (user) {
            loadProperties(user.id).then(data => {
                setProperties(data);
                setLoading(false);
            });
        }
    }, [user]);

    const handleDelete = async (propertyId: string) => {
        if (!confirm('¿Estás seguro de que querés eliminar esta propiedad?')) return;

        const { error } = await deleteProperty(propertyId);
        if (error) {
            showToast(`Error al eliminar: ${error}`, 'error');
        } else {
            setProperties(prev => prev.filter(p => p.id !== propertyId));
            showToast('Propiedad eliminada');
        }
    };

    const handleFieldUpdate = async (propertyId: string, field: 'destacada' | 'accion', value: string) => {
        // Optimistic update
        setProperties(prev =>
            prev.map(p => p.id === propertyId ? { ...p, [field]: value } : p)
        );

        const { error } = await updatePropertyFields(propertyId, { [field]: value });
        if (error) {
            showToast(`Error al actualizar: ${error}`, 'error');
            // Revert
            if (user) {
                loadProperties(user.id).then(data => setProperties(data));
            }
        }
    };

    const filtered = properties.filter(p => {
        const matchesText = !filter ||
            p.title.toLowerCase().includes(filter.toLowerCase()) ||
            p.location.toLowerCase().includes(filter.toLowerCase()) ||
            (p.zone || '').toLowerCase().includes(filter.toLowerCase());
        const matchesOperation = operationFilter === 'all' || p.operationType === operationFilter;
        const matchesType = typeFilter === 'all' || p.propertyType === typeFilter;
        return matchesText && matchesOperation && matchesType;
    });

    const uniqueOperations = [...new Set(properties.map(p => p.operationType).filter(Boolean))];
    const uniqueTypes = [...new Set(properties.map(p => p.propertyType).filter(Boolean))];

    const formatPrice = (price: number | null, currency: string) => {
        if (price === null) return '-';
        return `${currency} ${price.toLocaleString('es-AR')}`;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="text-center">
                    <div className="spinner mx-auto mb-4" />
                    <p className="text-[var(--color-text-secondary)]">Cargando propiedades guardadas...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)]">
                        Historial de propiedades
                    </h1>
                    <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                        {properties.length} propiedad{properties.length !== 1 ? 'es' : ''} guardada{properties.length !== 1 ? 's' : ''}
                        {filtered.length !== properties.length && ` · ${filtered.length} mostrada${filtered.length !== 1 ? 's' : ''}`}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {/* View toggle */}
                    <div className="view-toggle">
                        <button
                            onClick={() => setViewMode('table')}
                            className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                            title="Vista tabla"
                        >
                            <Table className="h-4 w-4" />
                            Tabla
                        </button>
                        <button
                            onClick={() => setViewMode('cards')}
                            className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
                            title="Vista tarjetas"
                        >
                            <LayoutGrid className="h-4 w-4" />
                            Tarjetas
                        </button>
                    </div>

                    {/* Export buttons */}
                    {properties.length > 0 && (
                        <>
                            <button
                                onClick={() => exportToCSV(filtered)}
                                className="btn btn-secondary text-sm"
                            >
                                <FileSpreadsheet className="h-4 w-4" />
                                CSV
                            </button>
                            <button
                                onClick={() => exportToJSON(filtered)}
                                className="btn btn-secondary text-sm"
                            >
                                <FileJson className="h-4 w-4" />
                                JSON
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Filters */}
            {properties.length > 0 && (
                <div className="flex flex-wrap gap-3 mb-6">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-secondary)]" />
                        <input
                            type="text"
                            value={filter}
                            onChange={e => setFilter(e.target.value)}
                            placeholder="Buscar por título, ubicación o zona..."
                            className="input input-icon text-sm"
                        />
                    </div>
                    {uniqueOperations.length > 1 && (
                        <select
                            value={operationFilter}
                            onChange={e => setOperationFilter(e.target.value)}
                            className="input text-sm"
                            style={{ width: 'auto', minWidth: '140px' }}
                        >
                            <option value="all">Todas las operaciones</option>
                            {uniqueOperations.map(op => (
                                <option key={op} value={op}>{op}</option>
                            ))}
                        </select>
                    )}
                    {uniqueTypes.length > 1 && (
                        <select
                            value={typeFilter}
                            onChange={e => setTypeFilter(e.target.value)}
                            className="input text-sm"
                            style={{ width: 'auto', minWidth: '140px' }}
                        >
                            <option value="all">Todos los tipos</option>
                            {uniqueTypes.map(t => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    )}
                </div>
            )}

            {/* Results */}
            {properties.length === 0 ? (
                <div className="text-center py-16">
                    <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-surface-alt)] dark:bg-[var(--color-surface-dark-alt)] mb-5">
                        <Archive className="h-8 w-8 text-[var(--color-text-secondary)]" />
                    </div>
                    <h3 className="text-xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)] mb-2">
                        No hay propiedades guardadas
                    </h3>
                    <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                        Extraé propiedades desde la página principal y guardalas para verlas acá.
                    </p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-[var(--color-text-secondary)]">
                        No se encontraron propiedades con ese filtro.
                    </p>
                </div>
            ) : viewMode === 'table' ? (
                /* ─── TABLE VIEW ─── */
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Destacada</th>
                                <th>Acción</th>
                                <th>Título</th>
                                <th>Operación</th>
                                <th>Tipo</th>
                                <th>Zona</th>
                                <th>Precio</th>
                                <th>Dorm.</th>
                                <th>Baños</th>
                                <th>Sup. m²</th>
                                <th>Dirección</th>
                                <th>Código</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(property => (
                                <tr key={property.id}>
                                    <td>
                                        <select
                                            value={property.destacada || 'no'}
                                            onChange={e => property.id && handleFieldUpdate(property.id, 'destacada', e.target.value)}
                                            className={`inline-select ${property.destacada === 'si' ? 'inline-select-highlight' : ''}`}
                                        >
                                            {DESTACADA_OPTIONS.map(opt => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td>
                                        <select
                                            value={property.accion || 'crear'}
                                            onChange={e => property.id && handleFieldUpdate(property.id, 'accion', e.target.value)}
                                            className="inline-select"
                                        >
                                            {ACCION_OPTIONS.map(opt => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td title={property.title}>
                                        <span className="font-medium">{property.title || '-'}</span>
                                    </td>
                                    <td>
                                        <span className="chip" style={{ fontSize: '0.6875rem', padding: '0.125rem 0.5rem' }}>
                                            {property.operationType || '-'}
                                        </span>
                                    </td>
                                    <td>{property.propertyType || '-'}</td>
                                    <td>{property.zone || '-'}</td>
                                    <td className="font-medium">
                                        {formatPrice(property.price, property.currency)}
                                    </td>
                                    <td style={{ textAlign: 'center' }}>{property.bedrooms ?? '-'}</td>
                                    <td style={{ textAlign: 'center' }}>{property.bathrooms ?? '-'}</td>
                                    <td style={{ textAlign: 'center' }}>{property.totalArea ?? '-'}</td>
                                    <td title={property.location}>{property.location || '-'}</td>
                                    <td>{property.publicationCode || '-'}</td>
                                    <td>
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={() => setViewingProperty(property)}
                                                className="btn btn-ghost p-1 rounded-md text-[var(--color-primary)]"
                                                title="Ver ficha"
                                            >
                                                <Eye className="h-3.5 w-3.5" />
                                            </button>
                                            {property.sourceUrl && (
                                                <a
                                                    href={property.sourceUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-ghost p-1 rounded-md"
                                                    title="Ver publicación original"
                                                >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                </a>
                                            )}
                                            {property.id && (
                                                <button
                                                    onClick={() => handleDelete(property.id!)}
                                                    className="btn btn-ghost p-1 rounded-md text-[var(--color-danger)]"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                /* ─── CARDS VIEW ─── */
                <div className="space-y-6">
                    {filtered.map((property, i) => (
                        <div key={property.id || i} className="relative">
                            <PropertyCard property={property} index={i} />
                            {property.id && (
                                <button
                                    onClick={() => handleDelete(property.id!)}
                                    className="absolute top-4 right-4 z-10 btn btn-ghost text-[var(--color-danger)] hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg p-2"
                                    title="Eliminar propiedad"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Property Detail Modal */}
            {viewingProperty && (
                <div
                    className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm overflow-y-auto p-4 sm:p-8"
                    onClick={e => { if (e.target === e.currentTarget) setViewingProperty(null); }}
                >
                    <div className="relative w-full max-w-3xl animate-slide-up my-4">
                        <button
                            onClick={() => setViewingProperty(null)}
                            className="absolute -top-2 -right-2 z-10 bg-white dark:bg-[var(--color-surface-dark-alt)] rounded-full p-1.5 shadow-lg border border-[var(--color-border)] dark:border-[var(--color-border-dark)] hover:scale-110 transition-transform"
                            title="Cerrar"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <PropertyCard property={viewingProperty} index={0} />
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && (
                <div className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
                    {toast.message}
                </div>
            )}
        </div>
    );
}
