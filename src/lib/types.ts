export interface PropertyData {
    id?: string;
    title: string;
    price: number | null;
    currency: string;
    totalArea: number | null;
    coveredArea: number | null;
    semiCoveredArea: number | null;
    rooms: number | null;
    bedrooms: number | null;
    bathrooms: number | null;
    parking: number | null;
    antiquity: string | null;
    professionalApt: boolean | null;
    floors: number | null;
    amenities: string[];
    services: string[];
    location: string;
    description: string;
    agentName: string | null;
    agentEmail: string | null;
    agentPhone: string | null;
    agentOffice: string | null;
    videoUrl: string | null;
    virtualTourUrl: string | null;
    publicationCode: string | null;
    sourceUrl: string;
    sourceMethod: 'api' | 'json_embedded' | 'firecrawl' | 'unknown';
    portal: string;
    images: string[];
    rawData?: Record<string, unknown>;
    createdAt?: string;
    // Computed fields for CSV export
    operationType?: string; // venta, alquiler, alquiler-temporal
    propertyType?: string;  // casa, departamento, ph, etc.
    zone?: string;          // barrio/zona
    // Editable fields for export management
    destacada?: string;     // si, no
    accion?: string;        // crear, actualizar, ignorar, reservar, papelera, eliminar
}

export interface ExtractionResult {
    url: string;
    status: 'loading' | 'success' | 'error';
    data?: PropertyData;
    error?: string;
}

export interface User {
    id: string;
    email: string;
    fullName?: string;
}
