export default function LoadingScreen() {
  return (
    <div className="loading" style={{ height: '100vh', flexDirection: 'column', gap: '16px' }}>
      <div className="spinner"></div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Loading...</p>
    </div>
  );
}
