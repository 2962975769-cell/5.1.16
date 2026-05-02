import { AuthService, UserService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  user: null,
  token: localStorage.getItem('token') || null,
  loading: false,
  error: null
}

const getters = {
  isAuthenticated: state => !!state.token,
  isAdmin: state => state.user?.is_admin || false,
  currentUser: state => state.user,
  authToken: state => state.token,
  authLoading: state => state.loading,
  authError: state => state.error
}

const mutations = {
  SET_TOKEN(state, token) {
    state.token = token
    if (token) {
      localStorage.setItem('token', token)
    } else {
      localStorage.removeItem('token')
    }
  },
  
  SET_USER(state, user) {
    state.user = user
  },
  
  SET_LOADING(state, loading) {
    state.loading = loading
  },
  
  SET_ERROR(state, error) {
    state.error = error
  },
  
  CLEAR_AUTH(state) {
    state.token = null
    state.user = null
    state.error = null
    state.loading = false
    localStorage.removeItem('token')
  }
}

const actions = {
  async login({ commit, dispatch }, credentials) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AuthService.login(credentials)
      
      if (result.success) {
        const { access_token, user } = result.data
        
        commit('SET_TOKEN', access_token)
        commit('SET_USER', user)
        
        return { success: true, user, access_token }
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
  
  async register({ commit, dispatch }, userData) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await AuthService.register(userData)
      
      if (result.success) {
        const { access_token, user } = result.data
        
        commit('SET_TOKEN', access_token)
        commit('SET_USER', user)
        
        return { success: true, user, access_token }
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
  
  async logout({ commit }) {
    try {
      await AuthService.logout()
    } catch (error) {
      console.warn('Logout API call failed:', error)
    }
    
    commit('CLEAR_AUTH')
    
    return { success: true }
  },
  
  async fetchUserInfo({ commit, state }) {
    if (!state.token) {
      const error = new Error('No token available')
      commit('SET_ERROR', error)
      return { success: false, error }
    }
    
    commit('SET_LOADING', true)
    
    try {
      const result = await UserService.getProfile()
      
      if (result.success) {
        commit('SET_USER', result.data)
        return { success: true, user: result.data }
      } else {
        if (result.error?.type === 'AUTH_ERROR') {
          commit('CLEAR_AUTH')
        }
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
  
  async updateProfile({ commit, state }, profileData) {
    commit('SET_LOADING', true)
    
    try {
      const result = await UserService.updateProfile(profileData)
      
      if (result.success) {
        commit('SET_USER', result.data.user)
        return { success: true, user: result.data.user }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      const appError = handleError(error, { showError: true })
      return { success: false, error: appError }
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  clearError({ commit }) {
    commit('SET_ERROR', null)
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
