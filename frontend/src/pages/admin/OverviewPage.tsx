import { useState } from 'react';
import { api, errorMessage } from '../../api/client';
import type {
    ApplicationRow,
    ApplicationStatus,
    BatchStats,
    CompanyHiring,
    JobListItem,
    Paged,
    StatusCount,
} from '../../api/types';
import { useApi } from '../../hooks/useApi';
import { formatLpa, greeting } from '../../lib/format';

type WaitingStatus = 'Applied' | 'Shortlisted' | 'Interview';

function setStatus(applicationId: number, status: ApplicationStatus) {
    return api(`/api/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
    });
}

// what the main button does at each stage
const nextStep: Record<WaitingStatus, { label: string; done: string; run: (id: number) => Promise<unknown> }> = {
    Applied: { label: 'Shortlist', done: 'is shortlisted', run: (id) => setStatus(id, 'Shortlisted') },
    Shortlisted: { label: 'Interview', done: 'moves on to the interview', run: (id) => setStatus(id, 'Interview') },
    Interview: {
        label: 'Select',
        done: 'is selected',
        run: (id) => api(`/api/applications/${id}/select`, { method: 'POST', body: JSON.stringify({}) }),
    },
};

const stageChip: Record<WaitingStatus, string> = {
    Applied: 'chip',
    Shortlisted: 'chip in',
    Interview: 'chip no',
};

export default function OverviewPage() {
    const stats = useApi<BatchStats[]>('/api/dashboard/batch-stats');
    const funnel = useApi<StatusCount[]>('/api/dashboard/application-funnel');
    const hiring = useApi<CompanyHiring[]>('/api/dashboard/company-hiring');
    const openJobs = useApi<Paged<JobListItem>>('/api/jobs?status=Open&pageSize=1');
    const interview = useApi<Paged<ApplicationRow>>('/api/applications?status=Interview&pageSize=100');
    const shortlisted = useApi<Paged<ApplicationRow>>('/api/applications?status=Shortlisted&pageSize=100');
    const applied = useApi<Paged<ApplicationRow>>('/api/applications?status=Applied&pageSize=100');

    const [busyId, setBusyId] = useState<number | null>(null);
    const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);

    const requests = [stats, funnel, hiring, openJobs, interview, shortlisted, applied];
    const failure = requests.find((r) => r.error)?.error;

    if (failure) {
        return <div className="wrap"><p role="alert" style={{ color: '#c92a2a' }}>{failure}</p></div>;
    }
    if (!stats.data || !funnel.data || !hiring.data || !openJobs.data || !interview.data || !shortlisted.data || !applied.data) {
        return <div className="wrap"><p className="mu">Loading the numbers…</p></div>;
    }

    // numbers worked out from what is already loaded
    const totalStudents = stats.data.reduce((n, b) => n + b.totalStudents, 0);
    const placed = stats.data.reduce((n, b) => n + b.placedCount, 0);
    const placedPct = totalStudents === 0 ? 0 : Math.round((placed * 100) / totalStudents);
    const inProgress = funnel.data
        .filter((s) => s.status === 'Applied' || s.status === 'Shortlisted' || s.status === 'Interview')
        .reduce((n, s) => n + s.count, 0);

    // most urgent first: interviews to decide, then shortlisted, then new applications
    const waiting = [...interview.data.items, ...shortlisted.data.items, ...applied.data.items];
    const waitingTotal = interview.data.totalCount + shortlisted.data.totalCount + applied.data.totalCount;
    const shown = waiting.slice(0, 8);

    function reloadAll() {
        requests.forEach((r) => r.reload());
    }

    async function act(row: ApplicationRow, kind: 'next' | 'reject') {
        const step = nextStep[row.status as WaitingStatus];
        if (kind === 'reject' && !window.confirm(`Reject ${row.studentName} for ${row.jobTitle}? This can't be undone.`)) {
            return;
        }
        setBusyId(row.applicationId);
        setMessage(null);
        try {
            if (kind === 'reject') {
                await setStatus(row.applicationId, 'Rejected');
                setMessage({ good: true, text: `${row.studentName} was rejected for ${row.jobTitle}.` });
            } else {
                await step.run(row.applicationId);
                setMessage({ good: true, text: `${row.studentName} ${step.done} (${row.jobTitle}).` });
            }
            reloadAll();
        } catch (e) {
            setMessage({ good: false, text: errorMessage(e) });   // for example: "The application was changed by someone else..."
            reloadAll();                                          // show the real, current state
        } finally {
            setBusyId(null);
        }
    }

    return (
        <div className="wrap">
            <h1>{greeting()}, Placement Office</h1>
            <p className="mu">Here is where placements stand today.</p>

            <div className="grid4" style={{ marginTop: 22 }}>
                <div className="card"><div className="big">{totalStudents}</div><p className="mu">Students</p></div>
                <div className="card"><div className="big">{placed}</div><p className="mu">Placed ({placedPct}%)</p></div>
                <div className="card"><div className="big">{openJobs.data.totalCount}</div><p className="mu">Open jobs</p></div>
                <div className="card"><div className="big">{inProgress}</div><p className="mu">Applications in progress</p></div>
            </div>

            <div className="row" style={{ marginTop: 20 }}>
                <div className="col card" style={{ flex: 2 }}>
                    <h2>Waiting on you</h2>
                    {message && (
                        <p role="status" style={{ color: message.good ? '#237a35' : '#c92a2a', marginBottom: 10 }}>{message.text}</p>
                    )}
                    {shown.length === 0 ? (
                        <p>Nothing is waiting on you right now. Nice.</p>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th scope="col">Student</th>
                                    <th scope="col">Job</th>
                                    <th scope="col">Stage</th>
                                    <th scope="col">Next step</th>
                                </tr>
                            </thead>
                            <tbody>
                                {shown.map((row) => {
                                    const status = row.status as WaitingStatus;
                                    const busy = busyId === row.applicationId;
                                    return (
                                        <tr key={row.applicationId}>
                                            <td>{row.studentName}</td>
                                            <td>{row.jobTitle}</td>
                                            <td><span className={stageChip[status]}>{status}</span></td>
                                            <td>
                                                <button className="btn p" disabled={busyId !== null} onClick={() => act(row, 'next')}>
                                                    {busy ? 'Working…' : nextStep[status].label}
                                                </button>{' '}
                                                <button className="btn" disabled={busyId !== null} onClick={() => act(row, 'reject')}>Reject</button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                    {waitingTotal > shown.length && (
                        <p className="mu" style={{ marginTop: 10 }}>Showing {shown.length} of {waitingTotal}</p>
                    )}
                </div>

                <div className="col stack">
                    <div className="card">
                        <h2>Placed by batch</h2>
                        {stats.data.map((b) => (
                            <div className="bar" key={b.graduationYear}>
                                <span>{b.graduationYear}</span>
                                <div style={{ flex: 1, background: '#e3e6ee', borderRadius: 6 }}>
                                    <i style={{ width: `${b.placementPct ?? 0}%` }} />
                                </div>
                                <b>{b.placedCount} of {b.totalStudents}</b>
                            </div>
                        ))}
                    </div>
                    <div className="card">
                        <h2>Who is hiring</h2>
                        {hiring.data.length === 0 && <p className="mu">No offers yet.</p>}
                        {hiring.data.slice(0, 3).map((h) => (
                            <p key={h.companyId}>
                                {h.companyName} · {h.hires} {h.hires === 1 ? 'offer' : 'offers'}
                                {h.avgPackageLpa ? ` · avg ${formatLpa(h.avgPackageLpa)}` : ''}
                            </p>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}