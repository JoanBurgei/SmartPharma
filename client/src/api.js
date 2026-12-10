export const apiFetch = (url, options = {}) => {
    const token = localStorage.getItem('smartpharma_token')
    const headers = {
        ...options.headers,
    }
    if (token) {
        headers.Authorization = `Token ${token}`
    }
    return fetch(url, {
        ...options,
        headers,
    })
}
