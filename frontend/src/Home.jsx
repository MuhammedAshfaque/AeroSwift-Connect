import { useState } from 'react';
import { searchRoutes, createBooking } from './api';
import { useNavigate } from 'react-router-dom';

export default function Home({ user }) {
    const [source, setSource] = useState('');
    const [destination, setDestination] = useState('');
    const [routes, setRoutes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!source || !destination) return;
        setLoading(true);
        setSearched(true);
        setError('');
        try {
            const data = await searchRoutes(source, destination);
            setRoutes(data);
        } catch(err) {
            console.error(err);
            setError(err.message || 'Failed to search routes.');
        } finally {
            setLoading(false);
        }
    };

    const handleBook = async (route) => {
        if(!user || !user.token) {
            alert('Please login to book a flight.');
            navigate('/login');
            return;
        }
        setError('');
        try {
            const flightIds = route.flights.map(f => f.id);
            await createBooking({ flightIds });
            alert('Booking successful!');
            navigate('/history');
        } catch(err) {
            console.error(err);
            setError(err.message || 'Failed to book.');
        }
    };

    return (
        <div className="fade-in">
            <section className="hero">
                <h2>Elevate Your Journey</h2>
                <p>Discover the world with AeroSwift. Seamless booking, unparalleled comfort, and flash deals to your next dream destination.</p>
            </section>

            <form className="search-box" onSubmit={handleSearch}>
                <div className="form-group">
                    <input 
                        value={source} 
                        onChange={e => setSource(e.target.value.toUpperCase())} 
                        placeholder="From (e.g. DEL)" 
                        required 
                    />
                </div>
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px', color: '#64748b'}}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                </div>
                <div className="form-group">
                    <input 
                        value={destination} 
                        onChange={e => setDestination(e.target.value.toUpperCase())} 
                        placeholder="To (e.g. BOM)" 
                        required 
                    />
                </div>
                <button type="submit" className="primary" disabled={loading}>
                    {loading ? (
                        <>
                            <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{animation: 'spin 1s linear infinite'}}>
                                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                            </svg>
                            Searching...
                        </>
                    ) : 'Find Flights'}
                </button>
            </form>

            {error && (
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--danger)', padding: '12px', borderRadius: '12px', marginTop: '20px', textAlign: 'center', fontSize: '0.95rem' }}>
                    {error}
                </div>
            )}

            <div style={{ marginTop: '20px' }}>
                {routes.length > 0 ? (
                    routes.map((route, idx) => {
                        const baseTotal = route.flights.reduce((sum, f) => sum + f.price, 0);
                        const discountPercentage = baseTotal > route.totalCost ? Math.round(((baseTotal - route.totalCost) / baseTotal) * 100) : 0;
                        const durationHrs = Math.floor(Math.random() * 3) + 2; // Mock duration
                        const isDeal = discountPercentage > 0;
                        
                        return (
                            <div key={idx} className="ticket">
                                {isDeal && (
                                    <div className="flash-deal-banner">
                                        ⚡ FLASH DEAL: {discountPercentage}% OFF APPLIED ⚡
                                    </div>
                                )}
                                <div className="ticket-main" style={{ paddingTop: isDeal ? '48px' : '32px' }}>
                                    <div className="route-header">
                                        <div>
                                            <div className="city-code">{route.flights[0].source}</div>
                                            <div className="city-name" title={route.flights[0].source}>Departure</div>
                                        </div>
                                        <div className="flight-path">
                                            <div className="duration-badge">~{durationHrs}h {route.stops > 0 ? `· ${route.stops} stop` : '· Direct'}</div>
                                            <div className="airplane-icon">
                                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.2L7 17l-3-1-2 2 4.5 1.5L12 24l2-2-1-3 3.8-2 3.8 6c.4.2.8-.2.6-.6z"/>
                                                </svg>
                                            </div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div className="city-code">{route.flights[route.flights.length - 1].destination}</div>
                                            <div className="city-name" title={route.flights[route.flights.length - 1].destination}>Arrival</div>
                                        </div>
                                    </div>
                                    
                                    <div className="flight-details">
                                        {route.flights.map((f, i) => (
                                            <div key={i} className="flight-step">
                                                <div>Flight <span>{f.id}</span> · {f.source} to {f.destination}</div>
                                                <div>{new Date(f.departureTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} · Base: ₹{f.price.toFixed(2)}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="ticket-side">
                                    <div className="text-center" style={{ width: '100%' }}>
                                        {isDeal && (
                                            <div className="price-strike">₹{baseTotal.toFixed(2)}</div>
                                        )}
                                        <div className="price-main">₹{route.totalCost.toFixed(2)}</div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '24px' }}>Per Passenger</div>
                                        <button className="primary" style={{ width: '100%' }} onClick={() => handleBook(route)}>
                                            Book Now
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })
                ) : (
                    searched && !loading && (
                        <div className="glass-panel text-center mt-8">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 auto 16px' }}>
                                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                                <polyline points="3.29 7 12 12 20.71 7"></polyline>
                                <line x1="12" y1="22" x2="12" y2="12"></line>
                            </svg>
                            <h3>No routes found</h3>
                            <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>We couldn't find any flights for this route on our current schedule.</p>
                        </div>
                    )
                )}
            </div>
            <style>{`
                @keyframes spin { 100% { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
}
