import { createServerClient } from '@supabase/ssr'
import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // Confirmación de correo y recuperación de contraseña llegan como
  // token_hash + type, no como code (que es el del OAuth).
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null

  if (code || (tokenHash && type)) {
    const cookieStore = await cookies()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {
              // Route Handler — cookies can be set here
            }
          },
        },
      }
    )

    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ type: type!, token_hash: tokenHash! })

    if (error) {
      const motivo = code ? 'oauth_failed' : 'enlace_invalido'
      return NextResponse.redirect(`${origin}/login?auth_error=${motivo}`)
    }

    // La app todavía no tiene pantalla de "nueva contraseña": tras verificar
    // el enlace de recuperación la sesión ya está abierta, así que se lleva al
    // usuario a sus ajustes, donde puede cambiarla.
    if (type === 'recovery') {
      return NextResponse.redirect(`${origin}/settings`)
    }
    return NextResponse.redirect(`${origin}/home`)
  }

  return NextResponse.redirect(`${origin}/`)
}
