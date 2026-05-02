import { apiClient } from '@/utils/apiClient'
import { handleError } from '@/utils/errorHandler'

export class AdminService {
  static async getDashboardOverview() {
    return await apiClient.admin.get('/dashboard/overview')
  }
  
  static async getRevenueTrend(params = {}) {
    const { days = 7 } = params
    return await apiClient.admin.get('/dashboard/revenue-trend', { days })
  }
  
  static async getParkingTrend(params = {}) {
    const { days = 7 } = params
    return await apiClient.admin.get('/dashboard/parking-trend', { days })
  }
  
  static async getHourlyPattern(params = {}) {
    const { days = 7 } = params
    return await apiClient.admin.get('/dashboard/hourly-pattern', { days })
  }
  
  static async getLotPerformance(params = {}) {
    const { days = 7 } = params
    return await apiClient.admin.get('/dashboard/lot-performance', { days })
  }
  
  static async getUsers(params = {}) {
    const { page = 1, perPage = 20, search = '', is_admin = null } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (search) queryParams.search = search
    if (is_admin !== null) queryParams.is_admin = is_admin
    
    return await apiClient.admin.get('/users', queryParams)
  }
  
  static async getUserById(userId) {
    if (!userId) {
      const error = new Error('用户ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.admin.get(`/users/${userId}`)
  }
  
  static async createUser(userData) {
    const { username, email, phone, password, is_admin = false } = userData
    
    if (!username || !email || !password) {
      const error = new Error('请填写所有必填字段')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.admin.post('/users', {
      username,
      email,
      phone,
      password,
      is_admin
    })
  }
  
  static async updateUser(userId, userData) {
    if (!userId) {
      const error = new Error('用户ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    const updateData = {}
    
    if (userData.username) updateData.username = userData.username
    if (userData.phone) updateData.phone = userData.phone
    if (userData.is_admin !== undefined) updateData.is_admin = userData.is_admin
    if (userData.new_password) updateData.new_password = userData.new_password
    
    if (Object.keys(updateData).length === 0) {
      const error = new Error('没有需要更新的数据')
      return { success: false, error }
    }
    
    return await apiClient.admin.put(`/users/${userId}`, updateData)
  }
  
  static async deleteUser(userId) {
    if (!userId) {
      const error = new Error('用户ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.admin.delete(`/users/${userId}`)
  }
  
  static async getParkingLots(params = {}) {
    const { page = 1, perPage = 20, is_active = null, search = '' } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (search) queryParams.search = search
    if (is_active !== null) queryParams.is_active = is_active
    
    return await apiClient.admin.get('/parking-lots', queryParams)
  }
  
  static async createParkingLot(lotData) {
    const { name, address, latitude, longitude, total_spots, base_rate, peak_multiplier, is_active = true } = lotData
    
    if (!name || !address || !latitude || !longitude || !total_spots) {
      const error = new Error('请填写所有必填字段')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.admin.post('/parking-lots', {
      name,
      address,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      total_spots: parseInt(total_spots),
      base_rate: parseFloat(base_rate || 5.0),
      peak_multiplier: parseFloat(peak_multiplier || 1.5),
      is_active
    })
  }
  
  static async updateParkingLot(lotId, lotData) {
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.admin.put(`/parking-lots/${lotId}`, lotData)
  }
  
  static async deleteParkingLot(lotId) {
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.admin.delete(`/parking-lots/${lotId}`)
  }
  
  static async getParkingRecords(params = {}) {
    const { page = 1, perPage = 20, status = null, parking_lot_id = null, user_id = null } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (status) queryParams.status = status
    if (parking_lot_id) queryParams.parking_lot_id = parking_lot_id
    if (user_id) queryParams.user_id = user_id
    
    return await apiClient.admin.get('/parking-records', queryParams)
  }
  
  static async getReservations(params = {}) {
    const { page = 1, perPage = 20, status = null } = params
    
    const queryParams = {
      page,
      per_page: perPage
    }
    
    if (status) queryParams.status = status
    
    return await apiClient.admin.get('/reservations', queryParams)
  }
  
  static async getPredictionAccuracy(params = {}) {
    const { days = 7 } = params
    return await apiClient.admin.get('/dashboard/prediction-accuracy', { days })
  }
  
  static async generateReport(params = {}) {
    const { type = 'daily', start_date = null, end_date = null } = params
    
    const requestData = { type }
    
    if (start_date) requestData.start_date = start_date
    if (end_date) requestData.end_date = end_date
    
    return await apiClient.admin.post('/reports/generate', requestData)
  }
  
  static async getPricingSettings() {
    return await apiClient.admin.get('/settings/pricing')
  }
  
  static async updatePricingSetting(lotId, pricingData) {
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      handleError(error, { showMessage: true })
      return { success: false, error }
    }
    
    return await apiClient.admin.put(`/settings/pricing/${lotId}`, pricingData)
  }
  
  static async getModelSettings() {
    return await apiClient.admin.get('/settings/model')
  }
  
  static async trainModel(params = {}) {
    const { parking_lot_id = null, epochs = 50, batch_size = 32 } = params
    
    const requestData = { epochs, batch_size }
    if (parking_lot_id) requestData.parking_lot_id = parking_lot_id
    
    return await apiClient.admin.post('/settings/model/train', requestData)
  }
  
  static async clearCache() {
    return await apiClient.admin.post('/settings/cache/clear')
  }
  
  static async getSystemSettings() {
    return await apiClient.admin.get('/settings/system')
  }
  
  static async checkSystemHealth() {
    return await apiClient.admin.get('/settings/system/health')
  }
  
  static async getDynamicPricingRules() {
    return await apiClient.admin.get('/settings/dynamic-pricing')
  }
}

export default AdminService
