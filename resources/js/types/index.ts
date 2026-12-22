export type UserRole =
    | 'super_admin'
    | 'hr_admin'
    | 'team_lead'
    | 'collaborator'
    | 'reception';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    is_active: boolean;
}

export interface NotificationItem {
    id: string;
    title: string;
    message: string;
    category: string;
    action_url: string | null;
    read_at: string | null;
    created_at: string | null;
}

export type AppointmentStatus =
    | 'scheduled'
    | 'in_reception'
    | 'in_room'
    | 'completed'
    | 'cancelled';

export interface AppointmentItem {
    id: number;
    title: string;
    client_name: string;
    client_email: string | null;
    client_phone: string | null;
    room_id: number | null;
    team_id: number | null;
    lawyer_id: number | null;
    starts_at: string;
    ends_at: string;
    starts_label: string;
    ends_label: string;
    status: AppointmentStatus;
    status_label: string;
    notes: string | null;
    cancellation_reason: string | null;
    room: { id: number; name: string } | null;
    team: { id: number; name: string; color: string } | null;
    lawyer: { id: number; name: string } | null;
    cancelled_by: { id: number; name: string } | null;
    qr_token?: string | null;
    has_survey?: boolean;
    client_profile?: {
        tier: string;
        tier_label: string;
        preferences: string | null;
    } | null;
    can_edit: boolean;
}

export interface KioskAdItem {
    id: number;
    title: string;
    body: string | null;
    image_url: string | null;
    display_order?: number;
    is_active?: boolean;
}

export interface ChatChannelItem {
    id: number;
    name: string;
    type: 'general' | 'team' | 'direct';
    type_label: string;
    team_color: string | null;
    other_user_id?: number | null;
}

export interface ChatMessageItem {
    id: number;
    channel_id: number;
    body: string;
    is_mine: boolean;
    sender: { id: number; name: string };
    created_at: string | null;
}

export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

export type CallStatus = 'pending' | 'attending' | 'resolved';

export interface IncomingCallItem {
    id: number;
    caller_name: string;
    caller_phone: string | null;
    company: string | null;
    subject: string;
    notes: string | null;
    status: CallStatus;
    status_label: string;
    assigned_via_roulette: boolean;
    team: { id: number; name: string; color: string } | null;
    assignee: { id: number; name: string } | null;
    client_profile?: {
        tier: string;
        tier_label: string;
        preferences: string | null;
    } | null;
    created_at: string | null;
    can_update_status: boolean;
}

export interface ReceptionNoteItem {
    id: number;
    title: string;
    content: string;
    is_pinned: boolean;
    creator: { id: number; name: string } | null;
    created_at: string | null;
}

export interface LawyerAvailabilityItem {
    id: number;
    name: string;
    team: { id: number; name: string; color: string } | null;
    available: boolean;
    active_load: number;
}

export interface SharedPageProps {
    auth: {
        user: AuthUser | null;
    };
    notifications?: {
        unread_count: number;
        recent: NotificationItem[];
    };
    flash: {
        success?: string | null;
        error?: string | null;
    };
    [key: string]: unknown;
}

export type CatalogKey = 'areas' | 'positions' | 'rooms' | 'vehicles' | 'holidays';

export interface AreaItem {
    id: number;
    name: string;
    description: string | null;
    is_active: boolean;
}

export interface PositionItem {
    id: number;
    name: string;
    area_id: number | null;
    area?: { id: number; name: string } | null;
    is_active: boolean;
}

export interface RoomItem {
    id: number;
    name: string;
    location: string | null;
    capacity: number;
    is_active: boolean;
}

export interface VehicleItem {
    id: number;
    name: string;
    plate: string;
    brand: string | null;
    model: string | null;
    year: number | null;
    is_active: boolean;
}

export interface HolidayItem {
    id: number;
    name: string;
    date: string;
    is_mandatory: boolean;
}

export interface TeamMemberSummary {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    team_id: number | null;
}

export interface TeamItem {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    lead_id: number | null;
    area_id: number | null;
    color: string;
    is_active: boolean;
    lead?: { id: number; name: string; email: string } | null;
    area?: { id: number; name: string } | null;
    members: TeamMemberSummary[];
}

export interface DirectoryUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    team_id: number | null;
    area_id: number | null;
    position_id: number | null;
    manager_id: number | null;
    team: { id: number; name: string; color: string } | null;
    area: { id: number; name: string } | null;
    position: { id: number; name: string } | null;
    manager: { id: number; name: string } | null;
}

export interface OrgTreeNode extends DirectoryUser {
    children: OrgTreeNode[];
}

export interface MotivationalQuoteItem {
    id: number;
    quote: string;
    author: string | null;
    scheduled_date?: string | null;
    is_active?: boolean;
    creator?: { id: number; name: string } | null;
}
