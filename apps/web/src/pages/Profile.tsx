import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FileText, Save, Upload, UserRound, BriefcaseBusiness, MapPin, Globe, Linkedin, GraduationCap } from 'lucide-react';
import { ROLE_LABELS } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { useStudentProfile, useSaveStudentProfile } from '@/hooks/useStudentProfile';
import { supabase } from '@/lib/supabase';
import { openDocument, uploadCv } from '@/lib/storage';
import { errorMessage } from '@/lib/utils';
import {
  Alert, Avatar, Badge, Button, Card, CardHeader, Field, Input, Select, Textarea, useToast,
} from '@/components/ui';

type PersonalDetails = {
  preferredName: string;
  jobTitle: string;
  location: string;
  bio: string;
  linkedinUrl: string;
  websiteUrl: string;
};

const emptyPersonalDetails: PersonalDetails = {
  preferredName: '', jobTitle: '', location: '', bio: '', linkedinUrl: '', websiteUrl: '',
};

function readPersonalDetails(metadata: unknown): PersonalDetails {
  if (!metadata || typeof metadata !== 'object') return emptyPersonalDetails;
  const value = (metadata as Record<string, unknown>).sims_profile_details;
  if (!value || typeof value !== 'object') return emptyPersonalDetails;
  const details = value as Record<string, unknown>;
  return {
    preferredName: typeof details.preferredName === 'string' ? details.preferredName : '',
    jobTitle: typeof details.jobTitle === 'string' ? details.jobTitle : '',
    location: typeof details.location === 'string' ? details.location : '',
    bio: typeof details.bio === 'string' ? details.bio : '',
    linkedinUrl: typeof details.linkedinUrl === 'string' ? details.linkedinUrl : '',
    websiteUrl: typeof details.websiteUrl === 'string' ? details.websiteUrl : '',
  };
}

export function ProfilePage() {
  const { profile, session, refreshProfile } = useAuth();
  const { toast } = useToast();
  const studentProfile = useStudentProfile(profile?.role === 'student' ? profile.id : undefined);
  const saveStudentProfile = useSaveStudentProfile(profile?.id);
  const [form, setForm] = useState({ fullName: '', phone: '', department: '' });
  const [personal, setPersonal] = useState<PersonalDetails>(emptyPersonalDetails);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [studentForm, setStudentForm] = useState({ studentId: '', program: '', year: '', skills: '' });
  const [savingStudent, setSavingStudent] = useState(false);
  const [studentError, setStudentError] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profile) return;
    setForm({ fullName: profile.full_name, phone: profile.phone ?? '', department: profile.department ?? '' });
  }, [profile]);

  useEffect(() => {
    setPersonal(readPersonalDetails(session?.user.user_metadata));
  }, [session?.user.id, session?.user.user_metadata]);

  useEffect(() => {
    if (!studentProfile.data) return;
    setStudentForm({
      studentId: studentProfile.data.student_id ?? '',
      program: studentProfile.data.program ?? '',
      year: studentProfile.data.year ? String(studentProfile.data.year) : '',
      skills: (studentProfile.data.skills ?? []).join(', '),
    });
  }, [studentProfile.data]);

  if (!profile) return null;
  const isStudent = profile.role === 'student';
  const tenant = profile.university?.name ?? profile.company?.name ?? 'Platform administration';

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileError('');
    if (!form.fullName.trim()) {
      setProfileError('Your name cannot be empty.');
      return;
    }
    for (const url of [personal.linkedinUrl, personal.websiteUrl]) {
      if (url.trim() && !/^https:\/\//i.test(url.trim())) {
        setProfileError('LinkedIn and website links must start with https://.');
        return;
      }
    }
    setSavingProfile(true);
    try {
      const { error } = await supabase.from('profiles').update({
        full_name: form.fullName.trim(),
        phone: form.phone.trim() || null,
        department: form.department.trim() || null,
      }).eq('id', profile.id);
      if (error) throw error;

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { sims_profile_details: personal },
      });
      if (metadataError) throw metadataError;

      await refreshProfile();
      toast({ title: 'Profile updated', description: 'Your account details have been saved.', tone: 'success' });
    } catch (caught) {
      setProfileError(errorMessage(caught));
    } finally {
      setSavingProfile(false);
    }
  };

  const saveStudentDetails = async (event: FormEvent) => {
    event.preventDefault();
    setStudentError('');
    setSavingStudent(true);
    try {
      await saveStudentProfile.mutateAsync({
        student_id: studentForm.studentId.trim() || null,
        program: studentForm.program.trim() || null,
        year: studentForm.year ? Number(studentForm.year) : null,
        skills: studentForm.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        cv_path: studentProfile.data?.cv_path ?? null,
      });
      toast({ title: 'Student details saved', tone: 'success' });
    } catch (caught) {
      setStudentError(errorMessage(caught));
    } finally {
      setSavingStudent(false);
    }
  };

  const uploadNewCv = async (file: File) => {
    setUploading(true);
    setStudentError('');
    try {
      const path = await uploadCv(file, profile.id);
      await saveStudentProfile.mutateAsync({
        student_id: studentForm.studentId.trim() || null,
        program: studentForm.program.trim() || null,
        year: studentForm.year ? Number(studentForm.year) : null,
        skills: studentForm.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        cv_path: path,
      });
      toast({ title: 'CV uploaded', tone: 'success' });
    } catch (caught) {
      setStudentError(errorMessage(caught));
    } finally {
      if (fileInput.current) fileInput.current.value = '';
      setUploading(false);
    }
  };

  return (
    <section className={profile.role === "coordinator" ? "profile-page profile-workspace coordinator-workspace" : "profile-page profile-workspace"}>
      <section className="page-hero profile-hero profile-workspace__hero">
        <div className="profile-hero__identity">
          <Avatar name={profile.full_name} className="profile-workspace__avatar" />
          <div>
            <span className="page-hero__eyebrow">ACCOUNT PROFILE</span>
            <h1>{personal.preferredName || profile.full_name}</h1>
            <p>{profile.email} <span aria-hidden="true">·</span> {tenant}</p>
          </div>
        </div>
        <div className="profile-hero__meta">
          <Badge tone="slate">{ROLE_LABELS[profile.role]}</Badge>
          <span>Manage your personal information</span>
        </div>
      </section>

      <div className="profile-workspace__layout">
        <div className="profile-workspace__main">
          <Card>
            <CardHeader title="Personal information" description="A consistent profile form shared by every SIMS account type." />
            <form onSubmit={saveProfile} className="profile-workspace__form">
              {profileError ? <Alert tone="danger">{profileError}</Alert> : null}
              <div className="profile-workspace__section-title"><UserRound size={18} /><div><h3>Basic details</h3><p>Keep your contact and identity information up to date.</p></div></div>
              <div className="profile-workspace__fields">
                <Field label="Full name" htmlFor="profile-full-name" required>
                  <Input id="profile-full-name" value={form.fullName} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} autoComplete="name" />
                </Field>
                <Field label="Preferred name" htmlFor="profile-preferred-name" hint="Optional name displayed in your profile header.">
                  <Input id="profile-preferred-name" value={personal.preferredName} onChange={(event) => setPersonal((current) => ({ ...current, preferredName: event.target.value }))} />
                </Field>
                <Field label="Email address" htmlFor="profile-email" hint="Contact support to change your sign-in email.">
                  <Input id="profile-email" value={profile.email} disabled />
                </Field>
                <Field label="Phone number" htmlFor="profile-phone">
                  <Input id="profile-phone" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} autoComplete="tel" placeholder="+250 7xx xxx xxx" />
                </Field>
                <Field label="Department / faculty" htmlFor="profile-department">
                  <Input id="profile-department" value={form.department} onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))} placeholder="Department or faculty" />
                </Field>
                <Field label="Job title / position" htmlFor="profile-job-title">
                  <Input id="profile-job-title" value={personal.jobTitle} onChange={(event) => setPersonal((current) => ({ ...current, jobTitle: event.target.value }))} placeholder={isStudent ? 'e.g. Business Information student' : 'e.g. University supervisor'} />
                </Field>
              </div>

              <div className="profile-workspace__section-title"><BriefcaseBusiness size={18} /><div><h3>About you</h3><p>Add context that helps people understand your background.</p></div></div>
              <div className="profile-workspace__fields">
                <Field label="Location" htmlFor="profile-location">
                  <Input id="profile-location" value={personal.location} onChange={(event) => setPersonal((current) => ({ ...current, location: event.target.value }))} placeholder="City, country" />
                </Field>
                <Field label="LinkedIn profile" htmlFor="profile-linkedin">
                  <Input id="profile-linkedin" type="url" value={personal.linkedinUrl} onChange={(event) => setPersonal((current) => ({ ...current, linkedinUrl: event.target.value }))} placeholder="https://linkedin.com/in/your-profile" />
                </Field>
                <Field label="Personal website / portfolio" htmlFor="profile-website">
                  <Input id="profile-website" type="url" value={personal.websiteUrl} onChange={(event) => setPersonal((current) => ({ ...current, websiteUrl: event.target.value }))} placeholder="https://example.com" />
                </Field>
              </div>
              <Field label="Short biography" htmlFor="profile-bio" hint="A few sentences about your experience, interests, or professional focus.">
                <Textarea id="profile-bio" rows={5} maxLength={600} value={personal.bio} onChange={(event) => setPersonal((current) => ({ ...current, bio: event.target.value }))} placeholder="Write a short introduction…" />
              </Field>
              <div className="profile-workspace__actions">
                <span>Changes are saved to this account.</span>
                <Button type="submit" loading={savingProfile}><Save size={16} /> Save personal information</Button>
              </div>
            </form>
          </Card>

          {isStudent ? (
            <Card>
              <CardHeader title="Academic and career details" description="Student information used for applications and placement matching." actions={studentProfile.data?.cv_path ? <Button size="sm" variant="secondary" onClick={async () => { try { await openDocument('cvs', studentProfile.data!.cv_path!); } catch (caught) { toast({ title: 'Could not open CV', description: errorMessage(caught), tone: 'error' }); } }}><FileText size={15} /> View CV</Button> : undefined} />
              <form onSubmit={saveStudentDetails} className="profile-workspace__form">
                {studentError ? <Alert tone="danger">{studentError}</Alert> : null}
                {studentProfile.isLoading ? <Alert tone="info">Loading your student details…</Alert> : null}
                {studentProfile.isError ? <Alert tone="danger" title="Could not load student details">Student information could not be retrieved. Retry before saving changes. <Button size="sm" variant="secondary" onClick={() => void studentProfile.refetch()} loading={studentProfile.isFetching}>Retry</Button></Alert> : null}
                <div className="profile-workspace__fields">
                  <Field label="Student ID" htmlFor="profile-student-id"><Input id="profile-student-id" value={studentForm.studentId} onChange={(event) => setStudentForm((current) => ({ ...current, studentId: event.target.value }))} placeholder="University student ID" /></Field>
                  <Field label="Programme" htmlFor="profile-program"><Input id="profile-program" value={studentForm.program} onChange={(event) => setStudentForm((current) => ({ ...current, program: event.target.value }))} placeholder="Your academic programme" /></Field>
                  <Field label="Year of study" htmlFor="profile-year"><Select id="profile-year" value={studentForm.year} onChange={(event) => setStudentForm((current) => ({ ...current, year: event.target.value }))}><option value="">Not specified</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((year) => <option key={year} value={year}>Year {year}</option>)}</Select></Field>
                  <Field label="Skills" htmlFor="profile-skills" hint="Separate skills with commas."><Input id="profile-skills" value={studentForm.skills} onChange={(event) => setStudentForm((current) => ({ ...current, skills: event.target.value }))} placeholder="Communication, SQL, React" /></Field>
                </div>
                <div className="profile-workspace__upload">
                  <div><strong>Curriculum vitae</strong><p>PDF or Word document, up to 5 MB. {studentProfile.data?.cv_path ? 'A CV is currently on file.' : 'No CV uploaded yet.'}</p></div>
                  <input ref={fileInput} type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="profile-hidden-1" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadNewCv(file); }} />
                  <Button size="sm" variant="secondary" type="button" loading={uploading} disabled={studentProfile.isLoading || studentProfile.isError || savingStudent} onClick={() => fileInput.current?.click()}><Upload size={15} /> {studentProfile.data?.cv_path ? 'Replace CV' : 'Upload CV'}</Button>
                </div>
                <div className="profile-workspace__actions"><span>Academic information is only shown where the student workflow requires it.</span><Button type="submit" loading={savingStudent} disabled={studentProfile.isLoading || studentProfile.isError || uploading}><Save size={16} /> Save academic details</Button></div>
              </form>
            </Card>
          ) : null}
        </div>

        <aside className="profile-workspace__aside">
          <Card className="profile-workspace__summary">
            <div className="profile-workspace__summary-head"><Avatar name={profile.full_name} className="profile-workspace__summary-avatar" /><div><strong>{personal.preferredName || profile.full_name}</strong><span>{personal.jobTitle || ROLE_LABELS[profile.role]}</span></div></div>
            <Badge tone="slate">{ROLE_LABELS[profile.role]}</Badge>
            <div className="profile-workspace__summary-row"><span>Workspace</span><strong>{tenant}</strong></div>
            <div className="profile-workspace__summary-row"><span>Email</span><strong>{profile.email}</strong></div>
            <div className="profile-workspace__summary-row"><span>Phone</span><strong>{form.phone || 'Not added'}</strong></div>
            <div className="profile-workspace__summary-row"><span>Department</span><strong>{form.department || 'Not added'}</strong></div>
            {personal.location ? <div className="profile-workspace__summary-row"><span>Location</span><strong>{personal.location}</strong></div> : null}
            {personal.linkedinUrl ? <a className="profile-workspace__summary-link" href={personal.linkedinUrl} target="_blank" rel="noreferrer"><Linkedin size={15} /> LinkedIn profile</a> : null}
            {personal.websiteUrl ? <a className="profile-workspace__summary-link" href={personal.websiteUrl} target="_blank" rel="noreferrer"><Globe size={15} /> Personal website</a> : null}
            <div className="profile-workspace__privacy"><MapPin size={16} /><span>Only add details you are comfortable sharing. Account role and organisation assignments are managed by authorised administrators.</span></div>
          </Card>
          {isStudent ? <Card className="profile-workspace__completion"><div className="profile-workspace__section-title"><GraduationCap size={18} /><div><h3>Student profile</h3><p>Complete your academic details and attach a current CV to strengthen your applications.</p></div></div><span>{studentForm.skills ? studentForm.skills.split(',').filter((skill) => skill.trim()).length : 0} skills added</span></Card> : null}
        </aside>
      </div>
    </section>
  );
}
