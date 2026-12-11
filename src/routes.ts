import { redirect, type RouteObject } from 'react-router'
import { ProtectedLayout } from './pages/app/app'
import Home from './pages/home/Home'
import Login from './pages/login/Login'
import Register from './pages/register/register'
import axios from 'axios'
import { API_BASE_URL } from './libs/api'

export const routes: RouteObject[] = [
  { path: '/', Component: Home },
  { path: '/login', Component: Login },
  { path: '/register', Component: Register },
  {
    Component: ProtectedLayout,
    loader: requireAuth,
    path: '/app',
    children: [
      {
          path: 'profile',
          lazy: () => import('./pages/app/profile/Profile').then(mod => ({ Component: mod.Profile }))
      },
      {
          path: 'dashboard',
          lazy: () => import('./pages/app/dashboard/dashboard').then(mod => ({ Component: mod.Dashboard }))
      },
      {
          path: 'workspaces',
          lazy: () => import('./pages/app/workspace/Workspace').then(mod => ({ Component: mod.default }))
      },
      {
          path: 'members',
          lazy: () => import('./pages/app/members/Members').then(mod => ({ Component: mod.Members }))
      },
      {
          path: 'income',
          lazy: () => import('./pages/app/finance/Finance').then(mod => ({ Component: mod.Income }))
      },
      {
          path: 'expenses',
          lazy: () => import('./pages/app/finance/Finance').then(mod => ({ Component: mod.Expenses }))
      },
      {
          path: 'savings',
          lazy: () => import('./pages/app/finance/Finance').then(mod => ({ Component: mod.Savings }))
      },
      {
          path: 'recurring',
          lazy: () => import('./pages/app/recurring/Recurring').then(mod => ({ Component: mod.Recurring }))
      }
    ]
  }
]
async function requireAuth() {
  console.log(API_BASE_URL + '/auth/check');
  try {
    const res = await axios.post(API_BASE_URL + '/auth/check', {}, {
      withCredentials: true
    });
    if (res.data.success !== true) {
      throw new Error('Not authenticated');
    }
  } catch {
    return redirect('/login');
  }
}