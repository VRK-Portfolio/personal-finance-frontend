import { redirect, type RouteObject } from 'react-router'
import { ProtectedLayout } from './pages/app/app'
import Home from './pages/home/Home'
import SiteLayout from './pages/home/SiteLayout'
import { About, BudgetingGuide, Features, HowItWorks, SharedWorkspaces } from './pages/home/ProjectPages'
import Login from './pages/login/Login'
import Register from './pages/register/register'
import api from './libs/axios-interceptor'
import { isUnauthorized } from './libs/auth-session'
import { queryClient } from './libs/query-client'
import type { ApiResponse } from './@types/response.type'
import { AppLoadingLayout } from './components/app/app-loading/app-loading'

export const routes: RouteObject[] = [
  {
    Component: SiteLayout,
    children: [
      { path: '/', Component: Home },
      { path: '/features', Component: Features },
      { path: '/how-it-works', Component: HowItWorks },
      { path: '/budgeting-guide', Component: BudgetingGuide },
      { path: '/shared-workspaces', Component: SharedWorkspaces },
      { path: '/about', Component: About },
    ],
  },
  { path: '/login', Component: Login },
  { path: '/register', Component: Register },
  {
    Component: ProtectedLayout,
    HydrateFallback: AppLoadingLayout,
    loader: requireAuth,
    path: '/app',
    children: [
      { index: true, loader: () => redirect('/app/dashboard') },
      {
          path: 'salary',
          lazy: () => import('./pages/app/salary/Salary').then(mod => ({ Component: mod.Salary }))
      },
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
      },
      { path: '*', loader: () => redirect('/app/dashboard') },
    ]
  }
]
async function requireAuth() {
  try {
    const res = await api.post<Awaited<ApiResponse>>('/auth/check');
    if (res.data.success !== true) {
      queryClient.clear();
      return redirect('/login');
    }
    return null;
  } catch (error) {
    if (!isUnauthorized(error)) throw error;
    queryClient.clear();
    return redirect('/login');
  }
}