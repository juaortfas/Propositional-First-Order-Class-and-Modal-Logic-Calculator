# Thematic Mapping and Land Use Analysis: Pablo de Olavide University Campus (UPO)

A Geographic Information System (GIS) project built in **QGIS** focused on vectorizing, structuring, and mapping the infrastructure, transport networks, and land-use patterns of the Pablo de Olavide University campus (Dos Hermanas, Seville, Spain).

![Final Cartographic Output](outputs/maps/mapa_upo.png)

## Project Overview
Using aerial orthophotography photointerpretation alongside OpenStreetMap base layers, the spatial features of the university campus and its surrounding area were digitized, edited, and hierarchically styled. The layout is designed for clarity and print-ready export in **landscape A4 format (297 × 210 mm)**.

## Technical Specifications
* **Software:** QGIS
* **Coordinate Reference System (CRS):** `EPSG:25830` (ETRS89 / UTM zone 30N) *(update if different)*
* **Storage Format:** GeoPackage (`DatosUPO.gpkg`), an open, SQLite-based OGC standard storing all vector layers and attribute tables in a single portable file.

## Layer Structure (`DatosUPO.gpkg`)

### 1. Infrastructure, Mobility & Boundaries
* **`Zona universitaria UPO`:** Campus boundary polygon styled with a transparent fill and blue outline to preserve visual clarity over underlying land-use layers.
* **`Edificaciones` & `Explanada`:** Campus building footprints and open paved areas.
* **`Sports & Leisure`:** `PistaDeportivaL` (sports courts), `Piscina` (swimming pool).
* **`Structural Features`:** `Muretes de Piedra` (stone walls).
* **`Transport & Mobility Network`:** `Línea de Metro` (metro line), `Estación de metro` (metro station), `Ferrocarril` (railway), `Carreteras de Acceso al Campus` (access roads), `Viales Internos` (internal roads), `Carril Bici` (bike lane), and `Senda` (footpaths).
* **`Hydrography`:** `Río Guadaíra` (Guadaíra River).

### 2. Land Cover & Land Use (`UsosUPO`)
Categorized layer styled by descriptive attribute values (featured in the map legend), classifying the territory into 11 land-use categories:
* **Forest & Natural Cover:** Dense eucalyptus woodland; Scrubland with broadleaf mixtures; Pasture with eucalyptus; Grasslands; Sparse vegetation areas.
* **Agricultural Land:** Irrigated herbaceous crops; Rainfed herbaceous crops.
* **Urban & Anthropogenic Areas:** Urban cores; Agricultural/residential developments and recreational areas; Industrial, service, and transport zones; Mining, landfills, and construction sites.

### 3. Basemap
* **`OpenStreetMap`:** Reference basemap providing metropolitan context for the campus location between Seville and Dos Hermanas.

### 4. DOI Zenodo
DOI 10.5281/zenodo.24804203
