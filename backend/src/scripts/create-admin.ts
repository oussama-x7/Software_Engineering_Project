/** Usage: npm run create-admin -- admin@hirina.dz 'StrongPassw0rd' "First" "Last" */
import { db } from '../infrastructure/supabase'

async function main() {
  const [email, password, firstName = 'Admin', lastName = 'Hirina'] = process.argv.slice(2)
  if (!email || !password) {
    console.error("Usage: npm run create-admin -- <email> <password> [firstName] [lastName]")
    process.exit(1)
  }
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { first_name: firstName, last_name: lastName } })
  if (error || !data.user) { console.error('Could not create user:', error?.message); process.exit(1) }
  const id = data.user.id
  const p = await db.from('profiles').upsert({ id, first_name: firstName, last_name: lastName, preferred_language: 'fr' }, { onConflict: 'id' })
  if (p.error) { console.error('profiles:', p.error.message); process.exit(1) }
  const a = await db.from('platform_admins').insert({ user_id: id, created_by: id })
  if (a.error) { console.error('platform_admins:', a.error.message); process.exit(1) }
  console.log(`Platform admin created: ${email} (${id})`)
}
main()
