import { ParkingService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  parkingLots: [],
  currentLot: null,
  parkingSpots: [],
  parkingRecords: [],
  activeParking: null,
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
  parkingLots: state => state.parkingLots,
  currentLot: state => state.currentLot,
  parkingSpots: state => state.parkingSpots,
  parkingRecords: state => state.parkingRecords,
  activeParking: state => state.activeParking,
  parkingLoading: state => state.loading,
  parkingError: state => state.error,
  parkingPagination: state => state.pagination,
  hasActiveParking: state => !!state.activeParking?.hasActive
}

const mutations = {
  SET_PARKING_LOTS(state, parkingLots) {
    state.parkingLots = parkingLots || []
  },
  
  SET_CURRENT_LOT(state, lot) {
    state.currentLot = lot
  },
  
  SET_PARKING_SPOTS(state, spots) {
    state.parkingSpots = spots || []
  },
  
  SET_PARKING_RECORDS(state, records) {
    state.parkingRecords = records || []
  },
  
  SET_ACTIVE_PARKING(state, activeParking) {
    state.activeParking = activeParking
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
  
  CLEAR_PARKING_STATE(state) {
    state.currentLot = null
    state.parkingSpots = []
    state.activeParking = null
    state.error = null
  }
}

const actions = {
  async fetchParkingLots({ commit, state }, params = {}) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    const { 
      page = state.pagination.currentPage, 
      perPage = state.pagination.pageSize,
      search = '',
      status = null,
      lat = null,
      lng = null,
      radius = null
    } = params
    
    try {
      const result = await ParkingService.getParkingLots({
        page,
        perPage,
        search,
        status,
        lat,
        lng,
        radius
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
  
  async fetchParkingLot({ commit }, lotId) {
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ParkingService.getParkingLot(lotId)
      
      if (result.success) {
        commit('SET_CURRENT_LOT', result.data)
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
  
  async fetchParkingSpots({ commit }, params) {
    const { lotId, status = null, type = null } = params || {}
    
    if (!lotId) {
      const error = new Error('停车场ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ParkingService.getParkingSpots(lotId, { status, type })
      
      if (result.success) {
        commit('SET_PARKING_SPOTS', result.data.spots)
        return { success: true, data: result.data.spots }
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
  
  async fetchParkingHistory({ commit, state }, params = {}) {
    const { 
      page = state.pagination.currentPage, 
      perPage = state.pagination.pageSize,
      status = null
    } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ParkingService.getParkingHistory({ page, perPage, status })
      
      if (result.success) {
        const { records, total, pages, current_page } = result.data
        
        commit('SET_PARKING_RECORDS', records)
        commit('SET_PAGINATION', {
          currentPage: current_page || page,
          pageSize: perPage,
          total: total || 0,
          totalPages: pages || 0
        })
        
        return { success: true, data: records }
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
  
  async fetchActiveParking({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ParkingService.getActiveParking()
      
      if (result.success) {
        commit('SET_ACTIVE_PARKING', result.data)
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
  
  async enterParking({ commit, dispatch }, parkingData) {
    const { parking_lot_id, spot_id = null } = parkingData || {}
    
    if (!parking_lot_id) {
      const error = new Error('停车场ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ParkingService.enterParking({ parking_lot_id, spot_id })
      
      if (result.success) {
        dispatch('fetchActiveParking')
        dispatch('fetchParkingLots')
        return { success: true, data: result.data.record }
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
  
  async exitParking({ commit, dispatch }, recordId) {
    if (!recordId) {
      const error = new Error('停车记录ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ParkingService.exitParking(recordId)
      
      if (result.success) {
        dispatch('fetchActiveParking')
        dispatch('fetchParkingHistory')
        dispatch('fetchParkingLots')
        return { success: true, data: result.data.record }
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
  
  setCurrentLot({ commit }, lot) {
    commit('SET_CURRENT_LOT', lot)
  },
  
  clearError({ commit }) {
    commit('SET_ERROR', null)
  },
  
  clearParkingState({ commit }) {
    commit('CLEAR_PARKING_STATE')
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
