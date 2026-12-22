import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff, Lock, Mail, Scale, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <>
            <Head title="Iniciar sesión" />

            <div className="min-h-screen bg-background grid lg:grid-cols-2">
                {/* Panel izquierdo institucional (Desktop) */}
                <div className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-12 relative overflow-hidden">
                    <div
                        aria-hidden="true"
                        className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-navy-800/60 blur-2xl"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute -left-16 bottom-12 h-72 w-72 rounded-full bg-gold-500/10 blur-2xl"
                    />

                    <div className="relative z-10 flex items-center gap-3">
                        <span className="h-10 w-10 rounded-xl bg-gold-500 text-navy-950 flex items-center justify-center shadow-sm">
                            <Scale className="h-5 w-5" />
                        </span>
                        <div>
                            <p className="text-lg font-bold tracking-tight leading-none">Intranet v2</p>
                            <p className="text-xs uppercase tracking-widest text-gold-400 mt-1">
                                Plataforma Corporativa
                            </p>
                        </div>
                    </div>

                    <div className="relative z-10 max-w-md space-y-6">
                        <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-navy-800/80 px-3 py-1 text-xs font-medium text-gold-300">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Acceso interno autorizado
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight leading-tight text-white">
                            Gestión integral para equipos legales y operaciones.
                        </h1>
                        <p className="text-sm text-slate-300 leading-relaxed">
                            Centraliza agenda de salas, recepción, comunicación interna, solicitudes de RRHH,
                            flotilla vehicular y repositorio documental en un solo entorno seguro.
                        </p>
                    </div>

                    <div className="relative z-10 border-t border-navy-800 pt-6 flex items-center justify-between text-xs text-slate-400">
                        <span>Uso exclusivo de personal autorizado</span>
                        <span className="text-gold-400/80 font-medium">Intranet Corporativa</span>
                    </div>
                </div>

                {/* Panel derecho: Formulario de acceso */}
                <div className="flex flex-col justify-center items-center p-6 sm:p-10">
                    <div className="w-full max-w-md space-y-6">
                        {/* Encabezado móvil */}
                        <div className="flex flex-col items-center text-center lg:hidden space-y-2">
                            <span className="h-11 w-11 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center shadow-xs">
                                <Scale className="h-5 w-5" />
                            </span>
                            <h1 className="text-xl font-bold tracking-tight text-foreground">Intranet v2</h1>
                            <p className="text-xs text-muted-foreground">Plataforma Corporativa</p>
                        </div>

                        <Card className="border-border shadow-sm">
                            <CardHeader className="space-y-1 pb-4">
                                <CardTitle className="text-xl font-bold text-foreground">
                                    Iniciar sesión
                                </CardTitle>
                                <CardDescription>
                                    Ingresa con tus credenciales institucionales para continuar.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="email">Correo electrónico</Label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                id="email"
                                                type="email"
                                                name="email"
                                                autoComplete="email"
                                                required
                                                autoFocus
                                                value={data.email}
                                                onChange={(e) => setData('email', e.target.value)}
                                                placeholder="nombre@intranet.local"
                                                className="pl-9"
                                            />
                                        </div>
                                        {errors.email && (
                                            <p className="text-xs text-destructive">{errors.email}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="password">Contraseña</Label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                name="password"
                                                autoComplete="current-password"
                                                required
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                placeholder="••••••••"
                                                className="pl-9 pr-9"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="h-4 w-4" />
                                                ) : (
                                                    <Eye className="h-4 w-4" />
                                                )}
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="text-xs text-destructive">{errors.password}</p>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                        <label className="inline-flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={data.remember}
                                                onChange={(e) => setData('remember', e.target.checked)}
                                                className="h-4 w-4 rounded border-input text-navy-900 focus:ring-ring"
                                            />
                                            Recordar sesión
                                        </label>
                                    </div>

                                    <Button type="submit" disabled={processing} className="w-full h-10 mt-2">
                                        {processing ? 'Ingresando...' : 'Iniciar sesión'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}
