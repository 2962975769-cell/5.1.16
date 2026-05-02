import { createStore } from 'vuex'
import api from '@/api'

export default createStore({
  state: {
    user: null,
    token: localStorage.getItem('token') || null
  },
  
  getters: {
    isAuthenticated: state => !!state.token,
    isAdmin: state => state.user?.is_admin || false,
    userName: state => state.user?.username || ''
  },
  
  mutations: {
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
    
    CLEAR_AUTH(state) {
      state.token = null
      state.user = null
      localStorage.removeItem('token')
    }
  },
  
  actions: {
    async login({ commit, dispatch }, credentials) {
      const response = await api.auth.login(credentials)
      const { access_token, user } = response.data
      
      commit('SET_TOKEN', access_token)
      commit('SET_USER', user)
      
      return response.data
    },
    
    async register({ commit }, userData) {
      const response = await api.auth.register(userData)
      const { access_token, user } = response.data
      
      commit('SET_TOKEN', access_token)
      commit('SET_USER', user)
      
      return response.data
    },
    
    async logout({ commit }) {
      try {
        await api.auth.logout()
      } catch (error) {
        console.error('Logout error:', error)
      }
      
      commit('CLEAR_AUTH')
    },
    
    async fetchUserInfo({ commit, state }) {
      if (!state.token) {
        throw new Error('No token available')
      }
      
      const response = await api.auth.getProfile()
      commit('SET_USER', response.data)
      
      return response.data
    },
    
    async updateProfile({ commit }, profileData) {
      const response = await api.auth.updateProfile(profileData)
      commit('SET_USER', response.data.user)
      
      return response.data
    }
  }
})
