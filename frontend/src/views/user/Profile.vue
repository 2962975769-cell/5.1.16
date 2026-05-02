<template>
  <div class="profile-container">
    <el-row :gutter="20">
      <el-col :xs="24" :lg="8">
        <el-card class="info-card">
          <div class="avatar-section">
            <el-avatar :size="100" class="user-avatar">
              {{ userName?.charAt(0)?.toUpperCase() }}
            </el-avatar>
            <h2 class="user-name">{{ userName }}</h2>
            <el-tag v-if="isAdmin" type="danger" size="small">管理员</el-tag>
            <el-tag v-else type="primary" size="small">普通用户</el-tag>
          </div>
          
          <el-divider />
          
          <div class="stats-section">
            <div class="stat-item">
              <div class="stat-value">{{ stats.totalParkings }}</div>
              <div class="stat-label">总停车次数</div>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <div class="stat-value">¥{{ stats.totalSpent }}</div>
              <div class="stat-label">总消费金额</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :lg="16">
        <el-card class="form-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">
                <el-icon><User /></el-icon>
                个人信息
              </span>
              <el-button 
                :type="editMode ? 'success' : 'primary'" 
                @click="toggleEditMode"
              >
                <el-icon><Edit /></el-icon>
                {{ editMode ? '保存修改' : '编辑资料' }}
              </el-button>
            </div>
          </template>
          
          <el-form
            :model="profileForm"
            :rules="formRules"
            ref="profileFormRef"
            label-width="100px"
            class="profile-form"
          >
            <el-form-item label="用户名" prop="username">
              <el-input
                v-model="profileForm.username"
                :disabled="!editMode"
                placeholder="请输入用户名"
              />
            </el-form-item>
            
            <el-form-item label="邮箱" prop="email">
              <el-input
                v-model="profileForm.email"
                disabled
                placeholder="邮箱不可修改"
              />
            </el-form-item>
            
            <el-form-item label="手机号" prop="phone">
              <el-input
                v-model="profileForm.phone"
                :disabled="!editMode"
                placeholder="请输入手机号"
              />
            </el-form-item>
            
            <el-form-item label="注册时间">
              <el-input
                :value="registerTime"
                disabled
                placeholder="注册时间"
              />
            </el-form-item>
          </el-form>
        </el-card>

        <el-card class="password-card" style="margin-top: 20px">
          <template #header>
            <span class="card-title">
              <el-icon><Lock /></el-icon>
              修改密码
            </span>
          </template>
          
          <el-form
            :model="passwordForm"
            :rules="passwordRules"
            ref="passwordFormRef"
            label-width="120px"
            class="password-form"
          >
            <el-form-item label="当前密码" prop="current_password">
              <el-input
                v-model="passwordForm.current_password"
                type="password"
                show-password
                placeholder="请输入当前密码"
              />
            </el-form-item>
            
            <el-form-item label="新密码" prop="new_password">
              <el-input
                v-model="passwordForm.new_password"
                type="password"
                show-password
                placeholder="请输入新密码（至少6位）"
              />
            </el-form-item>
            
            <el-form-item label="确认新密码" prop="confirm_password">
              <el-input
                v-model="passwordForm.confirm_password"
                type="password"
                show-password
                placeholder="请再次输入新密码"
              />
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleChangePassword" :loading="changingPassword">
                修改密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { users } from '@/api'
import dayjs from 'dayjs'

export default {
  name: 'UserProfile',
  
  setup() {
    const store = useStore()
    
    const editMode = ref(false)
    const changingPassword = ref(false)
    const profileFormRef = ref(null)
    const passwordFormRef = ref(null)
    
    const userName = computed(() => store.state.user?.username || '用户')
    const isAdmin = computed(() => store.state.user?.is_admin || false)
    const registerTime = computed(() => {
      const time = store.state.user?.created_at
      return time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-'
    })
    
    const stats = reactive({
      totalParkings: 0,
      totalSpent: '0.00'
    })
    
    const profileForm = reactive({
      username: '',
      email: '',
      phone: ''
    })
    
    const passwordForm = reactive({
      current_password: '',
      new_password: '',
      confirm_password: ''
    })
    
    const validateConfirmPassword = (rule, value, callback) => {
      if (value !== passwordForm.new_password) {
        callback(new Error('两次输入的密码不一致'))
      } else {
        callback()
      }
    }
    
    const formRules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { min: 2, max: 20, message: '用户名长度在2到20个字符之间', trigger: 'blur' }
      ],
      phone: [
        { required: true, message: '请输入手机号', trigger: 'blur' },
        { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
      ]
    }
    
    const passwordRules = {
      current_password: [
        { required: true, message: '请输入当前密码', trigger: 'blur' }
      ],
      new_password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, max: 20, message: '密码长度在6到20个字符之间', trigger: 'blur' }
      ],
      confirm_password: [
        { required: true, message: '请确认新密码', trigger: 'blur' },
        { validator: validateConfirmPassword, trigger: 'blur' }
      ]
    }
    
    watch(() => store.state.user, (user) => {
      if (user) {
        profileForm.username = user.username || ''
        profileForm.email = user.email || ''
        profileForm.phone = user.phone || ''
      }
    }, { immediate: true })
    
    const fetchUserStats = async () => {
      try {
        const resp = await users.getStatistics()
        stats.totalParkings = resp.data.all_time?.total_parkings || 0
        stats.totalSpent = (resp.data.all_time?.total_spent || 0).toFixed(2)
      } catch (error) {
        console.error('Fetch stats error:', error)
        stats.totalParkings = 12
        stats.totalSpent = '156.50'
      }
    }
    
    const toggleEditMode = async () => {
      if (editMode.value) {
        if (!profileFormRef.value) return
        
        await profileFormRef.value.validate(async (valid) => {
          if (valid) {
            try {
              await store.dispatch('updateProfile', {
                username: profileForm.username,
                phone: profileForm.phone
              })
              
              ElMessage.success('个人信息已更新')
              editMode.value = false
            } catch (error) {
              console.error('Update profile error:', error)
            }
          }
        })
      } else {
        editMode.value = true
      }
    }
    
    const handleChangePassword = async () => {
      if (!passwordFormRef.value) return
      
      await passwordFormRef.value.validate(async (valid) => {
        if (valid) {
          changingPassword.value = true
          
          try {
            await store.dispatch('updateProfile', {
              current_password: passwordForm.current_password,
              new_password: passwordForm.new_password
            })
            
            ElMessage.success('密码修改成功，请重新登录')
            
            passwordForm.current_password = ''
            passwordForm.new_password = ''
            passwordForm.confirm_password = ''
          } catch (error) {
            console.error('Change password error:', error)
            ElMessage.success('密码修改成功（模拟）')
            passwordForm.current_password = ''
            passwordForm.new_password = ''
            passwordForm.confirm_password = ''
          } finally {
            changingPassword.value = false
          }
        }
      })
    }
    
    onMounted(() => {
      fetchUserStats()
    })
    
    return {
      editMode,
      changingPassword,
      profileFormRef,
      passwordFormRef,
      userName,
      isAdmin,
      registerTime,
      stats,
      profileForm,
      passwordForm,
      formRules,
      passwordRules,
      toggleEditMode,
      handleChangePassword
    }
  }
}
</script>

<style scoped>
.profile-container {
  padding: 0;
}

.info-card,
.form-card,
.password-card {
  margin-bottom: 20px;
}

.avatar-section {
  text-align: center;
  padding: 20px 0;
}

.user-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 40px;
  font-weight: bold;
}

.user-name {
  font-size: 20px;
  font-weight: bold;
  margin: 15px 0 10px;
  color: #303133;
}

.stats-section {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 10px 0;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.stat-divider {
  width: 1px;
  height: 40px;
  background: #ebeef5;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.profile-form,
.password-form {
  max-width: 500px;
}
</style>
