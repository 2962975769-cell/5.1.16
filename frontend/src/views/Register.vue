<template>
  <div class="register-container">
    <div class="register-box">
      <div class="register-header">
        <el-icon :size="48" :color="'#667eea'"><Parking /></el-icon>
        <h1 class="title">注册账号</h1>
        <p class="subtitle">加入智享停车，体验智能停车服务</p>
      </div>
      
      <el-form
        ref="registerFormRef"
        :model="registerForm"
        :rules="registerRules"
        class="register-form"
      >
        <el-form-item prop="username">
          <el-input
            v-model="registerForm.username"
            placeholder="请输入用户名"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="email">
          <el-input
            v-model="registerForm.email"
            placeholder="请输入邮箱地址"
            prefix-icon="Message"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="phone">
          <el-input
            v-model="registerForm.phone"
            placeholder="请输入手机号码"
            prefix-icon="Phone"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="registerForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
          />
        </el-form-item>
        
        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            placeholder="请确认密码"
            prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleRegister"
          />
        </el-form-item>
        
        <el-form-item>
          <el-checkbox v-model="agreeTerms">
            我已阅读并同意
            <a href="#" class="terms-link">《用户协议》</a>
            和
            <a href="#" class="terms-link">《隐私政策》</a>
          </el-checkbox>
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            :disabled="!agreeTerms"
            class="register-button"
            @click="handleRegister"
          >
            注 册
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="register-footer">
        <p>
          已有账号？
          <router-link to="/login" class="login-link">立即登录</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { UserService } from '@/services'

export default {
  name: 'Register',
  
  setup() {
    const router = useRouter()
    const store = useStore()
    
    const registerFormRef = ref(null)
    const loading = computed(() => store.getters['auth/authLoading'])
    const agreeTerms = ref(false)
    
    const registerForm = reactive({
      username: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: ''
    })
    
    const validateConfirmPassword = (rule, value, callback) => {
      if (!value) {
        return callback(new Error('请确认密码'))
      }
      if (value !== registerForm.password) {
        return callback(new Error('两次输入的密码不一致'))
      }
      callback()
    }
    
    const registerRules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' },
        { min: 2, max: 20, message: '用户名长度在2到20个字符之间', trigger: 'blur' }
      ],
      email: [
        { required: true, message: '请输入邮箱地址', trigger: 'blur' },
        { 
          validator: (rule, value, callback) => {
            if (!value) return callback(new Error('请输入邮箱地址'))
            if (!UserService.validateEmail(value)) return callback(new Error('请输入正确的邮箱格式'))
            callback()
          }, 
          trigger: 'blur' 
        }
      ],
      phone: [
        { required: true, message: '请输入手机号码', trigger: 'blur' },
        { 
          validator: (rule, value, callback) => {
            if (!value) return callback(new Error('请输入手机号码'))
            if (!UserService.validatePhone(value)) return callback(new Error('请输入正确的手机号码'))
            callback()
          }, 
          trigger: 'blur' 
        }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { 
          validator: (rule, value, callback) => {
            if (!value) return callback(new Error('请输入密码'))
            if (!UserService.validatePassword(value)) return callback(new Error('密码长度在6到20个字符之间'))
            callback()
          }, 
          trigger: 'blur' 
        }
      ],
      confirmPassword: [
        { required: true, message: '请确认密码', trigger: 'blur' },
        { validator: validateConfirmPassword, trigger: 'blur' }
      ]
    }
    
    const handleRegister = async () => {
      if (!registerFormRef.value) return
      
      await registerFormRef.value.validate(async (valid) => {
        if (!valid) return
        
        const result = await store.dispatch('auth/register', {
          username: registerForm.username,
          email: registerForm.email,
          phone: registerForm.phone,
          password: registerForm.password
        })
        
        if (result.success) {
          ElMessage.success('注册成功')
          router.push('/user/dashboard')
        }
      })
    }
    
    return {
      registerFormRef,
      registerForm,
      registerRules,
      loading,
      agreeTerms,
      handleRegister
    }
  }
}
</script>

<style scoped>
.register-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.register-box {
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  padding: 40px;
  width: 100%;
  max-width: 420px;
}

.register-header {
  text-align: center;
  margin-bottom: 40px;
}

.register-header .title {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin: 15px 0 8px;
}

.register-header .subtitle {
  color: #909399;
  font-size: 14px;
}

.register-form {
  margin-bottom: 20px;
}

.register-button {
  width: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}

.register-button:hover:not(:disabled) {
  background: linear-gradient(135deg, #7c8ff0 0%, #8a5db5 100%);
}

.register-footer {
  text-align: center;
  color: #909399;
  font-size: 14px;
}

.login-link {
  color: #667eea;
  text-decoration: none;
  font-weight: 500;
}

.login-link:hover {
  text-decoration: underline;
}

.terms-link {
  color: #409EFF;
  text-decoration: none;
}

.terms-link:hover {
  text-decoration: underline;
}
</style>
