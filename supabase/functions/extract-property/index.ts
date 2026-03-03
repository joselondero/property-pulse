// Supabase Edge Function: extract-property
// Deploy with: npx supabase functions deploy extract-property --no-verify-jwt

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const CLOUDFRONT_BASE = 'https://d1acdg20u0pmxj.cloudfront.net/';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ─── REMAX API Endpoint ───────────────────────────────────────────
// Discovered: the real REMAX AR API lives at api-ar.redremax.com
// Endpoint: /remaxweb-ar/api/listings/findBySlug/{slug}
const REMAX_API_BASE = 'https://api-ar.redremax.com/remaxweb-ar/api/listings/findBySlug/';

// ─── Utility functions ────────────────────────────────────────────
function buildImageUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${CLOUDFRONT_BASE}${path.replace(/^\//, '')}`;
}

function extractSlugFromUrl(url: string): string | null {
    // https://www.remax.com.ar/listings/casa-en-venta-city-bell-3-dormitorios-2
    const match = url.match(/\/listings\/(.+?)(?:\?|#|$)/);
    return match ? match[1] : null;
}

function mapOperationType(operation: { id?: number; value?: string } | null): string {
    if (!operation) return 'venta';
    const val = String(operation.value || '').toLowerCase();
    if (val === 'sale' || val === 'venta') return 'venta';
    if (val === 'rent' || val === 'alquiler') return 'alquiler';
    if (val.includes('temporal') || val.includes('temporary')) return 'alquiler-temporal';
    return 'venta';
}

function mapPropertyType(type: { id?: number; value?: string } | null, url: string): string {
    if (type?.value) {
        const val = type.value.toLowerCase();
        if (val.includes('departamento') || val.includes('apartment')) return 'departamento';
        if (val.includes('casa') || val.includes('house')) return 'casa';
        if (val.includes('ph')) return 'ph';
        if (val.includes('local')) return 'local';
        if (val.includes('oficina') || val.includes('office')) return 'oficina';
        if (val.includes('terreno') || val.includes('land')) return 'terreno';
        return val;
    }
    // Fallback: infer from URL
    const urlLower = url.toLowerCase();
    if (urlLower.includes('departamento')) return 'departamento';
    if (urlLower.includes('casa')) return 'casa';
    if (urlLower.includes('-ph-')) return 'ph';
    return 'propiedad';
}

// ─── Map REMAX API response to PropertyData ───────────────────────
function mapRemaxApiToPropertyData(raw: Record<string, any>, sourceUrl: string) {
    const data = raw.data || raw;

    // Photos
    const photos = (data.photos || [])
        .sort((a: any, b: any) => (a.position || 0) - (b.position || 0))
        .map((p: any) => buildImageUrl(p.value || ''))
        .filter(Boolean);

    // Agent info
    const agent = data.associate || {};
    const office = agent.office || {};
    const agentPhones = agent.phones || [];
    const agentEmails = agent.emails || [];

    // Virtual Tours
    const virtualTours = data.virtualTours || [];
    const virtualTourUrl = virtualTours.length > 0 ? virtualTours[0].value : null;

    // Geo / Location
    const geo = data.geo || {};
    const locationParts = [
        data.displayAddress || '',
        geo.citie || '',
        geo.countie || '',
        geo.state || '',
    ].filter(Boolean);

    // Amenities / Features
    const amenities = (data.features || []).map((f: any) => f.value || f.name || String(f)).filter(Boolean);
    const conditions = (data.conditions || []).map((c: any) => c.value || String(c)).filter(Boolean);

    // Year built → antiquity
    let antiquity: string | null = null;
    if (data.yearBuilt) {
        const age = new Date().getFullYear() - data.yearBuilt;
        antiquity = `${age} años`;
    }

    return {
        title: data.title || '',
        price: data.price != null ? Number(data.price) : null,
        currency: data.currency?.value || 'USD',
        totalArea: data.dimensionTotalBuilt != null ? Number(data.dimensionTotalBuilt) : null,
        coveredArea: data.dimensionCovered != null ? Number(data.dimensionCovered) : null,
        semiCoveredArea: data.dimensionSemicovered != null ? Number(data.dimensionSemicovered) : null,
        rooms: data.totalRooms != null ? Number(data.totalRooms) : null,
        bedrooms: data.bedrooms != null ? Number(data.bedrooms) : null,
        bathrooms: data.bathrooms != null ? Number(data.bathrooms) : null,
        parking: data.parkingSpaces != null ? Number(data.parkingSpaces) : null,
        antiquity,
        professionalApt: data.professionalUse != null ? Boolean(data.professionalUse) : null,
        floors: data.floors != null ? Number(data.floors) : null,
        amenities: [...amenities, ...conditions],
        services: [], // REMAX API doesn't have a separate services field
        location: locationParts.join(', '),
        description: data.description || '',
        agentName: agent.name || null,
        agentEmail: agentEmails.length > 0 ? agentEmails[0].value : null,
        agentPhone: agentPhones.length > 0 ? agentPhones[0].value : null,
        agentOffice: office.name || null,
        videoUrl: data.video || null,
        virtualTourUrl,
        publicationCode: data.internalId || null,
        sourceUrl,
        sourceMethod: 'api',
        portal: 'remax',
        images: photos,
        rawData: data,
        operationType: mapOperationType(data.operation),
        propertyType: mapPropertyType(data.type, sourceUrl),
        zone: geo.citie || geo.neighborhood || geo.countie || '',
    };
}

// ─── Main Handler ─────────────────────────────────────────────────
serve(async (req: Request) => {
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const { url } = await req.json();

        if (!url || typeof url !== 'string') {
            return new Response(
                JSON.stringify({ error: 'URL is required' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        console.log(`\n${'='.repeat(60)}`);
        console.log(`[Extract] Processing: ${url}`);
        console.log(`${'='.repeat(60)}`);

        // Extract slug from REMAX URL
        const slug = extractSlugFromUrl(url);
        if (!slug) {
            return new Response(
                JSON.stringify({ error: 'No se pudo extraer el slug de la URL. Verificá que sea una URL válida de remax.com.ar/listings/...' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        console.log(`[Extract] Slug: ${slug}`);

        // Strategy 1: Direct REMAX API call (fastest, most reliable)
        const apiUrl = `${REMAX_API_BASE}${slug}`;
        console.log(`[Strategy 1] Calling REMAX API: ${apiUrl}`);

        const apiResponse = await fetch(apiUrl, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Origin': 'https://www.remax.com.ar',
                'Referer': 'https://www.remax.com.ar/',
            },
        });

        if (!apiResponse.ok) {
            console.log(`[Strategy 1] API returned ${apiResponse.status}`);

            // Strategy 2: Try alternate API paths
            const altEndpoints = [
                `https://api-ar.redremax.com/remaxweb-ar/api/listings/${slug}`,
                `https://www.remax.com.ar/api/listings/findBySlug/${slug}`,
            ];

            for (const altUrl of altEndpoints) {
                console.log(`[Strategy 2] Trying: ${altUrl}`);
                try {
                    const altResponse = await fetch(altUrl, {
                        headers: {
                            'Accept': 'application/json',
                            'User-Agent': 'Mozilla/5.0',
                        },
                    });
                    if (altResponse.ok) {
                        const altData = await altResponse.json();
                        const propertyData = mapRemaxApiToPropertyData(altData, url);
                        console.log(`[Strategy 2] Success from: ${altUrl}`);
                        return new Response(
                            JSON.stringify({ data: propertyData, source: 'api' }),
                            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                        );
                    }
                } catch (e) {
                    console.log(`[Strategy 2] Error: ${e}`);
                }
            }

            // Strategy 3: Firecrawl (if API key is provided)
            const firecrawlApiKey = Deno.env.get('FIRECRAWL_API_KEY');
            if (firecrawlApiKey) {
                console.log('[Strategy 3] Attempting Firecrawl...');
                // ... firecrawl logic here
            }

            return new Response(
                JSON.stringify({
                    error: `No se pudo obtener datos de la API de REMAX (status: ${apiResponse.status}). Verificá que la URL sea correcta.`,
                }),
                { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        // Success — map the API response
        const rawData = await apiResponse.json();
        console.log(`[Strategy 1] API response received. Title: ${rawData.data?.title}`);
        console.log(`[Strategy 1] Photos: ${rawData.data?.photos?.length}`);

        const propertyData = mapRemaxApiToPropertyData(rawData, url);

        console.log(`[Extract] Success! Source: api`);
        console.log(`[Extract] Title: ${propertyData.title}`);
        console.log(`[Extract] Price: ${propertyData.currency} ${propertyData.price}`);
        console.log(`[Extract] Images: ${propertyData.images.length}`);

        return new Response(
            JSON.stringify({ data: propertyData, source: 'api' }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    } catch (error) {
        console.error('[Extract] Error:', error);
        return new Response(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Error desconocido' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});
