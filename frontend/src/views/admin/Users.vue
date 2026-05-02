<template>
  <div class="admin-users-container">
    <el-card class="filter-card">
      <el-form :inline="true" :model="filterForm">
        <el-form-item label="搜索">
          <el-input
            v-model="filterForm.search"
            placeholder="搜索用户名/邮箱/手机号"
            clearable
            @keyup.enter="fetchUsers"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="用户类型">
          <el-select v-model="filterForm.is_admin" placeholder="全部用户" clearable>
            <el-option label="管理员" :value="true" />
            <el-option label="普通用户" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchUsers">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card>
      <template #header>
        <div class="card-header">
          <span class="card-title">
            <el-icon><User /></el-icon>
            用户列表
          </span>
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>
            添加用户
          </el-button>
        </div>
      </template>

      <el-table
        :data="users"
        v-loading="loading"
        style="width: 100%"
        empty-text="暂无用户数据"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" width="120">
          <template #default="scope">
            <div class="user-info">
              <el-avatar :size="24" class="mini-avatar">
                {{ scope.row.username?.charAt(0)?.toUpperCase() }}
              </el-avatar>
              <span>{{ scope.row.username }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="email" label="邮箱" min-width="200" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column prop="is_admin" label="类型" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.is_admin ? 'danger' : 'primary'" size="small">
              {{ scope.row.is_admin ? '管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="total_parkings" label="停车次数" width="100">
          <template #default="scope">
            {{ scope.row.total_parkings || 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="total_spent" label="消费金额" width="120">
          <template #default="scope">
            <span class="price">¥{{ scope.row.total_spent || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="viewDetail(scope.row)">
              查看
            </el-button>
            <el-button type="warning" link size="small" @click="editUser(scope.row)">
              编辑
            </el-button>
            <el-button
              v-if="!scope.row.is_admin"
              type="danger"
              link
              size="small"
              @click="handleDelete(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        class="pagination"
      />
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
    >
      <el-form
        :model="userForm"
        :rules="formRules"
        ref="userFormRef"
        label-width="100px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="userForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="userForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="用户类型" prop="is_admin">
          <el-radio-group v-model="userForm.is_admin">
            <el-radio :value="false">普通用户</el-radio>
            <el-radio :value="true">管理员</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="密码" v-if="!isEdit" prop="password">
          <el-input
            v-model="userForm.password"
            type="password"
            show-password
            placeholder="请输入密码"
          />
        </el-form-item>
        <el-form-item label="重置密码" v-if="isEdit">
          <el-input
            v-model="userForm.new_password"
            type="password"
            show-password
            placeholder="留空则不修改"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="detailVisible"
      title="用户详情"
      width="600px"
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="用户名">{{ currentUser?.username }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ currentUser?.email }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ currentUser?.phone }}</el-descriptions-item>
        <el-descriptions-item label="用户类型">
          <el-tag :type="currentUser?.is_admin ? 'danger' : 'primary'" size="small">
            {{ currentUser?.is_admin ? '管理员' : '普通用户' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="停车次数">{{ currentUser?.total_parkings || 0 }}</el-descriptions-item>
        <el-descriptions-item label="消费金额">
          <span class="price">¥{{ currentUser?.total_spent || 0 }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="注册时间" :span="2">
          {{ formatTime(currentUser?.created_at) }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

export default {
  name: 'AdminUsers',
  
  setup() {
    const store = useStore()
    
    const submitting = ref(false)
    const dialogVisible = ref(false)
    const detailVisible = ref(false)
    const isEdit = ref(false)
    const userFormRef = ref(null)
    const currentUser = ref(null)
    
    const loading = computed(() => store.getters['admin/adminLoading'])
    const users = computed(() => store.getters['admin/adminUsers'])
    const pagination = computed(() => store.getters['admin/adminPagination'])
    
    const currentPage = computed({
      get: () => pagination.value.currentPage,
      set: (val) => {
        store.commit('admin/SET_PAGINATION', { currentPage: val })
      }
    })
    
    const pageSize = computed({
      get: () => pagination.value.pageSize,
      set: (val) => {
        store.commit('admin/SET_PAGINATION', { pageSize: val })
      }
    })
    
    const total = computed(() => pagination.value.total)
    
    const filterForm = reactive({
      search: '',
      is_admin: null
    })
    
    const userForm = reactive({
      username: '',
      email: '',
      phone: '',
      is_admin: false,
      password: '',
      new_password: ''
    })
    
    const formRules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' }
      ],
      email: [
        { required: true, message: '请输入邮箱', trigger: 'blur' },
        { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' }
      ]
    }
    
    const dialogTitle = computed(() => isEdit.value ? '编辑用户' : '添加用户')
    
    const formatTime = (time) => {
      return time ? dayjs(time).format('YYYY-MM-DD HH:mm') : '-'
    }
    
    const fetchUsers = async () => {
      await store.dispatch('admin/fetchUsers', {
        page: currentPage.value,
        perPage: pageSize.value,
        search: filterForm.search,
        is_admin: filterForm.is_admin
      })
    }
    
    const resetFilter = () => {
      filterForm.search = ''
      filterForm.is_admin = null
      currentPage.value = 1
      fetchUsers()
    }
    
    const handleSizeChange = (val) => {
      pageSize.value = val
      currentPage.value = 1
      fetchUsers()
    }
    
    const handleCurrentChange = (val) => {
      currentPage.value = val
      fetchUsers()
    }
    
    const showAddDialog = () => {
      isEdit.value = false
      userForm.username = ''
      userForm.email = ''
      userForm.phone = ''
      userForm.is_admin = false
      userForm.password = ''
      userForm.new_password = ''
      dialogVisible.value = true
    }
    
    const editUser = (row) => {
      isEdit.value = true
      currentUser.value = row
      userForm.username = row.username
      userForm.email = row.email
      userForm.phone = row.phone
      userForm.is_admin = row.is_admin
      userForm.password = ''
      userForm.new_password = ''
      dialogVisible.value = true
    }
    
    const viewDetail = (row) => {
      currentUser.value = row
      detailVisible.value = true
    }
    
    const handleDelete = async (row) => {
      try {
        await ElMessageBox.confirm(`确定要删除用户 ${row.username} 吗？`, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const result = await store.dispatch('admin/deleteUser', row.id)
        
        if (result.success) {
          ElMessage.success('删除成功')
          fetchUsers()
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('Delete user error:', error)
        }
      }
    }
    
    const submitForm = async () => {
      if (!userFormRef.value) return
      
      await userFormRef.value.validate(async (valid) => {
        if (valid) {
          submitting.value = true
          
          try {
            const userData = {
              username: userForm.username,
              email: userForm.email,
              phone: userForm.phone,
              is_admin: userForm.is_admin
            }
            
            let result
            
            if (isEdit.value) {
              if (userForm.new_password) {
                userData.new_password = userForm.new_password
              }
              result = await store.dispatch('admin/updateUser', {
                userId: currentUser.value.id,
                userData
              })
            } else {
              userData.password = userForm.password
              result = await store.dispatch('admin/createUser', userData)
            }
            
            if (result.success) {
              ElMessage.success(isEdit.value ? '更新成功' : '添加成功')
              dialogVisible.value = false
              fetchUsers()
            }
          } catch (error) {
            console.error('Submit form error:', error)
          } finally {
            submitting.value = false
          }
        }
      })
    }
    
    onMounted(() => {
      fetchUsers()
    })
    
    return {
      loading,
      submitting,
      dialogVisible,
      detailVisible,
      isEdit,
      dialogTitle,
      users,
      total,
      currentPage,
      pageSize,
      userFormRef,
      currentUser,
      filterForm,
      userForm,
      formRules,
      formatTime,
      fetchUsers,
      resetFilter,
      handleSizeChange,
      handleCurrentChange,
      showAddDialog,
      editUser,
      viewDetail,
      handleDelete,
      submitForm
    }
  }
}
</script>

<style scoped>
.admin-users-container {
  padding: 0;
}

.filter-card {
  margin-bottom: 20px;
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

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mini-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 12px;
}

.price {
  color: #f56c6c;
  font-weight: bold;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
