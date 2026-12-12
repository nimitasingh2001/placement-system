import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../../api/client';
import type { Paged, StudentListItem } from '../../../api/types';
import Field from '../../../components/Field';
import NoticeLine, { type Notice } from '../../../components/NoticeLine';
import { useApi } from '../../../hooks/useApi';

const PAGE_SIZE = 10;

export default function StudentsTab() {
    const [searchText, setSearchText] = useState('');   // what is typed in the box
    const [query, setQuery] = useState('');             // what was actually searched for
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<StudentListItem | null>(null);
    const [formVersion, setFormVersion] = useState(0);
    const [notice, setNotice] = useState<Notice>(null);
    const [busyId, setBusyId] = useState<number | null>(null);

    const path = `/api/students?page=${page}&pageSize=${PAGE_SIZE}${query ? `&search=${encodeURIComponent(query)}` : ''}`;
    const students = useApi<Paged<StudentListItem>>(path);

    const data = students.data;
    const pages = data ? Math.max(1, Math.ceil(data.totalCount / PAGE_SIZE)) : 1;

    async function deactivate(student: StudentListItem) {
        const name = `${student.firstName} ${student.lastName ?? ''}`.trim();
        if (!window.confirm(`Deactivate ${name}? They won't be able to log in or apply, but their history is kept.`)) return;
        setBusyId(student.studentId);
        setNotice(null);
        try {
            await api(`/api/students/${student.studentId}`, { method: 'DELETE' });
            setNotice({ good: true, text: `${name} is deactivated.` });
            students.reload();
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
        students.reload();
    }

    return (
        <div className="row">
            <div className="col card" style={{ flex: 3 }}>
                <h2>Students</h2>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setQuery(searchText.trim());
                        setPage(1);
                    }}
                    style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10, marginBottom: 12 }}
                >
                    <input
                        aria-label="Search students"
                        placeholder="Search by name, roll number or email"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                    />
                    <button className="btn p" type="submit">Search</button>
                    {query && (
                        <button
                            className="btn"
                            type="button"
                            onClick={() => {
                                setSearchText('');
                                setQuery('');
                                setPage(1);
                            }}
                        >
                            Clear
                        </button>
                    )}
                </form>

                <NoticeLine notice={notice} />
                {students.error && <p role="alert" style={{ color: '#c92a2a' }}>{students.error}</p>}
                {!data && !students.error && <p className="mu">Loading…</p>}

                {data && (
                    <>
                        {data.items.length === 0 ? (
                            <p>No students match that search.</p>
                        ) : (
                            <table>
                                <thead>
                                    <tr>
                                        <th scope="col">Roll no</th>
                                        <th scope="col">Name</th>
                                        <th scope="col">Batch</th>
                                        <th scope="col">CGPA</th>
                                        <th scope="col">Account</th>
                                        <th scope="col"><span style={{ position: 'absolute', left: -9999 }}>Actions</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.items.map((s) => (
                                        <tr key={s.studentId}>
                                            <td>{s.rollNo}</td>
                                            <td>
                                                {s.firstName} {s.lastName}
                                                {!s.isActive && <span className="chip bad" style={{ marginLeft: 8 }}>Inactive</span>}
                                            </td>
                                            <td>{s.graduationYear}</td>
                                            <td>{s.cgpa.toFixed(2)}</td>
                                            <td>
                                                <span className={s.hasAccount ? 'chip ok' : 'chip'}>{s.hasAccount ? 'Registered' : 'Not yet'}</span>
                                            </td>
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
                                                    <button className="btn" disabled={busyId === s.studentId} onClick={() => deactivate(s)}>
                                                        Deactivate
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}>
                            <button className="btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                            <span className="mu">Page {page} of {pages} · {data.totalCount} students</span>
                            <button className="btn" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
                        </div>
                    </>
                )}
            </div>

            <StudentForm
                key={formVersion}
                initial={editing}
                onSaved={afterSave}
                onCancel={() => {
                    setEditing(null);
                    setFormVersion((v) => v + 1);
                }}
            />
        </div>
    );
}

type FormProps = { initial: StudentListItem | null; onSaved: (text: string) => void; onCancel: () => void };

function StudentForm({ initial, onSaved, onCancel }: FormProps) {
    const [rollNo, setRollNo] = useState(initial?.rollNo ?? '');
    const [firstName, setFirstName] = useState(initial?.firstName ?? '');
    const [lastName, setLastName] = useState(initial?.lastName ?? '');
    const [email, setEmail] = useState(initial?.email ?? '');
    const [phone, setPhone] = useState(initial?.phone ?? '');
    const [course, setCourse] = useState(initial?.course ?? 'MCA');
    const [cgpa, setCgpa] = useState(initial ? String(initial.cgpa) : '');
    const [graduationYear, setGraduationYear] = useState(
        initial ? String(initial.graduationYear) : String(new Date().getFullYear()),
    );
    const [isActive, setIsActive] = useState(initial?.isActive ?? true);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // the login email must not drift away from the college record once the student has registered
    const emailLocked = initial?.hasAccount ?? false;

    async function submit(event: FormEvent) {
        event.preventDefault();
        setError(null);
        setBusy(true);

        const body = JSON.stringify({
            rollNo: rollNo.trim(),
            firstName: firstName.trim(),
            lastName: lastName.trim() || null,
            email: email.trim(),
            phone: phone.trim(),
            course: course.trim(),
            cgpa: Number(cgpa),
            graduationYear: Number(graduationYear),
            isActive,
        });
        const name = `${firstName.trim()} ${lastName.trim()}`.trim();

        try {
            if (initial) {
                await api(`/api/students/${initial.studentId}`, { method: 'PUT', body });
                onSaved(`${name} is updated.`);
            } else {
                await api('/api/students', { method: 'POST', body });
                onSaved(`${name} is added. They can now create their account with their roll number and email.`);
            }
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="col card stack" style={{ flex: 2 }} onSubmit={submit}>
            <h2>{initial ? 'Edit student' : 'Add a student'}</h2>
            <div className="two">
                <Field label="Roll number" htmlFor="st-roll">
                    <input id="st-roll" required value={rollNo} onChange={(e) => setRollNo(e.target.value)} />
                </Field>
                <Field label="Course" htmlFor="st-course">
                    <input id="st-course" required value={course} onChange={(e) => setCourse(e.target.value)} />
                </Field>
            </div>
            <div className="two">
                <Field label="First name" htmlFor="st-first">
                    <input id="st-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                </Field>
                <Field label="Last name (optional)" htmlFor="st-last">
                    <input id="st-last" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                </Field>
            </div>
            <Field label="Email" htmlFor="st-email">
                <input id="st-email" type="email" required disabled={emailLocked} value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            {emailLocked && <p className="mu">Locked, because this student already has a login.</p>}
            <Field label="Phone" htmlFor="st-phone">
                <input id="st-phone" inputMode="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <div className="two">
                <Field label="CGPA" htmlFor="st-cgpa">
                    <input id="st-cgpa" type="number" step="0.01" min="0" max="10" required value={cgpa} onChange={(e) => setCgpa(e.target.value)} />
                </Field>
                <Field label="Graduation year" htmlFor="st-year">
                    <input id="st-year" type="number" min="2000" max="2100" required value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} />
                </Field>
            </div>
            {initial && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                    <input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                    Active (can log in and apply)
                </label>
            )}

            {error && <p role="alert" style={{ color: '#c92a2a' }}>{error}</p>}
            <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn p" type="submit" disabled={busy}>
                    {busy ? 'Saving…' : initial ? 'Save changes' : 'Add student'}
                </button>
                {initial && <button className="btn" type="button" onClick={onCancel}>Cancel</button>}
            </div>
        </form>
    );
}