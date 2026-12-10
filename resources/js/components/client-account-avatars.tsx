import { Facebook, Instagram } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import type { MetaProfilePictures, MetaSummary } from '@/types/client-content';

export function ClientAccountAvatars({
    clientName,
    connection,
    pictures,
    loading,
}: {
    clientName: string;
    connection: Pick<
        MetaSummary,
        'facebook_page_name' | 'instagram_username'
    > | null;
    pictures?: MetaProfilePictures;
    loading: boolean;
}) {
    const initials = useInitials();

    if (!connection) {
        return (
            <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs"
            >
                {initials(clientName)}
            </span>
        );
    }

    const accounts = [
        {
            platform: 'facebook',
            name: connection.facebook_page_name,
            picture: pictures?.facebook_profile_picture_url,
            Icon: Facebook,
            badge: 'rounded-full bg-[#0866ff]',
        },
        {
            platform: 'instagram',
            name: connection.instagram_username,
            picture: pictures?.instagram_profile_picture_url,
            Icon: Instagram,
            badge: 'rounded-md bg-linear-to-tr from-[#c13584] via-[#e1306c] to-[#833ab4]',
        },
    ];

    return (
        <div
            aria-hidden="true"
            className="isolate flex shrink-0 -space-x-2.5 py-0.5"
        >
            {accounts.map(({ platform, name, picture, Icon, badge }) => (
                <div key={platform} className="relative first:z-10">
                    <Avatar className="size-9 border-2 border-card sm:size-10">
                        <AvatarImage
                            src={picture ?? undefined}
                            alt=""
                            className="object-cover"
                            referrerPolicy="no-referrer"
                        />
                        <AvatarFallback
                            className={cn(
                                'bg-accent text-xs text-accent-foreground',
                                loading && 'motion-safe:animate-pulse',
                            )}
                        >
                            {initials(name)}
                        </AvatarFallback>
                    </Avatar>
                    <span
                        className={cn(
                            'absolute right-0 bottom-0 grid size-4 place-items-center text-white ring-2 ring-card sm:size-[18px]',
                            badge,
                        )}
                    >
                        <Icon className="size-3" />
                    </span>
                </div>
            ))}
        </div>
    );
}
