import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '20px'
    }}>
      <h1 style={{ fontSize: '72px', color: 'var(--primary-color)', marginBottom: '10px' }}>404</h1>
      <h2 style={{ marginBottom: '10px' }}>Page Not Found</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
        The page you are looking for does not exist.
      </p>
      <Link to="/login" className="btn btn-primary">
        Go to Login
      </Link>
    </div>
  );
};

export default NotFound;