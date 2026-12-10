import { Badge } from '@/components/ui/badge';
import type { MetaSummary } from '@/types/client-content';

export function ClientMetaStatus({
    connection,
}: {
    connection: MetaSummary | null;
}) {
    const connected = connection !== null && !connection.needs_reconnect;
    const label = connected
        ? 'Connected'
        : connection
          ? 'Reconnect required'
          : 'Not connected';

    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">
                Meta status
            </span>
            <Badge
                variant="outline"
                className={
                    connected
                        ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : undefined
                }
            >
                {label}
            </Badge>
        </div>
    );
}
