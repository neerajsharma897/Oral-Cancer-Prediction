from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)  # <-- Enable CORS for all routes

# Import prediction functions with error handling
try:
    from model_utils import predict_text
    text_prediction_available = True
    print("✅ Text prediction model loaded successfully")
except Exception as e:
    print(f"❌ Error loading text prediction: {e}")
    text_prediction_available = False

try:
    from model_utils import predict_stage
    stage_prediction_available = True
    print("✅ Stage prediction model loaded successfully")
except Exception as e:
    print(f"❌ Error loading stage prediction: {e}")
    stage_prediction_available = False

try:
    from model_utils import predict_image
    image_prediction_available = True
    print("✅ Image prediction model loaded successfully")
except Exception as e:
    print(f"❌ Error loading image prediction: {e}")
    image_prediction_available = False

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route("/api/predict/image", methods=["POST"])
def predict_image_route():
    if not image_prediction_available:
        return jsonify({"error": "Image prediction model not available"}), 503
        
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    
    file = request.files["file"]
    filename = secure_filename(file.filename)
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(file_path)
    
    try:
        result = predict_image(file_path)
        os.remove(file_path)
        return jsonify({"prediction": result})
    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        return jsonify({"error": "Image prediction failed", "details": str(e)}), 500

@app.route("/api/predict/text", methods=["POST"])
def predict_text_route():
    if not text_prediction_available:
        return jsonify({"error": "Text prediction model not available"}), 503
        
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        print(f"📨 Received text prediction request: {data}")
        
        # Validate required fields
        required_fields = ['age', 'gender']
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # Make prediction
        result = predict_text(data)
        print(f"📤 Sending prediction result: {result}")
        return jsonify(result)
        
    except Exception as e:
        print(f"❌ Error in text prediction route: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Prediction failed", "details": str(e)}), 500

@app.route("/api/predict/stage", methods=["POST"])
def predict_stage_route():
    if not stage_prediction_available:
        return jsonify({"error": "Stage prediction model not available"}), 503
        
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        print(f"📨 Received stage prediction request: {data}")
        print(f"🔍 Tumor size type: {type(data.get('tumor_size_cm'))}, value: {data.get('tumor_size_cm')}")
        
        # Validate required fields
        tumor_size = data.get('tumor_size_cm')
        if tumor_size is None:
            return jsonify({"error": "Missing required field: tumor_size_cm. Tumor size is required for cancer staging."}), 400
        
        # Convert and validate tumor size
        try:
            tumor_size_float = float(tumor_size)
            if tumor_size_float <= 0:
                return jsonify({"error": "Invalid tumor size. Tumor size must be greater than 0."}), 400
        except (ValueError, TypeError):
            return jsonify({"error": "Invalid tumor size format. Please provide a valid number."}), 400
        
        # Make prediction
        result = predict_stage(data)
        print(f"📤 Sending stage prediction result: {result}")
        return jsonify(result)
        
    except Exception as e:
        print(f"❌ Error in stage prediction route: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Stage prediction failed", "details": str(e)}), 500

@app.route("/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "healthy",
        "text_prediction": text_prediction_available,
        "stage_prediction": stage_prediction_available,
        "image_prediction": image_prediction_available
    })

if __name__ == "__main__":
    app.run(debug=True)
