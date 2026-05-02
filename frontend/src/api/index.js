import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  response => {
    return response
  },
  error => {
    const originalRequest = error.config
    
    if (error.response) {
      switch (error.response.status) {
        case 401:
          localStorage.removeItem('token')
          ElMessage.error('登录已过期，请重新登录')
          if (!originalRequest._retry) {
            originalRequest._retry = true
            router.push({ name: 'Login' })
          }
          break
        case 403:
          ElMessage.error('没有权限访问此资源')
          break
        case 404:
          ElMessage.error('请求的资源不存在')
          break
        case 500:
          ElMessage.error('服务器错误，请稍后重试')
          break
        default:
          if (error.response.data && error.response.data.error) {
            ElMessage.error(error.response.data.error)
          }
      }
    } else {
      ElMessage.error('网络错误，请检查网络连接')
    }
    
    return Promise.reject(error)
  }
)

const adminApi = axios.create({
  baseURL: '/api/admin',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

adminApi.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

export const auth = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data)
}

export const parking = {
  getParkingLots: (params) => api.get('/parking-lots', { params }),
  getParkingLot: (id) => api.get(`/parking-lots/${id}`),
  getParkingSpots: (lotId, params) => api.get(`/parking-lots/${lotId}/spots`, { params }),
  enterParking: (data) => api.post('/parking/enter', data),
  exitParking: (recordId) => api.post(`/parking/exit/${recordId}`),
  getHistory: (params) => api.get('/parking/history', { params }),
  getActiveParking: () => api.get('/users/active-parking')
}

export const reservations = {
  create: (data) => api.post('/reservations', data),
  getMyReservations: (params) => api.get('/reservations', { params }),
  cancel: (id) => api.delete(`/reservations/${id}`)
}

export const predictions = {
  getPrediction: (lotId, params) => api.get(`/predictions/${lotId}`, { params }),
  getBatchPredictions: (data) => api.post('/predictions/batch', data),
  getAllPredictions: (params) => api.get('/predictions/all', { params }),
  getRecommendations: (params) => api.get('/predictions/recommendations', { params })
}

export const payments = {
  create: (data) => api.post('/payments', data),
  getHistory: (params) => api.get('/payments/history', { params }),
  getUnpaid: () => api.get('/payments/unpaid'),
  processRecord: (recordId, data) => api.post(`/payments/process/${recordId}`, data)
}

export const map = {
  geocode: (params) => api.get('/map/geocode', { params }),
  reverseGeocode: (params) => api.get('/map/reverse-geocode', { params }),
  getDirection: (params) => api.get('/map/direction', { params }),
  getTraffic: (params) => api.get('/map/traffic', { params }),
  getNavigation: (lotId, params) => api.get(`/map/navigation/${lotId}`, { params }),
  getConfig: () => api.get('/map/config')
}

export const users = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  getStatistics: () => api.get('/users/statistics')
}

export const admin = {
  users: {
    getAll: (params) => adminApi.get('/users', { params }),
    getById: (id) => adminApi.get(`/users/${id}`),
    update: (id, data) => adminApi.put(`/users/${id}`, data),
    delete: (id) => adminApi.delete(`/users/${id}`),
    getStats: () => adminApi.get('/dashboard/users-stats')
  },
  
  parkingLots: {
    getAll: (params) => adminApi.get('/parking-lots', { params }),
    create: (data) => adminApi.post('/parking-lots', data),
    getById: (id) => adminApi.get(`/parking-lots/${id}`),
    update: (id, data) => adminApi.put(`/parking-lots/${id}`, data),
    delete: (id) => adminApi.delete(`/parking-lots/${id}`),
    getSpots: (lotId, params) => adminApi.get(`/parking-lots/${lotId}/spots`, { params }),
    updateSpot: (spotId, data) => adminApi.put(`/spots/${spotId}`, data)
  },
  
  parkingRecords: {
    getAll: (params) => adminApi.get('/parking-records', { params })
  },
  
  reservations: {
    getAll: (params) => adminApi.get('/reservations', { params })
  },
  
  dashboard: {
    getOverview: () => adminApi.get('/dashboard/overview'),
    getRevenueTrend: (params) => adminApi.get('/dashboard/revenue-trend', { params }),
    getParkingTrend: (params) => adminApi.get('/dashboard/parking-trend', { params }),
    getHourlyPattern: (params) => adminApi.get('/dashboard/hourly-pattern', { params }),
    getLotPerformance: (params) => adminApi.get('/dashboard/lot-performance', { params })
  },
  
  analytics: {
    getPredictionAccuracy: (params) => adminApi.get('/dashboard/prediction-accuracy', { params }),
    generateReport: (data) => adminApi.post('/reports/generate', data)
  },
  
  settings: {
    getPricing: () => adminApi.get('/settings/pricing'),
    updatePricing: (lotId, data) => adminApi.put(`/settings/pricing/${lotId}`, data),
    getModel: () => adminApi.get('/settings/model'),
    trainModel: (data) => adminApi.post('/settings/model/train', data),
    clearCache: () => adminApi.post('/settings/cache/clear'),
    getSystem: () => adminApi.get('/settings/system'),
    getHealth: () => adminApi.get('/settings/system/health'),
    getDynamicPricingRules: () => adminApi.get('/settings/dynamic-pricing')
  }
}

export default api
