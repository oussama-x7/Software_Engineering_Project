import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { LanguageProvider } from '../context/LanguageContext'
import { AdminLayout } from '../layouts/AdminLayout'
import { CandidateLayout } from '../layouts/CandidateLayout'
import { CompanyLayout } from '../layouts/CompanyLayout'
import { PublicLayout } from '../layouts/PublicLayout'
import { Admin } from '../pages/admin/AdminDashboardPage'
import { AuthSuite } from '../pages/auth/AuthPage'
import { Candidate } from '../pages/candidate/CandidateDashboardPage'
import { Company } from '../pages/company/CompanyDashboardPage'
import { CompanyJobs } from '../pages/company/CompanyJobsPage'
import { Pipeline } from '../pages/company/PipelinePage'
import { PortalProof } from '../pages/company/PortalPreviewPage'
import { ImportWizard } from '../pages/company/PortalSetupPage'
import { Portal as CompanyPage } from '../pages/public/CompanyPage'
import { Home as HomePage } from '../pages/public/HomePage'
import { JobDetail } from '../pages/public/JobDetailPage'
import { Search as JobsPage } from '../pages/public/JobsPage'
import { ProtectedRoute } from './ProtectedRoute'
import { PrototypeNavigation } from '../components/shared/PrototypeNavigation'
import type { ScreenKey } from '../types'

const screenPaths: Record<ScreenKey, string> = {
  home: '/',
  search: '/jobs',
  job: '/jobs/1',
  portal: '/company/atlas-tech',
  candidate: '/candidate',
  company: '/company-admin',
  pipeline: '/company-admin/pipeline',
  admin: '/admin',
  import: '/company-admin/portal/setup',
  proof: '/company-admin/portal/preview',
  auth: '/login',
}

function useScreenNavigation() {
  const navigate = useNavigate()
  return (screen: ScreenKey) => {
    navigate(screenPaths[screen])
    window.scrollTo(0, 0)
  }
}

function HomeRoute() { return <HomePage go={useScreenNavigation()} /> }
function JobsRoute() { return <JobsPage go={useScreenNavigation()} /> }
function JobRoute() {
  const go = useScreenNavigation()
  return <JobDetail go={go} />
}
function CompanyPageRoute() { return <CompanyPage go={useScreenNavigation()} /> }
function CandidateRoute() { return <Candidate go={useScreenNavigation()} /> }
function CompanyRoute() { return <Company go={useScreenNavigation()} /> }
function PipelineRoute() { return <Pipeline go={useScreenNavigation()} /> }
function AdminRoute() { return <Admin go={useScreenNavigation()} /> }
function PortalSetupRoute() { return <ImportWizard go={useScreenNavigation()} /> }
function AuthRoute({ mode }: { mode: 'login' | 'signup' }) { return <AuthSuite initialMode={mode} initialRole={mode === 'signup' ? 'candidate' : 'choice'} /> }
function PreviewRoute() { return <PortalProof /> }

function RouteTree() {
  return (
    <>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomeRoute />} />
          <Route path="jobs" element={<JobsRoute />} />
          <Route path="jobs/:id" element={<JobRoute />} />
          <Route path="company/:slug" element={<CompanyPageRoute />} />
          <Route path="login" element={<AuthRoute mode="login" />} />
          <Route path="register" element={<AuthRoute mode="signup" />} />
          <Route path="reset-password" element={<AuthSuite initialMode="login" initialRole="choice" />} />
        </Route>
        <Route element={<ProtectedRoute role="candidate" />}>
          <Route path="candidate" element={<CandidateLayout />}>
            <Route index element={<CandidateRoute />} />
            <Route path="*" element={<CandidateRoute />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute role="company" />}>
          <Route path="company-admin" element={<CompanyLayout />}>
            <Route index element={<CompanyRoute />} />
            <Route path="jobs" element={<CompanyJobs />} />
          </Route>
          <Route path="company-admin/pipeline" element={<PipelineRoute />} />
          <Route path="company-admin/portal/setup" element={<PortalSetupRoute />} />
          <Route path="company-admin/portal/preview" element={<PreviewRoute />} />
          <Route path="company-admin/*" element={<Navigate to="/company-admin" replace />} />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminRoute />} />
            <Route path="*" element={<AdminRoute />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <PrototypeNavigation />
    </>
  )
}

export default function AppRoutes() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <RouteTree />
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  )
}
