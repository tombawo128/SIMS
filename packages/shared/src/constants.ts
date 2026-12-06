import type {
  AccountStatus,
  ApplicationStatus,
  CheckInType,
  EvaluationType,
  PlacementStatus,
  PostingStatus,
  PostingType,
  UserRole,
  WeeklyLogStatus,
} from './types';

export const DEMO_PASSWORD = 'Password123!';

// Hard cap on general (platform) administrator accounts. The manage-admins Edge
// Function enforces the same limit server-side; the UI hides the create option
// once the cap is reached and restores it when an administrator is deleted.
export const MAX_PLATFORM_ADMINS = 2;

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  faculty_supervisor: 'Faculty Supervisor',
  coordinator: 'Internship Coordinator',
  site_supervisor: 'Site Supervisor',
  company_admin: 'Company Admin',
  platform_admin: 'Platform Admin',
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  pending: 'Pending approval',
  active: 'Active',
  suspended: 'Suspended',
  blocked: 'Blocked',
};

export const POSTING_TYPE_LABELS: Record<PostingType, string> = {
  internship: 'Internship',
  graduate_job: 'Graduate Job',
  part_time: 'Part-time',
};

export const POSTING_STATUS_LABELS: Record<PostingStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  closed: 'Closed',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under Review',
  shortlisted: 'Shortlisted',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'With¶»§q«^