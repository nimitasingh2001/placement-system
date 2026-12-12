import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../../api/client';
import type { Company, JobDetail, JobListItem, JobSkill, Paged, Skill } from '../../../api/types';
import Field from '../../../components/Field';
import NoticeLine, { type Notice } from '../../../components/NoticeLine';
import { useApi } from '../../../hooks/useApi';
import { formatDate } from '../../../lib/format';

export default function JobsTab() {
  const jobs = useApi<Paged<JobListItem>>('/api/jobs?pageSize=50');
  const companies = useApi<Company[]>('/api/companies');
  const skills = useApi<Skill[]>('/api/skills');

  const [editing, setEditing] = useState<JobDetail | null>(null);
  const [formVersion, setFormVersion] = useState(0);   // changing this number gives us a fresh, empty form
  const [notice, setNotice] = useState<Notice>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const failure = jobs.error ?? companies.error ?? skills.error;
  if (failure) return <p role="alert" style={{ color: '#c92a2a' }}>{failure}</p>;
  if (!jobs.data || !companies.data || !skills.data) return <p className="mu">Loading…</p>;

  async function startEdit(id: number) {
    setNotice(null);
    try {
      setEditing(await api<JobDetail>(`/api/jobs/${id}`));
      setFormVersion((v) => v + 1);
    } catch (e) {
      setNotice({ good: false, text: errorMessage(e) });
    }
  }

  async function closeJob(job: JobListItem) {
    if (!window.confirm(`Close "${job.title}" at ${job.companyName}? Students will no longer be able to apply.`)) return;
    setBusyId(job.jobId);
    setNotice(null);
    try {
      await api(`/api/jobs/${job.jobId}/close`, { method: 'PATCH' });
      setNotice({ good: true, text: `"${job.title}" is closed.` });
      jobs.reload();
    } catch (e) {
      setNotice({ good: false, text: errorMessage(e) });
    } finally {
      setBusyId(null);
    }
  }

  function afterSave(text: string) {
    setNotice({ good: true, text });
    setEditing(null);
    setFormVersion((v) => v + 1);
    jobs.reload();
  }

  return (
    <div className="row">
      <div className="col card" style={{ flex: 3 }}>
        <h2>All jobs</h2>
        <NoticeLine notice={notice} />
        <table>
          <thead>
            <tr>
              <th scope="col">Job</th>
              <th scope="col">Company</th>
              <th scope="col">Closes</th>
              <th scope="col">Status</th>
              <th scope="col"><span style={{ position: 'absolute', left: -9999 }}>Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {jobs.data.items.map((job) => (
              <tr key={job.jobId}>
                <td>{job.title}</td>
                <td>{job.companyName}</td>
                <td>{formatDate(job.deadline)}</td>
                <td><span className={job.status === 'Open' ? 'chip ok' : 'chip'}>{job.status}</span></td>
                <td>
                  <button className="btn" onClick={() => startEdit(job.jobId)}>Edit</button>{' '}
                  {job.status === 'Open' && (
                    <button className="btn" disabled={busyId === job.jobId} onClick={() => closeJob(job)}>Close</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {jobs.data.totalCount > jobs.data.items.length && (
          <p className="mu" style={{ marginTop: 10 }}>
            Showing the latest {jobs.data.items.length} of {jobs.data.totalCount}.
          </p>
        )}
      </div>

      <JobForm
        key={formVersion}
        initial={editing}
        companies={companies.data}
        skills={skills.data}
        onSaved={afterSave}
        onCancel={() => {
          setEditing(null);
          setFormVersion((v) => v + 1);
        }}
      />
    </div>
  );
}

type FormProps = {
  initial: JobDetail | null;
  companies: Company[];
  skills: Skill[];
  onSaved: (text: string) => void;
  onCancel: () => void;
};

function JobForm({ initial, companies, skills, onSaved, onCancel }: FormProps) {
  // inputs always hold text, so numbers are kept as strings here and converted when we send
  const [title, setTitle] = useState(initial?.title ?? '');
  const [companyId, setCompanyId] = useState(initial ? String(initial.companyId) : '');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [minCgpa, setMinCgpa] = useState(initial ? String(initial.minCgpa) : '0');
  const [packageLpa, setPackageLpa] = useState(initial ? String(initial.packageLpa) : '');
  const [deadline, setDeadline] = useState(initial?.deadline ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [rows, setRows] = useState<JobSkill[]>(initial?.skills ?? []);
  const [newSkillId, setNewSkillId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const available = skills.filter((s) => !rows.some((r) => r.skillId === s.skillId));

  function addSkill() {
    const skill = skills.find((s) => s.skillId === Number(newSkillId));
    if (!skill) return;
    setRows((list) => [...list, { skillId: skill.skillId, skillName: skill.skillName, isMandatory: true }]);
    setNewSkillId('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    const body = JSON.stringify({
      companyId: Number(companyId),
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      minCgpa: Number(minCgpa),
      packageLpa: Number(packageLpa),
      deadline,                       // the date input already gives "2027-02-28"
      skills: rows.map((r) => ({ skillId: r.skillId, isMandatory: r.isMandatory })),
    });

    try {
      if (initial) {
        await api(`/api/jobs/${initial.jobId}`, { method: 'PUT', body });
        onSaved(`"${title.trim()}" is updated.`);
      } else {
        await api('/api/jobs', { method: 'POST', body });
        onSaved(`"${title.trim()}" is posted.`);
      }
    } catch (e) {
      setError(errorMessage(e));      // for example: "The deadline must be today or later."
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="col card stack" style={{ flex: 2 }} onSubmit={submit}>
      <h2>{initial ? 'Edit job' : 'Post a new job'}</h2>

      <Field label="Job title" htmlFor="job-title">
        <input id="job-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <div className="two">
        <Field label="Company" htmlFor="job-company">
          <select id="job-company" required value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            <option value="">Choose…</option>
            {companies.map((c) => <option key={c.companyId} value={c.companyId}>{c.companyName}</option>)}
          </select>
        </Field>
        <Field label="Location" htmlFor="job-location">
          <input id="job-location" required value={location} onChange={(e) => setLocation(e.target.value)} />
        </Field>
      </div>
      <div className="two">
        <Field label="Minimum CGPA" htmlFor="job-cgpa">
          <input id="job-cgpa" type="number" step="0.1" min="0" max="10" required value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} />
        </Field>
        <Field label="Package (LPA)" htmlFor="job-package">
          <input id="job-package" type="number" step="0.1" min="0.1" required value={packageLpa} onChange={(e) => setPackageLpa(e.target.value)} />
        </Field>
      </div>
      <Field label="Closes on" htmlFor="job-deadline">
        <input id="job-deadline" type="date" required value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </Field>
      <Field label="What the job involves" htmlFor="job-description">
        <textarea id="job-description" required value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>

      <div>
        <label>Skills</label>
        {rows.length === 0 && <p className="mu">No skills yet. Add the ones students should have.</p>}
        {rows.map((row) => (
          <div key={row.skillId} style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '6px 0' }}>
            <b style={{ flex: 1 }}>{row.skillName}</b>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
              <input
                type="checkbox"
                style={{ width: 'auto', minHeight: 0 }}
                checked={row.isMandatory}
                onChange={(e) =>
                  setRows((list) => list.map((r) => (r.skillId === row.skillId ? { ...r, isMandatory: e.target.checked } : r)))
                }
              />
              must have
            </label>
            <button
              type="button"
              className="btn"
              aria-label={`Remove ${row.skillName}`}
              onClick={() => setRows((list) => list.filter((r) => r.skillId !== row.skillId))}
            >
              Remove
            </button>
          </div>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, marginTop: 8 }}>
          <select aria-label="Skill to add" value={newSkillId} onChange={(e) => setNewSkillId(e.target.value)}>
            <option value="">Add a skill…</option>
            {available.map((s) => <option key={s.skillId} value={s.skillId}>{s.skillName}</option>)}
          </select>
          <button type="button" className="btn" disabled={!newSkillId} onClick={addSkill}>Add</button>
        </div>
      </div>

      {error && <p role="alert" style={{ color: '#c92a2a' }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn p" type="submit" disabled={busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Post job'}
        </button>
        {initial && <button className="btn" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}