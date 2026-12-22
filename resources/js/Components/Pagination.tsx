import { Button } from '@/Components/ui/button';
import { PaginationMeta } from '@/types';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ meta }: { meta?: PaginationMeta | null }) {
    if (!meta || meta.last_page <= 1) {
        return null;
    }

    return (
        <nav
            className="flex flex-wrap items-center justify-between gap-3 pt-3"
            aria-label="Paginación"
        >
            <p className="text-xs text-muted-foreground tabular-nums">
                Página <span className="font-semibold text-foreground">{meta.current_page}</span> de{' '}
                <span className="font-semibold text-foreground">{meta.last_page}</span> ({meta.total}{' '}
                registros)
            </p>
            <div className="flex flex-wrap items-center gap-1">
                {meta.links.map((link, idx) => {
                    const isPrev = link.label.includes('&laquo;') || link.label.includes('Previous');
                    const isNext = link.label.includes('&raquo;') || link.label.includes('Next');
                    const cleanLabel = link.label
                        .replace('&laquo; Previous', 'Anterior')
                        .replace('Next &raquo;', 'Siguiente')
                        .replace('&laquo;', '')
                        .replace('&raquo;', '')
                        .trim();

                    const content = (
                        <>
                            {isPrev && <ChevronLeft className="h-3.5 w-3.5" />}
                            <span>{cleanLabel || (isPrev ? 'Anterior' : 'Siguiente')}</span>
                            {isNext && <ChevronRight className="h-3.5 w-3.5" />}
                        </>
                    );

                    if (!link.url) {
                        return (
                            <Button
                                key={idx}
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled
                                className="h-8 px-2.5 text-xs"
                            >
                                {content}
                            </Button>
                        );
                    }

                    return (
                        <Button
                            key={idx}
                            asChild
                            variant={link.active ? 'default' : 'outline'}
                            size="sm"
                            className="h-8 px-2.5 text-xs tabular-nums"
                        >
                            <Link href={link.url} preserveScroll>
                                {content}
                            </Link>
                        </Button>
                    );
                })}
            </div>
        </nav>
    );
}
