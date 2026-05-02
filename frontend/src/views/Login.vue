<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <el-icon :size="48" :color="'#667eea'"><Parking /></el-icon>
        <h1 class="title">智享停车</h1>
        <p class="subtitle">智能城市停车解决方案</p>
      </div>
      
      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
      >
        <el-form-item prop="email">
          <el-input
            v-model="loginForm.email"
            placeholder="请输入邮箱地址"
            prefix-icon="Message"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        
        <el-form-item>
          <el-checkbox v-model="rememberMe">记住我</el-checkbox>
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="login-button"
            @click="handleLogin"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="login-footer">
        <p>
          还没有账号？
          <router-link to="/register" class="register-link">立即注册</router-link>
        </p>
      </div>
      
      <div class="demo-tips">
        <el-alert
          title="演示账号"
          type="info"
          :closable="false"
          show-icon
        >
          <p>管理员：admin@smartparking.com / admin123</p>
          <p>普通用户：test@example.com / test123</p>
        </el-alert>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { UserService } from '@/services'

export default {
  name: 'Login',
  
  setup() {
    const router = useRouter()
    const route = useRoute()
    const store = useStore()
    
    const loginFormRef = ref(null)
    const loading = computed(() => store.getters['auth/authLoading'])
    const rememberMe = ref(false)
    
    const loginForm = reactive({
      email: '',
      password: ''
    })
    
    const validateEmail = (rule, value, callback) => {
      if (!value) {
        return callback(new Error('请输入邮箱地址'))
      }
      if (!UserService.validateEmail(value)) {
        return callback(new Error('请输入正确的邮箱格式'))
      }
      callback()
    }
    
    const loginRules = {
      email: [
        { required: true, message: '请输入邮箱地址', trigger: 'blur' },
        { validator: validateEmail, trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
      ]
    }
    
    onMounted(() => {
      const savedEmail = localStorage.getItem('remembered_email')
      if (savedEmail) {
        loginForm.email = savedEmail
        rememberMe.value = true
      }
    })
    
    const handleLogin = async () => {
      if (!loginFormRef.value) return
      
      await loginFormRef.value.validate(async (valid) => {
        if (!valid) return
        
        if (rememberMe.value) {
          localStorage.setItem('remembered_email', loginForm.email)
        } else {
          localStorage.removeItem('remembered_email')
        }
        
        const result = await store.dispatch('auth/login', {
          email: loginForm.email,
          password: loginForm.password
        })
        
        if (result.success) {
          ElMessage.success('登录成功')
          
          const redirect = route.query.redirect
          if (redirect) {
            router.push(redirect)
          } else {
            if (store.getters['auth/isAdmin']) {
              router.push('/admin/dashboard')
            } else {
              router.push('/user/dashboard')
            }
          }
        } else {
          loginForm.password = ''
        }
      })
    }
    
    return {
      loginFormRef,
      loginForm,
      loginRules,
      loading,
      rememberMe,
      handleLogin
    }
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-box {
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  padding: 40px;
  width: 100%;
  max-width: 420px;
}

.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.login-header .title {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin: 15px 0 8px;
}

.login-header .subtitle {
  color: #909399;
  font-size: 14px;
}

.login-form {
  margin-bottom: 20px;
}

.login-button {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}

.login-button:hover {
  background: linear-gradient(135deg, #7c8ff0 0%, #8a5db5 100%);
}

.login-footer {
  text-align: center;
  color: #909399;
  font-size: 14px;
}

.register-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.register-link:hover {
  text-decoration: underline;
}

.demo-tips {
  margin-top: 24px;
}

.demo-tips p {
  margin: 4px 0;
  font-size: 12px;
}
</style>
