import { ChevronLeft, ChevronRight, Image } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ContentAsset, ContentFormat } from '@/types/client-content';
import { formats } from '@/types/client-content';

export function ClientContentPreview({
    name,
    format,
    files,
    cover,
    text,
}: {
    name: string;
    format: ContentFormat;
    files: ContentAsset[];
    cover: string | null;
    text: string | null;
}) {
    const [selected, setSelected] = useState(0);
    const index = selected < files.length ? selected : 0;
    const file = files[index];

    return (
        <section
            aria-label="Post preview"
            className="min-w-0 overflow-hidden rounded-lg border bg-card"
        >
            <header className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
                <p className="min-w-0 text-sm font-semibold wrap-anywhere">
                    {name}
                </p>
                <Badge variant="outline">
                    {formats[format].label} ·{' '}
                    {format === 'feed' ? '1:1' : '9:16'}
                </Badge>
            </header>
            <div className="p-3">
                <div
                    className={cn(
                        'relative mx-auto grid w-full place-items-center overflow-hidden rounded-md bg-muted',
                        format === 'feed'
                            ? 'aspect-square max-w-80'
                            : 'aspect-[9/16] max-w-40',
                    )}
                >
                    {file?.video ? (
                        <video
                            key={`${file.url}:${cover ?? ''}`}
                            src={file.url}
                            poster={cover ?? undefined}
                            controls
                            playsInline
                            preload="metadata"
                            onEnded={
                                format === 'reels' && cover
                                    ? (event) => event.currentTarget.load()
                                    : undefined
                            }
                            aria-label={file.name}
                            className="absolute inset-0 size-full object-contain"
                        />
                    ) : file || cover ? (
                        <img
                            src={file?.url ?? cover ?? undefined}
                            alt={file?.name ?? 'Reels cover'}
                            className="absolute inset-0 size-full object-contain"
                        />
                    ) : (
                        <div className="grid justify-items-center gap-2 p-4 text-center text-sm text-muted-foreground">
                            <Image className="size-6" aria-hidden="true" /> Add
                            media to preview
                        </div>
                    )}
                </div>
                {files.length > 1 && (
                    <div className="mt-2 flex items-center justify-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Previous attachment"
                            disabled={index === 0}
                            onClick={() => setSelected(index - 1)}
                        >
                            <ChevronLeft />
                        </Button>
                        <span className="text-xs text-muted-foreground">
                            {index + 1} / {files.length}
                        </span>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Next attachment"
                            disabled={index === files.length - 1}
                            onClick={() => setSelected(index + 1)}
                        >
                            <ChevronRight />
                        </Button>
                    </div>
                )}
                {text && (
                    <p className="mt-3 text-sm wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                        {text}
                    </p>
                )}
            </div>
        </section>
    );
}
