import { Grip, Image, Plus, RefreshCw, UploadCloud, X } from 'lucide-react';
import { useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { ContentAsset } from '@/types/client-content';

export type DraftFilePreview = ContentAsset & { file: File };

const extensionsByMimeType: Record<string, string[]> = {
    'image/jpeg': ['jpg', 'jpeg'],
    'image/png': ['png'],
    'image/webp': ['webp'],
    'video/mp4': ['mp4'],
};

export function ClientDraftFileDrop({
    id,
    label,
    accept,
    multiple = false,
    replaceInTile = false,
    required = false,
    disabled = false,
    files,
    previews,
    savedFiles = [],
    onRemoveSaved,
    onFilesChange,
    help,
    error,
    maxFiles = multiple ? 10 : 1,
}: {
    id: string;
    label: string;
    accept: string;
    multiple?: boolean;
    replaceInTile?: boolean;
    required?: boolean;
    disabled?: boolean;
    files: readonly File[];
    previews: readonly DraftFilePreview[];
    savedFiles?: readonly ContentAsset[];
    onRemoveSaved?: () => void;
    onFilesChange: (files: File[]) => void;
    help: string;
    error?: string;
    maxFiles?: number;
}) {
    const [dragging, setDragging] = useState(false);
    const [selectionError, setSelectionError] = useState<string>();
    const [fileKeys, setFileKeys] = useState(
        () => new WeakMap(files.map((file, index) => [file, index])),
    );
    const [reordering, setReordering] = useState<{
        from: number;
        over: number | null;
    } | null>(null);
    const [orderMessage, setOrderMessage] = useState('');
    const input = useRef<HTMLInputElement>(null);
    const fileList = useRef<HTMLUListElement>(null);
    const message = selectionError ?? error;
    const showingSavedFiles = files.length === 0 && savedFiles.length > 0;
    const displayedFiles = showingSavedFiles ? savedFiles : files;
    const canReorder = multiple && files.length > 1;
    const canPick = !disabled && (!multiple || files.length < maxFiles);
    const inlineReplacement = !multiple && (replaceInTile || showingSavedFiles);
    const PickerIcon = showingSavedFiles ? RefreshCw : Plus;
    const previewByFile = new Map(
        previews.map((preview) => [preview.file, preview]),
    );

    function selectFiles(selection: FileList | null) {
        const selected = Array.from(selection ?? []);
        if (selected.length === 0) return;

        const next = multiple ? [...files, ...selected] : selected;
        const limit = multiple ? maxFiles : 1;
        if (next.length > limit) {
            setSelectionError(
                `Choose up to ${limit} ${limit === 1 ? 'file' : 'files'}.`,
            );
            return;
        }

        const acceptedTypes = accept.split(',').map((type) => type.trim());
        for (const file of selected) {
            const extension =
                file.name.match(/\.([^.]+)$/)?.[1].toLowerCase() ?? '';
            const matchingType = acceptedTypes.find((type) =>
                extensionsByMimeType[type]?.includes(extension),
            );
            if (
                !matchingType ||
                (file.type &&
                    file.type !== 'application/octet-stream' &&
                    file.type !== matchingType)
            ) {
                setSelectionError('Choose a file in a supported format.');
                return;
            }

            const maxMegabytes = matchingType === 'video/mp4' ? 48 : 8;
            if (file.size > maxMegabytes * 1024 * 1024) {
                setSelectionError(
                    `Each selected file must be ${maxMegabytes} MB or smaller.`,
                );
                return;
            }
        }

        setSelectionError(undefined);
        setOrderMessage('');
        setFileKeys(new WeakMap(next.map((file, index) => [file, index])));
        onFilesChange(next);
    }

    function targetIndex(x: number, y: number): number | null {
        const tile = document
            .elementFromPoint(x, y)
            ?.closest<HTMLElement>('[data-file-index]');

        return tile && fileList.current?.contains(tile)
            ? Number(tile.dataset.fileIndex)
            : null;
    }

    function moveFile(from: number, to: number) {
        if (disabled || from === to || to < 0 || to >= files.length) return;

        const next = [...files];
        const [file] = next.splice(from, 1);
        next.splice(to, 0, file);
        onFilesChange(next);
        setOrderMessage(
            `${file.name} moved to position ${to + 1} of ${files.length}.`,
        );
    }

    return (
        <div className="grid min-w-0 gap-2">
            <Input
                ref={input}
                className="peer sr-only"
                id={id}
                type="file"
                accept={accept}
                multiple={multiple}
                required={required && displayedFiles.length === 0}
                disabled={disabled}
                tabIndex={displayedFiles.length === 0 ? undefined : -1}
                aria-label={label}
                aria-invalid={message ? true : undefined}
                aria-describedby={
                    message ? `${id}-help ${id}-error` : `${id}-help`
                }
                onChange={(event) => {
                    selectFiles(event.currentTarget.files);
                    event.currentTarget.value = '';
                }}
            />
            <div
                className={cn(
                    'grid min-h-36 min-w-0 rounded-lg border border-dashed border-input bg-muted/20 transition-colors peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50',
                    disabled && 'opacity-60',
                    displayedFiles.length === 0 &&
                        canPick &&
                        'hover:border-ring hover:bg-hover-surface',
                    dragging && canPick && 'border-ring bg-hover-surface',
                    message && 'border-destructive',
                )}
                onDragOver={(event) => {
                    if (!event.dataTransfer.types.includes('Files')) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = canPick ? 'copy' : 'none';
                    if (canPick) setDragging(true);
                }}
                onDragLeave={(event) => {
                    if (
                        !(event.relatedTarget instanceof Node) ||
                        !event.currentTarget.contains(event.relatedTarget)
                    ) {
                        setDragging(false);
                    }
                }}
                onDrop={(event) => {
                    if (!event.dataTransfer.types.includes('Files')) return;
                    event.preventDefault();
                    setDragging(false);
                    if (!disabled) selectFiles(event.dataTransfer.files);
                }}
            >
                {displayedFiles.length === 0 ? (
                    <Label
                        htmlFor={id}
                        className={cn(
                            'flex min-w-0 flex-col items-center justify-center gap-2 px-4 py-5 text-center',
                            disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                        )}
                    >
                        <UploadCloud
                            aria-hidden="true"
                            className="pointer-events-none size-6 shrink-0 text-muted-foreground"
                        />
                        <span className="pointer-events-none font-semibold">
                            {label}
                        </span>
                        <span className="pointer-events-none text-xs text-muted-foreground">
                            {dragging
                                ? 'Drop files here'
                                : 'Drag and drop files or click to browse'}
                        </span>
                    </Label>
                ) : (
                    <ul
                        ref={fileList}
                        aria-label="Selected files"
                        className={cn(
                            'grid min-w-0 content-start gap-3 p-3',
                            multiple
                                ? 'grid-cols-[repeat(auto-fill,minmax(max(4.75rem,calc((100%-3rem)/5)),1fr))]'
                                : 'grid-cols-[repeat(2,minmax(0,5.5rem))]',
                        )}
                    >
                        {displayedFiles.map((file, index) => {
                            const saved = 'url' in file;
                            const preview = saved
                                ? file
                                : previewByFile.get(file);
                            const remove = saved
                                ? onRemoveSaved
                                : () =>
                                      onFilesChange(
                                          files.filter(
                                              (_, position) =>
                                                  position !== index,
                                          ),
                                      );

                            return (
                                <li
                                    key={
                                        saved
                                            ? file.url
                                            : (fileKeys.get(file) ?? index)
                                    }
                                    data-file-index={index}
                                    className="min-w-0"
                                >
                                    <div
                                        className={cn(
                                            'relative grid aspect-square place-items-center overflow-hidden rounded-lg border bg-muted',
                                            reordering?.from === index &&
                                                'opacity-50',
                                            reordering?.over === index &&
                                                reordering.from !== index &&
                                                'ring-2 ring-primary',
                                        )}
                                    >
                                        {preview?.video ? (
                                            <video
                                                src={preview.url}
                                                preload="metadata"
                                                muted
                                                playsInline
                                                aria-hidden="true"
                                                className="absolute inset-0 size-full object-cover"
                                            />
                                        ) : preview ? (
                                            <img
                                                src={preview.url}
                                                alt=""
                                                draggable={false}
                                                className="absolute inset-0 size-full object-cover"
                                            />
                                        ) : (
                                            <Image
                                                aria-hidden="true"
                                                className="size-7 text-muted-foreground"
                                            />
                                        )}
                                        {canReorder && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                aria-label={`Reorder ${file.name}`}
                                                aria-describedby={`${id}-order-help`}
                                                className="absolute bottom-1.5 left-1.5 size-7 cursor-grab touch-none rounded-full active:cursor-grabbing"
                                                disabled={disabled}
                                                onPointerDown={(event) => {
                                                    if (
                                                        !event.isPrimary ||
                                                        event.button !== 0
                                                    )
                                                        return;
                                                    event.currentTarget.setPointerCapture(
                                                        event.pointerId,
                                                    );
                                                    setReordering({
                                                        from: index,
                                                        over: index,
                                                    });
                                                }}
                                                onPointerMove={(event) => {
                                                    if (
                                                        !event.currentTarget.hasPointerCapture(
                                                            event.pointerId,
                                                        )
                                                    )
                                                        return;
                                                    const over = targetIndex(
                                                        event.clientX,
                                                        event.clientY,
                                                    );
                                                    setReordering((current) =>
                                                        current &&
                                                        current.over !== over
                                                            ? {
                                                                  ...current,
                                                                  over,
                                                              }
                                                            : current,
                                                    );
                                                }}
                                                onPointerUp={(event) => {
                                                    if (
                                                        !event.currentTarget.hasPointerCapture(
                                                            event.pointerId,
                                                        )
                                                    )
                                                        return;
                                                    const over = targetIndex(
                                                        event.clientX,
                                                        event.clientY,
                                                    );
                                                    if (over !== null)
                                                        moveFile(index, over);
                                                    setReordering(null);
                                                }}
                                                onLostPointerCapture={() =>
                                                    setReordering(null)
                                                }
                                                onKeyDown={(event) => {
                                                    if (
                                                        event.key !==
                                                            'ArrowLeft' &&
                                                        event.key !==
                                                            'ArrowRight'
                                                    )
                                                        return;
                                                    event.preventDefault();
                                                    moveFile(
                                                        index,
                                                        index +
                                                            (event.key ===
                                                            'ArrowLeft'
                                                                ? -1
                                                                : 1),
                                                    );
                                                }}
                                            >
                                                <Grip
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </Button>
                                        )}
                                        {inlineReplacement && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                aria-label={`Replace ${file.name}`}
                                                className="absolute bottom-1.5 left-1.5 size-7 rounded-full"
                                                disabled={!canPick}
                                                onClick={() =>
                                                    input.current?.click()
                                                }
                                            >
                                                <RefreshCw
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </Button>
                                        )}
                                        {remove && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                aria-label={`Remove ${file.name}`}
                                                className="absolute top-2 right-2 size-8 rounded-full"
                                                disabled={disabled}
                                                onClick={() => {
                                                    setSelectionError(
                                                        undefined,
                                                    );
                                                    remove();
                                                }}
                                            >
                                                <X
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                            </Button>
                                        )}
                                    </div>
                                    <p
                                        className="mt-1 truncate text-xs text-muted-foreground"
                                        title={file.name}
                                    >
                                        {file.name}
                                    </p>
                                </li>
                            );
                        })}
                        {!inlineReplacement && (
                            <li>
                                <Button
                                    type="button"
                                    variant="outline"
                                    aria-label={
                                        showingSavedFiles
                                            ? 'Replace saved files'
                                            : multiple
                                              ? 'Add files'
                                              : `Replace ${files[0].name}`
                                    }
                                    className="aspect-square h-auto w-full rounded-lg border-dashed bg-transparent p-0 text-muted-foreground"
                                    disabled={!canPick}
                                    onClick={() => input.current?.click()}
                                >
                                    <PickerIcon
                                        aria-hidden="true"
                                        className="size-6"
                                    />
                                </Button>
                            </li>
                        )}
                    </ul>
                )}
            </div>
            <p id={`${id}-help`} className="text-xs text-muted-foreground">
                {help}
                {showingSavedFiles &&
                    multiple &&
                    ' Choosing new files replaces all saved files.'}
            </p>
            {canReorder && (
                <p
                    id={`${id}-order-help`}
                    className="text-xs text-muted-foreground"
                >
                    Drag the handle to reorder, or use the left and right arrow
                    keys when the handle is focused.
                </p>
            )}
            {canReorder && (
                <span aria-live="polite" className="sr-only">
                    {orderMessage}
                </span>
            )}
            <InputError id={`${id}-error`} message={message} role="alert" />
        </div>
    );
}
