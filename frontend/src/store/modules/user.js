import { UserService } from '@/services'
import { handleError } from '@/utils/errorHandler'

const state = {
  profile: null,
  statistics: null,
  loading: false,
  error: null
}

const getters = {
  userProfile: state => state.profile,
  userStatistics: state => state.statistics,
  userLoading: state => state.loading,
  userError: state => state.error,
  username: state => state.profile?.username || '',
  userEmail: state => state.profile?.email || '',
  userPhone: state => state.profile?.phone || '',
  isAdmin: state => state.profile?.is_admin || false,
  totalParkings: state => state.statistics?.allTime?.totalParkings || 0,
  totalSpent: state => state.statistics?.allTime?.totalSpent || 0
}

const mutations = {
  SET_PROFILE(state, profile) {
    state.profile = profile
  },
  
  SET_STATISTICS(state, statistics) {
    state.statistics = statistics
  },
  
  SET_LOADING(state, loading) {
    state.loading = loading
  },
  
  SET_ERROR(state, error) {
    state.error = error
  },
  
  CLEAR_USER_STATE(state) {
    state.profile = null
    state.statistics = null
    state.error = null
  }
}

const actions = {
  async fetchProfile({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await UserService.getProfile()
      
      if (result.success) {
        commit('SET_PROFILE', result.data)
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
  
  async fetchStatistics({ commit }) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await UserService.getStatistics()
      
      if (result.success) {
        const formattedStats = UserService.formatUserStats(result.data)
        commit('SET_STATISTICS', formattedStats)
        return { success: true, data: formattedStats }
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
  
  async updateProfile({ commit, dispatch }, profileData) {
    commit('SET_LOADING', true)
    commit('SET_ERROR', null)
    
    try {
      const result = await UserService.updateProfile(profileData)
      
      if (result.success) {
        commit('SET_PROFILE', result.data.user)
        return { success: true, data: result.data.user }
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
  
  getGreeting() {
    return UserService.getGreeting()
  },
  
  getTodayDate() {
    return UserService.getTodayDate()
  },
  
  clearError({ commit }) {
    commit('SET_ERROR', null)
  },
  
  clearUserState({ commit }) {
    commit('CLEAR_USER_STATE')
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}
