import { Link } from 'react-router';
import type { ApplicationStatus, MyApplication, StudentProfile } from '../../api/types';
import { useApi } from '../../hooks/useApi';
import { formatDate, formatLpa } from '../../lib/format';

const STAGES = ['Applied', 'Shortlisted', 'Interview', 'Selected'] as const;

const look: Record<ApplicationStatus, { chip: string; label: string }> = {
  Applied: { chip: 'chip', label: 'Applied' },
  Shortlisted: { chip: 'chip in', label: 'Shortlisted' },
  Interview: { chip: 'chip no', label: 'Interview' },
  Selected: { chip: 'chip ok', label: 'Selected' },
  Rejected: { chip: 'chip bad', label: 'Not selected' },
};

function stepsDone(status: ApplicationStatus): number {
  if (status === 'Rejected') return 1;
  return STAGES.indexOf(status) + 1;
}

function note(app: MyApplication, firstName: string): string {
  switch (app.status) {
    case 'Applied':
      return 'Your application is in. Updates will show up here.';
    case 'Shortlisted':
      return 'You have been shortlisted. An interview is the next step.';
    case 'Interview':
      return `You are at the interview stage. Good luck${firstName ? `, ${firstName}` : ''}.`;
    case 'Selected':
      return app.offeredPackageLpa
        ? `Congratulations! You got the offer: ${formatLpa(app.offeredPackageLpa)}.`
        : 'Congratulations! You got the offer.';
    case 'Rejected':
      return 'Not this time. Keep going: new jobs show up under Jobs for you as they open.';
  }
}

export default function ApplicationsPage() {
  const { data: apps, error, loading } = useApi<MyApplication[]>('/api/me/applications');
  const { data: profile } = useApi<StudentProfile>('/api/me/profile');

  if (loading) return <div className="wrap"><p className="mu">Loading your applications…</p></div>;
  if (error || !apps) return <div className="wrap"><p role="alert" style={{ color: '#c92a2a' }}>{error}</p></div>;

  return (
    <div className="wrap" style={{ maxWidth: 860, margin: 0 }}>
      <h1>Where things stand</h1>
      <p className="mu">
        {apps.length === 0
          ? 'No applications yet.'
          : `${apps.length} ${apps.length === 1 ? 'application' : 'applications'} so far.`}
      </p>

      {apps.length === 0 && (
        <div className="card" style={{ marginTop: 22 }}>
          <p>When you find a job you like, apply under <Link to="/jobs">Jobs for you</Link> and it will show up here.</p>
        </div>
      )}

      <div className="stack" style={{ marginTop: 22 }}>
        {apps.map((app) => (
          <div className="card" key={app.applicationId}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <b>{app.jobTitle}</b>
                <div className="mu">{app.companyName} · applied {formatDate(app.appliedOn)}</div>
              </div>
              <span className={look[app.status].chip}>{look[app.status].label}</span>
            </div>
            <div className="steps" aria-hidden="true">
              {STAGES.map((stage, i) => (
                <i key={stage} className={i < stepsDone(app.status) ? 'd' : ''} />
              ))}
            </div>
            <p className="mu" style={{ marginTop: 8 }}>{note(app, profile?.firstName ?? '')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}