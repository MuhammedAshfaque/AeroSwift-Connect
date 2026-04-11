import { useState, useEffect } from 'react';
import { getBookingHistory } from './api';

export default function BookingHistory({ userEmail }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (userEmail) {
            getBookingHistory(userEmail)
                .then(data => {
                    setBookings(data);
                    setError('');
                    setLoading(false);
                })
                .catch(err => {
                    console.error(err);
                    setError(err.message || 'Failed to load booking history');
                    setLoading(false);
                });
        }
    }, [userEmail]);

    return (
        <div className="glass-panel fade-in">
            <h2 style={{ marginBottom: '8px', fontSize: '2rem' }}>Booking History</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>View all your past and upcoming flights</p>

            {error && (
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--danger)', padding: '12px', borderRadius: '12px', marginBottom: '24px', textAlign: 'center', fontSize: '0.9rem' }}>
                    {error}
                </div>
            )}

            {loading ? (
                <div className="text-center mt-8">
                    <p style={{ color: 'var(--text-muted)' }}>Loading your flights...</p>
                </div>
            ) : bookings.length > 0 ? (
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Booking ID</th>
                                <th>Date Booked</th>
                                <th>Flight Details</th>
                                <th>Total Paid</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bookings.map(b => (
                                <tr key={b.id}>
                                    <td><span style={{ fontFamily: 'Outfit', fontWeight: '600' }}>#{b.id}</span></td>
                                    <td>
                                        <div style={{ color: 'var(--text-main)' }}>{new Date(b.bookingDate).toLocaleDateString()}</div>
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(b.bookingDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                                    </td>
                                    <td>
                                        <div style={{ fontWeight: '500' }}>
                                            {b.flights.map(f => `${f.source} → ${f.destination}`).join(' ➡ ')}
                                        </div>
                                    </td>
                                    <td><span style={{ color: 'var(--accent)', fontWeight: '600' }}>₹{b.totalPrice.toFixed(2)}</span></td>
                                    <td><span className="badge">Confirmed</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : !error ? (
                <div className="text-center mt-8 p-8" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--glass-border)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 auto 16px' }}>
                        <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
                        <line x1="2" y1="10" x2="22" y2="10"></line>
                        <line x1="6" y1="14" x2="6" y2="14"></line>
                    </svg>
                    <h3 style={{ marginBottom: '8px' }}>No bookings yet</h3>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>You haven't booked any flights with us yet.</p>
                </div>
            ) : null}
        </div>
    );
}
