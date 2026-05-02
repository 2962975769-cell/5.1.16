import { createRouter, createWebHistory } from 'vue-router'
import store from '@/store'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录 - 智享停车' }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/Register.vue'),
    meta: { title: '注册 - 智享停车' }
  },
  {
    path: '/user',
    component: () => import('@/layouts/UserLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/user/dashboard'
      },
      {
        path: 'dashboard',
        name: 'UserDashboard',
        component: () => import('@/views/user/Dashboard.vue'),
        meta: { title: '首页 - 智享停车' }
      },
      {
        path: 'map',
        name: 'ParkingMap',
        component: () => import('@/views/user/ParkingMap.vue'),
        meta: { title: '车位地图 - 智享停车' }
      },
      {
        path: 'lots',
        name: 'ParkingLots',
        component: () => import('@/views/user/ParkingLots.vue'),
        meta: { title: '停车场列表 - 智享停车' }
      },
      {
        path: 'reservations',
        name: 'MyReservations',
        component: () => import('@/views/user/Reservations.vue'),
        meta: { title: '我的预约 - 智享停车' }
      },
      {
        path: 'history',
        name: 'ParkingHistory',
        component: () => import('@/views/user/ParkingHistory.vue'),
        meta: { title: '停车记录 - 智享停车' }
      },
      {
        path: 'payments',
        name: 'Payments',
        component: () => import('@/views/user/Payments.vue'),
        meta: { title: '我的支付 - 智享停车' }
      },
      {
        path: 'profile',
        name: 'UserProfile',
        component: () => import('@/views/user/Profile.vue'),
        meta: { title: '个人中心 - 智享停车' }
      }
    ]
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      {
        path: '',
        redirect: '/admin/dashboard'
      },
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/Dashboard.vue'),
        meta: { title: '管理后台 - 智享停车' }
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/admin/Users.vue'),
        meta: { title: '用户管理 - 智享停车' }
      },
      {
        path: 'parking-lots',
        name: 'AdminParkingLots',
        component: () => import('@/views/admin/ParkingLots.vue'),
        meta: { title: '停车场管理 - 智享停车' }
      },
      {
        path: 'parking-records',
        name: 'AdminParkingRecords',
        component: () => import('@/views/admin/ParkingRecords.vue'),
        meta: { title: '停车记录 - 智享停车' }
      },
      {
        path: 'analytics',
        name: 'AdminAnalytics',
        component: () => import('@/views/admin/Analytics.vue'),
        meta: { title: '数据分析 - 智享停车' }
      },
      {
        path: 'settings',
        name: 'AdminSettings',
        component: () => import('@/views/admin/Settings.vue'),
        meta: { title: '系统设置 - 智享停车' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes
})

router.beforeEach(async (to, from, next) => {
  document.title = to.meta.title || '智享停车'
  
  const token = localStorage.getItem('token')
  const isAuthenticated = !!token
  
  if (to.meta.requiresAuth) {
    if (!isAuthenticated) {
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }
    
    if (!store.state.user) {
      try {
        await store.dispatch('fetchUserInfo')
      } catch (error) {
        localStorage.removeItem('token')
        next({ name: 'Login' })
        return
      }
    }
    
    if (to.meta.requiresAdmin && !store.state.user.is_admin) {
      next({ name: 'UserDashboard' })
      return
    }
  }
  
  if ((to.name === 'Login' || to.name === 'Register') && isAuthenticated) {
    if (store.state.user?.is_admin) {
      next({ name: 'AdminDashboard' })
    } else {
      next({ name: 'UserDashboard' })
    }
    return
  }
  
  next()
})

export default router
