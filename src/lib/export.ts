import { PropertyData } from './types';

// ─── CSV Export (32 columnas definitivas en español) ──────────────
export function exportToCSV(properties: PropertyData[]): void {
    const headers = [
        'destacada',
        'accion',
        'titulo',
        'operacion',
        'tipo_propiedad',
        'zona',
        'precio',
        'moneda',
        'descripcion',
        'dormitorios',
        'banos',
        'superficie_total',
        'superficie_cubierta',
        'superficie_semicubierta',
        'ambientes',
        'cocheras',
        'direccion',
        'antiguedad',
        'apto_profesional',
        'pisos',
        'amenities',
        'servicios',
        'contacto_nombre',
        'contacto_telefono',
        'contacto_email',
        'contacto_oficina',
        'video',
        'tour_virtual',
        'codigo_publicacion',
        'imagenes',
        'url_fuente',
        'fuente_datos',
    ];

    const rows = properties.map(p => [
        p.destacada || 'no',
        p.accion || 'crear',
        p.title || '',
        p.operationType || 'venta',
        p.propertyType || '',
        p.zone || '',
        p.price != null ? String(p.price) : '',
        p.currency || 'USD',
        p.description || '',
        p.bedrooms != null ? String(p.bedrooms) : '',
        p.bathrooms != null ? String(p.bathrooms) : '',
        p.totalArea != null ? String(p.totalArea) : '',
        p.coveredArea != null ? String(p.coveredArea) : '',
        p.semiCoveredArea != null ? String(p.semiCoveredArea) : '',
        p.rooms != null ? String(p.rooms) : '',
        p.parking != null ? String(p.parking) : '',
        p.location || '',
        p.antiquity || '',
        p.professionalApt != null ? (p.professionalApt ? 'si' : 'no') : '',
        p.floors != null ? String(p.floors) : '',
        (p.amenities || []).join(', '),
        (p.services || []).join(', '),
        p.agentName || '',
        p.agentPhone || '',
        p.agentEmail || '',
        p.agentOffice || '',
        p.videoUrl || '',
        p.virtualTourUrl || '',
        p.publicationCode || '',
        (p.images || []).join(','),
        p.sourceUrl || '',
        p.sourceMethod || '',
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row =>
            row.map(cell => {
                const escaped = String(cell).replace(/"/g, '""');
                return `"${escaped}"`;
            }).join(',')
        ),
    ].join('\n');

    downloadFile(csvContent, `propiedades_${Date.now()}.csv`, 'text/csv;charset=utf-8;');
}

// ─── JSON Export ──────────────────────────────────────────────────
export function exportToJSON(properties: PropertyData[]): void {
    const cleanData = properties.map(({ rawData, ...rest }) => rest);
    const jsonContent = JSON.stringify(cleanData, null, 2);
    downloadFile(jsonContent, `propiedades_${Date.now()}.json`, 'application/json');
}

// ─── Download Helper ──────────────────────────────────────────────
function downloadFile(content: string, filename: string, mimeType: string): void {
    const bom = '\uFEFF'; // UTF-8 BOM for Excel compatibility
    const blob = new Blob([bom + content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// ─── Print helpers ────────────────────────────────────────────────
export function printPropertyCard(propertyId: string): void {
    const cardElement = document.getElementById(`print-card-${propertyId}`);
    if (!cardElement) return;

    // Add class for print isolation
    document.body.classList.add('printing-single');
    cardElement.classList.add('print-target');

    window.print();

    // Clean up after printing
    setTimeout(() => {
        document.body.classList.remove('printing-single');
        cardElement.classList.remove('print-target');
    }, 500);
}
