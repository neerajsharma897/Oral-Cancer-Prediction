# Oral Cancer Prediction

This repo contains a Flask backend and a Vite + React frontend for predicting oral cancer from either patient inputs (text) or intraoral images. At present, the backend implements only the image prediction endpoint. The Text and Stage endpoints are referenced by the UI and are left for you to integrate; their expected API contracts are documented below.

## Project layout

```
.
├─ server/                  # Flask   
│  ├─ app.py                # Current routes (image prediction implemented)
│  ├─ model_utils.py        # Image model loading + predict_image()
│  ├─ requirements.txt      # Backend dependencies (Python 3.11 compatible)
│  ├─ models/
│  │    ├─ image_model.h5
│  │	├─ stage_model.pkl
│  │	└─ text_model.pkl
│  └─ uploads/              # Temp folder for uploaded images (created at runtime)
└─ client/                  # Vite + React UI
	 ├─ index.html
	 ├─ package.json
	 ├─ vite.config.js        # Vite config (with @tailwindcss/vite plugin enabled)
	 └─ src/
			├─ App.jsx
			├─ main.jsx           # Imports ./index.css
			├─ index.css          # Frontend styles
			└─ components/
				 ├─ Hero.jsx
				 ├─ TextForm.jsx    # Calls POST /api/predict/text (to be implemented)
				 ├─ ImageForm.jsx   # Calls POST /api/predict/image (implemented)
				 └─ StageForm.jsx   # Calls POST /api/predict/stage (to be implemented)
```

## Prerequisites

- Python 3.11 (recommended to match `tensorflow==2.20.0` in `server/requirements.txt`)
- Node.js 18+ (LTS) and npm

## Run the backend (Flask)

```powershell
cd server
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

By default, the API serves at http://localhost:5000.

Notes
- CORS is enabled in `server/app.py`, so the frontend can call the API directly without a Vite proxy.
- The image model is loaded in `model_utils.py` from `server/models/image_model.h5` (ensure your file exists at that path).

## Run the frontend (Vite + React)

```powershell
cd client
npm install
npm run dev
```

Open http://localhost:5173 to access the UI.

## API reference

The UI expects the following endpoints. Only the Image endpoint is currently implemented in `server/app.py`. The Text and Stage endpoints are provided here as contracts for your integration.

### Image (implemented)

- Route: `POST /api/predict/image`
- Content-Type: `multipart/form-data`
- Body: `file=<jpg_or_png>`
- Response:

```json
{ "prediction": "Normal" | "Oral Cancer" }
```

See: `server/app.py` -> `predict_image_route()` and `server/model_utils.py` -> `predict_image()`.

### Text (to integrate)

- Route: `POST /api/predict/text`
- Content-Type: `application/json`
- Expected request shape (as sent by `client/src/components/TextForm.jsx`):

```json
{
	"age": 45,
	"gender": "Male" | "Female",
	"diet": "Low" | "Medium" | "High",
	"tobacco_use": "Yes" | "No",
	"alcohol_consumption": "Yes" | "No",
	"hpv_infection": "Yes" | "No",
	"betel_quid_use": "Yes" | "No",
	"sun_exposure": "Yes" | "No",
	"oral_hygiene": "Yes" | "No",
	"family_history": "Yes" | "No",
	"immune_system": "Yes" | "No",
	"oral_lesions": "Yes" | "No",
	"unexplained_bleeding": "Yes" | "No",
	"difficulty_swallowing": "Yes" | "No",
	"patches_in_mouth": "Yes" | "No"
}
```

- Expected response shape (used by UI):

```json
{
	"label": "Normal" | "Oral Cancer",
	"probability": 0.0,
	"derived": {
		"age": 45,
		"gender": 1, // 1 for Male, 0 for Female (example encoding)
		"tobacco_use": 0 | 1,
		"alcohol_consumption": 0 | 1,
		"hpv_infection": 0 | 1,
		"betel_quid_use": 0 | 1,
		"sun_exposure": 0 | 1,
		"poor_oral_hygiene": 0 | 1,
		"diet_fruits_vegetables_intake": "Low" | "Medium" | "High",
		"family_history_of_cancer": 0 | 1,
		"compromised_immune_system": 0 | 1,
		"oral_lesions": 0 | 1,
		"white_or_red_patches_in_mouth": 0 | 1,
		"difficulty_swallowing": 0 | 1
	}
}
```

The `derived` block is optional, but when present it will be forwarded to the Stage form to pre-fill features.

### Stage (to integrate)

- Route: `POST /api/predict/stage`
- Content-Type: `application/json`
- Expected request shape (as sent by `client/src/components/StageForm.jsx`):

```json
{
	"age": 45,
	"gender": "Male" | "Female",
	"tobacco_use": "Yes" | "No",
	"alcohol_consumption": "Yes" | "No",
	"hpv_infection": "Yes" | "No",
	"betel_quid_use": "Yes" | "No",
	"sun_exposure": "Yes" | "No",
	"oral_hygiene": "Yes" | "No",
	"diet": "Low" | "Medium" | "High",
	"family_history": "Yes" | "No",
	"immune_system": "Yes" | "No",
	"oral_lesions": "Yes" | "No",
	"difficulty_swallowing": "Yes" | "No",
	"patches_in_mouth": "Yes" | "No",
	"tumor_size_cm": 2.3
}
```

- Expected response shape (used by UI):

```json
{
	"stage": "I" | "II" | "III" | "IV",
	"probability": 0.0
}
```

## Integrating Text and Stage models (what remains)

You will implement the following pieces in the backend:

1) Model files
- Place your trained artifacts in `server/models/`, for example:
	- `text_model.pkl` (e.g., a scikit-learn pipeline)
	- `stage_model.pkl` (e.g., a scikit-learn pipeline)

2) Utilities in `model_utils.py`
- Add loaders and predictors, e.g.:
	- `load_text_model()` and `predict_text(payload)`
	- `load_stage_model()` and `predict_stage(payload)`
- Ensure any preprocessing/encoding matches your training pipeline (feature ordering, categorical encodings, scaling, etc.).

3) API routes in `server/app.py`
- Add routes mirroring the contracts above:

```python
@app.route("/api/predict/text", methods=["POST"])
def predict_text_route():
		data = request.get_json(force=True)
		# TODO: validate + preprocess
		result = predict_text(data)  # returns {"label": str, "probability": float, "derived": {...}}
		return jsonify(result)

@app.route("/api/predict/stage", methods=["POST"])
def predict_stage_route():
		data = request.get_json(force=True)
		# TODO: validate + preprocess
		result = predict_stage(data)  # returns {"stage": str, "probability": float}
		return jsonify(result)
```

4) Dependencies
- `scikit-learn` is already included in `server/requirements.txt`.
- Keep Python at 3.11 to remain compatible with `tensorflow==2.20.0` and the pinned scientific stack.

## Troubleshooting

- TensorFlow/NumPy build issues: use Python 3.11 per `requirements.txt`.
- CORS: already enabled via `flask-cors` in `server/app.py`.
- Large image files: ensure the default Flask upload size limits fit your use case or configure accordingly.

## License

See `LICENSE`.