import { createBrowserRouter, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AppShell } from '@/app/shell/app-shell'
import { DashboardPage } from '@/app/pages/dashboard-page'
import { NotFoundPage } from '@/app/pages/not-found-page'
import { RouterErrorPage } from '@/components/feedback/router-error-page'
import { RequireAuth, RequireFeature } from '@/shared/auth/route-guards'
import { SignInPage } from '@/features/demo-access/pages/sign-in-page'

const AcademicDirectoryPage = lazy(() =>
  import('@/features/academic/pages/academic-pages').then((module) => ({
    default: module.AcademicDirectoryPage,
  })),
)
const AcademicRecordPage = lazy(() =>
  import('@/features/academic/pages/academic-pages').then((module) => ({
    default: module.AcademicRecordPage,
  })),
)
const AttendancePage = lazy(() =>
  import('@/features/attendance/pages/attendance-page').then((module) => ({
    default: module.AttendancePage,
  })),
)
const SyllabusPage = lazy(() =>
  import('@/features/syllabus/pages/syllabus-page').then((module) => ({
    default: module.SyllabusPage,
  })),
)
const NotificationsPage = lazy(() =>
  import('@/app/pages/phase-two-pages').then((module) => ({
    default: module.NotificationsPage,
  })),
)
const ProfilePage = lazy(() =>
  import('@/app/pages/phase-two-pages').then((module) => ({ default: module.ProfilePage })),
)
const SettingsPage = lazy(() =>
  import('@/app/pages/phase-two-pages').then((module) => ({ default: module.SettingsPage })),
)
const ExamsPage = lazy(() =>
  import('@/features/exams/pages/exams-page').then((module) => ({ default: module.ExamsPage })),
)
const TeacherActivityPage = lazy(() =>
  import('@/features/teacher-activity/pages/teacher-activity-page').then((module) => ({
    default: module.TeacherActivityPage,
  })),
)
const FeesPage = lazy(() =>
  import('@/features/fees/pages/fees-page').then((module) => ({ default: module.FeesPage })),
)
const ParentPortalPage = lazy(() =>
  import('@/features/parent-portal/pages/parent-portal-page').then((module) => ({
    default: module.ParentPortalPage,
  })),
)
const PlatformPage = lazy(() =>
  import('@/features/platform/pages/platform-page').then((module) => ({
    default: module.PlatformPage,
  })),
)
const ReportsPage = lazy(() =>
  import('@/features/reports/pages/reports-page').then((module) => ({
    default: module.ReportsPage,
  })),
)

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
    errorElement: <RouterErrorPage />,
  },
  { path: '/login', element: <SignInPage />, errorElement: <RouterErrorPage /> },
  {
    path: '/app',
    element: <RequireAuth />,
    errorElement: <RouterErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            index: true,
            element: (
              <RequireFeature code="overview">
                <DashboardPage />
              </RequireFeature>
            ),
          },
          {
            path: 'notifications',
            element: (
              <Suspense fallback={<p className="phase-page">Loading notifications…</p>}>
                <RequireFeature code="notifications">
                  <NotificationsPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'profile',
            element: (
              <Suspense fallback={<p className="phase-page">Loading profile…</p>}>
                <RequireFeature code="settings">
                  <ProfilePage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'settings',
            element: (
              <Suspense fallback={<p className="phase-page">Loading settings…</p>}>
                <RequireFeature code="settings">
                  <SettingsPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'academics',
            element: (
              <Suspense fallback={<p className="phase-page">Loading academic records…</p>}>
                <RequireFeature code="academics">
                  <AcademicDirectoryPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'academics/:kind/:recordId',
            element: (
              <Suspense fallback={<p className="phase-page">Loading academic profile…</p>}>
                <RequireFeature code="academics">
                  <AcademicRecordPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'attendance',
            element: (
              <Suspense fallback={<p className="phase-page">Loading attendance…</p>}>
                <RequireFeature code="attendance">
                  <AttendancePage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'syllabus',
            element: (
              <Suspense fallback={<p className="phase-page">Loading syllabus…</p>}>
                <RequireFeature code="syllabus">
                  <SyllabusPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'exams',
            element: (
              <Suspense fallback={<p className="phase-page">Loading exams…</p>}>
                <RequireFeature code="exams">
                  <ExamsPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'activity',
            element: (
              <Suspense fallback={<p className="phase-page">Loading activity…</p>}>
                <RequireFeature code="activity">
                  <TeacherActivityPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'fees',
            element: (
              <Suspense fallback={<p className="phase-page">Loading fee records…</p>}>
                <RequireFeature code="fees">
                  <FeesPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'parent',
            element: (
              <Suspense fallback={<p className="phase-page">Loading parent portal…</p>}>
                <RequireFeature code="parent">
                  <ParentPortalPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'platform',
            element: (
              <Suspense fallback={<p className="phase-page">Loading platform administration…</p>}>
                <RequireFeature code="platform">
                  <PlatformPage />
                </RequireFeature>
              </Suspense>
            ),
          },
          {
            path: 'reports',
            element: (
              <Suspense fallback={<p className="phase-page">Loading reports…</p>}>
                <RequireFeature code="reports">
                  <ReportsPage />
                </RequireFeature>
              </Suspense>
            ),
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
