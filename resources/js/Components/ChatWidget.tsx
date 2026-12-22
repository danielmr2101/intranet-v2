import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { useOnlinePresence } from '@/hooks/useOnlinePresence';
import { cn } from '@/lib/utils';
import { ChatChannelItem, ChatMessageItem } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ExternalLink, MessageSquare, Send, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';

interface UserOption {
    id: number;
    name: string;
    role_label?: string;
}

interface ChatWidgetProps {
    currentUserId: number;
}

function getXsrfToken(): string {
    const match = document.cookie.split('; ').find((row) => row.startsWith('XSRF-TOKEN='));
    return match ? decodeURIComponent(match.split('=')[1] ?? '') : '';
}

export default function ChatWidget({ currentUserId }: ChatWidgetProps) {
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<'chats' | 'online'>('chats');
    const [channels, setChannels] = useState<ChatChannelItem[]>([]);
    const [users, setUsers] = useState<UserOption[]>([]);
    const [activeChannel, setActiveChannel] = useState<ChatChannelItem | null>(null);
    const [messages, setMessages] = useState<ChatMessageItem[]>([]);
    const [viewMode, setViewMode] = useState<'list' | 'thread'>('list');
    const [search, setSearch] = useState('');
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const onlineUsers = useOnlinePresence(true);
    const onlineOthers = useMemo(
        () => onlineUsers.filter((u) => u.id !== currentUserId),
        [onlineUsers, currentUserId]
    );
    const onlineIds = useMemo(() => new Set(onlineUsers.map((u) => u.id)), [onlineUsers]);

    const loadWidgetState = async (channelId?: number) => {
        setLoading(true);
        try {
            const url = channelId ? `/chat/widget?channel=${channelId}` : '/chat/widget';
            const res = await fetch(url, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) return;
            const data = await res.json();
            setChannels(data.channels ?? []);
            setUsers(data.users ?? []);
            setActiveChannel(data.activeChannel ?? null);
            setMessages(data.messages ?? []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open) {
            void loadWidgetState(activeChannel?.id);
        }
    }, [open]);

    useEffect(() => {
        if (!open || viewMode !== 'thread' || !activeChannel || !window.Echo) {
            return;
        }

        const channelName = `chat.${activeChannel.id}`;
        const echoChannel = window.Echo.private(channelName);

        echoChannel.listen(
            '.message.sent',
            (payload: {
                id: number;
                channel_id: number;
                body: string;
                sender: { id: number; name: string };
                created_at: string | null;
            }) => {
                setMessages((prev) => {
                    if (prev.some((m) => m.id === payload.id)) {
                        return prev;
                    }

                    return [
                        ...prev,
                        {
                            id: payload.id,
                            channel_id: payload.channel_id,
                            body: payload.body,
                            is_mine: payload.sender.id === currentUserId,
                            sender: payload.sender,
                            created_at: payload.created_at,
                        },
                    ];
                });
            }
        );

        return () => {
            window.Echo?.leave(channelName);
        };
    }, [open, viewMode, activeChannel?.id, currentUserId]);

    useEffect(() => {
        if (open && viewMode === 'thread') {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [open, viewMode, messages.length]);

    const openChannel = async (channel: ChatChannelItem) => {
        setActiveChannel(channel);
        setViewMode('thread');
        await loadWidgetState(channel.id);
    };

    const startDirectWithUser = async (recipientId: number) => {
        setLoading(true);
        try {
            const res = await fetch('/chat/directo', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                body: JSON.stringify({ recipient_id: recipientId }),
            });
            if (!res.ok) return;
            const data = await res.json();
            setChannels(data.channels ?? []);
            setUsers(data.users ?? []);
            setActiveChannel(data.activeChannel ?? null);
            setMessages(data.messages ?? []);
            setViewMode('thread');
        } finally {
            setLoading(false);
        }
    };

    const handleSend = async (e: FormEvent) => {
        e.preventDefault();
        if (!activeChannel || !draft.trim() || sending) return;

        setSending(true);
        try {
            const res = await fetch(`/chat/${activeChannel.id}/mensajes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                body: JSON.stringify({ body: draft }),
            });

            if (!res.ok) return;
            const data = await res.json();
            setDraft('');
            if (data.message) {
                setMessages((prev) =>
                    prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]
                );
            }
        } finally {
            setSending(false);
        }
    };

    const filteredUsers = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return users;
        return users.filter((u) => u.name.toLowerCase().includes(term));
    }, [users, search]);

    return (
        <div className="fixed bottom-5 right-5 z-40">
            {open && (
                <div className="mb-3 w-88 sm:w-96 max-w-[calc(100vw-2rem)] h-[490px] bg-card rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden">
                    {/* Header */}
                    <div className="px-4 py-3 bg-navy-900 text-white flex items-center justify-between gap-2">
                        {viewMode === 'thread' && activeChannel ? (
                            <div className="flex items-center gap-2 min-w-0">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    className="p-1.5 rounded-md bg-navy-800 hover:bg-navy-700 text-xs cursor-pointer"
                                    aria-label="Volver a conversaciones"
                                >
                                    <ArrowLeft className="h-3.5 w-3.5" />
                                </button>
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold truncate flex items-center gap-1.5">
                                        {activeChannel.other_user_id &&
                                            onlineIds.has(activeChannel.other_user_id) && (
                                                <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                                            )}
                                        <span className="truncate">{activeChannel.name}</span>
                                    </p>
                                    <p className="text-[11px] text-slate-300 truncate">
                                        {activeChannel.type_label}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                                <span className="text-sm font-semibold">Mensajería</span>
                                <span className="text-[11px] text-gold-300">
                                    · {onlineOthers.length} en línea
                                </span>
                            </div>
                        )}

                        <div className="flex items-center gap-2 shrink-0">
                            <Link
                                href="/chat"
                                className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                            >
                                <span>Abrir</span>
                                <ExternalLink className="h-3 w-3" />
                            </Link>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-navy-800 cursor-pointer"
                                aria-label="Cerrar chat"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {viewMode === 'list' ? (
                        <>
                            <div className="grid grid-cols-2 border-b border-border bg-secondary/40 text-xs font-semibold">
                                <button
                                    type="button"
                                    onClick={() => setTab('chats')}
                                    className={cn(
                                        'py-2.5 cursor-pointer transition-colors',
                                        tab === 'chats'
                                            ? 'text-navy-900 border-b-2 border-navy-900 bg-card'
                                            : 'text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    Canales y DMs
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTab('online')}
                                    className={cn(
                                        'py-2.5 cursor-pointer transition-colors',
                                        tab === 'online'
                                            ? 'text-navy-900 border-b-2 border-navy-900 bg-card'
                                            : 'text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    En línea ({onlineOthers.length})
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-3 space-y-3">
                                {tab === 'online' ? (
                                    onlineOthers.length === 0 ? (
                                        <p className="text-xs text-muted-foreground text-center py-10">
                                            No hay otros usuarios conectados en este momento.
                                        </p>
                                    ) : (
                                        <div className="space-y-1">
                                            {onlineOthers.map((u) => (
                                                <button
                                                    key={u.id}
                                                    type="button"
                                                    onClick={() => void startDirectWithUser(u.id)}
                                                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-secondary text-left transition-colors cursor-pointer"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-medium text-foreground truncate">
                                                                {u.name}
                                                            </p>
                                                            {u.role_label && (
                                                                <p className="text-[11px] text-muted-foreground truncate">
                                                                    {u.role_label}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <span className="text-[11px] font-semibold text-navy-800 shrink-0">
                                                        Mensaje
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )
                                ) : (
                                    <>
                                        <Input
                                            type="search"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Buscar persona para mensaje directo..."
                                            className="h-8 text-xs"
                                        />

                                        {search.trim() !== '' ? (
                                            <div className="space-y-1">
                                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
                                                    Iniciar mensaje individual
                                                </p>
                                                {filteredUsers.length === 0 ? (
                                                    <p className="text-xs text-muted-foreground px-1 py-2">
                                                        Sin coincidencias.
                                                    </p>
                                                ) : (
                                                    filteredUsers.map((u) => (
                                                        <button
                                                            key={u.id}
                                                            type="button"
                                                            onClick={() => void startDirectWithUser(u.id)}
                                                            className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-secondary text-left cursor-pointer"
                                                        >
                                                            <span className="flex items-center gap-2 text-sm text-foreground truncate">
                                                                <span
                                                                    className={cn(
                                                                        'h-2 w-2 rounded-full shrink-0',
                                                                        onlineIds.has(u.id)
                                                                            ? 'bg-emerald-500'
                                                                            : 'bg-slate-300'
                                                                    )}
                                                                />
                                                                <span className="truncate">{u.name}</span>
                                                            </span>
                                                            <span className="text-[11px] font-semibold text-navy-800 shrink-0">
                                                                Escribir
                                                            </span>
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        ) : (
                                            <div className="space-y-1">
                                                {loading && channels.length === 0 ? (
                                                    <p className="text-xs text-muted-foreground text-center py-8">
                                                        Cargando conversaciones...
                                                    </p>
                                                ) : (
                                                    channels.map((channel) => (
                                                        <button
                                                            key={channel.id}
                                                            type="button"
                                                            onClick={() => void openChannel(channel)}
                                                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-secondary text-left transition-colors cursor-pointer"
                                                        >
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                {channel.type === 'direct' ? (
                                                                    <span
                                                                        className={cn(
                                                                            'h-2.5 w-2.5 rounded-full shrink-0',
                                                                            channel.other_user_id &&
                                                                                onlineIds.has(channel.other_user_id)
                                                                                ? 'bg-emerald-500'
                                                                                : 'bg-slate-300'
                                                                        )}
                                                                    />
                                                                ) : (
                                                                    <span
                                                                        className="h-2.5 w-2.5 rounded-full shrink-0"
                                                                        style={{
                                                                            backgroundColor:
                                                                                channel.team_color ?? '#0f2744',
                                                                        }}
                                                                    />
                                                                )}
                                                                <span className="text-sm font-medium text-foreground truncate">
                                                                    {channel.name}
                                                                </span>
                                                            </div>
                                                            <span className="text-[11px] text-muted-foreground shrink-0">
                                                                {channel.type_label}
                                                            </span>
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-50/60">
                                {messages.length === 0 ? (
                                    <p className="text-xs text-muted-foreground text-center py-12">
                                        Sin mensajes aún. ¡Envía el primero!
                                    </p>
                                ) : (
                                    messages.map((msg) => (
                                        <div
                                            key={msg.id}
                                            className={cn('flex flex-col', msg.is_mine ? 'items-end' : 'items-start')}
                                        >
                                            <div
                                                className={cn(
                                                    'max-w-[82%] rounded-2xl px-3 py-2 text-xs shadow-xs',
                                                    msg.is_mine
                                                        ? 'bg-navy-900 text-white'
                                                        : 'bg-card border border-border text-foreground'
                                                )}
                                            >
                                                {!msg.is_mine && (
                                                    <p className="text-[10px] font-bold text-navy-800 mb-0.5">
                                                        {msg.sender.name}
                                                    </p>
                                                )}
                                                <p className="whitespace-pre-wrap">{msg.body}</p>
                                                {msg.created_at && (
                                                    <p
                                                        className={cn(
                                                            'text-[10px] mt-0.5 text-right',
                                                            msg.is_mine ? 'text-slate-300' : 'text-muted-foreground'
                                                        )}
                                                    >
                                                        {msg.created_at}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                                <div ref={bottomRef} />
                            </div>

                            <form
                                onSubmit={handleSend}
                                className="p-2.5 border-t border-border bg-card flex gap-2"
                            >
                                <Input
                                    type="text"
                                    value={draft}
                                    onChange={(e) => setDraft(e.target.value)}
                                    placeholder="Escribe un mensaje..."
                                    className="h-8 flex-1 text-xs"
                                />
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={sending || !draft.trim()}
                                    className="h-8 px-3"
                                >
                                    <Send className="h-3.5 w-3.5" />
                                </Button>
                            </form>
                        </>
                    )}
                </div>
            )}

            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-navy-900 text-white text-sm font-semibold shadow-lg hover:bg-navy-800 border border-gold-500/30 transition-colors cursor-pointer"
            >
                <MessageSquare className="h-4 w-4 text-gold-400" />
                <span>Chat</span>
                {onlineOthers.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-navy-800 text-gold-300 text-[11px] font-semibold tabular-nums">
                        {onlineOthers.length} en línea
                    </span>
                )}
            </button>
        </div>
    );
}
