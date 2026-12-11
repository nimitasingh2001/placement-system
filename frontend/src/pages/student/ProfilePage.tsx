import { useState } from 'react';
import { api, errorMessage } from '../../api/client';
import type { Proficiency, Skill, StudentProfile, StudentSkill } from '../../api/types';
import { useApi } from '../../hooks/useApi';

const LEVELS: Proficiency[] = ['Beginner', 'Intermediate', 'Advanced'];

export default function ProfilePage() {
  const { data: profile, error, loading } = useApi<StudentProfile>('/api/me/profile');
  const { data: catalogue } = useApi<Skill[]>('/api/skills');

  if (loading) return <div className="wrap"><p className="mu">Loading your details…</p></div>;
  if (error || !profile) return <div className="wrap"><p role="alert" style={{ color: '#c92a2a' }}>{error}</p></div>;

  return (
    <div className="wrap">
      <h1>Your details</h1>
      <p className="mu">Your skills drive your job matches, so keep them honest and current.</p>
      <div className="row" style={{ marginTop: 22 }}>
        <AboutCard profile={profile} />
        <SkillsCard initial={profile.skills} catalogue={catalogue ?? []} />
      </div>
    </div>
  );
}

function AboutCard({ profile }: { profile: StudentProfile }) {
  const [phone, setPhone] = useState(profile.phone);
  const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      await api<StudentProfile>('/api/me/profile', { method: 'PUT', body: JSON.stringify({ phone }) });
      setMessage({ text: 'Saved.', good: true });
    } catch (e) {
      setMessage({ text: errorMessage(e), good: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="col card stack">
      <h2>About you</h2>
      <div className="two">
        <div><label>Name</label><b>{profile.firstName} {profile.lastName}</b></div>
        <div><label>Roll number</label><b>{profile.rollNo}</b></div>
        <div><label>Email</label><b>{profile.email}</b></div>
        <div><label>Course and batch</label><b>{profile.course} · {profile.graduationYear}</b></div>
        <div><label>CGPA</label><b>{profile.cgpa.toFixed(2)}</b></div>
      </div>
      <p className="mu">These come from college records, so only the placement office can change them.</p>
      <div>
        <label htmlFor="phone">Phone</label>
        <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      {message && (
        <p role="status" style={{ color: message.good ? '#237a35' : '#c92a2a' }}>{message.text}</p>
      )}
      <div><button className="btn p" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save phone'}</button></div>
    </div>
  );
}

function SkillsCard({ initial, catalogue }: { initial: StudentSkill[]; catalogue: Skill[] }) {
  const [rows, setRows] = useState<StudentSkill[]>(initial);
  const [newSkillId, setNewSkillId] = useState('');
  const [newLevel, setNewLevel] = useState<Proficiency>('Beginner');
  const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  // skills the student has not added yet
  const available = catalogue.filter((s) => !rows.some((r) => r.skillId === s.skillId));

  function add() {
    const skill = catalogue.find((s) => s.skillId === Number(newSkillId));
    if (!skill) return;
    setRows((list) => [...list, { skillId: skill.skillId, skillName: skill.skillName, proficiency: newLevel }]);
    setNewSkillId('');
  }

  function changeLevel(skillId: number, proficiency: Proficiency) {
    setRows((list) => list.map((r) => (r.skillId === skillId ? { ...r, proficiency } : r)));
  }

  function remove(skillId: number) {
    setRows((list) => list.filter((r) => r.skillId !== skillId));
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const saved = await api<StudentSkill[]>('/api/me/skills', {
        method: 'PUT',
        body: JSON.stringify({ skills: rows.map((r) => ({ skillId: r.skillId, proficiency: r.proficiency })) }),
      });
      setRows(saved);
      setMessage({ text: 'Your skills are saved.', good: true });
    } catch (e) {
      setMessage({ text: errorMessage(e), good: false });
    } finally {
      setBusy(false);
    }
  }

  const grid = { display: 'grid', gridTemplateColumns: '1fr 170px auto', gap: 12, alignItems: 'center' } as const;

  return (
    <div className="col card stack">
      <h2>Your skills</h2>
      {rows.length === 0 && <p className="mu">You haven't added any skills yet. Add a few below to get better matches.</p>}
      {rows.map((row) => (
        <div key={row.skillId} style={grid}>
          <b>{row.skillName}</b>
          <select
            aria-label={`Level for ${row.skillName}`}
            value={row.proficiency}
            onChange={(e) => changeLevel(row.skillId, e.target.value as Proficiency)}
          >
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
          <button className="btn" onClick={() => remove(row.skillId)} aria-label={`Remove ${row.skillName}`}>Remove</button>
        </div>
      ))}

      <div style={grid}>
        <select aria-label="Skill to add" value={newSkillId} onChange={(e) => setNewSkillId(e.target.value)}>
          <option value="">Add a skill…</option>
          {available.map((s) => <option key={s.skillId} value={s.skillId}>{s.skillName}</option>)}
        </select>
        <select aria-label="Level of the new skill" value={newLevel} onChange={(e) => setNewLevel(e.target.value as Proficiency)}>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <button className="btn" onClick={add} disabled={!newSkillId}>Add</button>
      </div>

      {message && (
        <p role="status" style={{ color: message.good ? '#237a35' : '#c92a2a' }}>{message.text}</p>
      )}
      <div><button className="btn p" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save my skills'}</button></div>
    </div>
  );
}