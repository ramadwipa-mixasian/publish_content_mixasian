import { Link, usePage } from '@inertiajs/react';
import { CalendarDays, House, UserRoundCog, UsersRound } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as clientsIndex } from '@/routes/clients';
import { index as usersIndex } from '@/routes/users';

const mainNavItems = [
    { title: 'Home', href: dashboard(), icon: House },
    { title: 'Client Account', href: clientsIndex(), icon: UsersRound },
    { title: 'Schedule', icon: CalendarDays },
];

export function AppSidebar() {
    const { setOpenMobile } = useSidebar();
    const { auth, connectedClientCount } = usePage().props;
    const items = auth.canManageWorkspace
        ? [
              ...mainNavItems,
              { title: 'User', href: usersIndex(), icon: UserRoundCog },
          ]
        : mainNavItems;

    return (
        <Sidebar
            variant="sidebar"
            collapsible="icon"
            mobileSide="bottom"
            className="border-sidebar-border"
        >
            <SidebarHeader className="px-[15px] pt-[22px] pb-0 group-data-[collapsible=icon]:px-2">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            className="h-[35px] justify-center p-0"
                        >
                            <Link
                                href={dashboard()}
                                onClick={() => setOpenMobile(false)}
                            >
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="mt-[30px] gap-0 px-[15px] group-data-[collapsible=icon]:px-2">
                <NavMain items={items} />

                <SidebarGroup className="mt-8 p-0 group-data-[collapsible=icon]:hidden">
                    <SidebarGroupLabel className="mb-2.5 h-auto px-0 text-xs leading-[1.45] font-medium text-muted-foreground">
                        Account
                    </SidebarGroupLabel>
                    <p className="px-2 text-[11.5px] leading-[1.45] text-muted-foreground">
                        {connectedClientCount === 0
                            ? 'No accounts connected'
                            : connectedClientCount +
                              (connectedClientCount === 1
                                  ? ' client connected'
                                  : ' clients connected')}
                    </p>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="mx-[15px] mt-4 mb-5 border-t border-sidebar-border px-0 pt-3 pb-0 group-data-[collapsible=icon]:mx-2">
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
