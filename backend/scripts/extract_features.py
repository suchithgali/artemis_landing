import os
import rasterio
import pandas as pd
from rasterio.warp import transform
from collections import defaultdict

landing_sites = {
    # Official Artemis III Candidate Regions
    "amundsen_rim": {"name": "Amundsen Rim", "coords": (-84.23, 69.30), "file_prefix": "DM1"},
    "de_gerlache_rim_1": {"name": "de Gerlache Rim 1", "coords": (-88.67, -66.37), "file_prefix": "Site11"},
    "de_gerlache_rim_2": {"name": "de Gerlache Rim 2", "coords": (-88.30, -60.00), "file_prefix": "SL2"},
    "faustini_rim_a": {"name": "Faustini Rim A", "coords": (-87.86, 90.00), "file_prefix": "LM7"},
    "nobile_rim_1": {"name": "Nobile Rim 1", "coords": (-85.40, 35.30), "file_prefix": "Site06"},
    "nobile_rim_2": {"name": "Nobile Rim 2", "coords": (-84.20, 60.70), "file_prefix": "DM2"},

    # Shackleton Rims (NASA ACD-50044)
    "shackleton_rim": {"name": "Shackleton Rim", "coords": (-89.77, -171.87), "file_prefix": "Site04"}, 
    "shackleton_rim_b": {"name": "Shackleton Rim B", "coords": (-89.52, 56.31), "file_prefix": "LM1"}, 
    
    # Shoemaker Rims (NASA ACD-50044)
    "shoemaker_rim_a": {"name": "Shoemaker Rim A", "coords": (-88.08, 11.89), "file_prefix": "LM2"},
    "shoemaker_rim_b": {"name": "Shoemaker Rim B", "coords": (-88.38, 16.59), "file_prefix": "LM3"},
    "shoemaker_rim_c": {"name": "Shoemaker Rim C", "coords": (-88.96, 37.23), "file_prefix": "LM4"},
    "shoemaker_rim_d": {"name": "Shoemaker Rim D", "coords": (-88.63, 74.62), "file_prefix": "LM5"},
    "shoemaker_rim_e": {"name": "Shoemaker Rim E", "coords": (-87.95, 71.27), "file_prefix": "LM6"},
    "shoemaker_rim_f": {"name": "Shoemaker Rim F", "coords": (-87.34, 60.26), "file_prefix": "LM8"}
}

sites_by_file = defaultdict(dict)
for site_id, data in landing_sites.items():
    prefix = data["file_prefix"]
    sites_by_file[prefix][site_id] = data

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
FILES_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "files"))

results = []

print("Starting coordinate-aware topography extraction pipeline...")
print(f"Looking for .tif files strictly inside:\n-> {FILES_DIR}\n")

try:
    all_files = os.listdir(FILES_DIR)
except FileNotFoundError:
    print(f"[!] Critical Error: Could not find directory at {FILES_DIR}")
    print("Please ensure your 'files' folder is named correctly and located right outside your 'backend' folder.")
    exit()

for prefix, sites in sites_by_file.items():
    print(f"--- Processing Prefix Group: {prefix} ---")
    
    # Using `prefix + "_"` guarantees LM1 won't accidentally match LM10 files
    slope_filename = next((f for f in all_files if f.startswith(prefix + "_") and "slp" in f.lower() and f.lower().endswith(".tif")), None)
    elev_filename = next((f for f in all_files if f.startswith(prefix + "_") and "surf" in f.lower() and f.lower().endswith(".tif")), None)
    
    if not slope_filename or not elev_filename:
        print(f"  [!] Missing required files for {prefix}. Skipping these sites.")
        print("")
        continue
        
    slope_path = os.path.join(FILES_DIR, slope_filename)
    elev_path = os.path.join(FILES_DIR, elev_filename)
    
    try:
        with rasterio.open(slope_path) as src_slope, \
            rasterio.open(elev_path) as src_elev:
            
            # The transform matrix maps (X, Y) in Polar Stereographic to (Pixel_X, Pixel_Y)
            # We use the slope file's transform (they should match)
            transform_matrix = src_slope.transform
            
            # Define geographic CRS for Moon (sphere r=1737400)
            geo_crs = "+proj=longlat +R=1737400 +no_defs"
            
            for site_id, data in sites.items():
                lat, lon = data["coords"]
                
                # Transform geographic (lon, lat) to target Polar Stereographic (x, y)
                xs, ys = transform(geo_crs, src_slope.crs, [lon], [lat])
                raster_x, raster_y = xs[0], ys[0]
                
                # rasterio.transform.rowcol converts projected X/Y to image pixel coordinates
                row, col = rasterio.transform.rowcol(transform_matrix, raster_x, raster_y)
                
                # Verify the pixel is inside the image bounds
                if 0 <= row < src_slope.height and 0 <= col < src_slope.width:
                    # Read the exact pixel value
                    slope_val = src_slope.read(1)[row, col]
                    elev_val = src_elev.read(1)[row, col]
                    
                    results.append({
                        "site_id": site_id,
                        "display_name": data["name"],
                        "prefix_group": prefix,
                        "latitude": lat,
                        "longitude": lon,
                        "max_slope_deg": round(float(slope_val), 2),
                        "elevation_meters": round(float(elev_val), 2),
                    })
                    print(f"     * Extracted: {data['name']} (Slope: {round(float(slope_val), 1)}°, Elev: {round(float(elev_val), 0)}m)")
                else:
                    print(f"     [!] {data['name']} coordinate is outside this file's bounds.")
                
    except Exception as e:
        print(f"  [!] Processing Error on group {prefix}: {e}")
    print("")

# =====================================================================
# 4. EXPORT TO CSV
# =====================================================================
if results:
    df = pd.DataFrame(results)
    
    # Save the CSV in the same folder as the script (inside backend)
    output_path = os.path.join(SCRIPT_DIR, "landing_sites_features.csv")
    df.to_csv(output_path, index=False)
    
    print("=================================================================")
    print("✅ DAY 1 DATA PIPELINE COMPLETE")
    print(f"Generated complete dataset: landing_sites_features.csv ({len(df)} rows)")
    print(f"Saved directly to: {output_path}")
    print("=================================================================")
else:
    print("\n[!] No data was extracted. Please check the terminal output above to see which files were missing.")