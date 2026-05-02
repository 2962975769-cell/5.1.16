import { createStore } from 'vuex'

import auth from './modules/auth'
import parking from './modules/parking'
import prediction from './modules/prediction'
import reservation from './modules/reservation'
import payment from './modules/payment'
import user from './modules/user'
import admin from './modules/admin'
import map from './modules/map'

export default createStore({
  modules: {
    auth,
    parking,
    prediction,
    reservation,
    payment,
    user,
    admin,
    map
  },
  
  state: {
    appLoading: false,
    globalError: null,
    notification: null
  },
  
  getters: {
    isAuthenticated: state => state.auth.token !== null,
    isAdmin: state => state.auth.user?.is_admin || false,
    currentUser: state => state.auth.user,
    appLoading: state => state.appLoading,
    globalError: state => state.globalError,
    notification: state => state.notification
  },
  
  mutations: {
    SET_APP_LOADING(state, loading) {
      state.appLoading = loading
    },
    
    SET_GLOBAL_ERROR(state, error) {
      state.globalError = error
    },
    
    SET_NOTIFICATION(state, notification) {
      state.notification = notification
    },
    
    CLEAR_GLOBAL_ERROR(state) {
      state.globalError = null
    },
    
    CLEAR_NOTIFICATION(state) {
      state.notification = null
    }
  },
  
  actions: {
    showLoading({ commit }) {
      commit('SET_APP_LOADING', true)
    },
    
    hideLoading({ commit }) {
      commit('SET_APP_LOADING', false)
    },
    
    showGlobalError({ commit }, error) {
      commit('SET_GLOBAL_ERROR', error)
    },
    
    clearGlobalError({ commit }) {
      commit('CLEAR_GLOBAL_ERROR')
    },
    
    showNotification({ commit }, notification) {
      const { type = 'info', message, duration = 3000 } = notification
      commit('SET_NOTIFICATION', { type, message, duration })
      
      if (duration > 0) {
        setTimeout(() => {
          commit('CLEAR_NOTIFICATION')
        }, duration)
      }
    },
    
    clearNotification({ commit }) {
      commit('CLEAR_NOTIFICATION')
    },
    
    async initializeApp({ dispatch }) {
      const token = localStorage.getItem('token')
      
      if (token) {
        try {
          await dispatch('auth/fetchUserInfo')
        } catch (error) {
          dispatch('auth/logout')
        }
      }
    },
    
    async logout({ dispatch }) {
      const result = await dispatch('auth/logout')
      
      dispatch('parking/clearParkingState')
      dispatch('prediction/clearPredictionState')
      dispatch('reservation/clearReservationState')
      dispatch('payment/clearPaymentState')
      dispatch('user/clearUserState')
      dispatch('admin/clearAdminState')
      dispatch('map/clearMapState')
      
      return result
    }
  }
})
