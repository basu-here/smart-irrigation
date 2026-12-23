# KisanJal — Smart Irrigation Portal for Indian Farmers

A simple, bilingual (**English / हिन्दी**) smart irrigation website where Indian farmers enter their field size in **Bigha**, choose a crop, view required **water & temperature**, and track live **irrigation progress** powered by your **Arduino** kit.

Zero external packages are needed — it runs using Python 3's built-in standard library.

---

## 1. Quick Start

Run this command inside the project folder:

```bash
python3 server.py
```

Then open your browser at:

- **http://localhost:8000**

---

## 2. Where to Set & Update Each Crop's Database Separately

Every single crop from your screenshot has its **own separate JSON file** inside [`database/crops/`](database/crops/):

| Crop | Database File |
|------|---------------|
| Rice (Paddy) | `database/crops/rice_paddy.json` |
| Maize | `database/crops/maize.json` |
| Wheat | `database/crops/wheat.json` |
| Groundnut (Summer) | `database/crops/groundnut_summer.json` |
| Groundnut (Kharif) | `database/crops/groundnut_kharif.json` |
| Mustard | `database/crops/mustard.json` |
| Green Gram (Moong) | `database/crops/green_gram_moong.json` |
| Green Peas | `database/crops/green_peas.json` |
| Okra (Ladyfinger) | `database/crops/okra_ladyfinger.json` |
| Cowpea | `database/crops/cowpea.json` |
| Onion | `database/crops/onion.json` |
| Potato | `database/crops/potato.json` |
| Broccoli | `database/crops/broccoli.json` |

### Two easy ways to update the database later:
1. **Directly in the website:** Click the **Crop Database** tab, choose any crop (or click **+ Add New Crop**), edit its water, temperature, soil moisture, Arduino rules, or `future_database_slot`, and press **Save Crop Database**.
2. **Directly in the files:** Open any file in `database/crops/<crop_id>.json` in VS Code / any text editor and update the values. Refresh the browser to see your changes immediately.

> **Note on current values:**
> - **Water requirements (`mm/season` and `litres/bigha`)** match your uploaded screenshot **exactly** (`1 Bigha = 1,337.8 m²`).
> - **Temperature ranges (`°C`), crop durations, and soil moisture thresholds** are sensible agronomic defaults ready for you to replace whenever your detailed backend database is ready.
> - Every crop file includes a reserved **`future_database_slot`** object for future columns (soil pH, NPK schedule, growth stages, pest alerts, etc.). See [`database/schema_reference.json`](database/schema_reference.json) for full documentation.

---

## 3. Connecting Your Arduino Kit

When a farmer submits their field size and crop, the server saves the active job in `database/active_job.json` and exposes two simple REST endpoints:

- **`GET /api/arduino/command`** — Your Arduino polls this to receive:
  - `pump_command` (`"ON"` or `"OFF"`)
  - `crop_id`, `field_size_bigha`
  - `target_litres`, `delivered_litres`, `remaining_litres`, `progress_pct`
  - `temp_min_c`, `temp_max_c`
  - `soil_moisture_min_pct`, `soil_moisture_max_pct`
- **`POST /api/arduino/telemetry`** — Your Arduino sends JSON back with:
  ```json
  {
    "device_id": "arduino-kit-01",
    "pump_on": true,
    "delivered_litres": 50000,
    "flow_rate_lpm": 120,
    "soil_moisture_pct": 58,
    "temperature_c": 24.5
  }
  ```
  When `delivered_litres` reaches `target_litres`, the server automatically marks the job **Completed** and returns `"pump_command": "OFF"`.

A ready-to-customize starter sketch is included at [`arduino_bridge/smart_irrigation_example.ino`](arduino_bridge/smart_irrigation_example.ino).
