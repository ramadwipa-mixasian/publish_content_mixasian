import { usePage } from '@inertiajs/react';
import type { CSSProperties, ReactNode } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import type { AppVariant } from '@/types';

type Props = {
    children: ReactNode;
    variant?: AppVariant;
};

export function AppShell({ children, variant = 'sidebar' }: Props) {
    const isOpen = usePage().props.sidebarOpen;

    if (variant === 'header') {
        return (
            <div className="flex min-h-screen w-full flex-col">{children}</div>
        );
    }

    return (
        <SidebarProvider
            defaultOpen={isOpen}
            className="[--workspace-sidebar-width:12.75rem] min-[1101px]:[--workspace-sidebar-width:15rem]"
            style={
                {
                    '--sidebar-width': 'var(--workspace-sidebar-width)',
                } as CSSProperties
            }
        >
            {children}
        </SidebarProvider>
    );
}
