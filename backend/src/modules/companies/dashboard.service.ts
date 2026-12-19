import { db } from '../../infrastructure/supabase'
import { byIds, countOf, rows } from '../../common/db'
import { can, type CompanyRole } from '../../common/policies/permissions'

const head = (table: string) => db.from(table).select('id', { count: 'exact', head: true })

export async function dashboard(companyId: string, role: CompanyRole, days = 30) {
  const now = Date.now()
  const iso = (ms: number) => new Date(ms).toISOString()
  const weekAgo = iso(now - 7 * 86400_000), twoWeeksAgo = iso(now - 14 * 86400_000), monthAgo = iso(now - 30 * 86400_000)

  const [activeJobs, newJobs30, appsWeek, appsPrevWeek, interviewsWeek] = await Promise.all([
    head('jobs').eq('company_id', companyId).eq('status', 'published').is('deleted_at', null),
    head('jobs').eq('company_id', companyId).is('deleted_at', null).gte('created_at', monthAgo),
    head('applications').eq('company_id', companyId).gte('submitted_at', weekAgo),
    head('applications').eq('company_id', companyId).gte('submitted_at', twoWeeksAgo).lt('submitted_at', weekAgo),
    head('interviews').eq('company_id', companyId).in('status', ['proposed', 'confirmed']).gte('scheduled_at', iso(now)).lte('scheduled_at', iso(now + 7 * 86400_000)),
  ])
  const week = countOf(appsWeek), prev = countOf(appsPrevWeek)
  const stats = {
    activeJobs: countOf(activeJobs), newJobsLast30Days: countOf(newJobs30),
    newApplicationsThisWeek: week, applicationsWeekChangePct: prev ? Math.round(((week - prev) / prev) * 100) : null,
    interviewsThisWeek: countOf(interviewsWeek),
  }
  if (!can(role, 'analytics:read')) return { stats }

  // Funnel: each application enters a status at most once, so history rows per target status = applications that reached it.
  const since = iso(now - days * 86400_000)
  const steps = ['applied', 'under_review', 'shortlisted', 'interview', 'accepted']
  const counts = await Promise.all(steps.map(async (s) => countOf(await head('application_status_history').eq('company_id', companyId).eq('to_status_code', s).gte('created_at', since))))
  const events = rows(await db.from('application_status_history').select('application_id, to_status_code, created_at').eq('company_id', companyId).order('created_at', { ascending: false }).limit(10))
  const apps = await byIds('applications', events.map((e) => e.application_id), 'id, candidate_id, job_id')
  const [profiles, jobs] = await Promise.all([
    byIds('profiles', [...apps.values()].map((a) => a.candidate_id), 'id, first_name, last_name'),
    byIds('jobs', [...apps.values()].map((a) => a.job_id), 'id, title'),
  ])
  return {
    stats,
    funnel: { days, steps: steps.map((s, i) => ({ status: s, count: counts[i] })) },
    activity: events.map((e) => {
      const a = apps.get(e.application_id), p = profiles.get(a?.candidate_id)
      return { type: e.to_status_code === 'applied' ? 'application_received' : 'status_changed', toStatus: e.to_status_code, applicationId: e.application_id, candidateName: [p?.first_name, p?.last_name].filter(Boolean).join(' ') || null, jobTitle: jobs.get(a?.job_id)?.title ?? null, at: e.created_at }
    }),
  }
}
