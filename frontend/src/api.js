function normalizeApiUrl(rawUrl) {
    if (!rawUrl) return 'http://localhost:8080/api';
    const trimmed = rawUrl.trim().replace(/\/+$/, '');
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return withProtocol.endsWith('/api') ? withProtocol : `${withProtocol}/api`;
}

const API_URL = normalizeApiUrl(import.meta.env.VITE_API_URL);

function getAuthHeaders(extraHeaders = {}) {
    try {
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
            const parsed = JSON.parse(savedUser);
            if (parsed?.token) {
                return { ...extraHeaders, Authorization: `Bearer ${parsed.token}` };
            }
        }
    } catch {
        localStorage.removeItem('user');
    }
    return extraHeaders;
}

async function requestJson(path, options = {}, errorMessage = 'Request failed', includeAuth = true) {
    const headers = includeAuth ? getAuthHeaders(options.headers || {}) : (options.headers || {});
    const res = await fetch(`${API_URL}${path}`, { ...options, headers });

    if (!res.ok) {
        let serverMessage = errorMessage;
        try {
            const errBody = await res.json();
            if (errBody?.message) serverMessage = errBody.message;
        } catch {
            // Keep fallback error message
        }

        if (res.status === 401 && includeAuth) {
            localStorage.removeItem('user');
            window.dispatchEvent(new CustomEvent('auth:unauthorized'));
            throw new Error(serverMessage || 'Session expired. Please log in again.');
        }

        if (res.status === 403) {
            throw new Error(serverMessage || 'Access denied.');
        }

        throw new Error(serverMessage);
    }

    return res.json();
}

export const login = (credentials) =>
    requestJson('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
    }, 'Invalid credentials', false);

export const register = (userData) =>
    requestJson('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
    }, 'Registration failed. Email might already exist.', false);

export const fetchFlights = () => requestJson('/flights', {}, 'Failed to fetch flights', false);

export const searchRoutes = (source, destination) =>
    requestJson(`/flights/search?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}`, {}, 'Failed to search routes', false);

export const createFlight = (flight) =>
    requestJson('/flights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(flight)
    }, 'Error adding flight');

export const createDeal = (deal) =>
    requestJson('/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deal)
    }, 'Error creating deal');

export const getActiveDeals = () => requestJson('/deals/active', {}, 'Failed to fetch active deals', false);

export const createBooking = (booking) =>
    requestJson('/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
    }, 'Failed to create booking');

export const getBookingHistory = (email) =>
    requestJson(`/bookings/${encodeURIComponent(email)}`, {}, 'Failed to load booking history');
