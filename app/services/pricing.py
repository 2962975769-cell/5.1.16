from datetime import datetime

def calculate_price(duration_minutes, base_rate, peak_multiplier, reference_time=None):
    """
    计算动态停车费用
    
    参数:
        duration_minutes: 停车时长（分钟）
        base_rate: 基础费率（元/小时）
        peak_multiplier: 高峰时段乘数
        reference_time: 参考时间（用于判断是否高峰时段）
    
    返回:
        总费用（元）
    """
    if reference_time is None:
        reference_time = datetime.now()
    
    hour = reference_time.hour
    is_peak = (7 <= hour < 10) or (17 <= hour < 20)
    
    effective_rate = base_rate * peak_multiplier if is_peak else base_rate
    
    hours = duration_minutes / 60.0
    
    minimum_charge = effective_rate * 0.25
    total_cost = max(hours * effective_rate, minimum_charge)
    
    return round(total_cost, 2)

def calculate_dynamic_price(predicted_occupancy_rate, base_rate, peak_multiplier):
    """
    根据预测的车位占用率计算动态价格
    
    参数:
        predicted_occupancy_rate: 预测的占用率 (0-1)
        base_rate: 基础费率
        peak_multiplier: 高峰乘数
    
    返回:
        动态价格
    """
    if predicted_occupancy_rate < 0.3:
        multiplier = 0.8
    elif predicted_occupancy_rate < 0.5:
        multiplier = 1.0
    elif predicted_occupancy_rate < 0.7:
        multiplier = 1.2
    elif predicted_occupancy_rate < 0.85:
        multiplier = peak_multiplier
    else:
        multiplier = peak_multiplier * 1.3
    
    return round(base_rate * multiplier, 2)

def is_peak_hour(time=None):
    """
    判断是否为高峰时段
    早高峰: 7:00-10:00
    晚高峰: 17:00-20:00
    """
    if time is None:
        time = datetime.now()
    
    hour = time.hour
    return (7 <= hour < 10) or (17 <= hour < 20)
