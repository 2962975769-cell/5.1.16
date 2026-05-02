<template>
  <div class="admin-settings-container">
    <el-card class="section-card">
      <template #header>
        <span class="card-title">
          <el-icon><Coin /></el-icon>
          定价规则
        </span>
      </template>
      
      <el-table :data="pricingSettings" v-loading="loading" style="width: 100%">
        <el-table-column prop="name" label="停车场" min-width="200" />
        <el-table-column prop="base_rate" label="基础费率" width="120">
          <template #default="scope">
            <span class="price">¥{{ scope.row.base_rate }}/小时</span>
          </template>
        </el-table-column>
        <el-table-column prop="peak_multiplier" label="高峰乘数" width="120">
          <template #default="scope">
            <el-tag type="warning">{{ scope.row.peak_multiplier }}x</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="scope">
            <el-button type="primary" link size="small" @click="editPricing(scope.row)">
              修改
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card class="section-card" style="margin-top: 20px">
      <template #header>
        <span class="card-title">
          <el-icon><Cpu /></el-icon>
          预测模型设置
        </span>
      </template>
      
      <el-descriptions :column="2" border>
        <el-descriptions-item label="模型版本">
          {{ modelSettings?.model_version || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="序列长度">
          {{ modelSettings?.sequence_length || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="预测间隔">
          {{ modelSettings?.prediction_interval_minutes || '-' }} 分钟
        </el-descriptions-item>
        <el-descriptions-item label="模型状态">
          <el-tag type="success">运行中</el-tag>
        </el-descriptions-item>
      </el-descriptions>
      
      <div class="model-actions" style="margin-top: 20px">
        <el-button type="primary" @click="trainModel" :loading="training">
          <el-icon><RefreshRight /></el-icon>
          重新训练模型
        </el-button>
        <el-button @click="clearCache">
          <el-icon><Delete /></el-icon>
          清除缓存
        </el-button>
      </div>
    </el-card>

    <el-card class="section-card" style="margin-top: 20px">
      <template #header>
        <span class="card-title">
          <el-icon><TrendCharts /></el-icon>
          动态定价规则
        </span>
      </template>
      
      <el-row :gutter="20">
        <el-col :span="12">
          <h4>占用率定价</h4>
          <el-table 
            :data="dynamicPricingRules?.occupancy_based || []" 
            v-loading="loading"
            size="small" 
            style="margin-top: 10px"
          >
            <el-table-column prop="description" label="占用率区间" />
            <el-table-column prop="multiplier" label="价格乘数" width="100">
              <template #default="scope">
                <el-tag :type="scope.row.multiplier > 1 ? 'warning' : 'success'" size="small">
                  {{ scope.row.multiplier }}x
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-col>
        
        <el-col :span="12">
          <h4>时段定价</h4>
          <el-table 
            :data="timeRules" 
            v-loading="loading"
            size="small" 
            style="margin-top: 10px"
          >
            <el-table-column prop="name" label="时段" />
            <el-table-column prop="time" label="时间段" />
            <el-table-column prop="multiplier" label="价格乘数" width="100">
              <template #default="scope">
                <el-tag :type="scope.row.multiplier > 1 ? 'warning' : 'success'" size="small">
                  {{ scope.row.multiplier }}x
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-col>
      </el-row>
    </el-card>

    <el-dialog
      v-model="pricingDialogVisible"
      title="修改定价"
      width="400px"
    >
      <el-form :model="pricingForm" label-width="100px">
        <el-form-item label="停车场">
          <el-input :value="currentPricing?.name" disabled />
        </el-form-item>
        <el-form-item label="基础费率">
          <el-input-number
            v-model="pricingForm.base_rate"
            :min="0"
            :precision="1"
            :step="0.5"
            style="width: 100%"
          >
            <template #suffix>元/小时</template>
          </el-input-number>
        </el-form-item>
        <el-form-item label="高峰乘数">
          <el-input-number
            v-model="pricingForm.peak_multiplier"
            :min="1"
            :precision="1"
            :step="0.1"
            style="width: 100%"
          >
            <template #suffix>倍</template>
          </el-input-number>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="pricingDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPricing" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'

export default {
  name: 'AdminSettings',
  
  setup() {
    const store = useStore()
    
    const training = ref(false)
    const submitting = ref(false)
    const pricingDialogVisible = ref(false)
    const currentPricing = ref(null)
    
    const pricingForm = reactive({
      base_rate: 0,
      peak_multiplier: 0
    })
    
    const loading = computed(() => store.getters['admin/adminLoading'])
    const pricingSettings = computed(() => store.getters['admin/pricingSettings'])
    const modelSettings = computed(() => store.getters['admin/modelSettings'])
    const dynamicPricingRules = computed(() => store.getters['admin/dynamicPricingRules'])
    
    const timeRules = computed(() => {
      const rules = dynamicPricingRules.value?.time_based
      if (!rules) return []
      return Object.entries(rules).map(([key, value]) => ({
        name: key === 'morning_peak' ? '早高峰' 
          : key === 'evening_peak' ? '晚高峰'
          : key === 'night_discount' ? '夜间优惠'
          : key,
        time: value.time_range || '',
        multiplier: value.multiplier || 1.0
      }))
    })
    
    const fetchAllData = async () => {
      await Promise.all([
        store.dispatch('admin/fetchPricingSettings'),
        store.dispatch('admin/fetchModelSettings'),
        store.dispatch('admin/fetchDynamicPricingRules')
      ])
    }
    
    const editPricing = (row) => {
      currentPricing.value = row
      pricingForm.base_rate = row.base_rate
      pricingForm.peak_multiplier = row.peak_multiplier
      pricingDialogVisible.value = true
    }
    
    const submitPricing = async () => {
      submitting.value = true
      
      try {
        const result = await store.dispatch('admin/updatePricingSetting', {
          lotId: currentPricing.value.id,
          pricingData: {
            base_rate: pricingForm.base_rate,
            peak_multiplier: pricingForm.peak_multiplier
          }
        })
        
        if (result.success) {
          ElMessage.success('定价已更新')
          pricingDialogVisible.value = false
          await store.dispatch('admin/fetchPricingSettings')
        }
      } catch (error) {
        console.error('Update pricing error:', error)
      } finally {
        submitting.value = false
      }
    }
    
    const trainModel = async () => {
      training.value = true
      
      try {
        const result = await store.dispatch('admin/trainModel', { epochs: 50 })
        
        if (result.success) {
          ElMessage.success('模型训练完成')
        }
      } catch (error) {
        console.error('Train model error:', error)
      } finally {
        training.value = false
      }
    }
    
    const clearCache = async () => {
      try {
        const result = await store.dispatch('admin/clearCache')
        
        if (result.success) {
          ElMessage.success('缓存已清除')
        }
      } catch (error) {
        console.error('Clear cache error:', error)
      }
    }
    
    onMounted(() => {
      fetchAllData()
    })
    
    return {
      training,
      submitting,
      pricingDialogVisible,
      currentPricing,
      loading,
      pricingSettings,
      pricingForm,
      modelSettings,
      dynamicPricingRules,
      timeRules,
      editPricing,
      submitPricing,
      trainModel,
      clearCache
    }
  }
}
</script>

<style scoped>
.admin-settings-container {
  padding: 0;
}

.section-card {
  margin-bottom: 20px;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
}

.price {
  color: #f56c6c;
  font-weight: bold;
}

.model-actions {
  display: flex;
  gap: 12px;
}

h4 {
  margin: 0 0 10px;
  color: #606266;
}
</style>
