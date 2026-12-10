import { useForm } from '@inertiajs/react';
import { CalendarDays, Upload } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { ClientContentPreview } from '@/components/client-content-preview';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { store, update } from '@/routes/clients/content';
import type {
    ClientDraft,
    ClientPlatform,
    ClientSummary,
    ContentAsset,
    ContentFormat,
    MetaSummary,
} from '@/types/client-content';
import { formats, platforms } from '@/types/client-content';

type DraftForm = {
    title: string;
    format: ContentFormat;
    platforms: ClientPlatform[];
    caption: string;
    link_label: string;
    slot: string | null;
    media: File[];
    cover: File | null;
    remove_cover: boolean;
};

export function ClientDraftDialog({
    client,
    connection,
    slot,
    draft,
    onClose,
}: {
    client: ClientSummary;
    connection: MetaSummary | null;
    slot: string | null;
    draft?: ClientDraft;
    onClose: () => void;
}) {
    const form = useForm<DraftForm>({
        title: draft?.title ?? '',
        format: draft?.format ?? 'feed',
        platforms: draft?.platforms ?? ['facebook', 'instagram'],
        caption: draft?.caption ?? '',
        link_label: draft?.link_label ?? '',
        slot,
        media: [],
        cover: null,
        remove_cover: false,
    });
    const { data, errors, processing, progress, setData } = form;
    const settings = formats[data.format];
    const keepMedia = draft?.format === data.format;
    const savedCover =
        !data.remove_cover && data.format === 'reels' ? draft?.coverUrl : null;
    const [assets, setAssets] = useState<ContentAsset[]>([]);
    const [coverUrl, setCoverUrl] = useState<string | null>(null);
    const [sizeError, setSizeError] = useState('');
    const filesError = Object.entries(errors).find(([key]) =>
        key.startsWith('media.'),
    )?.[1];
    const platformError = Object.entries(errors).find(([key]) =>
        key.startsWith('platforms.'),
    )?.[1];

    useEffect(() => {
        const next = data.media.map((file) => ({
            name: file.name,
            url: URL.createObjectURL(file),
            video: file.type === 'video/mp4' || /\.mp4$/i.test(file.name),
        }));
        setAssets(next);
        return () => next.forEach((item) => URL.revokeObjectURL(item.url));
    }, [data.media]);

    useEffect(() => {
        const url = data.cover ? URL.createObjectURL(data.cover) : null;
        setCoverUrl(url);
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    }, [data.cover]);

    function submit(event: FormEvent) {
        event.preventDefault();
        const total = data.media.reduce(
            (size, file) => size + file.size,
            data.cover?.size ?? 0,
        );
        if (total > 48 * 1024 * 1024) {
            setSizeError('The total upload must be 48 MB or smaller.');
            return;
        }
        setSizeError('');
        const route = draft
            ? update.form.patch({ client: client.id, contentItem: draft.id })
            : store.form(client.id);

        form.post(route.action, {
            forceFormData: true,
            onSuccess: onClose,
        });
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open && !processing) onClose();
            }}
        >
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        {draft ? 'Edit draft' : 'Add content'}
                    </DialogTitle>
                    <DialogDescription>
                        {draft ? 'Update the draft for ' : 'Save a draft for '}
                        {client.name}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid min-w-0 gap-5">
                    <div className="grid min-w-0 items-start gap-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                        <div className="grid min-w-0 gap-4">
                            <fieldset className="grid gap-2">
                                <legend className="mb-2 text-sm font-medium">
                                    Publishing accounts
                                </legend>
                                {platforms.map(({ key, label }) => (
                                    <Label
                                        key={key}
                                        className="flex min-w-0 cursor-pointer gap-2 rounded-md border p-2.5 hover:bg-hover-surface"
                                    >
                                        <Checkbox
                                            checked={data.platforms.includes(
                                                key,
                                            )}
                                            onCheckedChange={(checked) =>
                                                setData(
                                                    'platforms',
                                                    checked
                                                        ? [
                                                              ...data.platforms,
                                                              key,
                                                          ]
                                                        : data.platforms.filter(
                                                              (item) =>
                                                                  item !== key,
                                                          ),
                                                )
                                            }
                                            disabled={processing}
                                        />
                                        <span className="min-w-0 wrap-anywhere">
                                            {label}
                                            {connection && (
                                                <span className="text-muted-foreground">
                                                    {key === 'facebook'
                                                        ? ' · ' +
                                                          connection.facebook_page_name
                                                        : ' · @' +
                                                          connection.instagram_username}
                                                </span>
                                            )}
                                        </span>
                                    </Label>
                                ))}
                                <InputError
                                    message={errors.platforms || platformError}
                                />
                            </fieldset>
                            {slot && (
                                <div className="grid gap-1">
                                    <p className="flex items-center gap-2 rounded-md bg-muted p-2.5 text-xs">
                                        <CalendarDays
                                            className="size-4"
                                            aria-hidden="true"
                                        />{' '}
                                        {slot} WITA
                                    </p>
                                    <InputError message={errors.slot} />
                                </div>
                            )}
                            <div className="grid gap-2">
                                <Label htmlFor="content-title">
                                    Content title
                                </Label>
                                <Input
                                    id="content-title"
                                    placeholder="Enter a content title"
                                    required
                                    maxLength={120}
                                    value={data.title}
                                    onChange={(event) =>
                                        setData(
                                            'title',
                                            event.currentTarget.value,
                                        )
                                    }
                                    disabled={processing}
                                />
                                <InputError message={errors.title} />
                            </div>
                            <fieldset>
                                <legend className="mb-2 text-sm font-medium">
                                    Content type
                                </legend>
                                <div className="flex flex-wrap gap-2">
                                    {(
                                        Object.keys(formats) as ContentFormat[]
                                    ).map((format) => (
                                        <Button
                                            key={format}
                                            type="button"
                                            size="sm"
                                            variant={
                                                data.format === format
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            aria-pressed={
                                                data.format === format
                                            }
                                            disabled={processing}
                                            onClick={() => {
                                                if (data.format === format)
                                                    return;
                                                setData((current) => ({
                                                    ...current,
                                                    format,
                                                    media: [],
                                                    cover: null,
                                                }));
                                                form.clearErrors(
                                                    'media',
                                                    'cover',
                                                );
                                                setSizeError('');
                                            }}
                                        >
                                            {formats[format].label}
                                        </Button>
                                    ))}
                                </div>
                                <InputError message={errors.format} />
                            </fieldset>
                            {data.format === 'story' ? (
                                <div className="grid gap-2">
                                    <Label htmlFor="content-link-label">
                                        Link label (optional)
                                    </Label>
                                    <Input
                                        id="content-link-label"
                                        maxLength={120}
                                        placeholder="Text to appear on the Story"
                                        value={data.link_label}
                                        onChange={(event) =>
                                            setData(
                                                'link_label',
                                                event.currentTarget.value,
                                            )
                                        }
                                        disabled={processing}
                                    />
                                    <InputError message={errors.link_label} />
                                </div>
                            ) : (
                                <div className="grid gap-2">
                                    <Label htmlFor="content-caption">
                                        Caption
                                    </Label>
                                    <Textarea
                                        id="content-caption"
                                        maxLength={2200}
                                        placeholder="Write your caption"
                                        value={data.caption}
                                        onChange={(event) =>
                                            setData(
                                                'caption',
                                                event.currentTarget.value,
                                            )
                                        }
                                        disabled={processing}
                                    />
                                    <InputError message={errors.caption} />
                                </div>
                            )}
                            <div className="grid min-w-0 gap-2">
                                <Label
                                    htmlFor="content-files"
                                    className="inline-flex items-center gap-2"
                                >
                                    <Upload
                                        className="size-4"
                                        aria-hidden="true"
                                    />{' '}
                                    {keepMedia
                                        ? 'Replace media (optional)'
                                        : 'Upload content'}
                                </Label>
                                <Input
                                    key={data.format}
                                    id="content-files"
                                    type="file"
                                    accept={settings.accept}
                                    multiple={settings.multiple}
                                    required={!keepMedia}
                                    disabled={processing}
                                    aria-describedby="content-file-help"
                                    onChange={(event) => {
                                        setData(
                                            'media',
                                            Array.from(
                                                event.currentTarget.files ?? [],
                                            ),
                                        );
                                        setSizeError('');
                                    }}
                                />
                                <p
                                    id="content-file-help"
                                    className="text-xs text-muted-foreground"
                                >
                                    {settings.help} Total upload limit is 48 MB.
                                </p>
                                <InputError
                                    message={
                                        sizeError || errors.media || filesError
                                    }
                                />
                            </div>
                            {data.format === 'reels' && (
                                <div className="grid min-w-0 gap-2">
                                    <Label htmlFor="content-cover">
                                        Cover (optional)
                                    </Label>
                                    <Input
                                        id="content-cover"
                                        type="file"
                                        accept={formats.feed.accept}
                                        disabled={processing}
                                        onChange={(event) =>
                                            setData(
                                                'cover',
                                                event.currentTarget
                                                    .files?.[0] ?? null,
                                            )
                                        }
                                    />
                                    {draft?.coverUrl && (
                                        <Label className="cursor-pointer gap-2 text-xs">
                                            <Checkbox
                                                checked={data.remove_cover}
                                                onCheckedChange={(checked) =>
                                                    setData(
                                                        'remove_cover',
                                                        checked === true,
                                                    )
                                                }
                                                disabled={processing}
                                            />
                                            Remove current cover
                                        </Label>
                                    )}
                                    <InputError message={errors.cover} />
                                </div>
                            )}
                        </div>
                        <ClientContentPreview
                            key={data.format}
                            name={client.name}
                            format={data.format}
                            files={
                                data.media.length === 0 && keepMedia
                                    ? draft.media
                                    : assets
                            }
                            cover={coverUrl ?? savedCover ?? null}
                            text={
                                data.format === 'story'
                                    ? data.link_label
                                    : data.caption
                            }
                        />
                    </div>
                    <DialogFooter className="border-t pt-4">
                        {processing && (
                            <p
                                role="status"
                                className="mr-auto self-center text-xs text-muted-foreground"
                            >
                                Uploading
                                {progress
                                    ? ' ' + progress.percentage + '%'
                                    : '…'}
                            </p>
                        )}
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={processing}
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="submit"
                            disabled={
                                processing ||
                                (!keepMedia && data.media.length === 0) ||
                                data.platforms.length === 0
                            }
                        >
                            {draft
                                ? 'Save changes'
                                : slot
                                  ? 'Add draft to slot'
                                  : 'Save draft'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
