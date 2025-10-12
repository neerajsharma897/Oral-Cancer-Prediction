import os
import numpy as np
from tensorflow.keras.applications import EfficientNetB3
from tensorflow.keras.layers import Dense, BatchNormalization, Dropout
from tensorflow.keras.models import Sequential
from tensorflow.keras.optimizers import Adamax
from tensorflow.keras import regularizers
from tensorflow.keras.preprocessing import image
from tensorflow.keras.applications.efficientnet import preprocess_input

# -------------------------------
# Paths
# -------------------------------
IMAGE_MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "image_model.h5")
CLASS_LABELS = ["Normal", "Oral Cancer"]

# -------------------------------
# Load model
# -------------------------------
def load_image_model():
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

# Load the model once at server startup
image_model = load_image_model()

# -------------------------------
# Prediction function
# -------------------------------
def predict_image(img_path):
    # Load image as RGB
    img = image.load_img(img_path, target_size=(224,224), color_mode='rgb')
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = preprocess_input(img_array)

    preds = image_model.predict(img_array)
    class_idx = np.argmax(preds)
    return CLASS_LABELS[class_idx]
