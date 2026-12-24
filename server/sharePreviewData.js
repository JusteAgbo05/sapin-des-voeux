import { createClient } from '@supabase/supabase-js'

let supabaseClient

function getPublicSupabaseClient() {
  const projectUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY

  if (!projectUrl || !publishableKey) {
    throw new Error('Les variables Supabase serveur sont absentes. Configurez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans Vercel.')
  }

  if (!supabaseClient) {
    supabaseClient = createClient(projectUrl, publishableKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    })
  }

  return supabaseClient
}

/**
 * Charge uniquement les sapins publics. La requête utilise la clé publishable
 * et reste soumise aux politiques RLS : aucune clé privilégiée n'est nécessaire.
 */
export async function getPublicTreeShareData(slug) {
  const normalizedSlug = String(slug || '').trim().toLowerCase()
  if (!/^sapin-[a-z0-9-]{6,20}$/.test(normalizedSlug)) return null

  const supabase = getPublicSupabaseClient()
  const { data: tree, error: treeError } = await supabase
    .from('trees')
    .select('id, name, slug, settings, is_public, accepts_wishes, max_wishes')
    .eq('slug', normalizedSlug)
    .eq('is_public', true)
    .maybeSingle()

  if (treeError) throw treeError
  if (!tree) return null

  const { count, error: wishesError } = await supabase
    .from('wishes')
    .select('id', { count: 'exact', head: true })
    .eq('tree_id', tree.id)

  if (wishesError) throw wishesError

  return {
    tree,
    wishCount: Number.isFinite(count) ? count : 0,
  }
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}
