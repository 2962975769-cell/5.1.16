import { PaymentService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  payments: [],
  currentPayment: null,
  unpaidPayments: [],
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
  payments: state => state.payments,
  currentPayment: state => state.currentPayment,
  unpaidPayments: state => state.unpaidPayments,
  paymentLoading: state => state.loading,
  paymentError: state => state.error,
  paymentPagination: state => state.pagination,
  hasUnpaidPayments: state => state.unpaidPayments?.length > 0,
  unpaidTotal: state => {
    if (!state.unpaidPayments || state.unpaidPayments.length === 0) return 0
    return state.unpaidPayments.reduce((total, p) => total + (p.amount || 0), 0)
  }
}

const mutations = {
  SET_PAYMENTS(state, payments) {
    state.payments = payments || []
  },
  
  SET_CURRENT_PAYMENT(state, payment) {
    state.currentPayment = payment
  },
  
  SET_UNPAID_PAYMENTS(state, unpaidPayments) {
    state.unpaidPayments = unpaidPayments || []
  },
  
  ADD_PAYMENT(state, payment) {
    state.payments.unshift(payment)
  },
  
  UPDATE_PAYMENT(state, { id, updates }) {
    const index = state.payments.findIndex(p => p.id === id)
    if (index !== -1) {
      state.payments[index] = { ...state.payments[index], ...updates }
    }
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
  
  CLEAR_PAYMENT_STATE(state) {
    state.payments = []
    state.currentPayment = null
    state.unpaidPayments = []
    state.error = null
  }
}

const actions = {
  async fetchPaymentHistory({ commit, state }, params = {}) {
    const { 
      page = state.pagination.currentPage, 
      perPage = state.pagination.pageSize,
      status = null
    } = params
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PaymentService.getPaymentHistory({
        page, perPage, status
      })
      
      if (result.success) {
        const { payments, total, pages, current_page } = result.data
        
        commit('SET_PAYMENTS', payments)
        commit('SET_PAGINATION', {
          currentPage: current_page || page,
          pageSize: perPage,
          total: total || 0,
          totalPages: pages || 0
        })
        
        return { success: true, data: payments }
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
  
  async fetchUnpaidPayments({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PaymentService.getUnpaidPayments()
      
      if (result.success) {
        const { unpaid_parking_records, unpaid_reservations } = result.data
        
        const unpaidItems = []
        
        if (unpaid_parking_records && Array.isArray(unpaid_parking_records)) {
          unpaid_parking_records.forEach(record => {
            unpaidItems.push({
              id: record.id,
              type: '停车费',
              parking_lot_id: record.parking_lot_id,
              time: record.exit_time || record.entry_time,
              amount: record.total_cost || 0
            })
          })
        }
        
        if (unpaid_reservations && Array.isArray(unpaid_reservations)) {
          unpaid_reservations.forEach(record => {
            unpaidItems.push({
              id: record.id,
              type: '预约费',
              parking_lot_id: record.parking_lot_id,
              time: record.reservation_time,
              amount: record.estimated_cost || 0
            })
          })
        }
        
        commit('SET_UNPAID_PAYMENTS', unpaidItems)
        return { success: true, data: unpaidItems }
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
  
  async createPayment({ commit, dispatch }, paymentData) {
    const { 
      parking_record_id = null, 
      reservation_id = null, 
      amount, 
      payment_method = 'wechat' 
    } = paymentData || {}
    
    if (!amount || amount <= 0) {
      const error = new Error('支付金额无效')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PaymentService.createPayment({
        parking_record_id,
        reservation_id,
        amount,
        payment_method
      })
      
      if (result.success) {
        commit('ADD_PAYMENT', result.data.payment)
        dispatch('fetchUnpaidPayments')
        
        return { success: true, data: result.data.payment }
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
  
  async processRecordPayment({ commit, dispatch }, params) {
    const { recordId, payment_method = 'wechat' } = params || {}
    
    if (!recordId) {
      const error = new Error('订单ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PaymentService.processRecordPayment(recordId, { payment_method })
      
      if (result.success) {
        commit('ADD_PAYMENT', result.data.payment)
        dispatch('fetchUnpaidPayments')
        dispatch('fetchPaymentHistory')
        
        return { success: true, data: result.data.payment }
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
  
  async getPayment({ commit }, paymentId) {
    if (!paymentId) {
      const error = new Error('支付ID不能为空')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await PaymentService.getPayment(paymentId)
      
      if (result.success) {
        commit('SET_CURRENT_PAYMENT', result.data)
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
  
  setCurrentPayment({ commit }, payment) {
    commit('SET_CURRENT_PAYMENT', payment)
  },
  
  clearError({ commit }) {
    commit('SET_ERROR', null)
  },
  
  clearPaymentState({ commit }) {
    commit('CLEAR_PAYMENT_STATE')
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
