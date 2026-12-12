import { Link } from 'react-router';
import { useAuth } from '../auth/context';

export default function NotFoundPage() {
    const { session } = useAuth();

    return (
        <div className="wrap">
            <div className="card stack" style={{ maxWidth: 520, margin: '40px auto' }}>
                <h1>We couldn't find that page</h1>
                <p className="mu">The address may be mistyped, or the page may have moved.</p>
                <div>
                    <Link className="btn p" to="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
                        {session ? 'Back to my home' : 'Go to log in'}
                    </Link>
                </div>
            </div>
        </div>
    );
}