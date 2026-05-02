import { AdminService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  dashboardOverview: null,
  revenueTrend: [],
  parkingTrend: [],
  hourlyPattern: [],
  lotPerformance: [],
  users: [],
  currentUser: null,
  parkingLots: [],
  parkingRecords: [],
  reservations: [],
  pricingSettings: [],
  modelSettings: null,
  dynamicPricingRules: null,
  activities: [],
  loading: false,
  error: null,
  pagination: {
    currentPage: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0
  }
}

const getters = {
  dashboardOverview: state => state.dashboardOverview,
  overview: state => state.dashboardOverview,
  revenueTrend: state => state.revenueTrend,
  parkingTrend: state => state.parkingTrend,
  hourlyPattern: state => state.hourlyPattern,
  lotPerformance: state => state.lotPerformance,
  activities: state => state.activities,
  adminUsers: state => state.users,
  currentAdminUser: state => state.currentUser,
  adminParkingLots: state => state.parkingLots,
  adminParkingRecords: state => state.parkingRecords,
  adminReservations: state => state.reservations,
  pricingSettings: state => state.pricingSettings,
  modelSettings: state => state.modelSettings,
  dynamicPricingRules: state => state.dynamicPricingRules,
  adminLoading: state => state.loading,
  adminError: state => state.error,
  adminPagination: state => state.pagination
}

const mutations = {
  SET_DASHBOARD_OVERVIEW(state, data) {
    state.dashboardOverview = data
  },
  
  SET_REVENUE_TREND(state, data) {
    state.revenueTrend = data || []
  },
  
  SET_PARKING_TREND(state, data) {
    state.parkingTrend = data || []
  },
  
  SET_HOURLY_PATTERN(state, data) {
    state.hourlyPattern = data || []
  },
  
  SET_LOT_PERFORMANCE(state, data) {
    state.lotPerformance = data || []
  },
  
  SET_USERS(state, users) {
    state.users = users || []
  },
  
  SET_CURRENT_USER(state, user) {
    state.currentUser = user
  },
  
  SET_PARKING_LOTS(state, lots) {
    state.parkingLots = lots || []
  },
  
  SET_PARKING_RECORDS(state, records) {
    state.parkingRecords = records || []
  },
  
  SET_RESERVATIONS(state, reservations) {
    state.reservations = reservations || []
  },
  
  SET_PRICING_SETTINGS(state, settings) {
    state.pricingSettings = settings || []
  },
  
  SET_MODEL_SETTINGS(state, settings) {
    state.modelSettings = settings
  },
  
  SET_DYNAMIC_PRICING_RULES(state, rules) {
    state.dynamicPricingRules = rules
  },
  
  SET_ACTIVITIES(state, activities) {
    state.activities = activities || []
  },
  
  ADD_USER(state, user) {
    state.users.unshift(user)
  },
  
  UPDATE_USER(state, { id, updates }) {
    const index = state.users.findIndex(u => u.id === id)
    if (index !== -1) {
      state.users[index] = { ...state.users[index], ...updates }
    }
  },
  
  REMOVE_USER(state, id) {
    state.users = state.users.filter(u => u.id !== id)
  },
  
  ADD_PARKING_LOT(state, lot) {
    state.parkingLots.unshift(lot)
  },
  
  UPDATE_PARKING_LOT(state, { id, updates }) {
    const index = state.parkingLots.findIndex(l => l.id === id)
    if (index !== -1) {
      state.parkingLots[index] = { ...state.parkingLots[index], ...updates }
    }
  },
  
  REMOVE_PARKING_LOT(state, id) {
    state.parkingLots = state.parkingLots.filter(l => l.id !== id)
  },
  
  SET_LOADING(state, loading) {
    state.loading = loading
  },
  
  SET_ERROR(state, error) {
    state.error = error
  },
  
  SET_PAGINATION(state, pagination) {
    state.pagination = {
      ...state.pagination,
      ...pagination
    }
  },
  
  CLEAR_ADMIN_STATE(state) {
    state.dashboardOverview = null
    state.revenueTrend = []
    state.parkingTrend = []
    state.hourlyPattern = []
    state.lotPerformance = []
    state.users = []
    state.currentUser = null
    state.parkingLots = []
    state.parkingRecords = []
    state.reservations = []
    state.pricingSettings = []
    state.modelSettings = null
    state.dynamicPricingRules = null
    state.activities = []
    state.error = null
  }
}

const actions = {
  async fetchDashboardOverview({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getDashboardOverview()
      
      if (result.success) {
        commit('SET_DASHBOARD_OVERVIEW', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchRevenueTrend({ commit }, params = {}) {
    const { days = 7 } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getRevenueTrend({ days })
      
      if (result.success) {
        commit('SET_REVENUE_TREND', result.data.revenue_trend)
        return { success: true, data: result.data.revenue_trend }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchHourlyPattern({ commit }, params = {}) {
    const { days = 7 } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getHourlyPattern({ days })
      
      if (result.success) {
        commit('SET_HOURLY_PATTERN', result.data.hourly_pattern)
        return { success: true, data: result.data.hourly_pattern }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchLotPerformance({ commit }, params = {}) {
    const { days = 7 } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getLotPerformance({ days })
      
      if (result.success) {
        commit('SET_LOT_PERFORMANCE', result.data.lot_performance)
        return { success: true, data: result.data.lot_performance }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchUsers({ commit, state }, params = {}) {
    const { 
      page = state.pagination.currentPage, 
      perPage = state.pagination.pageSize,
      search = '',
      is_admin = null
    } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getUsers({
        page, perPage, search, is_admin
      })
      
      if (result.success) {
        const { users, total, pages, current_page } = result.data
        
        commit('SET_USERS', users)
        commit('SET_PAGINATION', {
          currentPage: current_page || page,
          pageSize: perPage,
          total: total || 0,
          totalPages: pages || 0
        })
        
        return { success: true, data: users }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async createUser({ commit }, userData) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.createUser(userData)
      
      if (result.success) {
        commit('ADD_USER', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async updateUser({ commit }, { userId, userData }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.updateUser(userId, userData)
      
      if (result.success) {
        commit('UPDATE_USER', { id: userId, updates: result.data })
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async deleteUser({ commit }, userId) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.deleteUser(userId)
      
      if (result.success) {
        commit('REMOVE_USER', userId)
        return { success: true }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchParkingLots({ commit, state }, params = {}) {
    const { 
      page = state.pagination.currentPage, 
      perPage = state.pagination.pageSize,
      is_active = null,
      search = ''
    } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getParkingLots({
        page, perPage, is_active, search
      })
      
      if (result.success) {
        const { parking_lots, total, pages, current_page } = result.data
        
        commit('SET_PARKING_LOTS', parking_lots)
        commit('SET_PAGINATION', {
          currentPage: current_page || page,
          pageSize: perPage,
          total: total || 0,
          totalPages: pages || 0
        })
        
        return { success: true, data: parking_lots }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async createParkingLot({ commit }, lotData) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.createParkingLot(lotData)
      
      if (result.success) {
        commit('ADD_PARKING_LOT', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async updateParkingLot({ commit }, { lotId, lotData }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.updateParkingLot(lotId, lotData)
      
      if (result.success) {
        commit('UPDATE_PARKING_LOT', { id: lotId, updates: result.data })
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async deleteParkingLot({ commit }, lotId) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.deleteParkingLot(lotId)
      
      if (result.success) {
        commit('REMOVE_PARKING_LOT', lotId)
        return { success: true }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchPricingSettings({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getPricingSettings()
      
      if (result.success) {
        commit('SET_PRICING_SETTINGS', result.data.pricing_settings)
        return { success: true, data: result.data.pricing_settings }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async updatePricingSetting({ commit }, { lotId, pricingData }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.updatePricingSetting(lotId, pricingData)
      
      if (result.success) {
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async fetchModelSettings({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getModelSettings()
      
      if (result.success) {
        commit('SET_MODEL_SETTINGS', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async trainModel({ commit }, params = {}) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.trainModel(params)
      
      if (result.success) {
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async clearCache({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.clearCache()
      
      if (result.success) {
        return { success: true }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  clearError({ commit }) {
    commit('SET_ERROR', null)
  },
  
  clearAdminState({ commit }) {
    commit('CLEAR_ADMIN_STATE')
  },
  
  async fetchOverview({ dispatch }) {
    return await dispatch('fetchDashboardOverview')
  },
  
  async fetchDynamicPricingRules({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AdminService.getDynamicPricingRules()
      
      if (result.success) {
        commit('SET_DYNAMIC_PRICING_RULES', result.data)
        return { success: true, data: result.data }
      } else {
        commit('SET_ERROR', result.error)
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      commit('SET_ERROR', appError)
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
