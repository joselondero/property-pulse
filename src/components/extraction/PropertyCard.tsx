import { useState } from 'react';
import { PropertyData } from '../../lib/types';
import { ImageCarousel } from './ImageCarousel';
import {
    MapPin, Phone, Mail, Building, ChevronDown, ChevronUp,
    ExternalLink, Video, View, Hash, Printer, Bed, Bath,
    Car, Layers, Calendar, Briefcase, Ruler, Home, DollarSign,
} from 'lucide-react';

interface PropertyCardProps {
    property: PropertyData;
    onSave?: (property: PropertyData) => void;
    saved?: boolean;
    index: number;
}

function SourceBadge({ source }: { source: string }) {
    const config: Record<string, { class: string; label: string }> = {
        api: { class: 'badge-api', label: 'API REST' },
        json_embedded: { class: 'badge-json', label: 'JSON' },
        firecrawl: { class: 'badge-firecrawl', label: 'Firecrawl' },
    };
    const c = config[source] || { class: 'badge-json', label: source };
    return <span className={`badge ${c.class}`}>{c.label}</span>;
}

export function PropertyCard({ property, onSave, saved, index }: PropertyCardProps) {
    const [showFullDesc, setShowFullDesc] = useState(false);
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        if (onSave && !saved) {
            setSaving(true);
            await onSave(property);
            setSaving(false);
        }
    };

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const imgHtml = property.images.length > 0
            ? `<img src="${property.images[0]}" style="width:100%;max-height:300px;object-fit:cover;border-radius:8px;margin-bottom:16px;" />`
            : '';

        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${property.title} - Property Pulse</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
          body { font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; }
          h1 { font-size: 1.5rem; margin-bottom: 4px; }
          .price { font-size: 1.75rem; font-weight: 700; color: #4f46e5; margin-bottom: 16px; }
          .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
          .grid-item { background: #f1f5f9; padding: 10px 14px; border-radius: 8px; }
          .grid-item .label { font-size: 0.75rem; color: #64748b; text-transform: uppercase; }
          .grid-item .value { font-size: 1rem; font-weight: 600; margin-top: 2px; }
          .section { margin-bottom: 16px; }
          .section-title { font-size: 0.875rem; font-weight: 600; color: #64748b; margin-bottom: 8px; text-transform: uppercase; }
          .chips { display: flex; flex-wrap: wrap; gap: 6px; }
          .chip { background: #e2e8f0; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; }
          .description { line-height: 1.6; color: #475569; white-space: pre-line; }
          .footer { margin-top: 20px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 0.8rem; color: #94a3b8; }
        </style>
      </head>
      <body>
        ${imgHtml}
        <h1>${property.title}</h1>
        <div class="price">${property.currency} ${property.price?.toLocaleString() || 'Consultar'}</div>
        <div class="grid">
          ${property.totalArea ? `<div class="grid-item"><div class="label">Sup. Total</div><div class="value">${property.totalArea} m²</div></div>` : ''}
          ${property.coveredArea ? `<div class="grid-item"><div class="label">Sup. Cubierta</div><div class="value">${property.coveredArea} m²</div></div>` : ''}
          ${property.rooms ? `<div class="grid-item"><div class="label">Ambientes</div><div class="value">${property.rooms}</div></div>` : ''}
          ${property.bedrooms != null ? `<div class="grid-item"><div class="label">Dormitorios</div><div class="value">${property.bedrooms}</div></div>` : ''}
          ${property.bathrooms != null ? `<div class="grid-item"><div class="label">Baños</div><div class="value">${property.bathrooms}</div></div>` : ''}
          ${property.parking != null ? `<div class="grid-item"><div class="label">Cocheras</div><div class="value">${property.parking}</div></div>` : ''}
          ${property.antiquity ? `<div class="grid-item"><div class="label">Antigüedad</div><div class="value">${property.antiquity}</div></div>` : ''}
          ${property.floors ? `<div class="grid-item"><div class="label">Pisos</div><div class="value">${property.floors}</div></div>` : ''}
        </div>
        ${property.location ? `<div class="section"><div class="section-title">Ubicación</div><p>${property.location}</p></div>` : ''}
        ${property.description ? `<div class="section"><div class="section-title">Descripción</div><p class="description">${property.description}</p></div>` : ''}
        ${property.amenities.length > 0 ? `<div class="section"><div class="section-title">Amenities</div><div class="chips">${property.amenities.map(a => `<span class="chip">${a}</span>`).join('')}</div></div>` : ''}
        ${property.agentName ? `<div class="section"><div class="section-title">Contacto</div><p>${property.agentName}${property.agentPhone ? ` | ${property.agentPhone}` : ''}${property.agentOffice ? ` | ${property.agentOffice}` : ''}</p></div>` : ''}
        <div class="footer">
          Extraído con Property Pulse | ${property.sourceUrl} | ${new Date().toLocaleDateString('es-AR')}
        </div>
      </body>
      </html>
    `);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 500);
    };

    const descriptionPreview = property.description && property.description.length > 250
        ? property.description.substring(0, 250) + '...'
        : property.description;

    return (
        <div
            className="card overflow-hidden animate-slide-up"
            style={{ animationDelay: `${index * 100}ms` }}
            id={`print-card-${property.id || index}`}
        >
            {/* Image Carousel */}
            <ImageCarousel images={property.images} title={property.title} />

            {/* Content */}
            <div className="p-5 sm:p-6">
                {/* Header: Title + Badge */}
                <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)] leading-tight">
                            {property.title || 'Sin título'}
                        </h3>
                        {property.location && (
                            <p className="flex items-center gap-1.5 mt-1.5 text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                                <MapPin className="h-4 w-4 flex-shrink-0" />
                                <span className="truncate">{property.location}</span>
                            </p>
                        )}
                    </div>
                    <SourceBadge source={property.sourceMethod} />
                </div>

                {/* Price */}
                <div className="flex items-baseline gap-2 mb-5">
                    <DollarSign className="h-5 w-5 text-[var(--color-primary)]" />
                    <span className="text-2xl font-bold text-[var(--color-primary)]">
                        {property.price != null
                            ? `${property.currency} ${property.price.toLocaleString()}`
                            : 'Consultar precio'}
                    </span>
                </div>

                {/* Main Data Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-5">
                    {property.totalArea != null && (
                        <DataItem icon={<Ruler className="h-4 w-4" />} label="Sup. Total" value={`${property.totalArea} m²`} />
                    )}
                    {property.coveredArea != null && (
                        <DataItem icon={<Home className="h-4 w-4" />} label="Sup. Cubierta" value={`${property.coveredArea} m²`} />
                    )}
                    {property.semiCoveredArea != null && (
                        <DataItem icon={<Layers className="h-4 w-4" />} label="Semicubierta" value={`${property.semiCoveredArea} m²`} />
                    )}
                    {property.rooms != null && (
                        <DataItem icon={<Layers className="h-4 w-4" />} label="Ambientes" value={String(property.rooms)} />
                    )}
                    {property.bedrooms != null && (
                        <DataItem icon={<Bed className="h-4 w-4" />} label="Dormitorios" value={String(property.bedrooms)} />
                    )}
                    {property.bathrooms != null && (
                        <DataItem icon={<Bath className="h-4 w-4" />} label="Baños" value={String(property.bathrooms)} />
                    )}
                    {property.parking != null && (
                        <DataItem icon={<Car className="h-4 w-4" />} label="Cocheras" value={String(property.parking)} />
                    )}
                    {property.antiquity && (
                        <DataItem icon={<Calendar className="h-4 w-4" />} label="Antigüedad" value={property.antiquity} />
                    )}
                    {property.professionalApt != null && (
                        <DataItem icon={<Briefcase className="h-4 w-4" />} label="Apto Prof." value={property.professionalApt ? 'Sí' : 'No'} />
                    )}
                    {property.floors != null && (
                        <DataItem icon={<Building className="h-4 w-4" />} label="Pisos" value={String(property.floors)} />
                    )}
                </div>

                {/* Description */}
                {property.description && (
                    <div className="mb-5">
                        <h4 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-2">
                            Descripción
                        </h4>
                        <p className="text-sm text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)] leading-relaxed whitespace-pre-line">
                            {showFullDesc ? property.description : descriptionPreview}
                        </p>
                        {property.description.length > 250 && (
                            <button
                                onClick={() => setShowFullDesc(!showFullDesc)}
                                className="flex items-center gap-1 mt-2 text-sm text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium"
                            >
                                {showFullDesc ? <><ChevronUp className="h-4 w-4" /> Ver menos</> : <><ChevronDown className="h-4 w-4" /> Ver más</>}
                            </button>
                        )}
                    </div>
                )}

                {/* Amenities */}
                {property.amenities.length > 0 && (
                    <div className="mb-5">
                        <h4 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-2">
                            Amenities
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {property.amenities.map((a, i) => (
                                <span key={i} className="chip">{a}</span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Services */}
                {property.services.length > 0 && (
                    <div className="mb-5">
                        <h4 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-2">
                            Servicios
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {property.services.map((s, i) => (
                                <span key={i} className="chip">{s}</span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Contact */}
                {(property.agentName || property.agentPhone || property.agentEmail) && (
                    <div className="mb-5 p-4 rounded-xl bg-[var(--color-surface-alt)] dark:bg-[var(--color-surface-dark)]">
                        <h4 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-3">
                            Contacto
                        </h4>
                        <div className="space-y-2 text-sm">
                            {property.agentName && (
                                <p className="flex items-center gap-2 text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)]">
                                    <Building className="h-4 w-4 text-[var(--color-text-secondary)]" />
                                    {property.agentName}
                                    {property.agentOffice && <span className="text-[var(--color-text-secondary)]">| {property.agentOffice}</span>}
                                </p>
                            )}
                            {property.agentPhone && (
                                <p className="flex items-center gap-2">
                                    <Phone className="h-4 w-4 text-[var(--color-text-secondary)]" />
                                    <a href={`tel:${property.agentPhone}`} className="text-[var(--color-primary)] hover:underline">
                                        {property.agentPhone}
                                    </a>
                                </p>
                            )}
                            {property.agentEmail && (
                                <p className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-[var(--color-text-secondary)]" />
                                    <a href={`mailto:${property.agentEmail}`} className="text-[var(--color-primary)] hover:underline">
                                        {property.agentEmail}
                                    </a>
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Links */}
                <div className="flex flex-wrap gap-3 mb-4">
                    {property.videoUrl && (
                        <a
                            href={property.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-sm text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium"
                        >
                            <Video className="h-4 w-4" /> Video
                        </a>
                    )}
                    {property.virtualTourUrl && (
                        <a
                            href={property.virtualTourUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-sm text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium"
                        >
                            <View className="h-4 w-4" /> Tour Virtual
                        </a>
                    )}
                    {!property.videoUrl && (
                        <span className="flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                            <Video className="h-4 w-4" /> Video: No disponible
                        </span>
                    )}
                    {!property.virtualTourUrl && (
                        <span className="flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                            <View className="h-4 w-4" /> Tour: No disponible
                        </span>
                    )}
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--color-border)] dark:border-[var(--color-border-dark)]">
                    <div className="flex items-center gap-4 text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                        {property.publicationCode && (
                            <span className="flex items-center gap-1">
                                <Hash className="h-3.5 w-3.5" /> {property.publicationCode}
                            </span>
                        )}
                        <a
                            href={property.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[var(--color-primary)] hover:underline"
                        >
                            <ExternalLink className="h-3.5 w-3.5" /> Ver publicación original
                        </a>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={handlePrint}
                            className="btn btn-ghost text-xs"
                            title="Imprimir / Guardar PDF"
                        >
                            <Printer className="h-4 w-4" />
                            <span className="hidden sm:inline">Imprimir</span>
                        </button>

                        {onSave && (
                            <button
                                onClick={handleSave}
                                disabled={saved || saving}
                                className={`btn text-xs ${saved ? 'btn-secondary opacity-60' : 'btn-primary'}`}
                            >
                                {saving ? 'Guardando...' : saved ? '✓ Guardado' : 'Guardar'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function DataItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--color-surface-alt)] dark:bg-[var(--color-surface-dark)]">
            <span className="text-[var(--color-primary)]">{icon}</span>
            <div>
                <p className="text-[0.6875rem] uppercase tracking-wide text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                    {label}
                </p>
                <p className="text-sm font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-text-dark)]">
                    {value}
                </p>
            </div>
        </div>
    );
}
