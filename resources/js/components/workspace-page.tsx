import { Head, Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export type PageData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export function WorkspacePage({
    title,
    subtitle,
    action,
    children,
}: {
    title: string;
    subtitle?: string;
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <section
            aria-labelledby="workspace-title"
            className="mx-auto w-full max-w-[1240px] px-4 pt-px pb-[27px] max-[360px]:px-[11px] min-[821px]:px-6 min-[821px]:pt-8 min-[821px]:pb-[34px] min-[1101px]:px-[38px]"
        >
            <Head title={title} />
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3 sm:mb-7">
                <div>
                    <h1
                        id="workspace-title"
                        className="text-[clamp(25px,3vw,36px)] leading-[1.18] font-[650]"
                    >
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="mt-[5px] text-sm leading-[1.45] font-medium text-muted-foreground">
                            {subtitle}
                        </p>
                    )}
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}

export function WorkspacePagination<T>({ page }: { page: PageData<T> }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
            <span>
                {page.from === null
                    ? '0 results'
                    : page.from + '–' + page.to + ' of ' + page.total}
            </span>
            {page.last_page > 1 && (
                <nav
                    aria-label="Pagination"
                    className="flex items-center gap-2"
                >
                    {page.prev_page_url ? (
                        <Button
                            asChild
                            size="icon"
                            variant="outline"
                            className="size-8"
                        >
                            <Link
                                href={page.prev_page_url}
                                aria-label="Previous page"
                            >
                                <ChevronLeft />
                            </Link>
                        </Button>
                    ) : (
                        <Button
                            size="icon"
                            variant="outline"
                            className="size-8"
                            aria-label="Previous page"
                            disabled
                        >
                            <ChevronLeft />
                        </Button>
                    )}
                    <span>
                        Page {page.current_page} of {page.last_page}
                    </span>
                    {page.next_page_url ? (
                        <Button
                            asChild
                            size="icon"
                            variant="outline"
                            className="size-8"
                        >
                            <Link
                                href={page.next_page_url}
                                aria-label="Next page"
                            >
                                <ChevronRight />
                            </Link>
                        </Button>
                    ) : (
                        <Button
                            size="icon"
                            variant="outline"
                            className="size-8"
                            aria-label="Next page"
                            disabled
                        >
                            <ChevronRight />
                        </Button>
                    )}
                </nav>
            )}
        </div>
    );
}
