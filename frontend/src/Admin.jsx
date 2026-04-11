import { useState, useEffect, useCallback } from 'react';
import { fetchFlights, createFlight, createDeal, getActiveDeals } from './api';

export default function Admin() {
    const [flights, setFlights] = useState([]);
    
    // Flight Form
    const [src, setSrc] = useState('');
    const [dest, setDest] = useState('');
    const [depTime, setDepTime] = useState('');
    const [arrTime, setArrTime] = useState('');
    const [price, setPrice] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // Deal Form
    const [flightId, setFlightId] = useState('');
    const [discount, setDiscount] = useState('');
    const [duration, setDuration] = useState('1');
    const [activeDeals, setActiveDeals] = useState([]);
    const [isCreatingDeal, setIsCreatingDeal] = useState(false);
    const [error, setError] = useState('');

    const loadFlights = useCallback(() => fetchFlights()
        .then(data => {
            setFlights(data);
            if (data.length > 0) {
                setFlightId(prev => prev || data[0].id);
            }
        })
        .catch(err => {
            console.error(err);
            setError(err.message || 'Failed to load flights.');
        }), []);

    const loadDeals = useCallback(() => getActiveDeals()
        .then(data => setActiveDeals(data))
        .catch(err => {
            console.error(err);
            setError(err.message || 'Failed to load active deals.');
        }), []);

    useEffect(() => {
        loadFlights();
        loadDeals();
        const interval = setInterval(loadDeals, 10000); // refresh deals every 10s
        return () => clearInterval(interval);
    }, [loadFlights, loadDeals]);

    const handleAddFlight = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        setError('');
        try {
            await createFlight({
                source: src.toUpperCase(),
                destination: dest.toUpperCase(),
                departureTime: depTime,
                arrivalTime: arrTime,
                price: parseFloat(price)
            });
            setSrc(''); setDest(''); setDepTime(''); setArrTime(''); setPrice('');
            alert('Flight successfully added');
            loadFlights();
        } catch(err) {
            console.error(err);
            setError(err.message || 'Error adding flight');
        } finally {
            setIsSaving(false);
        }
    };

    const handleAddDeal = async (e) => {
        e.preventDefault();
        setIsCreatingDeal(true);
        setError('');
        try {
            await createDeal({
                flightId: parseInt(flightId),
                discountPercentage: parseFloat(discount),
                durationMinutes: parseInt(duration)
            });
            setDiscount(''); setDuration('1');
            alert('Flash Deal Sent successfully!');
            loadDeals();
        } catch(err) {
            console.error(err);
            setError(err.message || 'Error creating deal');
        } finally {
            setIsCreatingDeal(false);
        }
    };

    return (
        <div className="fade-in">
            <div style={{ marginBottom: '32px' }}>
                <h2>Admin Dashboard</h2>
                <p style={{ color: 'var(--text-muted)' }}>Manage flights and promotional campaigns</p>
            </div>

            {error && (
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--danger)', padding: '12px', borderRadius: '12px', marginBottom: '24px', textAlign: 'center', fontSize: '0.9rem' }}>
                    {error}
                </div>
            )}

            <div className="admin-grid">
                <div className="glass-panel" style={{ padding: '32px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                        <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '8px', borderRadius: '8px', color: 'var(--primary)' }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                            </svg>
                        </div>
                        <h3 style={{ margin: 0 }}>Add New Flight</h3>
                    </div>
                    
                    <form onSubmit={handleAddFlight}>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Source (Code)</label>
                                <input type="text" placeholder="e.g. DEL" value={src} onChange={e=>setSrc(e.target.value)} required />
                            </div>
                            <div className="form-group">
                                <label>Destination (Code)</label>
                                <input type="text" placeholder="e.g. BOM" value={dest} onChange={e=>setDest(e.target.value)} required />
                            </div>
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Departure Time</label>
                                <input type="datetime-local" value={depTime} onChange={e=>setDepTime(e.target.value)} required />
                            </div>
                            <div className="form-group">
                                <label>Arrival Time</label>
                                <input type="datetime-local" value={arrTime} onChange={e=>setArrTime(e.target.value)} required />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Base Price (₹)</label>
                            <input type="number" step="0.01" placeholder="5000.00" value={price} onChange={e=>setPrice(e.target.value)} required />
                        </div>
                        <button type="submit" className="primary" style={{ width: '100%' }} disabled={isSaving}>
                            {isSaving ? 'Saving...' : 'Create Scheduled Flight'}
                        </button>
                    </form>
                </div>

                <div className="glass-panel" style={{ padding: '32px', borderLeft: '3px solid var(--secondary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                        <div style={{ background: 'rgba(236, 72, 153, 0.1)', padding: '8px', borderRadius: '8px', color: '#ec4899' }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                            </svg>
                        </div>
                        <div>
                            <h3 style={{ margin: 0 }}>Flash Deals Studio</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '4px 0 0' }}>Launch timed campaigns to boost bookings</p>
                        </div>
                    </div>
                    
                    <form onSubmit={handleAddDeal} style={{ marginBottom: '32px' }}>
                        <div className="form-group">
                            <label>Target Flight</label>
                            <select value={flightId} onChange={e=>setFlightId(e.target.value)} required>
                                <option value="" disabled>Select a flight</option>
                                {flights.map(f => (
                                    <option key={f.id} value={f.id}>{f.source} → {f.destination} (₹{f.price})</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Discount (%)</label>
                                <input type="number" placeholder="25" min="1" max="99" value={discount} onChange={e=>setDiscount(e.target.value)} required />
                            </div>
                            <div className="form-group">
                                <label>Duration (Minutes)</label>
                                <select value={duration} onChange={e=>setDuration(e.target.value)}>
                                    <option value="1">1 Minute (Flash Demo)</option>
                                    <option value="2">2 Minutes</option>
                                    <option value="5">5 Minutes</option>
                                    <option value="15">15 Minutes</option>
                                    <option value="60">1 Hour</option>
                                </select>
                            </div>
                        </div>
                        <button type="submit" className="primary" style={{ width: '100%', background: 'linear-gradient(135deg, #ec4899, #8b5cf6)' }} disabled={isCreatingDeal}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
                            </svg>
                            {isCreatingDeal ? 'Launching...' : 'Extradite Deal'}
                        </button>
                    </form>

                    <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '24px' }}>
                        <h4 style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            Live Deals 
                            <span className="badge" style={{ background: activeDeals.length > 0 ? 'rgba(16, 185, 129, 0.2)' : '', color: activeDeals.length > 0 ? '#34d399' : '' }}>
                                {activeDeals.length} Active
                            </span>
                        </h4>
                        
                        {activeDeals.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {activeDeals.map(d => (
                                    <div key={d.id} style={{ padding: '16px', background: 'rgba(0,0,0,0.2)', borderRadius: '12px', border: '1px solid rgba(236, 72, 153, 0.2)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <strong style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {d.flight.source} 
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                                                {d.flight.destination}
                                            </strong>
                                            <span className="badge deal">{d.discountPercentage}% OFF</span> 
                                        </div>
                                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                            Expires {new Date(d.endTime).toLocaleTimeString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.9rem', textAlign: 'center', padding: '16px 0' }}>
                                No active deals available.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
