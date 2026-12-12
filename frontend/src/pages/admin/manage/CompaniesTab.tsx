import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../../api/client';
import type { Company } from '../../../api/types';
import Field from '../../../components/Field';
import NoticeLine, { type Notice } from '../../../components/NoticeLine';
import { useApi } from '../../../hooks/useApi';

export default function CompaniesTab() {
    const companies = useApi<Company[]>('/api/companies');
    const [formVersion, setFormVersion] = useState(0);
    const [notice, setNotice] = useState<Notice>(null);

    return (
        <div className="row">
            <div className="col card" style={{ flex: 3 }}>
                <h2>Companies</h2>
                <NoticeLine notice={notice} />
                {companies.error && <p role="alert" style={{ color: '#c92a2a' }}>{companies.error}</p>}
                {!companies.data && !companies.error && <p className="mu">Loading…</p>}
                {companies.data && (
                    <table>
                        <thead>
                            <tr>
                                <th scope="col">Company</th>
                                <th scope="col">Industry</th>
                                <th scope="col">Location</th>
                                <th scope="col">Website</th>
                            </tr>
                        </thead>
                        <tbody>
                            {companies.data.map((c) => (
                                <tr key={c.companyId}>
                                    <td>{c.companyName}</td>
                                    <td>{c.industry ?? '–'}</td>
                                    <td>{c.location}</td>
                                    <td><a href={c.website} target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//, '')}</a></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <CompanyForm
                key={formVersion}
                onSaved={(text) => {
                    setNotice({ good: true, text });
                    setFormVersion((v) => v + 1);
                    companies.reload();
                }}
            />
        </div>
    );
}

function CompanyForm({ onSaved }: { onSaved: (text: string) => void }) {
    const [companyName, setCompanyName] = useState('');
    const [industry, setIndustry] = useState('');
    const [location, setLocation] = useState('');
    const [website, setWebsite] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setError(null);
        setBusy(true);
        try {
            await api('/api/companies', {
                method: 'POST',
                body: JSON.stringify({
                    companyName: companyName.trim(),
                    industry: industry.trim() || null,
                    location: location.trim(),
                    website: website.trim(),
                }),
            });
            onSaved(`${companyName.trim()} is added.`);
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="col card stack" style={{ flex: 2 }} onSubmit={submit}>
            <h2>Add a company</h2>
            <Field label="Company name" htmlFor="co-name">
                <input id="co-name" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </Field>
            <Field label="Industry (optional)" htmlFor="co-industry">
                <input id="co-industry" value={industry} onChange={(e) => setIndustry(e.target.value)} />
            </Field>
            <Field label="Location" htmlFor="co-location">
                <input id="co-location" required value={location} onChange={(e) => setLocation(e.target.value)} />
            </Field>
            <Field label="Website" htmlFor="co-website">
                <input id="co-website" type="url" required placeholder="https://" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </Field>
            {error && <p role="alert" style={{ color: '#c92a2a' }}>{error}</p>}
            <div><button className="btn p" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add company'}</button></div>
        </form>
    );
}