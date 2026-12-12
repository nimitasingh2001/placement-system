import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../../api/client';
import type { Skill } from '../../../api/types';
import Field from '../../../components/Field';
import NoticeLine, { type Notice } from '../../../components/NoticeLine';
import { useApi } from '../../../hooks/useApi';

export default function SkillsTab() {
    const skills = useApi<Skill[]>('/api/skills?includeInactive=true');
    const [editing, setEditing] = useState<Skill | null>(null);
    const [formVersion, setFormVersion] = useState(0);
    const [notice, setNotice] = useState<Notice>(null);
    const [busyId, setBusyId] = useState<number | null>(null);

    async function deactivate(skill: Skill) {
        if (!window.confirm(`Deactivate ${skill.skillName}? It stays on existing jobs and profiles but can't be added to new ones.`)) return;
        setBusyId(skill.skillId);
        setNotice(null);
        try {
            await api(`/api/skills/${skill.skillId}`, { method: 'DELETE' });
            setNotice({ good: true, text: `${skill.skillName} is deactivated.` });
            skills.reload();
        } catch (e) {
            setNotice({ good: false, text: errorMessage(e) });
        } finally {
            setBusyId(null);
        }
    }

    return (
        <div className="row">
            <div className="col card" style={{ flex: 3 }}>
                <h2>Skills</h2>
                <NoticeLine notice={notice} />
                {skills.error && <p role="alert" style={{ color: '#c92a2a' }}>{skills.error}</p>}
                {!skills.data && !skills.error && <p className="mu">Loading…</p>}
                {skills.data && (
                    <table>
                        <thead>
                            <tr>
                                <th scope="col">Skill</th>
                                <th scope="col">Category</th>
                                <th scope="col">Status</th>
                                <th scope="col"><span style={{ position: 'absolute', left: -9999 }}>Actions</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {skills.data.map((s) => (
                                <tr key={s.skillId}>
                                    <td>{s.skillName}</td>
                                    <td>{s.category ?? '–'}</td>
                                    <td><span className={s.isActive ? 'chip ok' : 'chip'}>{s.isActive ? 'Active' : 'Inactive'}</span></td>
                                    <td>
                                        <button
                                            className="btn"
                                            onClick={() => {
                                                setNotice(null);
                                                setEditing(s);
                                                setFormVersion((v) => v + 1);
                                            }}
                                        >
                                            Edit
                                        </button>{' '}
                                        {s.isActive && (
                                            <button className="btn" disabled={busyId === s.skillId} onClick={() => deactivate(s)}>Deactivate</button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <SkillForm
                key={formVersion}
                initial={editing}
                onSaved={(text) => {
                    setNotice({ good: true, text });
                    setEditing(null);
                    setFormVersion((v) => v + 1);
                    skills.reload();
                }}
                onCancel={() => {
                    setEditing(null);
                    setFormVersion((v) => v + 1);
                }}
            />
        </div>
    );
}

type FormProps = { initial: Skill | null; onSaved: (text: string) => void; onCancel: () => void };

function SkillForm({ initial, onSaved, onCancel }: FormProps) {
    const [skillName, setSkillName] = useState(initial?.skillName ?? '');
    const [category, setCategory] = useState(initial?.category ?? '');
    const [isActive, setIsActive] = useState(initial?.isActive ?? true);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setError(null);
        setBusy(true);
        const body = JSON.stringify({ skillName: skillName.trim(), category: category.trim() || null, isActive });
        try {
            if (initial) {
                await api(`/api/skills/${initial.skillId}`, { method: 'PUT', body });
                onSaved(`${skillName.trim()} is updated.`);
            } else {
                await api('/api/skills', { method: 'POST', body });
                onSaved(`${skillName.trim()} is added.`);
            }
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="col card stack" style={{ flex: 2 }} onSubmit={submit}>
            <h2>{initial ? 'Edit skill' : 'Add a skill'}</h2>
            <Field label="Skill name" htmlFor="sk-name">
                <input id="sk-name" required value={skillName} onChange={(e) => setSkillName(e.target.value)} />
            </Field>
            <Field label="Category (optional)" htmlFor="sk-category">
                <input id="sk-category" placeholder="Database, Programming, Web…" value={category} onChange={(e) => setCategory(e.target.value)} />
            </Field>
            {initial && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                    <input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                    Active (can be added to jobs and profiles)
                </label>
            )}
            {error && <p role="alert" style={{ color: '#c92a2a' }}>{error}</p>}
            <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn p" type="submit" disabled={busy}>
                    {busy ? 'Saving…' : initial ? 'Save changes' : 'Add skill'}
                </button>
                {initial && <button className="btn" type="button" onClick={onCancel}>Cancel</button>}
            </div>
        </form>
    );
}