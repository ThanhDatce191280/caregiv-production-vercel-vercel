/**
* CareGiv Authentication & Local Storage Helpers
*/

export const TOKEN_KEY = 'caregiv_token';
export const USER_KEY = 'caregiv_user';

export function getToken() {
return localStorage.getItem(TOKEN_KEY) || '';
}

export function getStoredUser() {
try {
const raw = localStorage.getItem(USER_KEY);
return raw ? JSON.parse(raw) : null;
} catch (e) {
console.error('Error parsing stored user:', e);
return null;
}
}

export function setStoredAuth(token, user) {
if (token) localStorage.setItem(TOKEN_KEY, token);
if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
window.dispatchEvent(new Event('caregiv_auth_change'));
}

export function clearStoredAuth() {
localStorage.removeItem(TOKEN_KEY);
localStorage.removeItem(USER_KEY);
window.dispatchEvent(new Event('caregiv_auth_change'));
}

export function isAuthenticated() {
return !!getToken();
}

export function getUserRole() {
const user = getStoredUser();
if (!user) return null;
// If role is an object { name: 'ROLE_ADMIN' } or string 'ADMIN' or 'ROLE_ADMIN'
const roleName = user.role?.name || user.roleName || user.role || '';
return roleName.replace(/^ROLE_/, '').toUpperCase();
}


