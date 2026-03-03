import { PropertyData, ExtractionResult } from '../lib/types';
import { supabase } from '../lib/supabaseClient';

const CLOUDFRONT_BASE = 'https://d1acdg20u0pmxj.cloudfront.net/';
const UUID_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

// ─── Portal Extractor Interface ───────────────────────────────────
interface PortalExtractor {
    name: string;
    canHandle(url: string): boolean;
    extract(url: string): Promise<{ data: PropertyData; source: 'api' | 'json_embedded' | 'firecrawl' }>;
}

// ─── Utility Functions ────────────────────────────────────────────
function buildImageUrl(path: string): string {
    if (path.startsWith('http')) return path;
    return `${CLOUDFRONT_BASE}${path.replace(/^\//, '')}`;
}

function extractNumericPrice(priceStr: string | number | null | undefined): number | null {
    if (priceStr === null || priceStr === undefined) return null;
    if (typeof priceStr === 'number') return priceStr;
    const cleaned = priceStr.replace(/[^\d.,]/g, '').replace(',', '.');
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
}

function extractCurrency(raw: Record<string, unknown>): string {
    const curr = raw.currency || raw.currencyCode || raw.priceCurrency || '';
    const str = String(curr).toUpperCase();
    if (str.includes('USD') || str.includes('U$S') || str.includes('DOLLAR')) return 'USD';
    if (str.includes('ARS') || str.includes('$')) return 'ARS';
    return str || 'USD';
}

function safeNumber(val: unknown): number | null {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return isNaN(n) ? null : n;
}

function safeString(val: unknown): string | null {
    if (val === null || val === undefined || val === '') return null;
    return String(val);
}

function extractOperationType(raw: Record<string, unknown>, url: string): string {
    const opField = String(raw.operationType || raw.operation || raw.listingType || '').toLowerCase();
    if (opField.includes('alquiler') || opField.includes('rent')) {
        if (opField.includes('temporal') || opField.includes('temporary')) return 'alquiler-temporal';
        return 'alquiler';
    }
    if (opField.includes('venta') || opField.includes('sale')) return 'venta';
    // Infer from URL
    if (url.includes('-en-venta')) return 'venta';
    if (url.includes('-en-alquiler')) return 'alquiler';
    return 'venta';
}

function extractPropertyType(raw: Record<string, unknown>, url: string): string {
    const typeField = String(raw.propertyType || raw.type || raw.subType || '').toLowerCase();
    if (typeField.includes('departamento') || typeField.includes('apartment')) return 'departamento';
    if (typeField.includes('casa') || typeField.includes('house')) return 'casa';
    if (typeField.includes('ph')) return 'ph';
    if (typeField.includes('local')) return 'local';
    if (typeField.includes('oficina') || typeField.includes('office')) return 'oficina';
    if (typeField.includes('terreno') || typeField.includes('land')) return 'terreno';
    // Infer from URL
    const urlLower = url.toLowerCase();
    if (urlLower.includes('departamento')) return 'departamento';
    if (urlLower.includes('casa')) return 'casa';
    if (urlLower.includes('-ph-')) return 'ph';
    return typeField || 'propiedad';
}

function extractZone(raw: Record<string, unknown>): string {
    return String(
        raw.neighborhood || raw.zone || raw.barrio || raw.zona ||
        raw.city || raw.locality || ''
    );
}

function detectVideoUrl(raw: Record<string, unknown>, html?: string): string | null {
    // Check JSON fields
    const videoFields = ['videoUrl', 'video_url', 'youtubeUrl', 'youtube_url', 'videoLink'];
    for (const field of videoFields) {
        if (raw[field]) return String(raw[field]);
    }
    // Check HTML for iframes
    if (html) {
        const iframeRegex = /<iframe[^>]*src=["']([^"']*(?:youtube|youtu\.be|vimeo)[^"']*)["']/gi;
        const match = iframeRegex.exec(html);
        if (match) return match[1];
    }
    return null;
}

function detectVirtualTour(raw: Record<string, unknown>, html?: string): string | null {
    const tourFields = ['virtualTour', 'virtual_tour', 'tour360', 'tour_360', 'matterportUrl'];
    for (const field of tourFields) {
        if (raw[field]) return String(raw[field]);
    }
    if (html) {
        const tourDomains = ['matterport.com', 'kuula.co', 'roundme.com', 'momento360.com'];
        const iframeRegex = /<iframe[^>]*src=["']([^"']*)["']/gi;
        let match;
        while ((match = iframeRegex.exec(html)) !== null) {
            const src = match[1];
            if (tourDomains.some(d => src.includes(d)) || /tour|360/i.test(src)) {
                return src;
            }
        }
    }
    return null;
}

function extractPublicationCode(raw: Record<string, unknown>, html?: string): string | null {
    if (raw.publicationCode || raw.publication_code || raw.mlsId || raw.listingCode) {
        return String(raw.publicationCode || raw.publication_code || raw.mlsId || raw.listingCode);
    }
    if (html) {
        const codeRegex = /publication-code[^>]*>([^<]*)</i;
        const match = codeRegex.exec(html);
        if (match) {
            const val = match[1].trim();
            const colonIdx = val.indexOf(':');
            return colonIdx >= 0 ? val.substring(colonIdx + 1).trim() : val;
        }
    }
    return null;
}

// ─── Map raw API/JSON data to PropertyData ────────────────────────
function mapToPropertyData(
    raw: Record<string, unknown>,
    sourceUrl: string,
    sourceMethod: 'api' | 'json_embedded' | 'firecrawl',
    html?: string
): PropertyData {
    // Images
    let images: string[] = [];
    const photoSources = raw.photos || raw.images || raw.gallery || raw.pictures || [];
    if (Array.isArray(photoSources)) {
        images = photoSources.map((p: unknown) => {
            if (typeof p === 'string') return buildImageUrl(p);
            if (typeof p === 'object' && p !== null) {
                const obj = p as Record<string, unknown>;
                return buildImageUrl(String(obj.url || obj.src || obj.path || obj.href || ''));
            }
            return '';
        }).filter(Boolean);
    }

    // Amenities
    let amenities: string[] = [];
    const rawAmenities = raw.amenities || raw.features || [];
    if (Array.isArray(rawAmenities)) {
        amenities = rawAmenities.map((a: unknown) => {
            if (typeof a === 'string') return a;
            if (typeof a === 'object' && a !== null) return String((a as Record<string, unknown>).name || '');
            return '';
        }).filter(Boolean);
    }

    // Services
    let services: string[] = [];
    const rawServices = raw.services || [];
    if (Array.isArray(rawServices)) {
        services = rawServices.map((s: unknown) => {
            if (typeof s === 'string') return s;
            if (typeof s === 'object' && s !== null) return String((s as Record<string, unknown>).name || '');
            return '';
        }).filter(Boolean);
    }

    // Agent
    const agent = (raw.agent || raw.realtor || raw.broker || {}) as Record<string, unknown>;

    // Location
    const location = [
        raw.address || raw.street || '',
        raw.city || raw.locality || '',
        raw.province || raw.state || '',
    ].filter(Boolean).join(', ') || safeString(raw.location) || '';

    return {
        title: String(raw.title || raw.name || raw.headline || ''),
        price: extractNumericPrice(raw.price as string | number | null),
        currency: extractCurrency(raw),
        totalArea: safeNumber(raw.dimensionTotalBuilt || raw.totalArea || raw.total_area || raw.surfaceTotal || raw.dimension_total_built),
        coveredArea: safeNumber(raw.dimensionCovered || raw.coveredArea || raw.covered_area || raw.surfaceCovered || raw.dimension_covered),
        semiCoveredArea: safeNumber(raw.dimensionSemiCovered || raw.semiCoveredArea || raw.semi_covered_area || raw.dimension_semi_covered),
        rooms: safeNumber(raw.totalRooms || raw.rooms || raw.total_rooms) as number | null,
        bedrooms: safeNumber(raw.bedrooms || raw.bedroom || raw.dormitorios) as number | null,
        bathrooms: safeNumber(raw.bathrooms || raw.bathroom || raw.banos) as number | null,
        parking: safeNumber(raw.parkingLots || raw.parking || raw.garage || raw.parking_lots || raw.cocheras) as number | null,
        antiquity: safeString(raw.antiquity || raw.age || raw.antiguedad),
        professionalApt: raw.professionalApt != null ? Boolean(raw.professionalApt) : null,
        floors: safeNumber(raw.floors || raw.stories) as number | null,
        amenities,
        services,
        location,
        description: String(raw.description || raw.comments || raw.body || raw.detail || ''),
        agentName: safeString(agent.name || agent.fullName || agent.full_name),
        agentEmail: safeString(agent.email),
        agentPhone: safeString(agent.phone || agent.cellphone || agent.telephone),
        agentOffice: safeString(agent.office || agent.officeName || agent.office_name),
        videoUrl: detectVideoUrl(raw, html),
        virtualTourUrl: detectVirtualTour(raw, html),
        publicationCode: extractPublicationCode(raw, html),
        sourceUrl,
        sourceMethod,
        portal: 'remax',
        images,
        rawData: raw,
        operationType: extractOperationType(raw, sourceUrl),
        propertyType: extractPropertyType(raw, sourceUrl),
        zone: extractZone(raw),
    };
}

// ─── REMAX Extractor ──────────────────────────────────────────────
const remaxExtractor: PortalExtractor = {
    name: 'remax',

    canHandle(url: string): boolean {
        return /remax\.com\.ar/i.test(url);
    },

    async extract(url: string): Promise<{ data: PropertyData; source: 'api' | 'json_embedded' | 'firecrawl' }> {
        // Use Supabase Edge Function to bypass CORS
        const { data: response, error } = await supabase.functions.invoke('extract-property', {
            body: { url },
        });

        if (error) throw new Error(`Edge Function error: ${error.message}`);
        if (!response || !response.data) throw new Error('No data returned from extraction');

        return {
            data: response.data as PropertyData,
            source: response.source || 'unknown',
        };
    },
};

// ─── Extractor Registry ───────────────────────────────────────────
const extractors: PortalExtractor[] = [remaxExtractor];

export function getExtractorForUrl(url: string): PortalExtractor | null {
    return extractors.find(e => e.canHandle(url)) || null;
}

// ─── Main extraction function ─────────────────────────────────────
export async function extractProperty(url: string): Promise<ExtractionResult> {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
        return { url: trimmedUrl, status: 'error', error: 'URL vacía' };
    }

    try {
        const extractor = getExtractorForUrl(trimmedUrl);
        if (!extractor) {
            return { url: trimmedUrl, status: 'error', error: `Portal no soportado: ${trimmedUrl}` };
        }

        const { data, source } = await extractor.extract(trimmedUrl);
        data.sourceMethod = source;

        return { url: trimmedUrl, status: 'success', data };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Error desconocido';
        return { url: trimmedUrl, status: 'error', error: message };
    }
}

// ─── Save to Supabase ─────────────────────────────────────────────
export async function saveProperty(property: PropertyData, userId: string): Promise<{ id: string | null; error: string | null }> {
    const { data, error } = await supabase
        .from('properties')
        .insert({
            user_id: userId,
            title: property.title,
            price: property.price,
            currency: property.currency,
            total_area: property.totalArea,
            covered_area: property.coveredArea,
            semi_covered_area: property.semiCoveredArea,
            rooms: property.rooms,
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            parking: property.parking,
            antiquity: property.antiquity,
            professional_apt: property.professionalApt,
            floors: property.floors,
            amenities: property.amenities,
            services: property.services,
            location: property.location,
            description: property.description,
            agent_name: property.agentName,
            agent_email: property.agentEmail,
            agent_phone: property.agentPhone,
            agent_office: property.agentOffice,
            video_url: property.videoUrl,
            virtual_tour_url: property.virtualTourUrl,
            publication_code: property.publicationCode,
            source_url: property.sourceUrl,
            source_method: property.sourceMethod,
            portal: property.portal,
            images: property.images,
            raw_data: property.rawData,
            operation_type: property.operationType,
            property_type: property.propertyType,
            zone: property.zone,
            destacada: property.destacada || 'no',
            accion: property.accion || 'crear',
        })
        .select('id')
        .single();

    if (error) return { id: null, error: error.message };
    return { id: data?.id || null, error: null };
}

// ─── Load saved properties ────────────────────────────────────────
export async function loadProperties(userId: string): Promise<PropertyData[]> {
    const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error loading properties:', error);
        return [];
    }

    return (data || []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        title: String(row.title || ''),
        price: safeNumber(row.price),
        currency: String(row.currency || 'USD'),
        totalArea: safeNumber(row.total_area),
        coveredArea: safeNumber(row.covered_area),
        semiCoveredArea: safeNumber(row.semi_covered_area),
        rooms: safeNumber(row.rooms) as number | null,
        bedrooms: safeNumber(row.bedrooms) as number | null,
        bathrooms: safeNumber(row.bathrooms) as number | null,
        parking: safeNumber(row.parking) as number | null,
        antiquity: safeString(row.antiquity),
        professionalApt: row.professional_apt != null ? Boolean(row.professional_apt) : null,
        floors: safeNumber(row.floors) as number | null,
        amenities: (row.amenities as string[]) || [],
        services: (row.services as string[]) || [],
        location: String(row.location || ''),
        description: String(row.description || ''),
        agentName: safeString(row.agent_name),
        agentEmail: safeString(row.agent_email),
        agentPhone: safeString(row.agent_phone),
        agentOffice: safeString(row.agent_office),
        videoUrl: safeString(row.video_url),
        virtualTourUrl: safeString(row.virtual_tour_url),
        publicationCode: safeString(row.publication_code),
        sourceUrl: String(row.source_url || ''),
        sourceMethod: (row.source_method as PropertyData['sourceMethod']) || 'unknown',
        portal: String(row.portal || 'remax'),
        images: (row.images as string[]) || [],
        rawData: row.raw_data as Record<string, unknown>,
        createdAt: String(row.created_at || ''),
        operationType: safeString(row.operation_type) || undefined,
        propertyType: safeString(row.property_type) || undefined,
        zone: safeString(row.zone) || undefined,
        destacada: safeString(row.destacada) || 'no',
        accion: safeString(row.accion) || 'crear',
    }));
}

// ─── Update property fields (inline editing) ─────────────────────
export async function updatePropertyFields(
    propertyId: string,
    fields: Partial<Pick<PropertyData, 'destacada' | 'accion'>>
): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('properties')
        .update(fields)
        .eq('id', propertyId);

    return { error: error?.message || null };
}

// ─── Delete property ──────────────────────────────────────────────
export async function deleteProperty(propertyId: string): Promise<{ error: string | null }> {
    const { error } = await supabase
        .from('properties')
        .delete()
        .eq('id', propertyId);

    return { error: error?.message || null };
}

// Re-export for Edge Function usage
export { mapToPropertyData, UUID_REGEX, buildImageUrl };
