import axios, { type AxiosInstance } from 'axios'

export function isUnauthorized(error: unknown) {
    return axios.isAxiosError(error) && error.response?.status === 401
}

export function installSessionExpiryInterceptor(client: AxiosInstance, onSessionExpired: () => void) {
    const interceptor = client.interceptors.response.use(undefined, (error: unknown) => {
        if (isUnauthorized(error) && axios.isAxiosError(error) && !error.config?.url?.startsWith('/auth/')) {
            onSessionExpired()
        }
        return Promise.reject(error)
    })

    return () => client.interceptors.response.eject(interceptor)
}
