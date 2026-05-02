import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'

export class UserService {
  static async getProfile() {
    return await apiClient.v1.get('/users/profile')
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
    
    return await apiClient.v1.put('/users/profile', updateData)
  }
  
  static async getStatistics() {
    return await apiClient.v1.get('/users/statistics')
  }
  
  static async getActiveParking() {
    return await apiClient.v1.get('/users/active-parking')
  }
  
  static formatUser(user) {
    if (!user) return null
    
    return {
      id: user.id,
      username: user.username || '',
      email: user.email || '',
      phone: user.phone || '',
      isAdmin: user.is_admin || false,
      createdAt: user.created_at,
      lastLogin: user.last_login
    }
  }
  
  static formatUserStats(stats) {
    if (!stats) return null
    
    return {
      allTime: {
        totalParkings: stats.all_time?.total_parkings || 0,
        totalSpent: stats.all_time?.total_spent || 0
      },
      last30Days: {
        parkings: stats.last_30_days?.parkings || 0,
        spent: stats.last_30_days?.spent || 0
      },
      peakHours: stats.peak_hours || [],
      favoriteParkingLots: stats.favorite_parking_lots || []
    }
  }
  
  static formatActiveParking(activeParking) {
    if (!activeParking || !activeParking.has_active) {
      return {
        hasActive: false
      }
    }
    
    return {
      hasActive: true,
      record: activeParking.record,
      parkingLot: activeParking.parking_lot,
      currentDurationMinutes: activeParking.current_duration_minutes || 0,
      estimatedCost: activeParking.estimated_cost || 0
    }
  }
  
  static getGreeting() {
    const hour = new Date().getHours()
    
    if (hour < 6) return '夜深了'
    if (hour < 9) return '早上好'
    if (hour < 12) return '上午好'
    if (hour < 14) return '中午好'
    if (hour < 17) return '下午好'
    if (hour < 19) return '傍晚好'
    return '晚上好'
  }
  
  static getTodayDate() {
    const now = new Date()
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const weekday = weekdays[now.getDay()]
    
    return `${year}年${month}月${day}日 ${weekday}`
  }
  
  static validateEmail(email) {
    if (!email) return false
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }
  
  static validatePhone(phone) {
    if (!phone) return false
    const phoneRegex = /^1[3-9]\d{9}$/
    return phoneRegex.test(phone)
  }
  
  static validatePassword(password) {
    if (!password) return false
    return password.length >= 6 && password.length <= 20
  }
}

export default UserService
