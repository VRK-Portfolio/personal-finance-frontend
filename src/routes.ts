import { redirect, type RouteObject } from 'react-router'
import { ProtectedLayout } from './pages/app/app'
import Home from './pages/home/Home'
import Login from './pages/login/Login'
import Register from './pages/register/register'
import { Dashboard } from './pages/app/dashboard/dashboard'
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
          path: 'dashboard',
          Component: Dashboard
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