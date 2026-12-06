import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity, AlertCircle, AlertTriangle, Bell, CheckCircle2, Clock3,
  Megaphone, RefreshCw, Search, ShieldAlert, Users, BarChart3, Building2,
  BriefcaseBusiness, GraduationCap, UserRound, ClipboardList, Database, Settings2, ArrowUpRight,
} from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Input, Spinner } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { Link } from 'react-router-dom';

type AdminBroadcast = {
  id: string;
  title: string;
  body: string;
  audience_role: string | null;
  link: string | null;
  recipients_count: number;
  created_by: string;
  created_at: string;
};

type SystemAlert = {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  source: string;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
};

type AuditLog = {
  id: number;
  actor_id: string | null;
  entity: string;
  entity_id: string | null;
  action: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

const ROLE_OPTIONS = [
  { value: '', label: 'All active users' },
  { value: 'student', label: 'Students' },
  { value: 'faculty_supervisor', label: 'Faculty supervisors' },
  { value: 'coordinator', label: 'Coordinators' },
  { value: 'site_supervisor', label: 'Site supervisors¶»§q«^