import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { useOnlinePresence } from '@/hooks/useOnlinePresence';
import AppLayout from '@/Layouts/AppLayout';
import { cn } from '@/lib/utils';
import { ChatChannelItem, ChatMessageItem, SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Hash, MessageSquare, Send, UserPlus } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';

interface UserOption {
    id: number;
    name: string;
}

interface Props {
    channels: ChatChannelItem[];
    activeChannel: ChatChannelItem | null;
    messages: ChatMessageItem[];
    users: UserOption[];
}

export default function ChatIndex({ channels, activeChannel, messages, users }: Props) {
    const [dmRecipientId, setDmRecipientId] = useState('');
    const bottomRef = useRef<HTMLDivElement | null>(null);
    const { auth, errors } = usePage<SharedPageProps>().props;
    const pageErrors = (errors ?? {}) as Record<string, string>;
    const currentUserId = auth?.user?.id;

    const onlineUsers = useOnlinePresence(true);
    const onlineOthers = useMemo(
        () => onlineUsers.filter((u) => u.id !== currentUserId),
        [onlineUsers, currentUserId]
    );
    const onlineIds = useMemo(() => new Set(onlineUsers.map((u) => u.id)), [onlineUsers]);

    const { data, setData, reset, processing } = useForm({
        body: '',
    });

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length, activeChannel?.id]);

    useEffect(() => {
        if (!activeChannel || !window.Echo) return;

        const channelName = `chat.${activeChannel.id}`;
        const echoChannel = window.Echo.private(channelName);

        echoChannel.listen('.message.sent', () => {
            router.reload({ only: ['messages', 'channels'] });
        });

        return () => {
            window.Echo.leave(channelName);
        };
    }, [activeChannel?.id]);

    const selectChannel = (channelId: number) => {
        router.get('/chat', { channel: channelId }, { preserveState: false });
    };

    const handleSendMessage = (e: FormEvent) => {
        e.preventDefault();
        if (!activeChannel || !data.body.trim()) return;

        router.post(
            `/chat/${activeChannel.id}/mensajes`,
            { body: data.body },
            {
                preserveScroll: true,
                onSuccess: () => reset('body'),
            }
        );
    };

    const handleStartDirect = (e: FormEvent) => {
        e.preventDefault();
        if (!dmRecipientId) return;

        router.post(
            '/chat/directo',
            { recipient_id: Number(dmRecipientId) },
            {
                onSuccess: () => setDmRecipientId(''),
            }
        );
    };

    const groupChannels = channels.filter((c) => c.type !== 'direct');
    const directChannels = channels.filter((c) => c.type === 'direct');

    return (
        <AppLayout title="Chat Interno">
            <Head title="Chat Interno" />

            <Card className="overflow-hidden grid grid-cols-1 lg:grid-cols-4 min-h-[560px]">
                {/* Left Sidebar */}
                <aside className="border-b lg:border-b-0 lg:border-r border-border bg-slate-50/70 p-4 space-y-5">
                    <div>
                        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">
                            Canales
                        </h2>
                        <div className="space-y-1">
                            {groupChannels.map((channel) => {
                                const isActive = activeChannel?.id === channel.id;
                                return (
                                    <button
                                        key={channel.id}
                                        type="button"
                                        onClick={() => selectChannel(channel.id)}
                                        className={cn(
                                            'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors cursor-pointer',
                                            isActive
                                                ? 'bg-navy-900 text-white shadow-xs'
                                                : 'text-foreground hover:bg-secondary'
                                        )}
                                    >
                                        <span
                                            className="h-2.5 w-2.5 rounded-full shrink-0"
                                            style={{
                                                backgroundColor: isActive
                                                    ? '#dcb45a'
                                                    : (channel.team_color ?? '#64748b'),
                                            }}
                                        />
                                        <span className="truncate">{channel.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">
                            En línea ({onlineOthers.length})
                        </h2>
                        {onlineOthers.length === 0 ? (
                            <p className="text-xs text-muted-foreground px-1">Sin otros usuarios en línea.</p>
                        ) : (
                            <div className="space-y-1">
                                {onlineOthers.map((u) => (
                                    <button
                                        key={u.id}
                                        type="button"
                                        onClick={() => router.post('/chat/directo', { recipient_id: u.id })}
                                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-foreground hover:bg-secondary transition-colors cursor-pointer"
                                        title="Enviar mensaje directo"
                                    >
                                        <span className="flex items-center gap-2 min-w-0">
                                            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                                            <span className="truncate">{u.name}</span>
                                        </span>
                                        <Badge variant="info" className="text-[10px] px-1.5 py-0">
                                            DM
                                        </Badge>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">
                            Mensajes Directos
                        </h2>
                        <div className="space-y-1 mb-3">
                            {directChannels.length === 0 ? (
                                <p className="text-xs text-muted-foreground px-1">Sin conversaciones directas.</p>
                            ) : (
                                directChannels.map((channel) => {
                                    const isActive = activeChannel?.id === channel.id;
                                    const isOnline =
                                        channel.other_user_id != null && onlineIds.has(channel.other_user_id);
                                    return (
                                        <button
                                            key={channel.id}
                                            type="button"
                                            onClick={() => selectChannel(channel.id)}
                                            className={cn(
                                                'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors cursor-pointer',
                                                isActive
                                                    ? 'bg-navy-900 text-white shadow-xs'
                                                    : 'text-foreground hover:bg-secondary'
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'h-2 w-2 rounded-full shrink-0',
                                                    isOnline
                                                        ? 'bg-emerald-400'
                                                        : isActive
                                                          ? 'bg-slate-400'
                                                          : 'bg-slate-300'
                                                )}
                                            />
                                            <span className="truncate">{channel.name}</span>
                                        </button>
                                    );
                                })
                            )}
                        </div>

                        <form onSubmit={handleStartDirect} className="flex gap-1.5">
                            <select
                                value={dmRecipientId}
                                onChange={(e) => setDmRecipientId(e.target.value)}
                                className="flex-1 min-w-0 truncate rounded-lg border border-input bg-card px-2 py-1.5 text-xs text-foreground"
                            >
                                <option value="">Nuevo DM...</option>
                                {users.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name}
                                    </option>
                                ))}
                            </select>
                            <Button type="submit" size="sm" className="h-8 px-2.5">
                                <UserPlus className="h-3.5 w-3.5" />
                            </Button>
                        </form>
                    </div>
                </aside>

                {/* Chat Thread */}
                <section className="lg:col-span-3 flex flex-col h-[560px]">
                    {activeChannel ? (
                        <>
                            <header className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-card">
                                <div>
                                    <h3 className="font-bold text-foreground flex items-center gap-2">
                                        {activeChannel.other_user_id ? (
                                            onlineIds.has(activeChannel.other_user_id) && (
                                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                            )
                                        ) : (
                                            <Hash className="h-4 w-4 text-gold-600" />
                                        )}
                                        <span>{activeChannel.name}</span>
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        {activeChannel.type_label}
                                        {activeChannel.other_user_id &&
                                            (onlineIds.has(activeChannel.other_user_id)
                                                ? ' · En línea'
                                                : ' · Desconectado')}
                                    </p>
                                </div>
                            </header>

                            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50">
                                {messages.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center space-y-2">
                                        <MessageSquare className="h-8 w-8 text-muted-foreground/50" />
                                        <p className="text-sm text-muted-foreground">
                                            Aún no hay mensajes en este canal. ¡Inicia la conversación!
                                        </p>
                                    </div>
                                ) : (
                                    messages.map((msg) => (
                                        <div
                                            key={msg.id}
                                            className={cn('flex flex-col', msg.is_mine ? 'items-end' : 'items-start')}
                                        >
                                            <div
                                                className={cn(
                                                    'max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-xs',
                                                    msg.is_mine
                                                        ? 'bg-navy-900 text-white'
                                                        : 'bg-card border border-border text-foreground'
                                                )}
                                            >
                                                {!msg.is_mine && (
                                                    <p className="text-[11px] font-bold text-navy-800 mb-0.5">
                                                        {msg.sender.name}
                                                    </p>
                                                )}
                                                <p className="whitespace-pre-wrap">{msg.body}</p>
                                                {msg.created_at && (
                                                    <p
                                                        className={cn(
                                                            'text-[10px] mt-1 text-right',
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
                                onSubmit={handleSendMessage}
                                className="p-4 border-t border-border bg-card flex gap-2"
                            >
                                <Input
                                    type="text"
                                    value={data.body}
                                    onChange={(e) => setData('body', e.target.value)}
                                    placeholder={`Escribir en ${activeChannel.name}...`}
                                    className="flex-1"
                                />
                                <Button type="submit" disabled={processing || !data.body.trim()}>
                                    <Send className="h-4 w-4" />
                                    <span>Enviar</span>
                                </Button>
                            </form>
                            {pageErrors.body && (
                                <p className="px-4 pb-2 text-xs text-destructive">{pageErrors.body}</p>
                            )}
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
                            Selecciona un canal para comenzar.
                        </div>
                    )}
                </section>
            </Card>
        </AppLayout>
    );
}
