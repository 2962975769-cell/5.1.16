import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'

export class AuthService {
  static async login(credentials) {
    const { email, password } = credentials
    
    if (!email || !password) {
      const error = new Error('邮箱和密码不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.post('/auth/login', { email, password })
  }
  
  static async register(userData) {
    const { username, email, phone, password } = userData
    
    if (!username || !email || !phone || !password) {
      const error = new Error('请填写所有必填字段')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.v1.post('/auth/register', {
      username,
      email,
      phone,
      password
    })
  }
  
  static async logout() {
    const result = await apiClient.v1.post('/auth/logout', {}, {
      showError: false
    })
    localStorage.removeItem('token')
    return result
  }
  
  static async getProfile() {
    return await apiClient.v1.get('/auth/profile')
  }
  
  static async updateProfile(profileData) {
    const { username, phone, current_password, new_password } = profileData
    
    const updateData = {}
    
    if (username) updateData.username = username
    if (phone) updateData.phone = phone
    if (current_password && new_password) {
      updateData.current_password = current_password
      updateData.new_password = new_password
    }
    
    if (Object.keys(updateData).length === 0) {
      const error = new Error('没有需要更新的数据')
      return { success: false, error }
    }
    
    return await apiClient.v1.put('/auth/profile', updateData)
  }
  
  static isAuthenticated() {
    return !!localStorage.getItem('token')
  }
  
  static getToken() {
    return localStorage.getItem('token')
  }
  
  static setToken(token) {
    if (token) {
      localStorage.setItem('token', token)
    }
  }
  
  static clearToken() {
    localStorage.removeItem('token')
  }
}

export default AuthService
