import { useSearchParams } from 'react-router';
import JobsTab from './manage/JobsTab';

const TABS = [
  { id: 'jobs', label: 'Jobs' },
  { id: 'students', label: 'Students' },
  { id: 'companies', label: 'Companies' },
  { id: 'skills', label: 'Skills' },
] as const;

export default function ManagePage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'jobs';   // unknown value: fall back to jobs

  return (
    <div className="wrap">
      <h1>Manage</h1>
      <div className="tabs" role="tablist" aria-label="What to manage">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            aria-selected={t.id === tab}
            aria-controls="tab-panel"
            className={`tab${t.id === tab ? ' on' : ''}`}
            onClick={() => setParams({ tab: t.id })}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
        {tab === 'jobs' ? <JobsTab /> : <p className="mu">The {tab} tab is coming in the next step.</p>}
      </div>
    </div>
  );
}