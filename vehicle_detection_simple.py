import cv2
import numpy as np
from ultralytics import YOLO
import json
import time
from flask import Flask, jsonify
from flask_cors import CORS
import threading

app = Flask(__name__)
CORS(app)

# Load YOLO model
print("Loading YOLO model...")
yolo_model = YOLO('yolov8n.pt')
print("YOLO model loaded successfully!")

# Global variables to store detection results
detection_results = {
    'lane1': {'vehicles': 0, 'cars': 0, 'trucks': 0, 'bikes': 0, 'people': 0, 'emergency': False},
    'lane2': {'vehicles': 0, 'cars': 0, 'trucks': 0, 'bikes': 0, 'people': 0, 'emergency': False},
    'lane3': {'vehicles': 0, 'cars': 0, 'trucks': 0, 'bikes': 0, 'people': 0, 'emergency': False}
}

# Vehicle and person class IDs in COCO dataset
VEHICLE_CLASSES = {
    2: 'car',
    3: 'motorcycle', 
    5: 'bus',
    7: 'truck',
    1: 'bicycle'
}
PERSON_CLASS = 0

# Emergency vehicle detection - looking for ambulance/fire truck features
# We'll use simple heuristics: large vehicles (trucks/buses) in lane2 will be treated as emergency
EMERGENCY_CLASSES = {5: 'bus', 7: 'truck'}  # Buses and trucks can be emergency vehicles

def process_video_frame(video_path, lane_id):
    """Process video frames and detect vehicles and people"""
    cap = cv2.VideoCapture(video_path)
    frame_skip = 15  # Process every 15th frame for better performance
    frame_count = 0
    
    print(f"Started processing {lane_id}: {video_path}")
    
    while True:
        ret, frame = cap.read()
        
        if not ret:
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)  # Loop video
            continue
        
        frame_count += 1
        
        # Skip frames for performance
        if frame_count % frame_skip != 0:
            continue
        
        try:
            # YOLO detection
            results = yolo_model(frame, verbose=False)
            
            # Count vehicles and people by type
            cars = 0
            trucks = 0
            bikes = 0
            people = 0
            total_vehicles = 0
            emergency_detected = False
            
            for result in results:
                boxes = result.boxes
                for box in boxes:
                    cls_id = int(box.cls[0])
                    confidence = float(box.conf[0])
                    
                    # Only count if confidence > 0.4
                    if confidence > 0.4:
                        # Count people
                        if cls_id == PERSON_CLASS:
                            people += 1
                        # Count vehicles
                        elif cls_id in VEHICLE_CLASSES:
                            total_vehicles += 1
                            
                            if cls_id == 2:  # car
                                cars += 1
                            elif cls_id in [5, 7]:  # bus or truck
                                trucks += 1
                                # Detect emergency vehicles (ambulance/fire truck) in lane2 only
                                if lane_id == 'lane2' and cls_id in EMERGENCY_CLASSES:
                                    emergency_detected = True
                            elif cls_id in [1, 3]:  # bicycle or motorcycle
                                bikes += 1
            
            # Calculate priority score: Emergency > Starvation > Vehicles
            # Emergency: 10000 (always wins)
            # Starvation: handled in dashboard.js (60 second max wait)
            # Vehicles: 1 per vehicle (primary factor after emergency/starvation)
            if emergency_detected:
                priority_score = 10000 + total_vehicles
            else:
                priority_score = total_vehicles
            
            # Update global results
            detection_results[lane_id] = {
                'vehicles': total_vehicles,
                'cars': cars,
                'trucks': trucks,
                'bikes': bikes,
                'people': people,
                'emergency': emergency_detected,
                'priority': priority_score
            }
            
            emergency_flag = "🚨 EMERGENCY" if emergency_detected else ""
            print(f"{lane_id}: People={people}, Vehicles={total_vehicles} (Cars={cars}, Trucks={trucks}, Bikes={bikes}) {emergency_flag} - Priority={priority_score}")
            
        except Exception as e:
            print(f"Detection error for {lane_id}: {e}")
        
        time.sleep(0.05)  # Small delay

def start_video_processing():
    """Start processing all three video streams"""
    videos = {
        'lane1': 'video3.mp4',
        'lane2': 'abulance4.mp4',
        'lane3': 'video1.mp4'
    }
    
    for lane_id, video_path in videos.items():
        thread = threading.Thread(target=process_video_frame, args=(video_path, lane_id), daemon=True)
        thread.start()
        time.sleep(0.5)

@app.route('/api/detections', methods=['GET'])
def get_detections():
    """API endpoint to get current detection results"""
    return jsonify(detection_results)

@app.route('/api/status', methods=['GET'])
def get_status():
    """API endpoint to check if service is running"""
    return jsonify({'status': 'running', 'message': 'Vehicle detection service is active'})

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚦 VEHICLE DETECTION SERVICE STARTING...")
    print("="*60)
    
    # Start video processing in background threads
    start_video_processing()
    
    # Give threads time to start
    time.sleep(3)
    
    print("\n" + "="*60)
    print("✅ Vehicle Detection Service Running!")
    print("="*60)
    print("API available at: http://localhost:5000")
    print("Endpoints:")
    print("  - GET /api/detections  (get vehicle counts)")
    print("  - GET /api/status      (check service status)")
    print("="*60 + "\n")
    
    # Start Flask server
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True, use_reloader=False)
