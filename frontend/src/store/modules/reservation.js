import { ReservationService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  reservations: [],
  currentReservation: null,
  loading: false,
  error: null,
  pagination: {
    currentPage: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0
  }
}

const getters = {
  reservations: state => state.reservations,
  currentReservation: state => state.currentReservation,
  reservationLoading: state => state.loading,
  reservationError: state => state.error,
  reservationPagination: state => state.pagination,
  activeReservations: state => {
    return state.reservations.filter(r => 
      r.status === 'pending' || r.status === 'confirmed'
    )
  },
  confirmedReservations: state => {
    return state.reservations.filter(r => r.status === 'confirmed')
  },
  cancelledReservations: state => {
    return state.reservations.filter(r => r.status === 'cancelled')
  }
}

const mutations = {
  SET_RESERVATIONS(state, reservations) {
    state.reservations = reservations || []
  },
  
  SET_CURRENT_RESERVATION(state, reservation) {
    state.currentReservation = reservation
  },
  
  ADD_RESERVATION(state, reservation) {
    state.reservations.unshift(reservation)
  },
  
  UPDATE_RESERVATION(state, { id, updates }) {
    const index = state.reservations.findIndex(r => r.id === id)
    if (index !== -1) {
      state.reservations[index] = { ...state.reservations[index], ...updates }
    }
  },
  
  REMOVE_RESERVATION(state, id) {
    state.reservations = state.reservations.filter(r => r.id !== id)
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
  
  CLEAR_RESERVATION_STATE(state) {
    state.reservations = []
    state.currentReservation = null
    state.error = null
  }
}

const actions = {
  async fetchMyReservations({ commit, state }, params = {}) {
    const { 
      page = state.pagination.currentPage, 
      perPage = state.pagination.pageSize,
      status = null
    } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ReservationService.getMyReservations({
        page, perPage, status
      })
      
      if (result.success) {
        const { reservations, total, pages, current_page } = result.data
        
        commit('SET_RESERVATIONS', reservations)
        commit('SET_PAGINATION', {
          currentPage: current_page || page,
          pageSize: perPage,
          total: total || 0,
          totalPages: pages || 0
        })
        
        return { success: true, data: reservations }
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
  
  async createReservation({ commit, dispatch }, reservationData) {
    const { 
      parking_lot_id, 
      start_time, 
      end_time, 
      spot_id = null 
    } = reservationData || {}
    
    if (!parking_lot_id || !start_time || !end_time) {
      const error = new Error('请填写所有必填字段')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ReservationService.createReservation({
        parking_lot_id,
        start_time,
        end_time,
        spot_id
      })
      
      if (result.success) {
        const { reservation } = result.data
        
        commit('ADD_RESERVATION', reservation)
        commit('SET_CURRENT_RESERVATION', reservation)
        
        return { success: true, data: reservation }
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
  
  async cancelReservation({ commit }, reservationId) {
    if (!reservationId) {
      const error = new Error('预约ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await ReservationService.cancelReservation(reservationId)
      
      if (result.success) {
        commit('UPDATE_RESERVATION', { 
          id: reservationId, 
          updates: { status: 'cancelled' } 
        })
        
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
  
  setCurrentReservation({ commit }, reservation) {
    commit('SET_CURRENT_RESERVATION', reservation)
  },
  
  clearError({ commit }) {
    commit('SET_ERROR', null)
  },
  
  clearReservationState({ commit }) {
    commit('CLEAR_RESERVATION_STATE')
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
