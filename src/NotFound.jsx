import { useNavigate } from 'react-router-dom';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div style={{ textAlign: 'center', padding: '50px' }}>
      <h1>404</h1>
      <p>Page Not Found</p>
      <button onClick={() => navigate('/lipsync')}>Home</button>
    </div>
  );
}
