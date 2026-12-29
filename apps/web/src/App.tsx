import { Route, Routes } from 'react-router-dom';
// import { Analytics } from '@vercel/analytics/react';
import { Layout } from '@/components/Layout';
import { ProtectedRoute, PublicOnlyRoute, RoleRoute } from '@/components/guards';
import { Landing } from '@/pages/Landing';
import { NotFound } from '@/pages/NotFound';
import { Login } from '@/pages/Login';
import { Signup } from '@/pages/Signup';
import { ForgotPassword } from '@/pages/ForgotPassword';
import { ResetPassword } from '@/pages/ResetPassword';
import { Dashboard } from '@/pages/Dashboard';
import { Postings } from '@/pages/Postings';
import { PostingDetail } from '@/pages/PostingDetail';
import { Applications } from '@/pages/Applications';
import { Placements } from '@/pages/Placements';
import { PlacementDetail } from '@/pages/PlacementDetail';
import { ManagePostings } from '@/pages/ManagePostings';
import { PostingEditor } from '@/pages/PostingEditor';
import { People } from '@/pages/People';
import { Users } from '@/pages/Users';
import { RecycleBin } from '@/pages/RecycleBin';
import { Tenants } from '@/pages/Tenants';
import { ProfilePage } from '@/pages/Profile';
import { SettingsPage } from '@/pages/Settings';
import { Notifications } from '@/pages/Notifications';
import { WorkspaceAnalytics } from '@/pages/WorkspaceAnalytics';
import {
  ActivityLogs,
  AdminConsole as AdminManagement,
  Analytics as AdminAnalytics,
  Broadcasts,
  SystemAlerts,
} from '@/pages/AdminConsole';

import type { UserRole } from '@sims/shared';
const WORKFLOW_ROLES: UserRole[] = ['student', 'faculty_supervisor', 'coordinator', 'site_supervisor', 'company_admin'];

export function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Landing />} />
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected area */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/postings" element={<Postings />} />
          <Route path="/postings/:id" element={<PostingDetail />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<Notifications />} />

          {/* Tenant-scoped analytics for university and company workspaces */}
          <Route element={<RoleRoute allow={['coordinator', 'company_admin']} />}>
            <Route path="/analytics" element={<WorkspaceAnalytics />} />
          </Route>

          {/* Workflow-specific routes */}
          <Route element={<RoleRoute allow={WORKFLOW_ROLES} />}>
            <Route path="/applications" element={<Applications />} />
            <Route path="/placements" element={<Placements />} />
            <Route path="/placements/:id" element={<PlacementDetail />} />
          </Route>

          {/* Company / supervisor routes */}
          <Route element={<RoleRoute allow={['company_admin', 'site_supervisor']} />}>
            <Route path="/manage/postings" element={<ManagePostings />} />
            <Route path="/manage/postings/new" element={<PostingEditor />} />
            <Route path="/manage/postings/:id/edit" element={<PostingEditor />} />
          </Route>

          {/* Coordinator / faculty routes */}
          <Route element={<RoleRoute allow={['coordinator', 'faculty_supervisor', 'company_admin']} />}>
            <Route path="/people" element={<People />} />
          </Route>

          {/* Platform admin routes */}
          <Route element={<RoleRoute allow={['platform_admin']} />}>
            <Route path="/users" element={<Users />} />
            <Route path="/recycle-bin" element={<RecycleBin />} />
            <Route path="/tenants" element={<Tenants />} />
            <Route path="/admin/broadcasts" element={<Broadcasts />} />
            <Route path="/admin/activity-logs" element={<ActivityLogs />} />
            <Route path="/admin/system-alerts" element={<SystemAlerts />} />
            <Route path="/admin/management" element={<AdminManagement />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
          </Route>

          {/* Catch-all for protected area */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
