import { useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../../api/client';
import type { JobDetail, RecommendedJob, SkillGap, StudentProfile } from '../../api/types';
import { useApi } from '../../hooks/useApi';
import { formatDate, formatLpa, greeting, joinNames } from '../../lib/format';

export default function JobsPage() {
  const { data: profile } = useApi<StudentProfile>('/api/me/profile');
  const { data: jobs, error, loading } = useApi<RecommendedJob[]>('/api/me/jobs/recommended');
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [appliedNow, setAppliedNow] = useState<number[]>([]);   // jobs applied to during this visit

  if (loading) {
    return <div className="wrap"><p className="mu">Finding jobs that fit you…</p></div>;
  }
  if (error || !jobs) {
    return <div className="wrap"><p role="alert" style={{ color: '#c92a2a' }}>{error}</p></div>;
  }

  const isApplied = (job: RecommendedJob) => job.alreadyApplied || appliedNow.includes(job.jobId);
  // show the job the student picked, else the first one they have not applied to, else the first
  const selected = jobs.find((j) => j.jobId === chosenId) ?? jobs.find((j) => !isApplied(j)) ?? jobs[0] ?? null;

  return (
    <div className="wrap">
      <h1>
        {greeting()}
        {profile ? `, ${profile.firstName}` : ''}
      </h1>
      <p className="mu">
        {jobs.length === 0
          ? 'No open jobs match your CGPA right now. Please check back soon.'
          : `${jobs.length} open ${jobs.length === 1 ? 'job fits' : 'jobs fit'} your CGPA. The match shows how many must-have skills you already have.`}
      </p>

      {selected && (
        <div className="row" style={{ marginTop: 22 }}>
          <div className="stack" style={{ flex: '0 0 420px' }}>
            {jobs.map((job) => (
              <button
                key={job.jobId}
                type="button"
                className={`job${job.jobId === selected.jobId ? ' sel' : ''}`}
                aria-pressed={job.jobId === selected.jobId}
                onClick={() => setChosenId(job.jobId)}
                style={{ width: '100%', textAlign: 'left', font: 'inherit', cursor: 'pointer' }}
              >
                <b>{job.title}</b>
                <div className="mu">
                  {job.companyName}, {job.location} · {formatLpa(job.packageLpa)} · closes {formatDate(job.deadline)}
                </div>
                <div style={{ marginTop: 8 }}>
                  <span className={`chip ${job.matchPct >= 70 ? 'ok' : 'no'}`}>{Math.round(job.matchPct)}% match</span>
                  {isApplied(job) && <span className="chip in">Applied</span>}
                </div>
              </button>
            ))}
            <p className="mu">Only jobs that match your CGPA are shown here.</p>
          </div>

          <JobPanel
            key={selected.jobId}
            job={selected}
            applied={isApplied(selected)}
            onApplied={(jobId) => setAppliedNow((list) => [...list, jobId])}
          />
        </div>
      )}
    </div>
  );
}

type PanelProps = { job: RecommendedJob; applied: boolean; onApplied: (jobId: number) => void };

function JobPanel({ job, applied, onApplied }: PanelProps) {
  const { data: detail, error: detailError } = useApi<JobDetail>(`/api/jobs/${job.jobId}`);
  const { data: gap, error: gapError } = useApi<SkillGap>(`/api/me/jobs/${job.jobId}/skill-gap`);
  const [busy, setBusy] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  async function apply() {
    setBusy(true);
    setApplyError(null);
    try {
      await api('/api/me/applications', { method: 'POST', body: JSON.stringify({ jobId: job.jobId }) });
      onApplied(job.jobId);
    } catch (e) {
      setApplyError(errorMessage(e));   // the API's own sentence, such as "The application deadline has passed."
    } finally {
      setBusy(false);
    }
  }

  if (detailError || gapError) {
    return <div className="col card"><p role="alert" style={{ color: '#c92a2a' }}>{detailError ?? gapError}</p></div>;
  }
  if (!detail || !gap) {
    return <div className="col card"><p className="mu">Loading the details…</p></div>;
  }

  const missing = gap.missingMandatorySkills;
  const missingIds = new Set(missing.map((s) => s.skillId));
  const must = detail.skills.filter((s) => s.isMandatory);
  const nice = detail.skills.filter((s) => !s.isMandatory);

  return (
    <div className="col card stack">
      <div>
        <h2>{detail.title}</h2>
        <p className="mu">
          {detail.companyName} · {detail.location} · {formatLpa(detail.packageLpa)} · closes {formatDate(detail.deadline)} ·
          needs CGPA {detail.minCgpa.toFixed(1)} (you meet this)
        </p>
      </div>
      <p>{detail.description}</p>

      {must.length > 0 && (
        <div>
          <h3>Must-have skills</h3>
          {must.map((s) => (
            <span key={s.skillId} className={`chip ${missingIds.has(s.skillId) ? 'no' : 'ok'}`}>
              {s.skillName} · {missingIds.has(s.skillId) ? 'not yet' : 'you have it'}
            </span>
          ))}
        </div>
      )}
      {nice.length > 0 && (
        <div>
          <h3>Nice to have</h3>
          {nice.map((s) => <span key={s.skillId} className="chip">{s.skillName}</span>)}
        </div>
      )}

      {must.length === 0 ? (
        <p>This job doesn't list any must-have skills.</p>
      ) : missing.length === 0 ? (
        <p>You have all {must.length} must-have skills. Nice work.</p>
      ) : (
        <p>
          You have {must.length - missing.length} of {must.length} must-have skills. Adding{' '}
          {joinNames(missing.map((s) => s.skillName))} would take you to 100%.
        </p>
      )}

      {applyError && <p role="alert" style={{ color: '#c92a2a' }}>{applyError}</p>}

      {applied ? (
        <p>
          <span className="chip in">Applied</span> You have applied for this job. You can follow it under{' '}
          <Link to="/applications">My applications</Link>.
        </p>
      ) : (
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn p" onClick={apply} disabled={busy}>{busy ? 'Sending…' : 'Apply for this job'}</button>
          <Link className="btn" to="/profile" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
            Add skills to my profile
          </Link>
        </div>
      )}
    </div>
  );
}