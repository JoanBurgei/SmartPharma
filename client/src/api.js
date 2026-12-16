const API_BASE_URL = import.meta.env.DEV
    ? ''
    : 'https://smartpharma-backend-new.onrender.com'
export const apiFetch = (url, options = {}) => {
    const token = localStorage.getItem('smartpharma_token')
    const headers = {
        ...options.headers,
    }
    if (token) {
        headers.Authorization = `Token ${token}`
    }
    const apiUrl = url.startsWith('http')
        ? url
        : `${API_BASE_URL}${url}`
    return fetch(apiUrl, {
        ...options,
        headers,
    })
}
