export function requireAuth(redirect = true, returnUrl = null) {
    const token = localStorage.getItem('token');
    if (!token) {
        if (redirect) {
            alert('Please log in to continue.');
            const redirectPath = returnUrl || window.location.pathname;
            window.location.href = `/login.html?returnUrl=${encodeURIComponent(redirectPath)}`;
        }
        return false;
    }

    try {
        // Split token and validate JWT structure
        const [header, payload, signature] = token.split('.');
        if (!header || !payload || !signature) {
            throw new Error('Invalid token format');
        }

        // Decode and parse payload
        const decodedPayload = JSON.parse(atob(payload));
        if (!decodedPayload || !decodedPayload.userId) {
            throw new Error('Invalid token payload');
        }

        // Check token expiry
        if (decodedPayload.exp && Date.now() >= decodedPayload.exp * 1000) {
            throw new Error('Token expired');
        }

        return true;
    } catch (error) {
        console.error('Authentication error:', error.message);
        if (redirect) {
            alert('Session expired or invalid. Please log in again.');
            localStorage.removeItem('token');
            localStorage.setItem('isLoggedIn', 'false');
            const redirectPath = returnUrl || window.location.pathname;
            window.location.href = `/login.html?returnUrl=${encodeURIComponent(redirectPath)}`;
        }
        return false;
    }
}

export function getAuthStatus() {
    const token = localStorage.getItem('token');
    if (!token) {
        return false;
    }

    try {
        const [header, payload, signature] = token.split('.');
        if (!header || !payload || !signature) {
            return false;
        }

        const decodedPayload = JSON.parse(atob(payload));
        if (!decodedPayload || !decodedPayload.userId) {
            return false;
        }

        if (decodedPayload.exp && Date.now() >= decodedPayload.exp * 1000) {
            localStorage.removeItem('token');
            localStorage.setItem('isLoggedIn', 'false');
            return false;
        }

        return true;
    } catch (error) {
        console.error('Authentication status error:', error.message);
        return false;
    }
}

export function saveToken(token) {
    localStorage.setItem('token', token);
    localStorage.setItem('isLoggedIn', 'true');
}

export async function logout() {
    try {
        localStorage.removeItem('token');
        localStorage.setItem('isLoggedIn', 'false');
        alert('You have been logged out.');
        window.location.href = '/login.html';
    } catch (error) {
        console.error('Logout error:', error.message);
        alert('Error during logout. You have been logged out locally.');
        localStorage.removeItem('token');
        localStorage.setItem('isLoggedIn', 'false');
        window.location.href = '/login.html';
    }
}