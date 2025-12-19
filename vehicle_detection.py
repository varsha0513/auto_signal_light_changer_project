import cv2
import numpy as np
from ultralytics import YOLO
from tensorflow.keras.models import load_model
import json
import time
from flask import Flask, jsonify
from flask_cors import CORS
import threading

app = Flask(__name__)
CORS(app)

# Load models
print("Loading YOLO model...")
yolo_model = YOLO('yolov8n.pt')

print("Loading Emergency Vehicle model...")
emergency_model = load_model('emergency_model.h5')

# Global variables to store detection results
detection_results = {
    'lane1': {'vehicles': 0, 'cars': 0, 'trucks': 0, 'bikes': 0, 'buses': 0, 'people': 0, 'emergency': False},
    'lane2': {'vehicles': 0, 'cars': 0, 'trucks': 0, 'bikes': 0, 'buses': 0, 'people': 0, 'emergency': False},
    'lane3': {'vehicles': 0, 'cars': 0, 'trucks': 0, 'bikes': 0, 'buses': 0, 'people': 0, 'emergency': False}
}

# Vehicle and Person class IDs in COCO dataset
VEHICLE_CLASSES = {
    2: 'car',
    3: 'motorcycle', 
    5: 'bus',
    7: 'truck',
    1: 'bicycle'
}

PERSON_CLASS = 0  # Person class in COCO

def detect_emergency_vehicle(frame):
    """Detect if frame contains an emergency vehicle"""
    try:
        # Resize frame for emergency model
        img = cv2.resize(frame, (224, 224))
        img = img / 255.0
        img = np.expand_dims(img, axis=0)
        
        # Predict
        prediction = emergency_model.predict(img, verbose=0)
        
        # Threshold for emergency vehicle detection
        return prediction[0][0] > 0.5
    except Exception as e:
        print(f"Emergency detection error: {e}")
        return False

def process_video_frame(video_path, lane_id):
    """Process video frames and detect vehicles"""
    cap = cv2.VideoCapture(video_path)
    frame_skip = 30  # Process every 30th frame for performance
    frame_count = 0
    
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
            
            # Count vehicles by type and people
            cars = 0
            trucks = 0
            bikes = 0
            buses = 0
            people = 0
            total_vehicles = 0
            
            for result in results:
                boxes = result.boxes
                for box in boxes:
                    cls_id = int(box.cls[0])
                    confidence = float(box.conf[0])
                    
                    # Count people
                    if confidence > 0.5 and cls_id == PERSON_CLASS:
                        people += 1
                    
                    # Count vehicles if confidence > 0.5 and is a vehicle
                    elif confidence > 0.5 and cls_id in VEHICLE_CLASSES:
                        total_vehicles += 1
                        
                        if cls_id == 2:  # car
                            cars += 1
                        elif cls_id == 7:  # truck
                            trucks += 1
                        elif cls_id == 5:  # bus
                            buses += 1
                        elif cls_id in [1, 3]:  # bicycle or motorcycle
                            bikes += 1
            
            # Detect emergency vehicles
            is_emergency = detect_emergency_vehicle(frame)
            
            # Update global results
            detection_results[lane_id] = {
                'vehicles': total_vehicles,
                'cars': cars,
                'trucks': trucks,
                'bikes': bikes,
                'buses': buses,
                'people': people,
                'emergency': is_emergency
            }
            
        except Exception as e:
            print(f"Detection error for {lane_id}: {e}")
        
        time.sleep(0.1)  # Small delay to prevent overwhelming CPU

def start_video_processing():
    """Start processing all three video streams"""
    videos = {
        'lane1': 'video1.mp4',
        'lane2': 'video2.mp4',
        'lane3': 'video3.mp4'
    }
    
    threads = []
    for lane_id, video_path in videos.items():
        thread = threading.Thread(target=process_video_frame, args=(video_path, lane_id), daemon=True)
        thread.start()
        threads.append(thread)
        print(f"Started processing {lane_id}: {video_path}")

@app.route('/api/detections', methods=['GET'])
def get_detections():
    """API endpoint to get current detection results"""
    return jsonify(detection_results)

@app.route('/api/status', methods=['GET'])
def get_status():
    """API endpoint to check if service is running"""
    return jsonify({'status': 'running', 'message': 'Vehicle detection service is active'})

if __name__ == '__main__':
    print("Starting vehicle detection service...")
    print("Initializing video processing threads...")
    
    # Start video processing in background threads
    start_video_processing()
    
    # Give threads time to start
    time.sleep(2)
    
    print("\n" + "="*50)
    print("Vehicle Detection Service Running!")
    print("API available at: http://localhost:5000")
    print("Endpoints:")
    print("  - GET /api/detections  (get vehicle counts)")
    print("  - GET /api/status      (check service status)")
    print("="*50 + "\n")
    
    # Start Flask server
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)
