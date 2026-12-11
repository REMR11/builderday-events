# Supabase — solo referencias (D10)

Supabase guarda datos **del visitante**, nunca contenido de NASA. Las fotos se siguen pidiendo a
NASA cada vez que se muestran.

| Función | Dónde | Qué se guarda |
|---|---|---|
| Favoritos (sesión anónima) | ☆ en cada foto, `/favorites` | `source`, `nasa_id`, `rover`, `sol`, URL original en nasa.gov |
| Compartir tu sol | botón en `/my-sol`, enlace `/s/xxxxxxxx` | fecha y zona horaria |
| Presencia en vivo | pie de página: "N explorando ahora" | nada (Realtime Presence) |

Sin variables de entorno todo esto se oculta y el sitio funciona igual.

## Puesta en marcha

1. Crear un proyecto en Supabase (plan gratis; se pausa tras 7 días sin actividad).
2. Ejecutar `supabase/migrations/20261211000000_favoritos_y_soles.sql` (tablas + RLS).
3. Authentication → Sign In / Providers → activar **Anonymous sign-ins**.
4. Variables (en `.env.local` y en Vercel, Production y Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

Ambas son públicas por diseño; la seguridad la dan las políticas RLS. **No** usar la
`service_role`/secret key en este proyecto.
