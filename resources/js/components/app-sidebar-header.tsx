import { Menu } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import type { BreadcrumbItem } from '@/types';

type Props = {
    breadcrumbs?: BreadcrumbItem[];
    showDesktopHeader?: boolean;
};

export function AppSidebarHeader({
    breadcrumbs = [],
    showDesktopHeader = true,
}: Props) {
    const { setOpenMobile, openMobile } = useSidebar();

    if (!showDesktopHeader) {
        return (
            <header className="flex h-[60px] justify-end px-4 pt-2 max-[360px]:px-[11px] min-[821px]:hidden">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 rounded-lg text-muted-foreground"
                    aria-label="Open navigation"
                    aria-expanded={openMobile}
                    onClick={() => setOpenMobile(true)}
                >
                    <Menu className="size-5" aria-hidden="true" />
                </Button>
            </header>
        );
    }

    return (
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border/50 px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
        </header>
    );
}
