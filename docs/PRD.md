# Product Requirements Document (PRD)

**Project:** Artemis Landing Site Predictor
**Date:** 6/01/2026
**Status:** Draft

## 1. Objective
Develop a Proof of Concept (PoC) interactive 3D application to visualize lunar landing sites and display AI-predicted landing success rates based on topographical constraints.

## 2. Target Audience
* Mission Analysts
* Space Agency Client Stakeholders

## 3. Scope Boundary
### In-Scope
* 3D rendering of the Lunar South Pole.
* 5 hardcoded candidate landing sites acting as interactive markers.
* Machine learning inference endpoint predicting success based on: slope, temperature, crater diameter, and illumination.
* UI overlay displaying fetched metrics.

### Out-of-Scope
* Real-time NASA telemetry ingestion.
* Multi-user accounts.
* Mobile viewport optimization.

## 4. User Stories
* **US01:** As a user, I want to rotate the moon using my mouse to inspect the South Pole.
* **US02:** As a user, I want to click a landing site marker to view its specific environmental parameters.
* **US03:** As a user, I want to see an AI-generated success percentage so I can compare the safety of different landing zones.

## 5. Future Features
* Landing simulation showing the lunar lander approaching from orbit and attempting to land at the site the user selected

