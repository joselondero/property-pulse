import { useState, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight, Copy, Check, ImageOff } from 'lucide-react';

interface ImageCarouselProps {
    images: string[];
    title: string;
}

export function ImageCarousel({ images, title }: ImageCarouselProps) {
    const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
    const [currentIndex, setCurrentIndex] = useState(0);
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
    const [failedImages, setFailedImages] = useState<Set<number>>(new Set());

    const scrollPrev = useCallback(() => {
        if (emblaApi) {
            emblaApi.scrollPrev();
            setCurrentIndex(emblaApi.selectedScrollSnap());
        }
    }, [emblaApi]);

    const scrollNext = useCallback(() => {
        if (emblaApi) {
            emblaApi.scrollNext();
            setCurrentIndex(emblaApi.selectedScrollSnap());
        }
    }, [emblaApi]);

    const copyImageUrl = async (url: string, index: number) => {
        try {
            await navigator.clipboard.writeText(url);
            setCopiedIndex(index);
            setTimeout(() => setCopiedIndex(null), 2000);
        } catch {
            // Fallback
            const textarea = document.createElement('textarea');
            textarea.value = url;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            setCopiedIndex(index);
            setTimeout(() => setCopiedIndex(null), 2000);
        }
    };

    const handleImageError = (index: number) => {
        setFailedImages(prev => new Set(prev).add(index));
    };

    if (!images || images.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 bg-gray-100 dark:bg-gray-800 rounded-t-xl">
                <div className="text-center text-[var(--color-text-secondary)]">
                    <ImageOff className="h-12 w-12 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">Sin imágenes disponibles</p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative group">
            <div className="embla" ref={emblaRef}>
                <div className="embla__container">
                    {images.map((src, i) => (
                        <div className="embla__slide relative" key={i}>
                            {failedImages.has(i) ? (
                                <div className="flex items-center justify-center h-80 bg-gray-100 dark:bg-gray-800">
                                    <ImageOff className="h-12 w-12 text-gray-400" />
                                </div>
                            ) : (
                                <img
                                    src={src}
                                    alt={`${title} - Imagen ${i + 1}`}
                                    loading="lazy"
                                    onError={() => handleImageError(i)}
                                    className="w-full h-80 object-cover"
                                />
                            )}

                            {/* Copy URL button */}
                            <button
                                onClick={(e) => { e.stopPropagation(); copyImageUrl(src, i); }}
                                className="absolute top-3 right-3 p-2 rounded-lg bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                                title="Copiar URL de imagen"
                            >
                                {copiedIndex === i ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Navigation */}
            {images.length > 1 && (
                <>
                    <button
                        onClick={scrollPrev}
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                        onClick={scrollNext}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </button>

                    {/* Dots */}
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                        {images.slice(0, 10).map((_, i) => (
                            <button
                                key={i}
                                onClick={() => emblaApi?.scrollTo(i)}
                                className={`w-2 h-2 rounded-full transition-all ${i === currentIndex
                                        ? 'bg-white w-4'
                                        : 'bg-white/50 hover:bg-white/75'
                                    }`}
                            />
                        ))}
                        {images.length > 10 && (
                            <span className="text-white text-xs ml-1">+{images.length - 10}</span>
                        )}
                    </div>

                    {/* Counter */}
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/50 text-white text-xs font-medium">
                        {currentIndex + 1} / {images.length}
                    </div>
                </>
            )}
        </div>
    );
}
