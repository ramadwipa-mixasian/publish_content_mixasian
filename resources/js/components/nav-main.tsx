import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavItem } from '@/types';

type Item = Omit<NavItem, 'href'> & { href?: NavItem['href'] };

export function NavMain({ items }: { items: Item[] }) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const { setOpenMobile } = useSidebar();

    return (
        <SidebarGroup className="p-0">
            <SidebarGroupLabel className="mb-2.5 h-auto px-0 text-xs leading-[1.45] font-medium text-muted-foreground">
                Main Menu
            </SidebarGroupLabel>
            <nav aria-label="Main menu">
                <SidebarMenu className="gap-[3px]">
                    {items.map(({ href, icon: Icon, title }) => {
                        const active =
                            href !== undefined && isCurrentOrParentUrl(href);
                        const content = (
                            <>
                                {Icon && <Icon aria-hidden="true" />}
                                <span>{title}</span>
                            </>
                        );
                        const className =
                            'h-11 gap-[11px] rounded-[8px] px-[10px] text-[13px] font-semibold text-muted-foreground data-[active=true]:text-sidebar-foreground disabled:opacity-75';

                        return (
                            <SidebarMenuItem key={title}>
                                {href ? (
                                    <SidebarMenuButton
                                        asChild
                                        isActive={active}
                                        tooltip={title}
                                        className={className}
                                    >
                                        <Link
                                            href={href}
                                            aria-current={
                                                isCurrentUrl(href)
                                                    ? 'page'
                                                    : active
                                                      ? 'location'
                                                      : undefined
                                            }
                                            onClick={() => setOpenMobile(false)}
                                        >
                                            {content}
                                        </Link>
                                    </SidebarMenuButton>
                                ) : (
                                    <SidebarMenuButton
                                        type="button"
                                        disabled
                                        className={className}
                                    >
                                        {content}
                                    </SidebarMenuButton>
                                )}
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </nav>
        </SidebarGroup>
    );
}
