import { Avatar, AvatarFallback } from '@/Components/ui/avatar';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import AppLayout from '@/Layouts/AppLayout';
import { SharedPageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { CalendarClock, Save } from 'lucide-react';
import { FormEvent } from 'react';

interface Props {
    profile: {
        name: string;
        email: string;
        role_label: string;
        vacation_days_balance: number;
    };
}

function getInitials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('');
}

export default function ProfileEdit({ profile }: Props) {
    const pageErrors = (usePage<SharedPageProps>().props.errors ?? {}) as Record<string, string>;

    const form = useForm({
        name: profile.name,
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.put('/perfil', form.data, {
            preserveScroll: true,
            onSuccess: () => form.reset('current_password', 'password', 'password_confirmation'),
        });
    };

    return (
        <AppLayout title="Mi Perfil">
            <Head title="Mi Perfil" />

            <div className="max-w-xl space-y-6">
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <Avatar className="h-14 w-14">
                            <AvatarFallback className="bg-navy-900 text-gold-300 text-base font-bold">
                                {getInitials(profile.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-xl font-bold text-foreground truncate">{profile.name}</h2>
                                <Badge variant="gold">{profile.role_label}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{profile.email}</p>
                            <p className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1 pt-0.5 tabular-nums">
                                <CalendarClock className="h-3.5 w-3.5" />
                                Saldo de vacaciones: {profile.vacation_days_balance} día(s)
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Actualizar Perfil y Contraseña</CardTitle>
                        <CardDescription>
                            Deja los campos de contraseña en blanco si no deseas cambiarla.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="prof-name">Nombre</Label>
                                <Input
                                    id="prof-name"
                                    type="text"
                                    required
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                />
                                {pageErrors.name && <p className="text-xs text-destructive">{pageErrors.name}</p>}
                            </div>

                            <div className="border-t border-border pt-4 space-y-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="prof-curr-pass">Contraseña actual</Label>
                                    <Input
                                        id="prof-curr-pass"
                                        type="password"
                                        value={form.data.current_password}
                                        onChange={(e) => form.setData('current_password', e.target.value)}
                                    />
                                    {pageErrors.current_password && (
                                        <p className="text-xs text-destructive">{pageErrors.current_password}</p>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="prof-new-pass">Nueva contraseña</Label>
                                        <Input
                                            id="prof-new-pass"
                                            type="password"
                                            value={form.data.password}
                                            onChange={(e) => form.setData('password', e.target.value)}
                                        />
                                        {pageErrors.password && (
                                            <p className="text-xs text-destructive">{pageErrors.password}</p>
                                        )}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="prof-conf-pass">Confirmar contraseña</Label>
                                        <Input
                                            id="prof-conf-pass"
                                            type="password"
                                            value={form.data.password_confirmation}
                                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-2">
                                <Button type="submit">
                                    <Save className="h-4 w-4" />
                                    <span>Guardar cambios</span>
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
