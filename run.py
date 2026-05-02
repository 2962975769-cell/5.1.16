from app import create_app, db
from app.models import User, ParkingLot, ParkingSpot, ParkingRecord

app = create_app('development')

@app.shell_context_processor
def make_shell_context():
    return {
        'db': db,
        'User': User,
        'ParkingLot': ParkingLot,
        'ParkingSpot': ParkingSpot,
        'ParkingRecord': ParkingRecord
    }

@app.cli.command('init-db')
def init_db():
    db.create_all()
    print('Database initialized!')

@app.cli.command('seed-db')
def seed_db():
    from datetime import datetime
    
    admin = User(
        username='admin',
        email='admin@smartparking.com',
        phone='13800138000',
        is_admin=True
    )
    admin.set_password('admin123')
    
    test_user = User(
        username='testuser',
        email='test@example.com',
        phone='13900139000'
    )
    test_user.set_password('test123')
    
    parking_lots = [
        ParkingLot(
            name='中心广场停车场',
            address='市中心广场地下',
            latitude=39.9042,
            longitude=116.4074,
            total_spots=200,
            available_spots=150,
            base_rate=5.0,
            peak_multiplier=2.0,
            description='市中心最大的停车场，交通便利'
        ),
        ParkingLot(
            name='科技园区停车场',
            address='高新科技园区A区',
            latitude=39.9142,
            longitude=116.4174,
            total_spots=500,
            available_spots=350,
            base_rate=4.0,
            peak_multiplier=1.5,
            description='科技园区专用停车场，工作日高峰时段紧张'
        ),
        ParkingLot(
            name='购物中心停车场',
            address='幸福购物中心B1层',
            latitude=39.8942,
            longitude=116.3974,
            total_spots=300,
            available_spots=200,
            base_rate=6.0,
            peak_multiplier=1.8,
            description='购物中心配套停车场，周末高峰期紧张'
        )
    ]
    
    db.session.add(admin)
    db.session.add(test_user)
    for lot in parking_lots:
        db.session.add(lot)
    
    db.session.commit()
    
    for lot in parking_lots:
        for i in range(1, lot.total_spots + 1):
            spot = ParkingSpot(
                parking_lot_id=lot.id,
                spot_number=f'SP-{i:03d}',
                spot_type='standard' if i <= lot.total_spots * 0.9 else 'disabled',
                is_available=True,
                is_occupied=False,
                is_reserved=False
            )
            db.session.add(spot)
    
    db.session.commit()
    print('Database seeded with test data!')

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
