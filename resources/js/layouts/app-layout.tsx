import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import type { AppLayoutProps } from '@/types';

export default function AppLayout(props: AppLayoutProps) {
    return <AppLayoutTemplate {...props} />;
}
