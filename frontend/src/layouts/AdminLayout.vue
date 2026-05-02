<template>
  <el-container>
    <el-aside width="220px" class="sidebar">
      <div class="sidebar-logo" @click="goHome">
        <el-icon :size="28" :color="'white'"><Parking /></el-icon>
        <span class="logo-text">智享停车</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        :router="true"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>数据概览</span>
        </el-menu-item>
        
        <el-sub-menu index="user-management">
          <template #title>
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </template>
          <el-menu-item index="/admin/users">用户列表</el-menu-item>
        </el-sub-menu>
        
        <el-sub-menu index="parking-management">
          <template #title>
            <el-icon><OfficeBuilding /></el-icon>
            <span>停车场管理</span>
          </template>
          <el-menu-item index="/admin/parking-lots">停车场列表</el-menu-item>
          <el-menu-item index="/admin/parking-records">停车记录</el-menu-item>
        </el-sub-menu>
        
        <el-menu-item index="/admin/analytics">
          <el-icon><TrendCharts /></el-icon>
          <span>数据分析</span>
        </el-menu-item>
        
        <el-menu-item index="/admin/settings">
          <el-icon><Setting /></el-icon>
          <span>系统设置</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    
    <el-container>
      <el-header class="admin-header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/admin/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="breadcrumb.length > 0">
              {{ breadcrumb[breadcrumb.length - 1] }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <span class="user-dropdown">
              <el-avatar :size="32" class="user-avatar">
                <el-icon><UserFilled /></el-icon>
              </el-avatar>
              <span class="user-name">{{ userName }}</span>
              <span class="admin-badge">管理员</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="goUser">
                  <el-icon><View /></el-icon>
                  访问用户端
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      
      <el-main class="admin-main">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessageBox } from 'element-plus'

const breadcrumbMap = {
  '/admin/dashboard': ['数据概览'],
  '/admin/users': ['用户列表'],
  '/admin/parking-lots': ['停车场列表'],
  '/admin/parking-records': ['停车记录'],
  '/admin/analytics': ['数据分析'],
  '/admin/settings': ['系统设置']
}

export default {
  name: 'AdminLayout',
  
  setup() {
    const route = useRoute()
    const router = useRouter()
    const store = useStore()
    
    const activeMenu = computed(() => route.path)
    const userName = computed(() => store.state.user?.username || '管理员')
    const breadcrumb = computed(() => breadcrumbMap[route.path] || [])
    
    const goHome = () => {
      router.push('/admin/dashboard')
    }
    
    const handleCommand = async (command) => {
      switch (command) {
        case 'goUser':
          router.push('/user/dashboard')
          break
        case 'logout':
          try {
            await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
              confirmButtonText: '确定',
              cancelButtonText: '取消',
              type: 'warning'
            })
            await store.dispatch('logout')
            router.push('/login')
          } catch (error) {
            if (error !== 'cancel') {
              console.error('Logout error:', error)
            }
          }
          break
      }
    }
    
    return {
      activeMenu,
      userName,
      breadcrumb,
      goHome,
      handleCommand
    }
  }
}
</script>

<style scoped>
.sidebar {
  background-color: #304156;
  height: 100vh;
  position: fixed;
  left: 0;
  top: 0;
  z-index: 1000;
}

.sidebar-logo {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 15px;
  background-color: #263445;
  cursor: pointer;
}

.logo-text {
  color: white;
  font-size: 18px;
  font-weight: bold;
  margin-left: 10px;
}

.sidebar-menu {
  border-right: none;
}

.admin-header {
  background: white;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 60px !important;
  margin-left: 220px;
}

.header-left {
  flex: 1;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-dropdown {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.user-dropdown:hover {
  background-color: #f5f7fa;
}

.user-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.user-name {
  font-size: 14px;
  color: #303133;
}

.admin-badge {
  font-size: 12px;
  padding: 2px 6px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 4px;
}

.admin-main {
  margin-left: 220px;
  padding: 20px;
  min-height: calc(100vh - 60px);
  background-color: #f5f7fa;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
