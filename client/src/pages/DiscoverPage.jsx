import BottomNav from '../components/Common/BottomNav';
import { FiCompass } from 'react-icons/fi';

export default function DiscoverPage() {
  return (
    <div className="page">
      <div className="page-header">
        <h1>Discover</h1>
      </div>

      <div className="page-content">
        <div className="empty-state" style={{ flex: 1, minHeight: '60vh' }}>
          <FiCompass size={64} style={{ opacity: 0.3 }} />
          <h3>Discover</h3>
          <p>Exciting features coming soon!</p>
          <div style={{
            marginTop: 20, padding: '16px 24px', backgroundColor: 'var(--primary-light)',
            borderRadius: 'var(--radius)', color: 'var(--primary)', fontSize: 13,
            lineHeight: 1.6, textAlign: 'left',
          }}>
            <strong>Coming soon:</strong>
            <ul style={{ marginTop: 8, paddingLeft: 16 }}>
              <li>Moments / Social Feed</li>
              <li>Voice & Video Calls</li>
              <li>Stories & Status Updates</li>
              <li>Nearby People</li>
              <li>Mini Programs</li>
            </ul>
          </div>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
