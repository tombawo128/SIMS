import { Link } from 'react-router-dom';
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  LineChart,
  Star,
} from 'lucide-react';

const roles = [
  {
    icon: GraduationCap,
    title: 'For students',
    copy: 'Find relevant opportunities, follow every application, and keep your internship work organised from start to finish.',
    points: ['Opportunity discovery', 'Application tracking', 'Weekly activity and feedback'],
  },
  {
    icon: Briefcase,
    title: 'For universities',
    copy: 'Coordinate placements across students, faculty and partner organisations with a shared view of progress.',
    points: ['Student and placement oversight', 'Supervisor coordination', 'Assessment visibility'],
  },
  {
    icon: BookOpen,
    title: 'For employers',
    copy: 'Manage internship opportunities, review applicants and support interns throughout their placement.',
    points: ['Opportunity publishing', 'Applicant review', 'Intern supervision'],
  },
];

const steps = [
  { title: 'Post and discover', body: 'Companies publish internships and graduate roles. Students browse and apply with a few clicks.' },
  { title: 'Review and place', body: 'Coordinators review applications, match students to opportunities, and confirm placements.' },
  { title: 'Log and evaluate', body: 'Students submit weekly logs. Supervisors and faculty provide feedback and midterm evaluations.' },
  { title: 'Grade and report', body: 'Final evaluations are submitted, grades are recorded, and program reports are generated automatically.' },
];

const stats = [
  { value: '100%', label: 'Digital workflow' },
  { value: '3×', label: 'Faster placements' },
  { value: '0', label: 'Spreadsheets needed' },
  { value: '24/7', label: 'Access anywhere' },
];

const testimonials = [
  { quote: 'SIMS eliminated weeks of back-and-forth emails. Our placement rate improved dramatically in just one semester.', name: 'Dr. Grace Okafor', role: 'Internship Coordinator', org: 'Bay State University' },
  { quote: 'I found my internship, applied, and got placed — all without leaving the platform. It could not have been easier.', name: 'James Nkosi', role: 'Computer Science Student', org: 'Northbridge Tech' },
  { quote: 'We can now target specific campuses and manage interns with proper evaluations instead of scattered documents.', name: 'Sarah Chen', role: 'HR Manager', org: 'Acme Software' },
];

export function Landing() {
  return (
    <main className="lp">
      <header className="lp-header">
        <div className="lp-wrap">
          <Link className="lp-brand" to="/">SIMS</Link>
          <nav className="lp-nav" aria-label="Main navigation">
            <div className="lp-nav-links">
              <a href="#roles">Who it is for</a>
              <a href="#workflow">How it works</a>
              <a href="#stories">Stories</a>
            </div>
            <Link className="lp-btn lp-btn-quiet lp-btn-sm" to="/login">Sign in</Link>
            <Link className="lp-btn lp-btn-primary lp-btn-sm" to="/signup">Get started</Link>
          </nav>
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-wrap">
          <div>
            <p className="lp-hero-note">Internship management, made clear</p>
            <h1>Where internships actually work</h1>
            <p className="lp-hero-lead">The modern internship management platform for students, universities and companies.</p>
            <div className="lp-hero-actions">
              <Link className="lp-btn lp-btn-primary" to="/signup">Get started free</Link>
              <Link className="lp-btn lp-btn-quiet" to="/login">Sign in</Link>
            </div>
            <p className="lp-hero-note">One connected workflow from opportunity to final evaluation</p>
          </div>

          <div className="lp-record" aria-label="Example internship workflow overview">
            <div className="lp-record-head">
              <strong>Placement overview</strong>
              <span>Example workflow</span>
            </div>
            <table>
              <thead>
                <tr><th>Stage</th><th>Activity</th><th>Status</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>Applications</td>
                  <td>Applicant review<small>Company assessment</small></td>
                  <td><span className="lp-status lp-status-ok">In review</span></td>
                </tr>
                <tr>
                  <td>Placements</td>
                  <td>Supervisor approval<small>Placement confirmation</small></td>
                  <td><span className="lp-status lp-status-wait">Pending</span></td>
                </tr>
                <tr>
                  <td>Weekly logs</td>
                  <td>Activity tracking<small>Student submissions</small></td>
                  <td><span className="lp-status lp-status-info">Ongoing</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="lp-section" id="roles">
        <div className="lp-wrap">
          <h2>Built for everyone involved in internships</h2>
          <p className="lp-section-lead">Students, universities and employers work from the same connected placement record.</p>
          <div className="lp-section-body lp-roles">
            {roles.map((role) => (
              <article className="lp-role" key={role.title}>
                <role.icon aria-hidden="true" size={28} />
                <h3>{role.title}</h3>
                <p>{role.copy}</p>
                <ul>
                  {role.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section lp-section-wash" id="workflow">
        <div className="lp-wrap">
          <h2>One workflow from start to finish</h2>
          <p className="lp-section-lead">Every stage stays connected, so students and supervisors know what needs attention next.</p>
          <ol className="lp-section-body lp-steps">
            {steps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-wrap">
          <h2>A clearer view of the work</h2>
          <p className="lp-section-lead">Keep key internship activities visible and organised across the whole placement cycle.</p>
          <dl className="lp-section-body lp-features">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.value}</dt>
                <dd>{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="lp-section lp-section-wash" id="stories">
        <div className="lp-wrap">
          <h2>What people say</h2>
          <div className="lp-section-body lp-roles lp-testimonials">
            {testimonials.map((testimonial) => (
              <article className="lp-role" key={testimonial.name}>
                <div className="lp-stars" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, index) => <Star key={index} size={16} fill="currentColor" />)}
                </div>
                <p>“{testimonial.quote}”</p>
                <h3>{testimonial.name}</h3>
                <p><strong>{testimonial.role}</strong><br />{testimonial.org}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-cta">
        <div className="lp-wrap">
          <div>
            <h2>Ready to simplify internship management?</h2>
            <p>Bring students, universities and companies into one connected process.</p>
          </div>
          <Link className="lp-btn lp-btn-primary" to="/signup">Get started free</Link>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <Link className="lp-brand" to="/">SIMS</Link>
          <nav aria-label="Footer navigation">
            <a href="#roles">Who it is for</a>
            <a href="#workflow">How it works</a>
            <Link to="/login">Sign in</Link>
            <Link to="/signup">Create account</Link>
          </nav>
          <span>Internship management, made clear.</span>
        </div>
      </footer>
    </main>
  );
}
