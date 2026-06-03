// ============================================================================
// PROJECT:  Ntchisi Forest Reserve — Land Cover Classification
// SENSOR:   Landsat 9 (Collection 2, Tier 1, Surface Reflectance)
// PERIOD:   September 2025
// CLASSES:  Dense Vegetation | Sparse Vegetation | Shrubs | Bare Land
// METHODS:  Random Forest (RF) | Support Vector Machine (SVM)
// AUTHOR:   [Joshua Kacheyo]
// DATE:     2025
// ============================================================================

// ----------------------------------------------------------------------------
// STEP 0: LOAD STUDY AREA
// ----------------------------------------------------------------------------

var study_area = ee.FeatureCollection(
  'projects/national-lulc/assets/Ntchisi_Rain_Forest_Reserve'
);

// Load your training samples (upload as GEE assets with 'landcover' property)
// landcover values: 1 = Dense Vegetation, 2 = Sparse Vegetation,
//                  3 = Shrubs,            4 = Bare Land
var densevSamples  = DenseVegetation;  // landcover: 1
var sparsevSamples = SparseVegetation; // landcover: 2
var shrubSamples   = Shrubs;           // landcover: 3
var bareSamples    = BareLand;         // landcover: 4

// ============================================================================
// STEP 1: LOAD AND PROCESS LANDSAT 9
// ============================================================================

var landsat = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2');

// Filter by date, study area bounds, and cloud cover
var filtered = landsat
  .filterDate('2025-09-01', '2025-09-30')
  .filterBounds(study_area)
  .filter(ee.Filter.lt('CLOUD_COVER', 20));

// ---- Cloud Masking ----
// Uses QA_PIXEL band: masks clouds (bit 3) and cloud shadows (bit 4)
function maskLandsatClouds(image) {
  var qa            = image.select('QA_PIXEL');
  var cloudBitMask  = 1 << 3;
  var shadowBitMask = 1 << 4;

  var mask = qa.bitwiseAnd(cloudBitMask).eq(0)
              .and(qa.bitwiseAnd(shadowBitMask).eq(0));

  return image
    .updateMask(mask)
    .select(['SR_B1', 'SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B6', 'SR_B7'])
    .copyProperties(image, ['system:time_start']);
}

filtered = filtered.map(maskLandsatClouds);

// ---- Median Composite ----
// Reduces image stack to a single image using per-pixel median values
var composite = filtered.median();

print('Number of images used in composite:', filtered.size());

// ---- Scale Surface Reflectance ----
// Landsat Collection 2 scaling: multiply by 0.0000275 and add -0.2
function scaleLandsat(image) {
  return image.multiply(0.0000275).add(-0.2).rename([
    'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7'
  ]);
}

var scaledComposite  = scaleLandsat(composite);
var ntchisiComposite = scaledComposite.clip(study_area);

// ============================================================================
// STEP 2: CALCULATE SPECTRAL INDICES
// ============================================================================

function addIndices(image) {
  // NDVI — Normalised Difference Vegetation Index: (NIR - Red) / (NIR + Red)
  var ndvi = image.normalizedDifference(['B5', 'B4']).rename('ndvi');

  // NDBI — Normalised Difference Built-up Index: (SWIR1 - NIR) / (SWIR1 + NIR)
  // Landsat 9: B6 = SWIR1, B5 = NIR
  // Higher values indicate built-up or bare surfaces; negative values indicate vegetation.
  var ndbi = image.normalizedDifference(['B6', 'B5']).rename('ndbi');

  // MNDWI — Modified Normalised Difference Water Index: (Green - SWIR1) / (Green + SWIR1)
  var mndwi = image.normalizedDifference(['B3', 'B6']).rename('mndwi');

  // BSI — Bare Soil Index: ((SWIR1 + Red) - (NIR + Blue)) / ((SWIR1 + Red) + (NIR + Blue))
  var bsi = image.expression(
    '((SWIR1 + Red) - (NIR + Blue)) / ((SWIR1 + Red) + (NIR + Blue))', {
      'SWIR1': image.select('B6'),
      'Red':   image.select('B4'),
      'NIR':   image.select('B5'),
      'Blue':  image.select('B2')
    }).rename('bsi');

  return image.addBands(ndvi).addBands(ndbi).addBands(mndwi).addBands(bsi);
}

ntchisiComposite = addIndices(ntchisiComposite);

// ============================================================================
// STEP 3: VISUALIZATION PARAMETERS & MAP DISPLAY
// ============================================================================

// -- Natural Color (Red, Green, Blue)
var rgbVis = {
  min: 0.0, max: 0.3,
  bands: ['B4', 'B3', 'B2'],
  gamma: [0.95, 1.1, 1]
};

// -- Agriculture composite (SWIR1, NIR, Blue)
var agricultureVis = {
  min: 0.0, max: 0.3,
  bands: ['B6', 'B5', 'B2'],
  gamma: [0.95, 1.1, 1]
};

// -- Rock / geology composite (SWIR2, SWIR1, Red)
var rocksVis = {
  min: 0.0, max: 0.3,
  bands: ['B7', 'B6', 'B4'],
  gamma: [0.95, 1.1, 1]
};

// -- Colour Infrared (NIR, Red, Green)
var colorInfraredVis = {
  min: 0.0, max: 0.3,
  bands: ['B5', 'B4', 'B3'],
  gamma: [0.95, 1.1, 1]
};

// -- NDVI
var ndviVis = {
  min: -0.2, max: 0.8,
  palette: [
    'FFFFFF', 'CE7E45', 'DF923D', 'F1B555', 'FCD163', '99B718',
    '74A901', '66A000', '529400', '3E8601', '207401', '056201',
    '004C00', '023B01', '012E01', '011D01', '011301'
  ]
};

// -- Land cover classification palette
var classificationPalette = [
  '#465e2f',  // 1 — Dense Vegetation (Dark Green)
  '#0eb110',  // 2 — Sparse Vegetation (Light Green)
  '#ccc763',  // 3 — Shrubs (Yellow-Green)
  '#fff481'   // 4 — Bare Land (Yellow)
];

Map.centerObject(study_area, 12);
Map.addLayer(ntchisiComposite, rgbVis,          '2025 Natural Color',    false);
Map.addLayer(ntchisiComposite, agricultureVis,  '2025 Agriculture',      false);
Map.addLayer(ntchisiComposite, colorInfraredVis,'2025 Colour Infrared',  false);
Map.addLayer(ntchisiComposite, rocksVis,        '2025 Rocks/Geology',    false);
Map.addLayer(ntchisiComposite.select('ndvi'), ndviVis, '2025 NDVI',      false);

// ============================================================================
// STEP 4: TRAINING SAMPLE PREPARATION
// ============================================================================

var trainingSamples = densevSamples
  .merge(sparsevSamples)
  .merge(shrubSamples)
  .merge(bareSamples);

print('Total training samples:', trainingSamples.size());

// Split samples: 70% training / 30% validation.
// randomColumn() assigns a uniform random value in [0, 1) to each feature.
// Using a fixed seed (42) makes the split reproducible across runs.
// The split is non-overlapping: lt(0.7) and gte(0.7) are mutually exclusive.
var gcps = trainingSamples.randomColumn('random', 42);

var trainingGCPs   = gcps.filter(ee.Filter.lt('random', 0.7));   // ~70% for training
var validationGCPs = gcps.filter(ee.Filter.gte('random', 0.7));  // ~30% for validation

// ============================================================================
// STEP 5: EXTRACT PIXEL VALUES AT TRAINING LOCATIONS
// ============================================================================

var training = ntchisiComposite.sampleRegions({
  collection:  trainingGCPs,
  properties:  ['landcover'],
  scale:       30,
  tileScale:   16
});

// ============================================================================
// STEP 6: TRAIN CLASSIFIERS
// ============================================================================

// ---- Random Forest ----
var RFclassifier = ee.Classifier.smileRandomForest(20).train({
  features:        training,
  classProperty:   'landcover',
  inputProperties: ntchisiComposite.bandNames()
});

// ---- Support Vector Machine ----
var SVMclassifier = ee.Classifier.libsvm().train({
  features:        training,
  classProperty:   'landcover',
  inputProperties: ntchisiComposite.bandNames()
});

// ============================================================================
// STEP 7: CLASSIFY THE 2025 IMAGE
// ============================================================================

var RFclassified2025  = ntchisiComposite.classify(RFclassifier);
var SVMclassified2025 = ntchisiComposite.classify(SVMclassifier);

Map.addLayer(
  RFclassified2025,
  {min: 1, max: 4, palette: classificationPalette},
  'RF 2025 Classification',
  false
);
Map.addLayer(
  SVMclassified2025,
  {min: 1, max: 4, palette: classificationPalette},
  'SVM 2025 Classification',
  false
);

// ============================================================================
// STEP 8: ACCURACY ASSESSMENT
// ============================================================================

// Sample classified image at validation point locations
var testRF = RFclassified2025.sampleRegions({
  collection: validationGCPs,
  properties: ['landcover'],
  tileScale:  10,
  scale:      30
});

var testSVM = SVMclassified2025.sampleRegions({
  collection: validationGCPs,
  properties: ['landcover'],
  tileScale:  10,
  scale:      30
});

// Compute error matrices
var confusionMatrixRF  = testRF.errorMatrix('landcover', 'classification');
var confusionMatrixSVM = testSVM.errorMatrix('landcover', 'classification');

print('=== RANDOM FOREST ACCURACY ===');
print('Confusion Matrix:', confusionMatrixRF);
print('Overall Accuracy:', confusionMatrixRF.accuracy());
print('Kappa Coefficient:', confusionMatrixRF.kappa());

print('=== SVM ACCURACY ===');
print('Confusion Matrix:', confusionMatrixSVM);
print('Overall Accuracy:', confusionMatrixSVM.accuracy());
print('Kappa Coefficient:', confusionMatrixSVM.kappa());

// ============================================================================
// STEP 9: AREA CALCULATIONS
// ============================================================================

// Calculates the area covered by a single land cover class in square kilometres.
// The classified image band is named 'classification' by GEE's .classify() method.
// areaSqKm is kept to 2 decimal places for reporting precision.
function calculateArea(classifiedImage, classValue, className, classifierName) {
  var classMask  = classifiedImage.eq(classValue);
  var areaImage  = classMask.multiply(ee.Image.pixelArea());
  var area = areaImage.reduceRegion({
    reducer:   ee.Reducer.sum(),
    geometry:  study_area.geometry(),
    scale:     30,
    tileScale: 16,
    maxPixels: 1e10
  });
  // Divide by 1e6 to convert square metres to square kilometres
  var areaSqKm = ee.Number(area.get('classification')).divide(1e6);
  print('[' + classifierName + '] Area — ' + className + ' (sq km):', areaSqKm);
  return areaSqKm;
}

print('=== AREA CALCULATIONS — RANDOM FOREST ===');
calculateArea(RFclassified2025, 1, 'Dense Vegetation',  'RF');
calculateArea(RFclassified2025, 2, 'Sparse Vegetation', 'RF');
calculateArea(RFclassified2025, 3, 'Shrubs',            'RF');
calculateArea(RFclassified2025, 4, 'Bare Land',         'RF');

print('=== AREA CALCULATIONS — SVM ===');
calculateArea(SVMclassified2025, 1, 'Dense Vegetation',  'SVM');
calculateArea(SVMclassified2025, 2, 'Sparse Vegetation', 'SVM');
calculateArea(SVMclassified2025, 3, 'Shrubs',            'SVM');
calculateArea(SVMclassified2025, 4, 'Bare Land',         'SVM');

// ============================================================================
// STEP 10: EXPORT TO GOOGLE DRIVE (Uncomment to use)
// ============================================================================

/*
// Export RF classification map
Export.image.toDrive({
  image:           RFclassified2025.visualize({min: 1, max: 4, palette: classificationPalette}),
  description:     'Ntchisi_2025_RF_Classification',
  folder:          'Ntchisi_LandCover',
  fileNamePrefix:  'Ntchisi_2025_RF_Classification',
  region:          study_area,
  scale:           30,
  maxPixels:       1e10
});

// Export SVM classification map
Export.image.toDrive({
  image:           SVMclassified2025.visualize({min: 1, max: 4, palette: classificationPalette}),
  description:     'Ntchisi_2025_SVM_Classification',
  folder:          'Ntchisi_LandCover',
  fileNamePrefix:  'Ntchisi_2025_SVM_Classification',
  region:          study_area,
  scale:           30,
  maxPixels:       1e10
});

// Export NDVI raster
Export.image.toDrive({
  image:           ntchisiComposite.select('ndvi'),
  description:     'Ntchisi_2025_NDVI',
  folder:          'Ntchisi_NDVI',
  fileNamePrefix:  'Ntchisi_2025_NDVI',
  region:          study_area,
  scale:           30,
  maxPixels:       1e10
});
*/

// ============================================================================
// END OF SCRIPT
// ============================================================================