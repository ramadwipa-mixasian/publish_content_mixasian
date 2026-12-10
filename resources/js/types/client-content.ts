import type { PageData } from '@/components/workspace-page';

export const weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];

const images = 'image/jpeg,image/png,image/webp';

export const formats = {
    feed: {
        label: 'Feed',
        accept: images,
        help: 'Up to 10 images, 8 MB each.',
        multiple: true,
    },
    reels: {
        label: 'Reels',
        accept: 'video/mp4',
        help: 'One portrait MP4 video.',
        multiple: false,
    },
    story: {
        label: 'Story',
        accept: images + ',video/mp4',
        help: 'One portrait image or MP4 video.',
        multiple: false,
    },
};

export type ContentFormat = keyof typeof formats;
export type ClientTab = 'publish' | 'content' | 'detail' | 'meta';
export type ClientPlatform = 'facebook' | 'instagram';
export type ClientSummary = { id: number; name: string; is_active: boolean };
export type MetaSummary = {
    facebook_page_name: string;
    instagram_username: string;
    needs_reconnect: boolean;
};
export type MetaAccountDetails = MetaSummary & {
    facebook_page_id: string;
    instagram_account_id: string;
    checked_at: string;
    facebook_profile_picture_url: string | null;
    instagram_profile_picture_url: string | null;
};
export type MetaProfilePictures = Pick<
    MetaAccountDetails,
    'facebook_profile_picture_url' | 'instagram_profile_picture_url'
>;
export type MetaManagement = {
    configured: boolean;
    choices: Pick<
        MetaAccountDetails,
        | 'facebook_page_id'
        | 'facebook_page_name'
        | 'instagram_account_id'
        | 'instagram_username'
    >[];
    connection: MetaAccountDetails | null;
};
export type ScheduleDay = { enabled: boolean; times: string[] };
export type ContentAsset = { name: string; url: string; video: boolean };
export type ClientDraft = {
    id: number;
    title: string;
    format: ContentFormat;
    status: string;
    platforms: ClientPlatform[];
    caption: string | null;
    link_label: string | null;
    author: string | null;
    proposedAt: string | null;
    media: ContentAsset[];
    coverUrl: string | null;
};
export type DraftChoice = Pick<ClientDraft, 'id' | 'title' | 'format'>;

export type Slot = {
    time: string;
    slot: string;
    available: boolean;
    content: ClientDraft | null;
};
export type ClientAgenda = {
    start: string;
    previous: string;
    next: string;
    label: string;
    days: {
        date: string;
        day: string;
        dayNumber: string;
        month: string;
        slots: Slot[];
    }[];
};
export type ClientWorkspace = {
    client: ClientSummary;
    canManage: boolean;
    tab: ClientTab;
    connection: MetaSummary | null;
    publishAccountPictures?: MetaProfilePictures | null;
    metaManagement: MetaManagement | null;
    weeklySchedule: ScheduleDay[] | null;
    selectedDraft: DraftChoice | null;
    unscheduledDrafts: DraftChoice[];
    agenda: ClientAgenda | null;
    contents: PageData<ClientDraft> | null;
};

export const platforms = [
    { key: 'facebook', label: 'Facebook' },
    { key: 'instagram', label: 'Instagram' },
] as const;
