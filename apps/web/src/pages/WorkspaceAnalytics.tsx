import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, CheckCircle2, Download, GraduationCap, Users } from 'lucide-react';
import type { Application, Placement } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { usePlacements } from '@/hooks/usePlacements';
import { useApplications } from '@/hooks/useApplications';
import { useCompanyStats, useUniversityStats } from '@/hooks/useDashboardStats';
import { supabase } from '@/lib/supabase';
import { Alert, Button, EmptyState, Spinner, StatCard } from '@/components/ui';

type WeeklyReport = { id: string; placement_id: string; week_number: number; status: string; submitted_at: string | null };
type DailyReport = { id: string; placement_id: string; report_date: string; week_number: number; status: string };
type EvaluationRow = { id: string; placement_id: string; type: string; overall_score: number | null };

function MetricBar({ label, value, max, suffix = '' }: { label: string; value: number; max: number; suffix?: string }) {
  const width = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className="analytics-v2__bar-row">
      <div className="analytics-v2__bar-label"><span>{label}</span><strong>{value}{suffix}</strong></div>
      <div className="analytics-v2__bar-track" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max || 0}>
        <span className="analytics-v2__bar-fill" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function csvCell(value: unknown) {
  const text = value == null ? '' : String(value);
  // Prevent spreadsheet formula execution when CSV fields contain untrusted values.
  const safeText = /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `\"${safeText.replace(/\"/g, '\"\"')}\"`;
}

function downloadCsv(filename: string, rows: unknown[][]) {
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function WorkspaceAnalytics() {
  const { profile } = useAuth();
  const isUniversity = profile?.role === 'coordinator';
  const isCompany = profile?.role === 'company_admin';
  const analyticsEnabled = isUniversity || isCompany;
  const placementsQuery = usePlacements(analyticsEnabled);
  const applicationsQuery = useApplications(analyticsEnabled);
  const universityStats = useUniversityStats(isUniversity);
  const companyStats = useCompanyStats(isCompany);
  const weeklyQuery = useQuery({
    queryKey: ['analytics-weekly-reports'],
    enabled: isUniversity || isCompany,
    queryFn: async () => {
      const pageSize = 1000;
      const rows: WeeklyReport[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase.from('weekly_logs')
          .select('id,placement_id,week_number,status,submitted_at')
          .order('id', { ascending: true }).range(from, from + pageSize - 1);
        if (error) throw error;
        rows.push(...((data ?? []) as WeeklyReport[]));
        if (!data || data.length < pageSize) break;
      }
      return rows;
    },
  });
  const dailyQuery = useQuery({
    queryKey: ['analytics-daily-reports'],
    enabled: isUniversity || isCompany,
    queryFn: async () => {
      const pageSize = 1000;
      const rows: DailyReport[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase.from('daily_reports')
          .select('id,placement_id,report_date,week_number,status')
          .order('id', { ascending: true }).range(from, from + pageSize - 1);
        if (error) throw error;
        rows.push(...((data ?? []) as DailyReport[]));
        if (!data || data.length < pageSize) break;
      }
      return rows;
    },
  });
  const evaluationsQuery = useQuery({
    queryKey: ['analytics-evaluations'],
    enabled: isUniversity || isCompany,
    queryFn: async () => {
      const pageSize = 1000;
      const rows: EvaluationRow[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase.from('evaluations')
          .select('id,placement_id,type,overall_score')
          .order('id', { ascending: true }).range(from, from + pageSize - 1);
        if (error) throw error;
        rows.push(...((data ?? []) as EvaluationRow[]));
        if (!data || data.length < pageSize) break;
      }
      return rows;
    },
  });

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [department, setDepartment] = useState('all');
  const [program, setProgram] = useState('all');
  const placements = (placementsQuery.data ?? []) as Placement[];
  const applications = (applicationsQuery.data ?? []) as Application[];
  const weeklyReports = weeklyQuery.data ?? [];
  const dailyReports = dailyQuery.data ?? [];
  const evaluations = evaluationsQuery.data ?? [];

  const departments = useMemo(() => [...new Set(placements.map((p) => p.student?.department).filter((v): v is string => Boolean(v)))].sort(), [placements]);
  const programs = useMemo(() => [...new Set(placements.map((p) => p.student?.student_profile?.program).filter((v): v is string => Boolean(v)))].sort(), [placements]);

  const filteredPlacements = useMemo(() => placements.filter((p) => {
    const created = p.created_at.slice(0, 10);
    return (!startDate || created >= startDate)
      && (!endDate || created <= endDate)
      && (department === 'all' || p.student?.department === department)
      && (program === 'all' || p.student?.student_profile?.program === program);
  }), [placements, startDate, endDate, department, program]);
  const placementIds = useMemo(() => new Set(filteredPlacements.map((p) => p.id)), [filteredPlacements]);
  const filteredApplications = useMemo(() => applications.filter((a) => {
    const created = a.created_at.slice(0, 10);
    return (!startDate || created >= startDate) && (!endDate || created <= endDate)
      && (department === 'all' || a.student?.department === department)
      && (program === 'all' || a.student?.student_profile?.program === program);
  }), [applications, startDate, endDate, department, program]);
  const filteredWeekly = weeklyReports.filter((r) => placementIds.has(r.placement_id));
  const filteredDaily = dailyReports.filter((r) => placementIds.has(r.placement_id));
  const filteredEvaluations = evaluations.filter((r) => placementIds.has(r.placement_id));

  const gradeStats = useMemo(() => {
    const graded = filteredPlacements.filter((item) => item.final_grade !== null);
    const average = graded.length ? graded.reduce((sum, item) => sum + Number(item.final_grade), 0) / graded.length : null;
    return {
      graded: graded.length,
      average,
      bands: [
        { label: 'Excellent · 80–100', value: graded.filter((p) => Number(p.final_grade) >= 80).length },
        { label: 'Good · 70–79', value: graded.filter((p) => Number(p.final_grade) >= 70 && Number(p.final_grade) < 80).length },
        { label: 'Satisfactory · 60–69', value: graded.filter((p) => Number(p.final_grade) >= 60 && Number(p.final_grade) < 70).length },
        { label: 'Below 60', value: graded.filter((p) => Number(p.final_grade) < 60).length },
      ],
    };
  }, [filteredPlacements]);

  const departmentCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredPlacements.forEach((p) => {
      const key = p.student?.department || 'Department not set';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [filteredPlacements]);
  const programCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredPlacements.forEach((p) => {
      const key = p.student?.student_profile?.program || 'Program not set';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [filteredPlacements]);
  const supervisorCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredPlacements.forEach((p) => {
      const supervisor = isUniversity ? p.faculty_supervisor : p.site_supervisor;
      const key = supervisor?.full_name || 'Not assigned';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [filteredPlacements, isUniversity]);
  const applicationStages = ['submitted', 'under_review', 'shortlisted', 'accepted', 'rejected', 'withdrawn']
    .map((status) => ({ label: status.replace('_', ' '), value: filteredApplications.filter((a) => a.status === status).length }));
  const active = filteredPlacements.filter((p) => p.status === 'active').length;
  const completed = filteredPlacements.filter((p) => p.status === 'completed').length;
  const students = new Set(filteredPlacements.map((p) => p.student_id)).size;
  const pendingWeekly = filteredWeekly.filter((r) => r.status === 'submitted').length;
  const placementsWithoutDailyReports = filteredPlacements.filter((p) => p.status === 'active' && !filteredDaily.some((r) => r.placement_id === p.id)).length;
  const placementsWithoutWeeklySubmissions = filteredPlacements.filter((p) => p.status === 'active' && !filteredWeekly.some((r) => r.placement_id === p.id)).length;
  const approvedWeekly = filteredWeekly.filter((r) => r.status === 'approved').length;
  const needsRevision = filteredWeekly.filter((r) => r.status === 'needs_revision').length;
  const gradedEvaluations = filteredEvaluations.filter((e) => e.overall_score !== null);
  const evaluationAverage = gradedEvaluations.length ? gradedEvaluations.reduce((sum, e) => sum + Number(e.overall_score), 0) / gradedEvaluations.length : null;
  const maxBand = Math.max(1, ...gradeStats.bands.map((band) => band.value));
  const loading = placementsQuery.isLoading || applicationsQuery.isLoading || weeklyQuery.isLoading || dailyQuery.isLoading || evaluationsQuery.isLoading
    || (isUniversity && universityStats.isLoading) || (isCompany && companyStats.isLoading);
  const hasError = placementsQuery.isError || applicationsQuery.isError || weeklyQuery.isError || dailyQuery.isError || evaluationsQuery.isError
    || (isUniversity && universityStats.isError) || (isCompany && companyStats.isError);

  if (!profile || (!isUniversity && !isCompany)) return <EmptyState title="Analytics unavailable" description="This workspace is available to university coordinators and company administrators." />;
  if (loading) return <div style={{ padding: 48, display: 'flex', justifyContent: 'center' }}><Spinner /></div>;
  if (hasError) return (
    <Alert tone="danger" title="Analytics could not be loaded">
      Check your workspace access and retry the report queries.
      <div style={{ marginTop: 10 }}>
        <Button size="sm" variant="secondary" onClick={() => {
          void placementsQuery.refetch();
          void applicationsQuery.refetch();
          void weeklyQuery.refetch();
          void dailyQuery.refetch();
          void evaluationsQuery.refetch();
          if (isUniversity) void universityStats.refetch();
          if (isCompany) void companyStats.refetch();
        }}>Retry analytics</Button>
      </div>
    </Alert>
  );

  return (
    <section className={isUniversity ? "analytics-workspace analytics-v2 coordinator-workspace coordinator-analytics-page" : "analytics-workspace analytics-v2"}>
      <header className="analytics-v2__hero">
        <div className="analytics-v2__hero-main">
          <span className="analytics-v2__eyebrow">SIMS / PERFORMANCE INTELLIGENCE</span>
          <h1>{isUniversity ? 'University analytics' : 'Company analytics'}</h1>
          <p>{isUniversity ? 'A consolidated view of student participation, placement progress, academic outcomes and supervision performance.' : 'A consolidated view of your internship pipeline, hosted students, reporting and placement outcomes.'}</p>
          <div className="analytics-v2__hero-meta"><span><i /> Live workspace data</span><span>{filteredPlacements.length.toLocaleString()} placements in this view</span></div>
        </div>
        <div className="analytics-v2__hero-aside">
          <span className="analytics-v2__hero-label">PLACEMENT PORTFOLIO</span>
          <strong>{filteredPlacements.length.toLocaleString()}</strong>
          <div className="analytics-v2__hero-split"><span><b>{active}</b> Active</span><span><b>{completed}</b> Completed</span></div>
          <div className="analytics-v2__hero-progress"><span style={{ width: `${filteredPlacements.length ? (completed / filteredPlacements.length) * 100 : 0}%` }} /></div>
        </div>
      </header>

      <section className="analytics-v2__filters analytics-v2__filters--refined" aria-label="Analytics filters">
        <div className="analytics-v2__filters-header">
          <div className="analytics-v2__filters-title">
            <span className="analytics-v2__filters-kicker">REPORT CONFIGURATION</span>
            <h2>Filter your analytics</h2>
            <p>Choose the reporting period and academic groups for the data below.</p>
          </div>
          <button type="button" className="analytics-v2__clear" onClick={() => { setStartDate(''); setEndDate(''); setDepartment('all'); setProgram('all'); }}>
            <span aria-hidden="true">↺</span> Clear filters
          </button>
        </div>
        <div className="analytics-v2__filter-groups">
          <div className="analytics-v2__filter-group">
            <div className="analytics-v2__filter-group-heading">
              <span className="analytics-v2__filter-index">01</span>
              <div><strong>Reporting period</strong><small>Choose the placement date range</small></div>
            </div>
            <div className="analytics-v2__filter-fields analytics-v2__filter-fields--dates">
              <label><span>Start date</span><input type="date" value={startDate} max={endDate || undefined} onChange={(e) => setStartDate(e.target.value)} /></label>
              <label><span>End date</span><input type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} /></label>
            </div>
          </div>
          <div className="analytics-v2__filter-group">
            <div className="analytics-v2__filter-group-heading">
              <span className="analytics-v2__filter-index">02</span>
              <div><strong>Academic grouping</strong><small>Narrow results by department or programme</small></div>
            </div>
            <div className="analytics-v2__filter-fields">
              <label><span>Department</span><select value={department} onChange={(e) => setDepartment(e.target.value)}><option value="all">All departments</option>{departments.map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
              <label><span>Programme</span><select value={program} onChange={(e) => setProgram(e.target.value)}><option value="all">All programmes</option>{programs.map((p) => <option key={p} value={p}>{p}</option>)}</select></label>
            </div>
          </div>
        </div>
        <div className="analytics-v2__filter-footnote"><span aria-hidden="true">ⓘ</span><p>These filters update placement, reporting and academic breakdowns. Registered student and supervisor totals remain university-wide.</p></div>
      </section>

      <section className="analytics-v2__section">
        <div className="analytics-v2__section-heading"><div><span>AT A GLANCE</span><h2>{isUniversity ? 'University performance' : 'Company performance'}</h2><p>Key indicators for the selected reporting scope.</p></div><span className="analytics-v2__scope-tag">Filtered view</span></div>
        <div className="analytics-v2__kpis">
          {isUniversity ? <>
            <StatCard label="Registered students" value={universityStats.data?.students ?? 0} icon={<Users size={18} />} hint="University-wide total" />
            <StatCard label="Faculty supervisors" value={universityStats.data?.faculty ?? 0} icon={<GraduationCap size={18} />} hint="University-wide total" />
            <StatCard label="Active placements" value={active} icon={<Briefcase size={18} />} hint="In selected scope" />
            <StatCard label="Completed placements" value={completed} icon={<CheckCircle2 size={18} />} hint="In selected scope" />
            <StatCard label="Applications to review" value={filteredApplications.filter((a) => ['submitted', 'under_review'].includes(a.status)).length} hint="Submitted or under review" />
            <StatCard label="Weekly reports awaiting review" value={pendingWeekly} hint="Submitted by students" />
            <StatCard label="Unassigned faculty" value={filteredPlacements.filter((p) => !p.faculty_supervisor_id).length} hint="Supervision gaps" />
            <StatCard label="Average final grade" value={gradeStats.average === null ? '—' : gradeStats.average.toFixed(1)} hint={`${gradeStats.graded} placements graded`} />
          </> : <>
            <StatCard label="Students hosted" value={students} icon={<Users size={18} />} hint="Unique students in scope" />
            <StatCard label="Active placements" value={active} icon={<Briefcase size={18} />} hint="In selected scope" />
            <StatCard label="Completed placements" value={completed} icon={<CheckCircle2 size={18} />} hint="In selected scope" />
            <StatCard label="Total opportunities" value={companyStats.data?.total_postings ?? 0} hint="Company-wide total" />
            <StatCard label="Published opportunities" value={companyStats.data?.published_postings ?? 0} hint="Company-wide total" />
            <StatCard label="Applications in scope" value={filteredApplications.length} />
            <StatCard label="Weekly reports pending review" value={pendingWeekly} />
            <StatCard label="Average evaluation score" value={evaluationAverage === null ? '—' : evaluationAverage.toFixed(1)} hint={`${gradedEvaluations.length} scored evaluations`} />
          </>}
        </div>
      </section>

      <div className="analytics-v2__report-layout">
        <div className="analytics-v2__report-main">
          <section className="analytics-v2__panel">
            <div className="analytics-v2__panel-heading"><div><span>ACADEMIC OUTCOMES</span><h2>Final grade distribution</h2><p>Official grades recorded by university faculty supervisors.</p></div><span className="analytics-v2__panel-icon"><GraduationCap size={19} /></span></div>
            <div className="analytics-v2__grade-summary"><strong>{gradeStats.average === null ? '—' : gradeStats.average.toFixed(1)}</strong><div><b>Average final grade</b><span>{gradeStats.graded} of {filteredPlacements.length} placements graded</span></div></div>
            <div className="analytics-v2__bars">{gradeStats.bands.map((band) => <MetricBar key={band.label} label={band.label} value={band.value} max={maxBand} />)}</div>
            {!gradeStats.graded && <p className="analytics-v2__empty-note">No final grades have been recorded in this reporting scope yet.</p>}
          </section>

          <section className="analytics-v2__panel">
            <div className="analytics-v2__panel-heading"><div><span>APPLICATIONS</span><h2>Application pipeline</h2><p>How applications are progressing through the review process.</p></div><span className="analytics-v2__panel-icon"><Briefcase size={19} /></span></div>
            <div className="analytics-v2__bars">{applicationStages.map((stage) => <MetricBar key={stage.label} label={stage.label} value={stage.value} max={Math.max(1, ...applicationStages.map((item) => item.value))} />)}</div>
            <div className="analytics-v2__panel-foot"><span>{filteredApplications.length.toLocaleString()} applications in selected scope</span><span>{filteredApplications.filter((a) => a.status === 'accepted').length} accepted</span></div>
          </section>

          <section className="analytics-v2__panel">
            <div className="analytics-v2__panel-heading"><div><span>REPORTING COMPLIANCE</span><h2>Weekly and daily reporting</h2><p>Submission activity and supervisor review status across active placements.</p></div><span className="analytics-v2__panel-icon"><CheckCircle2 size={19} /></span></div>
            <div className="analytics-v2__compliance-grid">
              <div><strong>{filteredDaily.length}</strong><span>Daily reports recorded</span></div><div><strong>{approvedWeekly}</strong><span>Weekly reports approved</span></div><div><strong>{pendingWeekly}</strong><span>Awaiting review</span></div><div><strong>{needsRevision}</strong><span>Returned for revision</span></div>
            </div>
            <div className="analytics-v2__bars"><MetricBar label="Active placements with no daily reports" value={placementsWithoutDailyReports} max={Math.max(1, active)} /><MetricBar label="Active placements with no weekly submission" value={placementsWithoutWeeklySubmissions} max={Math.max(1, active)} /></div>
            <div className="analytics-v2__panel-foot"><span>{filteredWeekly.length} weekly submissions tracked</span><span>{active} active placements</span></div>
          </section>
        </div>

        <aside className="analytics-v2__report-side">
          <section className="analytics-v2__panel"><div className="analytics-v2__panel-heading"><div><span>UNIVERSITY STRUCTURE</span><h2>Placements by department</h2><p>Distribution of placed students.</p></div></div><div className="analytics-v2__bars">{departmentCounts.length ? departmentCounts.slice(0, 8).map(([name, count]) => <MetricBar key={name} label={name} value={count} max={Math.max(1, ...departmentCounts.map((item) => item[1]))} />) : <p className="analytics-v2__empty-note">No department data is available.</p>}</div></section>
          {isUniversity && <section className="analytics-v2__panel"><div className="analytics-v2__panel-heading"><div><span>ACADEMIC STRUCTURE</span><h2>Placements by programme</h2><p>Programmes represented in the current portfolio.</p></div></div><div className="analytics-v2__bars">{programCounts.length ? programCounts.slice(0, 8).map(([name, count]) => <MetricBar key={name} label={name} value={count} max={Math.max(1, ...programCounts.map((item) => item[1]))} />) : <p className="analytics-v2__empty-note">No programme data is available.</p>}</div></section>}
          <section className="analytics-v2__panel"><div className="analytics-v2__panel-heading"><div><span>SUPERVISION</span><h2>{isUniversity ? 'Faculty workload' : 'Site supervisor workload'}</h2><p>{isUniversity ? 'Placements assigned to each faculty supervisor.' : 'Hosted placements assigned to each site supervisor.'}</p></div></div><div className="analytics-v2__bars">{supervisorCounts.length ? supervisorCounts.slice(0, 8).map(([name, count]) => <MetricBar key={name} label={name} value={count} max={Math.max(1, ...supervisorCounts.map((item) => item[1]))} />) : <p className="analytics-v2__empty-note">No supervisor assignments are available.</p>}</div><div className="analytics-v2__panel-foot"><span>{supervisorCounts.find(([name]) => name === 'Not assigned')?.[1] ?? 0} unassigned placements</span></div></section>
          <section className="analytics-v2__score-card"><span>SUPERVISOR EVALUATIONS</span><strong>{evaluationAverage === null ? '—' : evaluationAverage.toFixed(1)}<small>/ 100</small></strong><p>Average score across {gradedEvaluations.length} scored evaluations.</p><div><span>Midterm</span><b>{filteredEvaluations.filter((e) => e.type === 'midterm').length}</b></div><div><span>Final</span><b>{filteredEvaluations.filter((e) => e.type === 'final').length}</b></div></section>
        </aside>
      </div>

      <section className="analytics-v2__register">
        <div className="analytics-v2__section-heading"><div><span>DETAILED RECORDS</span><h2>{isUniversity ? 'Student and placement register' : 'Hosted student register'}</h2><p>{isUniversity ? 'Placement status, faculty assignment and official grade records.' : 'Hosted placements and final grades. Grade entry remains with university faculty supervisors.'}</p></div>
          <Button variant="outline" size="sm" onClick={() => downloadCsv(isUniversity ? 'sims-university-placement-register.csv' : 'sims-company-placement-register.csv', [
            ['Student', 'Email', 'Department', 'Programme', 'Opportunity', 'Status', isUniversity ? 'Faculty supervisor' : 'Site supervisor', 'Final grade', 'Created at'],
            ...filteredPlacements.map((p) => [p.student?.full_name, p.student?.email, p.student?.department, p.student?.student_profile?.program, p.posting?.title, p.status, isUniversity ? p.faculty_supervisor?.full_name : p.site_supervisor?.full_name, p.final_grade, p.created_at]),
          ])}><Download size={15} /> Export CSV</Button>
        </div>
        {filteredPlacements.length === 0 ? <EmptyState title="No placements match these filters" description="Change or reset the filters to see available records." /> : <div className="analytics-v2__table-wrap"><table><thead><tr>{['Student', 'Department / programme', 'Opportunity', 'Status', isUniversity ? 'Faculty supervisor' : 'Site supervisor', 'Final grade'].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{filteredPlacements.map((placement) => <tr key={placement.id}><td><strong>{placement.student?.full_name ?? 'Student'}</strong><small>{placement.student?.email}</small></td><td>{placement.student?.department ?? '—'}<small>{placement.student?.student_profile?.program ?? '—'}</small></td><td>{placement.posting?.title ?? '—'}</td><td><span className={`analytics-v2__status analytics-v2__status--${placement.status}`}>{placement.status.replace('_', ' ')}</span></td><td>{(isUniversity ? placement.faculty_supervisor?.full_name : placement.site_supervisor?.full_name) ?? 'Not assigned'}</td><td><strong>{placement.final_grade === null ? 'Pending' : `${Number(placement.final_grade).toFixed(1)} / 100`}</strong></td></tr>)}</tbody></table></div>}
      </section>
    </section>
  );
}
