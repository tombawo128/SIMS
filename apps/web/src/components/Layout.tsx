import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  FileText,
  GraduationCap,
  Settings,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  Users,
  Archive,
  UsersRound,
  X,
  ChevronRight,
  Database,
  LifeBuoy,
  LockKeyhole,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { APP_NAME, NAV_BY_ROLE, ROLE_LABELS, type NavIcon } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { Avatar, useToast } from '@/components/ui';
import { cn } from '@/lib/utils';


// Simple icon map
const iconMap: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  briefcase: Briefcase,
  'file-text': FileText,
  placements: ClipboardList,
  users: Users,
  team: UsersRound,
  building: Building2,
  user: UserRound,
  school: GraduationCap,
  settings: Settings,
};

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { profile, signout } = useAuth();
  if (!profile) return null;
  const tenant = profile.university?.name ?? profile.company?.name ?? 'Platform administration';
  return (
    <div className="sidebar">
      <div className="sidebar__tenant">
        <p className="sidebar__tenant-name">{tenant}</p>
        <p className="sidebar__tenant-role">{ROLE_LABELS[profile.role]}</p>
      </div>
      <nav className="sidebar__nav">
        {NAV_BY_ROLE[profile.role].map((item) => {
    ¶»§q«^