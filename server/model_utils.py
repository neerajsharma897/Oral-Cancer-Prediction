import os
import numpy as np
import pandas as pd
import pickle
import warnings
warnings.filterwarnings('ignore')

# TensorFlow imports for image model (conditional)
try:
    from tensorflow.keras.applications import EfficientNetB3
    from tensorflow.keras.layers import Dense, BatchNormalization, Dropout
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.optimizers import Adamax
    from tensorflow.keras import regularizers
    from tensorflow.keras.preprocessing import image
    from tensorflow.keras.applications.efficientnet import preprocess_input
    TENSORFLOW_AVAILABLE = True
except ImportError as e:
    print(f"⚠️ TensorFlow not available: {e}")
    print("🔧 Image prediction will not be available")
    TENSORFLOW_AVAILABLE = False

# -------------------------------
# Paths
# -------------------------------
IMAGE_MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "image_model.h5")
TEXT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "text_model.pkl")
STAGE_MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "stage_model.pkl")
CLASS_LABELS = ["Normal", "Oral Cancer"]

# -------------------------------
# Load model
# -------------------------------
def load_image_model():
    """Load image model - requires TensorFlow"""
    if not TENSORFLOW_AVAILABLE:
        raise ImportError("TensorFlow is required for image model but not available")
    
    img_shape = (224, 224, 3)  # RGB images
    class_count = len(CLASS_LABELS)

    # Base model WITHOUT ImageNet weights
    base_model = EfficientNetB3(include_top=False, weights=None, input_shape=img_shape, pooling='max')

    # Add custom classification layers
    efficentNet_model = Sequential([
        base_model,
        BatchNormalization(axis=-1, momentum=0.99, epsilon=0.001),
        Dense(
            256,
            kernel_regularizer=regularizers.l2(0.016),
            activity_regularizer=regularizers.l1(0.006),
            bias_regularizer=regularizers.l1(0.006),
            activation='relu'
        ),
        Dropout(rate=0.45, seed=123),
        Dense(class_count, activation='softmax')
    ])

    # Compile model (required before loading weights)
    efficentNet_model.compile(
        optimizer=Adamax(learning_rate=0.001),
        loss='categorical_crossentropy',
        metrics=['accuracy']
    )

    # Load saved weights from Kaggle model
    efficentNet_model.load_weights(IMAGE_MODEL_PATH)
    return efficentNet_model

# -------------------------------
# Load text model
# -------------------------------
def load_text_model():
    """Load the realistic oral cancer text prediction model"""
    try:
        with open(TEXT_MODEL_PATH, 'rb') as f:
            model_data = pickle.load(f)
        return model_data
    except Exception as e:
        print(f"Error loading text model: {e}")
        raise

# Load text model at server startup
text_model_data = load_text_model()

# -------------------------------
# Load stage model
# -------------------------------
def load_stage_model():
    """Load the cancer stage prediction model"""
    try:
        with open(STAGE_MODEL_PATH, 'rb') as f:
            model_data = pickle.load(f)
        return model_data
    except Exception as e:
        print(f"Error loading stage model: {e}")
        raise

# Load stage model at server startup
stage_model_data = load_stage_model()

# Load image model lazily (only when needed)
image_model = None

def get_image_model():
    """Get image model, loading it if necessary"""
    global image_model
    if image_model is None:
        image_model = load_image_model()
    return image_model

# -------------------------------
# Prediction functions
# -------------------------------
def predict_image(img_path):
    """Predict image classification - requires TensorFlow"""
    if not TENSORFLOW_AVAILABLE:
        raise ImportError("TensorFlow is required for image prediction but not available")
    
    # Load image as RGB
    img = image.load_img(img_path, target_size=(224,224), color_mode='rgb')
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = preprocess_input(img_array)

    model = get_image_model()  # Get model lazily
    preds = model.predict(img_array)
    class_idx = np.argmax(preds)
    return CLASS_LABELS[class_idx]

def predict_text(payload):
    """
    Predict oral cancer from patient text data
    
    Args:
        payload (dict): Patient data from frontend
        
    Returns:
        dict: Prediction result with label and probability
    """
    try:
        # Extract model components
        ensemble_model = text_model_data['ensemble_model']
        scaler = text_model_data['scaler']
        feature_selector = text_model_data['feature_selector']
        label_encoders = text_model_data['label_encoders']
        all_features = text_model_data['feature_names']
        
        # Map frontend field names to model field names
        field_mapping = {
            'age': 'Age',
            'gender': 'Gender',
            'tobacco_use': 'Tobacco Use',
            'alcohol_consumption': 'Alcohol Consumption',
            'hpv_infection': 'HPV Infection',
            'betel_quid_use': 'Betel Quid Use',
            'sun_exposure': 'Chronic Sun Exposure',
            'oral_hygiene': 'Poor Oral Hygiene',
            'diet': 'Diet (Fruits & Vegetables Intake)',
            'family_history': 'Family History of Cancer',
            'immune_system': 'Compromised Immune System',
            'oral_lesions': 'Oral Lesions',
            'unexplained_bleeding': 'Unexplained Bleeding',
            'difficulty_swallowing': 'Difficulty Swallowing',
            'patches_in_mouth': 'White or Red Patches in Mouth'
        }
        
        # Create a dataframe with the expected features
        data = {}
        
        # Map and process input data
        for frontend_key, model_key in field_mapping.items():
            if frontend_key in payload:
                value = payload[frontend_key]
                
                # Handle special cases
                if frontend_key == 'age':
                    data[model_key] = float(value) if value else 0.0
                elif frontend_key == 'oral_hygiene':
                    # Frontend sends "No" for good hygiene, "Yes" for poor hygiene
                    # Model expects "Poor Oral Hygiene" so we need to reverse
                    data[model_key] = "Yes" if value == "Yes" else "No"
                else:
                    data[model_key] = str(value) if value else "No"
        
        # Set default values for missing fields
        for feature in all_features:
            if feature not in data:
                if feature == 'Age':
                    data[feature] = 0.0
                elif feature in label_encoders:
                    data[feature] = "No"  # Default for categorical
                else:
                    data[feature] = 0.0  # Default for engineered features
        
        # Create DataFrame
        df = pd.DataFrame([data])
        
        # Apply label encoding for categorical features
        for feature, encoder in label_encoders.items():
            if feature in df.columns:
                try:
                    # Handle unseen values
                    value = df[feature].iloc[0]
                    if value in encoder.classes_:
                        df[feature] = encoder.transform([value])[0]
                    else:
                        # Use the most common class (usually "No" -> 0)
                        df[feature] = 0
                except Exception:
                    df[feature] = 0
        
        # Engineer features (same as training)
        df = engineer_features(df)
        
        # Ensure all features are present and in correct order
        for feature in all_features:
            if feature not in df.columns:
                df[feature] = 0.0
        
        # Reorder columns to match training
        df = df[all_features]
        
        # Apply feature selection
        X_selected = feature_selector.transform(df.values)
        
        # Scale features
        X_scaled = scaler.transform(X_selected)
        
        # Make prediction
        prediction_proba = ensemble_model.predict_proba(X_scaled)[0]
        prediction_class = ensemble_model.predict(X_scaled)[0]
        
        # Map back to string labels
        label = CLASS_LABELS[prediction_class]
        probability = float(prediction_proba[prediction_class])
        
        return {
            "label": label,
            "probability": probability,
            "derived": {
                "age": data.get('Age', 0),
                "gender": data.get('Gender', 0),
                "tobacco_use": data.get('Tobacco Use', 0),
                "alcohol_consumption": data.get('Alcohol Consumption', 0),
                "hpv_infection": data.get('HPV Infection', 0),
                "betel_quid_use": data.get('Betel Quid Use', 0),
                "sun_exposure": data.get('Chronic Sun Exposure', 0),
                "poor_oral_hygiene": data.get('Poor Oral Hygiene', 0),
                "diet_fruits_vegetables_intake": data.get('Diet (Fruits & Vegetables Intake)', 0),
                "family_history_of_cancer": data.get('Family History of Cancer', 0),
                "compromised_immune_system": data.get('Compromised Immune System', 0),
                "oral_lesions": data.get('Oral Lesions', 0),
                "unexplained_bleeding": data.get('Unexplained Bleeding', 0),
                "difficulty_swallowing": data.get('Difficulty Swallowing', 0),
                "white_red_patches": data.get('White or Red Patches in Mouth', 0)
            }
        }
        
    except Exception as e:
        print(f"Error in text prediction: {e}")
        import traceback
        traceback.print_exc()
        raise

def engineer_features(df):
    """
    Engineer features exactly as done in training
    
    Args:
        df (DataFrame): Input dataframe
        
    Returns:
        DataFrame: Dataframe with engineered features
    """
    # 1. Clinical Risk Score
    df['Clinical_Risk_Score'] = 0.0
    
    # Age-related risk
    if 'Age' in df.columns:
        df['Clinical_Risk_Score'] += (df['Age'] / 100) * 2
    
    # Risk factors with clinical weights
    risk_factors = {
        'Tobacco Use': 3.0,
        'Alcohol Consumption': 2.0,
        'HPV Infection': 2.5,
        'Betel Quid Use': 2.0,
        'Poor Oral Hygiene': 1.5,
        'Family History of Cancer': 1.8,
        'Compromised Immune System': 1.5,
        'Chronic Sun Exposure': 1.0,
    }
    
    for factor, weight in risk_factors.items():
        if factor in df.columns:
            df['Clinical_Risk_Score'] += df[factor] * weight
    
    # Protective factors (negative weight)
    if 'Diet (Fruits & Vegetables Intake)' in df.columns:
        df['Clinical_Risk_Score'] -= df['Diet (Fruits & Vegetables Intake)'] * 0.5
    
    # 2. Symptom count
    symptom_columns = [col for col in df.columns if any(symptom in col.lower() 
                      for symptom in ['lesion', 'bleeding', 'swallowing', 'patches'])]
    
    if symptom_columns:
        df['Current_Symptoms_Count'] = df[symptom_columns].sum(axis=1)
    else:
        df['Current_Symptoms_Count'] = 0
    
    # 3. Age-tobacco interaction
    if 'Age' in df.columns and 'Tobacco Use' in df.columns:
        df['Age_Tobacco_Risk'] = (df['Age'] / 100) * df['Tobacco Use']
    else:
        df['Age_Tobacco_Risk'] = 0
    
    # 4. Multiple substance use
    if 'Tobacco Use' in df.columns and 'Alcohol Consumption' in df.columns:
        df['Substance_Use_Combined'] = df['Tobacco Use'] * df['Alcohol Consumption']
    else:
        df['Substance_Use_Combined'] = 0
    
    # 5. Oral health risk
    if 'Poor Oral Hygiene' in df.columns:
        df['Oral_Health_Risk'] = df['Poor Oral Hygiene']
    else:
        df['Oral_Health_Risk'] = 0
    
    # 6. Infection/immune risk
    if 'HPV Infection' in df.columns and 'Compromised Immune System' in df.columns:
        df['Infection_Immune_Risk'] = df['HPV Infection'] + df['Compromised Immune System']
    else:
        df['Infection_Immune_Risk'] = 0
    
    # Fill any missing values
    df = df.fillna(0)
    
    return df

def predict_stage(payload):
    """
    Predict cancer stage for diagnosed cancer patients
    
    Args:
        payload (dict): Patient data from frontend with tumor size
        
    Returns:
        dict: Stage prediction result
    """
    try:
        # Validate tumor size (required for staging)
        tumor_size = payload.get('tumor_size_cm')
        if tumor_size is None:
            return {
                'error': 'Tumor size is required for cancer staging prediction',
                'note': 'This model is only for diagnosed cancer cases'
            }
        
        # Convert tumor size to float and validate
        try:
            tumor_size = float(tumor_size)
            if tumor_size <= 0:
                return {
                    'error': 'Invalid tumor size. Tumor size must be greater than 0.',
                    'note': 'This model is only for diagnosed cancer cases'
                }
        except (ValueError, TypeError):
            return {
                'error': 'Invalid tumor size format. Please provide a valid number.',
                'note': 'This model is only for diagnosed cancer cases'
            }
        
        # Extract model components
        stage_model = stage_model_data['model']
        scaler = stage_model_data['scaler']
        feature_selector = stage_model_data['feature_selector']
        label_encoders = stage_model_data['label_encoders']
        all_features = stage_model_data['feature_names']
        stage_mapping = stage_model_data['stage_mapping']
        
        # Map frontend field names to model field names (same as text model)
        field_mapping = {
            'age': 'Age',
            'gender': 'Gender',
            'tobacco_use': 'Tobacco Use',
            'alcohol_consumption': 'Alcohol Consumption',
            'hpv_infection': 'HPV Infection',
            'betel_quid_use': 'Betel Quid Use',
            'sun_exposure': 'Chronic Sun Exposure',
            'oral_hygiene': 'Poor Oral Hygiene',
            'diet': 'Diet (Fruits & Vegetables Intake)',
            'family_history': 'Family History of Cancer',
            'immune_system': 'Compromised Immune System',
            'oral_lesions': 'Oral Lesions',
            'unexplained_bleeding': 'Unexplained Bleeding',
            'difficulty_swallowing': 'Difficulty Swallowing',
            'patches_in_mouth': 'White or Red Patches in Mouth',
            'tumor_size_cm': 'Tumor Size (cm)'
        }
        
        # Create a dataframe with the expected features
        data = {}
        
        # Map and process input data
        for frontend_key, model_key in field_mapping.items():
            if frontend_key in payload:
                value = payload[frontend_key]
                
                # Handle special cases
                if frontend_key == 'age':
                    data[model_key] = float(value) if value else 50.0
                elif frontend_key == 'tumor_size_cm':
                    data[model_key] = float(value)
                elif frontend_key == 'oral_hygiene':
                    # Frontend sends "No" for good hygiene, "Yes" for poor hygiene
                    data[model_key] = "Yes" if value == "Yes" else "No"
                else:
                    data[model_key] = str(value) if value else "No"
        
        # Set default values for missing fields
        for feature in all_features:
            if feature not in data:
                if feature == 'Age':
                    data[feature] = 50.0
                elif feature == 'Tumor Size (cm)':
                    data[feature] = tumor_size
                elif feature in label_encoders:
                    data[feature] = "No"  # Default for categorical
                else:
                    data[feature] = 0.0  # Default for engineered features
        
        # Create DataFrame
        df = pd.DataFrame([data])
        
        # Apply label encoding for categorical features
        for feature, encoder in label_encoders.items():
            if feature in df.columns:
                try:
                    value = df[feature].iloc[0]
                    if value in encoder.classes_:
                        df[feature] = encoder.transform([value])[0]
                    else:
                        df[feature] = 0
                except Exception:
                    df[feature] = 0
        
        # Engineer stage-specific features
        df = engineer_stage_features(df)
        
        # Ensure all features are present and in correct order
        for feature in all_features:
            if feature not in df.columns:
                df[feature] = 0.0
        
        # Reorder columns to match training
        df = df[all_features]
        
        # Apply feature selection
        X_selected = feature_selector.transform(df.values)
        
        # Scale features
        X_scaled = scaler.transform(X_selected)
        
        # Make prediction
        prediction = stage_model.predict(X_scaled)[0]
        probabilities = stage_model.predict_proba(X_scaled)[0]
        
        # Map prediction back to stage (0-3 -> Stage I-IV)
        stage_name = stage_mapping[prediction]
        confidence = probabilities[prediction] * 100
        
        # Stage-specific recommendations
        stage_recommendations = {
            0: ("Early stage cancer. Local treatment with oncologist recommended.", "medium"),
            1: ("Moderate stage cancer. Comprehensive treatment planning needed.", "medium-high"),
            2: ("Advanced local cancer. Aggressive treatment approach required.", "high"),
            3: ("Advanced cancer. Immediate comprehensive treatment needed.", "very-high")
        }
        
        recommendation, urgency = stage_recommendations[prediction]
        
        return {
            "stage": stage_name,
            "probability": float(confidence / 100),  # Convert to 0-1 range for frontend
            "all_stage_probabilities": {
                "Stage I": float(probabilities[0]),
                "Stage II": float(probabilities[1]),
                "Stage III": float(probabilities[2]),
                "Stage IV": float(probabilities[3])
            },
            "confidence": float(confidence),
            "recommendation": recommendation,
            "urgency": urgency,
            "tumor_size_cm": float(tumor_size),
            "model_accuracy": float(stage_model_data['accuracy'])
        }
        
    except Exception as e:
        print(f"Error in stage prediction: {e}")
        import traceback
        traceback.print_exc()
        raise

def engineer_stage_features(df):
    """
    Engineer features specifically for stage prediction
    
    Args:
        df (DataFrame): Input dataframe
        
    Returns:
        DataFrame: Dataframe with engineered features
    """
    # 1. Tumor size categories
    if 'Tumor Size (cm)' in df.columns:
        df['Tumor_Size_Category'] = pd.cut(
            df['Tumor Size (cm)'], 
            bins=[0, 2, 4, 6], 
            labels=[0, 1, 2],
            include_lowest=True
        ).astype(float)
    else:
        df['Tumor_Size_Category'] = 0
    
    # 2. Clinical risk score
    df['Clinical_Risk'] = 0.0
    
    if 'Age' in df.columns:
        df['Clinical_Risk'] += df['Age'] * 0.05
    
    risk_factors = ['Tobacco Use', 'Alcohol Consumption', 'HPV Infection']
    for factor in risk_factors:
        if factor in df.columns:
            df['Clinical_Risk'] += df[factor] * 2.0
    
    # 3. Symptom count
    symptom_columns = [col for col in df.columns if any(symptom in col.lower() 
                      for symptom in ['lesion', 'bleeding', 'swallowing', 'patches'])]
    
    if symptom_columns:
        df['Symptom_Count'] = df[symptom_columns].sum(axis=1)
    else:
        df['Symptom_Count'] = 0
    
    # Fill any missing values
    df = df.fillna(0)
    
    return df
