import { Routes, Route, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import Home from './Home';
import Admin from './Admin';
import BookingHistory from './BookingHistory';
import Login from './Login';
import Register from './Register';
import { useState, useEffect } from 'react';

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem('user');
      setUser(null);
      navigate('/login', { replace: true });
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  return (
    <>
      <header>
        <Link to="/" className="logo-container">
          <div className="logo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.2L7 17l-3-1-2 2 4.5 1.5L12 24l2-2-1-3 3.8-2 3.8 6c.4.2.8-.2.6-.6z"/>
            </svg>
          </div>
          <h1>AeroSwift</h1>
        </Link>
        <div style={{display: 'flex', alignItems: 'center'}}>
          <nav>
            <Link to="/" className={location.pathname === '/' ? 'active' : ''}>Home</Link>
            {user && <Link to="/history" className={location.pathname === '/history' ? 'active' : ''}>My Bookings</Link>}
            {user?.role === 'ADMIN' && <Link to="/admin" className={location.pathname === '/admin' ? 'active' : ''}>Admin Panel</Link>}
            
            {user ? (
              <div className="user-profile">
                <div className="user-greeting">Hi, <span>{user.name.split(' ')[0]}</span></div>
                <button onClick={handleLogout} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>Logout</button>
              </div>
            ) : (
              <div className="user-profile">
                <Link to="/login" className={location.pathname === '/login' ? 'active' : ''}>Log In</Link>
                <Link to="/register"><button className="primary" style={{ padding: '8px 16px', fontSize: '0.85rem', marginLeft: '8px' }}>Sign Up</button></Link>
              </div>
            )}
          </nav>
        </div>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route path="/admin" element={user?.role === 'ADMIN' ? <Admin /> : <Navigate to="/" />} />
          <Route path="/history" element={user ? <BookingHistory userEmail={user.email} /> : <Navigate to="/login" />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
