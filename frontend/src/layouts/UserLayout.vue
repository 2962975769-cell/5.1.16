<template>
  <el-container>
    <el-header>
      <div class="header-content">
        <div class="logo" @click="goHome">
          <el-icon :size="24"><Parking /></el-icon>
          <span class="title">智享停车</span>
        </div>
        <el-menu
          :default-active="activeMenu"
          mode="horizontal"
          :router="true"
          class="nav-menu"
        >
          <el-menu-item index="/user/dashboard">
            <el-icon><House /></el-icon>
            <span>首页</span>
          </el-menu-item>
          <el-menu-item index="/user/map">
            <el-icon><MapLocation /></el-icon>
            <span>车位地图</span>
          </el-menu-item>
          <el-menu-item index="/user/lots">
            <el-icon><OfficeBuilding /></el-icon>
            <span>停车场</span>
          </el-menu-item>
          <el-menu-item index="/user/reservations">
            <el-icon><Calendar /></el-icon>
            <span>我的预约</span>
          </el-menu-item>
          <el-menu-item index="/user/history">
            <el-icon><List /></el-icon>
            <span>停车记录</span>
          </el-menu-item>
        </el-menu>
        <div class="user-area">
          <el-dropdown @command="handleCommand">
            <span class="user-dropdown">
              <el-avatar :size="32" class="user-avatar">
                {{ userName?.charAt(0)?.toUpperCase() }}
              </el-avatar>
              <span class="user-name">{{ userName }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>
                  个人中心
                </el-dropdown-item>
                <el-dropdown-item command="payments">
                  <el-icon><Wallet /></el-icon>
                  我的支付
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </el-header>
    
    <el-main>
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </el-main>
    
    <el-footer>
      <div class="footer-content">
        <p>&copy; 2024 智享停车 - 智能城市停车解决方案</p>
      </div>
    </el-footer>
  </el-container>
</template>

<script>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessageBox } from 'element-plus'

export default {
  name: 'UserLayout',
  
  setup() {
    const route = useRoute()
    const router = useRouter()
    const store = useStore()
    
    const activeMenu = computed(() => route.path)
    const userName = computed(() => store.state.user?.username || '用户')
    
    const goHome = () => {
      router.push('/user/dashboard')
    }
    
    const handleCommand = async (command) => {
      switch (command) {
        case 'profile':
          router.push('/user/profile')
          break
        case 'payments':
          router.push('/user/payments')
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
      goHome,
      handleCommand
    }
  }
}
</script>

<style scoped>
.el-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  height: 60px !important;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  color: white;
}

.logo .title {
  font-size: 20px;
  font-weight: bold;
  letter-spacing: 1px;
}

.nav-menu {
  background-color: transparent;
  border-bottom: none;
}

.nav-menu .el-menu-item {
  color: rgba(255, 255, 255, 0.85);
  border-bottom: none;
  height: 60px;
  line-height: 60px;
}

.nav-menu .el-menu-item:hover,
.nav-menu .el-menu-item.is-active {
  background-color: rgba(255, 255, 255, 0.15);
  color: white;
  border-bottom: 2px solid white;
}

.user-area {
  display: flex;
  align-items: center;
}

.user-dropdown {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  color: white;
}

.user-avatar {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  font-weight: bold;
}

.user-name {
  font-size: 14px;
}

.el-main {
  padding: 20px;
  min-height: calc(100vh - 120px);
}

.el-footer {
  background: #303133;
  color: #909399;
  height: 60px !important;
}

.footer-content {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 13px;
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
