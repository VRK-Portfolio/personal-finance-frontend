import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { routes } from './routes'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toast } from '@heroui/react/toast'
import api from './libs/axios-interceptor'
import { installSessionExpiryInterceptor } from './libs/auth-session'
import { queryClient } from './libs/query-client'

const router = createBrowserRouter(routes)
const removeSessionInterceptor = installSessionExpiryInterceptor(api, () => {
  const { location, navigation } = router.state
  if (!(location.pathname === '/app' || location.pathname.startsWith('/app/')) || navigation.location?.pathname === '/login') return

  queryClient.clear()
  void router.navigate('/login', { replace: true, state: { sessionExpired: true } })
})

if (import.meta.hot) {
  import.meta.hot.dispose(removeSessionInterceptor)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toast.Provider />

    </QueryClientProvider>
  </StrictMode>,
)
