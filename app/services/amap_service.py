import requests
import json
from flask import current_app
from app import cache

class AmapService:
    def __init__(self):
        self.base_url = 'https://restapi.amap.com/v3'
    
    def _get_api_key(self):
        try:
            return current_app.config.get('AMAP_KEY', '')
        except:
            return ''
    
    @cache.memoize(timeout=3600)
    def geocode(self, address, city=None):
        """
        地理编码：将地址转换为经纬度坐标
        """
        api_key = self._get_api_key()
        
        if not api_key:
            return self._mock_geocode(address)
        
        params = {
            'key': api_key,
            'address': address,
            'output': 'json'
        }
        
        if city:
            params['city'] = city
        
        try:
            response = requests.get(
                f'{self.base_url}/geocode/geo',
                params=params,
                timeout=10
            )
            
            data = response.json()
            
            if data.get('status') == '1' and data.get('geocodes'):
                geocode = data['geocodes'][0]
                location = geocode['location'].split(',')
                
                return {
                    'success': True,
                    'longitude': float(location[0]),
                    'latitude': float(location[1]),
                    'formatted_address': geocode.get('formatted_address', address),
                    'city': geocode.get('city'),
                    'district': geocode.get('district')
                }
            
            return self._mock_geocode(address)
        
        except Exception as e:
            return self._mock_geocode(address)
    
    @cache.memoize(timeout=3600)
    def reverse_geocode(self, longitude, latitude):
        """
        逆地理编码：将经纬度坐标转换为地址
        """
        api_key = self._get_api_key()
        
        if not api_key:
            return self._mock_reverse_geocode(longitude, latitude)
        
        params = {
            'key': api_key,
            'location': f'{longitude},{latitude}',
            'output': 'json'
        }
        
        try:
            response = requests.get(
                f'{self.base_url}/geocode/regeo',
                params=params,
                timeout=10
            )
            
            data = response.json()
            
            if data.get('status') == '1' and data.get('regeocode'):
                regeocode = data['regeocode']
                
                return {
                    'success': True,
                    'formatted_address': regeocode.get('formatted_address', ''),
                    'province': regeocode.get('addressComponent', {}).get('province', ''),
                    'city': regeocode.get('addressComponent', {}).get('city', ''),
                    'district': regeocode.get('addressComponent', {}).get('district', ''),
                    'street': regeocode.get('addressComponent', {}).get('street', '')
                }
            
            return self._mock_reverse_geocode(longitude, latitude)
        
        except Exception as e:
            return self._mock_reverse_geocode(longitude, latitude)
    
    @cache.memoize(timeout=300)
    def get_direction(self, origin_longitude, origin_latitude, 
                      dest_longitude, dest_latitude, strategy=0):
        """
        路径规划
        strategy: 0=速度优先, 1=费用优先, 2=距离优先, 3=躲避拥堵
        """
        api_key = self._get_api_key()
        
        if not api_key:
            return self._mock_direction(
                origin_longitude, origin_latitude,
                dest_longitude, dest_latitude
            )
        
        params = {
            'key': api_key,
            'origin': f'{origin_longitude},{origin_latitude}',
            'destination': f'{dest_longitude},{dest_latitude}',
            'strategy': strategy,
            'output': 'json'
        }
        
        try:
            response = requests.get(
                f'{self.base_url}/direction/driving',
                params=params,
                timeout=10
            )
            
            data = response.json()
            
            if data.get('status') == '1' and data.get('route'):
                route = data['route']
                paths = route.get('paths', [])
                
                if paths:
                    path = paths[0]
                    
                    return {
                        'success': True,
                        'distance': int(path.get('distance', 0)),
                        'duration': int(path.get('duration', 0)),
                        'tolls': int(path.get('tolls', 0)),
                        'traffic_lights': int(path.get('traffic_lights', 0)),
                        'steps': self._parse_steps(path.get('steps', []))
                    }
            
            return self._mock_direction(
                origin_longitude, origin_latitude,
                dest_longitude, dest_latitude
            )
        
        except Exception as e:
            return self._mock_direction(
                origin_longitude, origin_latitude,
                dest_longitude, dest_latitude
            )
    
    @cache.memoize(timeout=60)
    def get_traffic_status(self, longitude, latitude, radius=3000):
        """
        获取实时交通状况
        """
        api_key = self._get_api_key()
        
        if not api_key:
            return self._mock_traffic_status(longitude, latitude)
        
        params = {
            'key': api_key,
            'location': f'{longitude},{latitude}',
            'radius': radius,
            'output': 'json'
        }
        
        try:
            response = requests.get(
                f'{self.base_url}/traffic/status/circle',
                params=params,
                timeout=10
            )
            
            data = response.json()
            
            if data.get('status') == '1':
                traffic_info = data.get('trafficinfo', {})
                roads = traffic_info.get('roads', [])
                
                if roads:
                    avg_speed = sum(
                        float(r.get('speed', 0)) for r in roads
                    ) / len(roads) if roads else 0
                    
                    status_counts = {
                        'smooth': 0,
                        'slow': 0,
                        'congested': 0,
                        'blocked': 0
                    }
                    
                    for road in roads:
                        status = road.get('status', 0)
                        if status == 1:
                            status_counts['smooth'] += 1
                        elif status == 2:
                            status_counts['slow'] += 1
                        elif status == 3:
                            status_counts['congested'] += 1
                        elif status == 4:
                            status_counts['blocked'] += 1
                    
                    max_status = max(status_counts, key=status_counts.get)
                    
                    status_map = {
                        'smooth': '畅通',
                        'slow': '缓行',
                        'congested': '拥堵',
                        'blocked': '严重拥堵'
                    }
                    
                    return {
                        'success': True,
                        'overall_status': max_status,
                        'status_description': status_map[max_status],
                        'average_speed': round(avg_speed, 1),
                        'road_counts': status_counts,
                        'roads': [
                            {
                                'name': r.get('name', ''),
                                'status': r.get('status'),
                                'speed': r.get('speed')
                            } for r in roads[:10]
                        ]
                    }
            
            return self._mock_traffic_status(longitude, latitude)
        
        except Exception as e:
            return self._mock_traffic_status(longitude, latitude)
    
    def _parse_steps(self, steps):
        """解析路径步骤"""
        parsed_steps = []
        for step in steps:
            parsed_steps.append({
                'instruction': step.get('instruction', ''),
                'distance': int(step.get('distance', 0)),
                'duration': int(step.get('duration', 0)),
                'road': step.get('road', ''),
                'direction': step.get('direction', '')
            })
        return parsed_steps
    
    def _mock_geocode(self, address):
        """模拟地理编码（当API不可用时）"""
        import random
        
        base_lat = 39.9042
        base_lng = 116.4074
        
        lat = base_lat + random.uniform(-0.1, 0.1)
        lng = base_lng + random.uniform(-0.1, 0.1)
        
        return {
            'success': True,
            'longitude': round(lng, 6),
            'latitude': round(lat, 6),
            'formatted_address': address,
            'city': '北京市',
            'district': '朝阳区',
            'is_mock': True
        }
    
    def _mock_reverse_geocode(self, longitude, latitude):
        """模拟逆地理编码"""
        return {
            'success': True,
            'formatted_address': f'北京市朝阳区附近 ({longitude:.4f}, {latitude:.4f})',
            'province': '北京市',
            'city': '北京市',
            'district': '朝阳区',
            'street': '示例街道',
            'is_mock': True
        }
    
    def _mock_direction(self, orig_lng, orig_lat, dest_lng, dest_lat):
        """模拟路径规划"""
        import math
        
        distance = math.sqrt(
            (dest_lng - orig_lng) ** 2 +
            (dest_lat - orig_lat) ** 2
        ) * 111000
        
        duration = int(distance / 40 * 3600)
        
        return {
            'success': True,
            'distance': int(distance),
            'duration': duration,
            'tolls': 0,
            'traffic_lights': int(distance / 500),
            'steps': [
                {
                    'instruction': '从起点出发',
                    'distance': int(distance * 0.3),
                    'duration': int(duration * 0.3),
                    'road': '示例路',
                    'direction': '向东'
                },
                {
                    'instruction': '继续前行',
                    'distance': int(distance * 0.7),
                    'duration': int(duration * 0.7),
                    'road': '主路',
                    'direction': '向北'
                }
            ],
            'is_mock': True
        }
    
    def _mock_traffic_status(self, longitude, latitude):
        """模拟交通状况"""
        import random
        from datetime import datetime
        
        now = datetime.now()
        hour = now.hour
        day_of_week = now.weekday()
        
        is_peak = (day_of_week < 5 and (7 <= hour < 10 or 17 <= hour < 20))
        
        if is_peak:
            status = 'congested'
            description = '拥堵'
            avg_speed = random.uniform(20, 35)
        else:
            status = 'smooth'
            description = '畅通'
            avg_speed = random.uniform(45, 60)
        
        return {
            'success': True,
            'overall_status': status,
            'status_description': description,
            'average_speed': round(avg_speed, 1),
            'road_counts': {
                'smooth': random.randint(3, 8),
                'slow': random.randint(0, 3),
                'congested': random.randint(0, 2) if is_peak else 0,
                'blocked': 0
            },
            'roads': [
                {
                    'name': f'道路{i+1}',
                    'status': 1 if not is_peak else 3,
                    'speed': round(avg_speed + random.uniform(-5, 5), 1)
                } for i in range(5)
            ],
            'is_mock': True
        }

amap_service = AmapService()
