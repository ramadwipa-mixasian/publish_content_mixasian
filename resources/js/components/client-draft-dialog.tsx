import { router, useForm } from '@inertiajs/react';
import { CalendarDays, Facebook, Instagram, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClientContentPreview } from '@/components/client-content-preview';
import { ClientDraftFileDrop } from '@/components/client-draft-file-drop';
import type { DraftFilePreview } from '@/components/client-draft-file-drop';
import InputError from '@/components/input-error';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { store, update } from '@/routes/clients/content';
import type {
    ClientDraft,
    ClientPlatform,
    ClientSummary,
    ContentFormat,
    MetaSummary,
    MetaProfilePictures,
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

type DraftUploads = Pick<DraftForm, 'media' | 'cover' | 'remove_cover'>;

export function ClientDraftDialog({
    client,
    connection,
    accountPictures,
    slot,
    draft,
    onClose,
}: {
    client: ClientSummary;
    connection: MetaSummary | null;
    accountPictures?: MetaProfilePictures | null;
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
    const initials = useInitials();
    const shouldLoadPictures =
        connection !== null &&
        !connection.needs_reconnect &&
        accountPictures === undefined;
    const keepMedia = draft?.format === data.format;
    const savedMedia = keepMedia ? draft.media : [];
    const savedCover =
        !data.remove_cover && data.format === 'reels' && draft?.coverUrl
            ? { url: draft.coverUrl, name: 'Current cover', video: false }
            : null;
    const [assets, setAssets] = useState<DraftFilePreview[]>([]);
    const [coverPreview, setCoverPreview] = useState<DraftFilePreview | null>(
        null,
    );
    const [sizeError, setSizeError] = useState('');
    const [confirmClose, setConfirmClose] = useState(false);
    const [inactiveUploads, setInactiveUploads] = useState<
        Partial<Record<ContentFormat, DraftUploads>>
    >({});
    const hasInactiveChanges = Object.values(inactiveUploads).some(
        ({ media, cover, remove_cover }) =>
            media.length > 0 || cover !== null || remove_cover,
    );
    const activeAssets = assets.filter(({ file }) => data.media.includes(file));
    const activeCover = coverPreview?.file === data.cover ? coverPreview : null;
    const filesError = Object.entries(errors).find(([key]) =>
        key.startsWith('media.'),
    )?.[1];
    const platformError = Object.entries(errors).find(([key]) =>
        key.startsWith('platforms.'),
    )?.[1];

    useEffect(() => {
        if (!shouldLoadPictures) return;

        let cancel: (() => void) | undefined;
        router.reload({
            only: ['publishAccountPictures'],
            preserveErrors: true,
            showProgress: false,
            onCancelToken: (token) => {
                cancel = () => token.cancel();
            },
            onHttpException: () => false,
            onNetworkError: () => false,
        });

        return () => cancel?.();
    }, [shouldLoadPictures]);

    useEffect(() => {
        const next = data.media.map((file) => ({
            file,
            name: file.name,
            url: URL.createObjectURL(file),
            video: file.type === 'video/mp4' || /\.mp4$/i.test(file.name),
        }));
        setAssets(next);
        return () => next.forEach((item) => URL.revokeObjectURL(item.url));
    }, [data.media]);

    useEffect(() => {
        const file = data.cover;
        if (file === null) {
            setCoverPreview(null);
            return;
        }

        const url = URL.createObjectURL(file);
        setCoverPreview({ file, name: file.name, url, video: false });
        return () => URL.revokeObjectURL(url);
    }, [data.cover]);

    function changeFormat(format: ContentFormat) {
        if (format === data.format) return;

        const { [format]: next, ...remaining } = inactiveUploads;
        setInactiveUploads({
            ...remaining,
            [data.format]: {
                media: data.media,
                cover: data.cover,
                remove_cover: data.remove_cover,
            },
        });
        setData((current) => ({
            ...current,
            format,
            media: next?.media ?? [],
            cover: next?.cover ?? null,
            remove_cover: next?.remove_cover ?? false,
        }));
        const uploadErrors = Object.keys(errors).filter(
            (key): key is keyof typeof errors =>
                key === 'media' ||
                key.startsWith('media.') ||
                key === 'cover' ||
                key === 'remove_cover',
        );
        if (uploadErrors.length > 0) form.clearErrors(...uploadErrors);
        setSizeError('');
    }

    function saveDraft(withoutSlot = false) {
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

        form.transform((values) =>
            withoutSlot ? { ...values, slot: null } : values,
        );
        form.post(route.action, {
            forceFormData: true,
            onSuccess: onClose,
        });
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (open || processing) return;

                if (form.isDirty || hasInactiveChanges) {
                    setConfirmClose(true);
                } else {
                    onClose();
                }
            }}
        >
            <DialogContent className="h-[min(44rem,calc(100dvh-2rem))] w-[calc(100%-2rem)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden p-4 sm:max-w-5xl sm:p-6">
                <DialogHeader className="min-w-0 pr-8 text-left">
                    <DialogTitle>
                        {draft ? 'Edit draft' : 'Add content'}
                    </DialogTitle>
                    <DialogDescription className="wrap-anywhere">
                        {draft ? 'Update the draft for ' : 'Save a draft for '}
                        {client.name}.
                    </DialogDescription>
                </DialogHeader>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        saveDraft();
                    }}
                    className="grid min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto] gap-4"
                >
                    <div className="grid min-h-0 min-w-0 [scrollbar-gutter:stable] auto-rows-max content-start gap-4 overflow-y-auto overscroll-contain md:[scrollbar-gutter:auto] md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden">
                        <div className="grid min-w-0 content-start gap-4 p-1 md:min-h-0 md:[scrollbar-gutter:stable] md:overflow-y-auto md:overscroll-contain">
                            <fieldset className="grid gap-2">
                                <legend className="mb-2 text-sm font-medium">
                                    Publishing accounts
                                </legend>
                                <div className="grid gap-2 lg:grid-cols-2">
                                    {platforms.map(({ key, label }) => {
                                        const isFacebook = key === 'facebook';
                                        const PlatformIcon = isFacebook
                                            ? Facebook
                                            : Instagram;
                                        const name = isFacebook
                                            ? connection?.facebook_page_name
                                            : connection?.instagram_username;
                                        const pictureUrl = isFacebook
                                            ? accountPictures?.facebook_profile_picture_url
                                            : accountPictures?.instagram_profile_picture_url;
                                        const checked =
                                            data.platforms.includes(key);

                                        return (
                                            <Label
                                                key={key}
                                                data-selected={checked}
                                                data-disabled={processing}
                                                className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 leading-tight hover:bg-hover-surface data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60 data-[selected=true]:border-primary/50 data-[selected=true]:bg-primary/10"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="relative shrink-0"
                                                >
                                                    <Avatar className="size-10">
                                                        <AvatarImage
                                                            src={
                                                                pictureUrl ??
                                                                undefined
                                                            }
                                                            alt=""
                                                            className="object-cover"
                                                            referrerPolicy="no-referrer"
                                                        />
                                                        <AvatarFallback className="text-xs text-muted-foreground">
                                                            {name ? (
                                                                initials(name)
                                                            ) : (
                                                                <UserRound className="size-4" />
                                                            )}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <span
                                                        className={cn(
                                                            'absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full text-white ring-2 ring-background',
                                                            isFacebook
                                                                ? 'bg-[#0866ff]'
                                                                : 'bg-[#b5246e]',
                                                        )}
                                                    >
                                                        <PlatformIcon className="size-3" />
                                                    </span>
                                                </span>
                                                <span className="grid min-w-0 flex-1 gap-0.5 wrap-anywhere">
                                                    <span>{label}</span>
                                                    {name && (
                                                        <span className="text-xs font-normal text-muted-foreground">
                                                            {isFacebook
                                                                ? name
                                                                : '@' + name}
                                                        </span>
                                                    )}
                                                </span>
                                                <Checkbox
                                                    checked={checked}
                                                    onCheckedChange={(next) =>
                                                        setData(
                                                            'platforms',
                                                            next
                                                                ? [
                                                                      ...data.platforms,
                                                                      key,
                                                                  ]
                                                                : data.platforms.filter(
                                                                      (item) =>
                                                                          item !==
                                                                          key,
                                                                  ),
                                                        )
                                                    }
                                                    disabled={processing}
                                                />
                                            </Label>
                                        );
                                    })}
                                </div>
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
                                            onClick={() => changeFormat(format)}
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
                            <ClientDraftFileDrop
                                key={data.format}
                                id="content-files"
                                label={
                                    keepMedia
                                        ? 'Replace media (optional)'
                                        : 'Upload content'
                                }
                                accept={settings.accept}
                                multiple={settings.multiple}
                                replaceInTile={data.format === 'reels'}
                                maxFiles={settings.multiple ? 10 : 1}
                                required={!keepMedia}
                                disabled={processing}
                                files={data.media}
                                previews={activeAssets}
                                savedFiles={savedMedia}
                                help={
                                    settings.help +
                                    ' Total upload limit is 48 MB.'
                                }
                                error={sizeError || errors.media || filesError}
                                onFilesChange={(files) => {
                                    setData('media', files);
                                    setSizeError('');
                                }}
                            />
                            {data.format === 'reels' && (
                                <div className="grid min-w-0 gap-2">
                                    <ClientDraftFileDrop
                                        id="content-cover"
                                        label="Cover image (optional)"
                                        accept={formats.feed.accept}
                                        replaceInTile
                                        disabled={processing}
                                        files={data.cover ? [data.cover] : []}
                                        previews={
                                            activeCover ? [activeCover] : []
                                        }
                                        savedFiles={
                                            savedCover ? [savedCover] : []
                                        }
                                        onRemoveSaved={() =>
                                            setData('remove_cover', true)
                                        }
                                        help="One JPEG, PNG, or WebP image, up to 8 MB."
                                        error={errors.cover}
                                        onFilesChange={(files) => {
                                            setData('cover', files[0] ?? null);
                                            setSizeError('');
                                        }}
                                    />
                                    {data.remove_cover &&
                                        draft?.coverUrl &&
                                        !data.cover && (
                                            <Button
                                                type="button"
                                                variant="link"
                                                size="sm"
                                                className="w-fit px-0"
                                                disabled={processing}
                                                onClick={() =>
                                                    setData(
                                                        'remove_cover',
                                                        false,
                                                    )
                                                }
                                            >
                                                Restore saved cover
                                            </Button>
                                        )}
                                </div>
                            )}
                        </div>
                        <div
                            role="region"
                            aria-label="Content preview pane"
                            tabIndex={0}
                            className="min-w-0 rounded-lg p-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset md:min-h-0 md:[scrollbar-gutter:stable] md:overflow-y-auto md:overscroll-contain"
                        >
                            <ClientContentPreview
                                key={data.format}
                                name={client.name}
                                format={data.format}
                                files={
                                    data.media.length > 0
                                        ? activeAssets
                                        : savedMedia
                                }
                                cover={
                                    activeCover?.url ?? savedCover?.url ?? null
                                }
                                text={
                                    data.format === 'story'
                                        ? data.link_label
                                        : data.caption
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter className="flex-row flex-wrap justify-end border-t pt-3">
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
                <Dialog open={confirmClose} onOpenChange={setConfirmClose}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Save your changes?</DialogTitle>
                            <DialogDescription>
                                {slot && !draft
                                    ? 'You can save this as an unscheduled draft in Content.'
                                    : 'You can continue editing from the Content tab.'}
                                {hasInactiveChanges &&
                                    ` Only media for ${settings.label} will be saved.`}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                            >
                                Discard changes
                            </Button>
                            <Button
                                type="button"
                                onClick={() => {
                                    setConfirmClose(false);
                                    saveDraft(true);
                                }}
                            >
                                Save as draft
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </DialogContent>
        </Dialog>
    );
}
