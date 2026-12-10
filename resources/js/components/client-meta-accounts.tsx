import { Facebook, Instagram } from 'lucide-react';
import type { ReactNode } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { MetaAccountDetails } from '@/types/client-content';

export function ClientMetaAccounts({
    connection,
    emptyMessage = 'No Facebook Page or Instagram account connected.',
    children,
}: {
    connection: MetaAccountDetails | null;
    emptyMessage?: string;
    children?: ReactNode;
}) {
    const accounts = connection
        ? [
              {
                  platform: 'Facebook Page',
                  name: connection.facebook_page_name,
                  pictureUrl: connection.facebook_profile_picture_url,
                  Icon: Facebook,
              },
              {
                  platform: 'Instagram',
                  name: '@' + connection.instagram_username,
                  pictureUrl: connection.instagram_profile_picture_url,
                  Icon: Instagram,
              },
          ]
        : [];

    return (
        <section
            aria-labelledby="connected-accounts"
            className="rounded-lg border bg-card p-4 sm:p-5"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="connected-accounts" className="font-semibold">
                    Facebook and Instagram
                </h2>
                <Badge
                    variant={
                        connection && !connection.needs_reconnect
                            ? 'secondary'
                            : 'outline'
                    }
                >
                    {connection
                        ? connection.needs_reconnect
                            ? 'Reconnect required'
                            : 'Connected'
                        : 'Not connected'}
                </Badge>
            </div>

            {connection ? (
                <div className="mt-4 grid gap-2">
                    {accounts.map(({ platform, name, pictureUrl, Icon }) => (
                        <div
                            key={platform}
                            className="flex min-w-0 items-center gap-3 rounded-md border p-3"
                        >
                            <Avatar className="size-10">
                                <AvatarImage
                                    src={pictureUrl ?? undefined}
                                    alt=""
                                    className="object-cover"
                                    referrerPolicy="no-referrer"
                                />
                                <AvatarFallback>
                                    <Icon
                                        aria-hidden="true"
                                        className="size-4 text-muted-foreground"
                                    />
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 wrap-anywhere">
                                <div className="text-sm font-medium">
                                    {name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {platform}
                                </div>
                            </div>
                        </div>
                    ))}
                    <p className="text-xs text-muted-foreground">
                        Token last checked {connection.checked_at} WITA
                    </p>
                </div>
            ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                    {emptyMessage}
                </p>
            )}

            {children}
        </section>
    );
}
