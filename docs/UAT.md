# UAT Checklist

**Tester:** [Client Name]
**Date:** [Date]

| ID | Feature | Action | Expected Result | Pass/Fail |
|---|---|---|---|---|
| **01** | App Startup | Run quickstart commands. | Frontend and backend launch without terminal errors. | [ ] |
| **02** | 3D Render | Open `localhost:3000`. | A 3D moon renders and can be rotated via mouse drag. | [ ] |
| **03** | Markers | Inspect the 3D surface. | 5 distinct landing site markers are visible near the pole. | [ ] |
| **04** | Interaction | Click the "Malapert Massif" marker. | A UI popup appears near the marker. | [ ] |
| **05** | API Fetch | Observe the opened popup. | Popup displays parameters (Temp, Slope, etc.) and an AI success rate > 0%. | [ ] |
| **06** | Error State | Turn off the FastAPI backend and click a marker. | UI gracefully displays a "Network Error" or "Prediction Unavailable" message without crashing the canvas. | [ ] |

**Sign-off Signature:** ___________________________