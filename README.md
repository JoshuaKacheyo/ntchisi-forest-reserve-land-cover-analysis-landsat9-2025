# supervised land use/cover classification using landsat9 surface reflectance imagery
___
**#Overview:**

This project performs supervised land-use/land-cover classification for the Ntchisi Forest Reserve in Central Malawi. 

It uses Landsat 9 surface reflectance imagery. 

Two Machine Learning algorithms/classifiers are used: Random Forest (RF) and Support Vector Machine (SVM). 

Their accuracy is assessed using confusion matrices and Kappa coefficients.

Study Period: September 2025

Sensor: Landsat 9 (Collection 2, Tier 1, Surface Reflectance)

Resolution: 30m

Platform: Google Earth Engine
___
**Land Cover Classification:**

     *Class Name**   |   **Color**  | **Code**
1. Dense Vegetation  | Dark Green   | `#465e2f`
2. Sparse Vegetation | Light Green  | `#0eb110`
3. Shrubs            | Yellow Green | `#ccc763`
4. Bare Land         | Yellow       | `#fff481`

**Workflow:**
___
Landsat 9 ImageCollection

  Filter by date, bounds, and cloud cover (<20%)
  
  Cloud Masking (QA_PIXEL - Cloud + Shadow bits)
  
  Median Composite - Scale Surface Reflectance
  
  Calculate Spectral Indices (NDVI, NDBI, MNDWI, BSI)
  
  Sample Training Points (70% train / 30% validate)
  
  Random Forest (20 trees)  |  SVM (libsvm)
                
                 Classify Image
                 
                Accuracy Assessment
                
       (Confusion Matrix + Kappa Coefficients)
___
**Indices Calculated**

**Index**| **Formula**                                                    | **Purpose**

NDVI     | (NIR-Red)/(NIR+Red)                                            | Compute Vegetation health

NDBI     | (SWIR1-NIR)/(SWIR1_NIR)                                        | Built-up area detection

MNDWI    | (Green-SWIR1)/(Green+SWIR1)                                    | Water Body Detection

BSI      | ((SWIR1 + Red) - (NIR + Blue)) / ((SWIR1 + Red) + (NIR + Blue))| Bare Soil detection
___
**How to Use the Code**

This code serves as a framework/skeleton/sample for anyone who wants to do land use/cover classification. All you have to do is change it for your needs.

Follow this guide:

1. Upload your study area shapefiles to 'Assets'. Copy and paste its path on 'study area ()'.
2. You can change the date to whenever you want, provided it is within the provision of Landsat 9/8 imagery | `filterDate('2025-09-01', '2025-09-30')`.
3. You can also change the cloud cover threshold value, up or down, to whatever percentage you want | `filter(ee.Filter.lt('CLOUD_COVER', 20))`.
4. The number of RF trees, depending on your study area | `smileRandomForest(20)`.
5. Classification classes. Training samples and color palettes.
6. When you collect training samples, make sure you keep the feature collection's property as 'landcover'. Otherwise, you will have to edit the code.
7. Edit the code according to how you have named your new classes.
8. Remember to uncomment some code sections you want to use, or comment where you don't want to use.
___
**Run the Script and Inspect Results**

Check the console for:

Number of images in the composite.

Confusion Matrices for RF and SVM.

Overall accuracy and Kappa coefficients.
___
**Accuracy Assessment**

The script splits training samples into two subsets:

**70%** for model training

**30%** for validation
___
**Export results (optional)**

Uncomment the `Export.image.toDrive()` blocks in Step 10 to export:

RF Classification map

SVM Classification map

NDVI raster
___
**Contribution**

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.
___
**License**
This project is open source and available under the MIT License.
___
**Acknowledgement**
Google Earth Engine (https://code.earthengine.google.com/) for providing free cloud computing and the data catalog.

USGS (https://earthexplorer.usgs.gov/) for free access to Landsat imagery (9).

Malawi Department of Forestry and the Department of Surveys for the Ntchisi Forest Reserve boundary data.






