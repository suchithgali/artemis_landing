# Technical Design Document (TDD)

## 1. System Architecture
[Insert a brief description or an image of the architecture flow: React UI -> HTTP GET -> FastAPI Gateway -> ML Model -> JSON Response]

## 2. Component Breakdown
### 2.1 Frontend (React + Three.js)
* **State Management:** React `useState` and `useEffect` for API fetching.
* **3D Canvas:** `Canvas` from `@react-three/fiber` encapsulating a `Sphere` geometry for the Moon and `Html` from `@react-three/drei` for UI popups.

### 2.2 Backend API (FastAPI)
* **Routing:** Single `GET` endpoint parameterized by `site_id`.
* **Validation:** Pydantic models to ensure strict data types for the outgoing JSON payload.

### 2.3 Machine Learning Module
* **Model Type:** [e.g., Random Forest Classifier]
* **Features Used:**
  * `slope_deg` (float)
  * `temp_c` (float)
  * `diameter_km` (float)
  * `illumination_pct` (float)
* **Output:** Float representing probability (0.00 to 1.00).

## 3. API Contract Definition
**Endpoint:** `GET /api/v1/sites/{site_id}`

**Success Response (200 OK):**
\`\`\`json
{
  "site_id": "string",
  "name": "string",
  "temperature_c": 0.0,
  "diameter_km": 0.0,
  "slope_deg": 0.0,
  "success_probability": 0.0
}
\`\`\`