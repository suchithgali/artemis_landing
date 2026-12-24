# Project Name: Artemis Landing Site Predictor

## Overview
A web-based interactive 3D platform that evaluates and visualizes machine-learning-driven success probabilities for NASA Artemis candidate landing sites at the Lunar South Pole.

## Table of Contents
1. [Architecture](#architecture)
2. [Prerequisites](#prerequisites)
3. [Quickstart](#quickstart)
4. [API Documentation](#api-documentation)
5. [Troubleshooting](#troubleshooting)

## Architecture
* **Frontend:** React, React-Three-Fiber, Vite
* **Backend:** FastAPI (Python)
* **ML Inference:** [Scikit-Learn / PyTorch]

## Prerequisites
Ensure the following are installed on your local machine:
* Python 3.10+
* Node.js v18+
* Docker (optional, for containerized run)

## Quickstart
Follow these commands to run the application locally.

**1. Clone the repository**
\`git clone [url] && cd [repo-name]\`

**2. Start the Backend (FastAPI)**
\`cd backend\`
\`pip install -r requirements.txt\`
\`uvicorn main:app --reload\`

**3. Start the Frontend (React)**
\`cd ../frontend\`
\`npm install\`
\`npm run dev\`

The 3D interface will be available at \`http://localhost:3000\`.

## API Documentation
Once the backend is running, the auto-generated Swagger documentation is available at:
\`http://localhost:8000/docs\`

## Perilune Website
This website was co-developed with the help of Codex.
