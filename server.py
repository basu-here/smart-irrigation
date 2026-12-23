#!/usr/bin/env python3
"""
KisanJal Smart Irrigation Server
--------------------------------
Zero-dependency Python 3 server that:
1. Serves the farmer-friendly web app from ./public
2. Manages individual crop database files in ./database/crops/<crop_id>.json
3. Persists the active farmer irrigation job in ./database/active_job.json
4. Exposes a lightweight REST API for your Arduino (ESP8266 / ESP32 / Serial bridge)

Run with:
    python3 server.py
Then open:
    http://localhost:8000
"""

from __future__ import annotations

import json
import mimetypes
import os
import random
import re
import threading
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
DB_DIR = BASE_DIR / "database"
CROPS_DIR = DB_DIR / "crops"
ACTIVE_JOB_FILE = DB_DIR / "active_job.json"
TELEMETRY_FILE = DB_DIR / "arduino_telemetry.json"

LOCK = threading.Lock()
SAFE_ID_RE = re.compile(r"^[a-z0-9_]{2,64}$")
BIGHA_TO_SQM = 1337.8

DB_DIR.mkdir(parents=True, exist_ok=True)
CROPS_DIR.mkdir(parents=True, exist_ok=True)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def read_json(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return default


def write_json_atomic(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    tmp_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp_path, path)


def default_telemetry() -> Dict[str, Any]:
    return {
        "device_id": "arduino-kit-01",
        "connected": False,
        "mode": "standby",
        "pump_on": False,
        "soil_moisture_pct": 48.0,
        "temperature_c": 26.5,
        "flow_rate_lpm": 0.0,
        "delivered_litres_total": 0.0,
        "last_seen": None,
        "notes": "Waiting for Arduino kit connection or demo simulation.",
    }


def list_crops() -> List[Dict[str, Any]]:
    crops: List[Dict[str, Any]] = []
    preferred_order = [
        "rice_paddy",
        "maize",
        "wheat",
        "groundnut_summer",
        "groundnut_kharif",
        "mustard",
        "green_gram_moong",
        "green_peas",
        "okra_ladyfinger",
        "cowpea",
        "onion",
        "potato",
        "broccoli",
    ]
    order_map = {crop_id: idx for idx, crop_id in enumerate(preferred_order)}
    for file_path in sorted(CROPS_DIR.glob("*.json")):
        data = read_json(file_path)
        if not isinstance(data, dict) or "id" not in data:
            continue
        data["_file"] = f"database/crops/{file_path.name}"
        crops.append(data)
    crops.sort(key=lambda c: (order_map.get(c["id"], 999), c.get("name_en", "").lower()))
    return crops


def get_crop(crop_id: str) -> Optional[Dict[str, Any]]:
    if not SAFE_ID_RE.match(crop_id):
        return None
    file_path = CROPS_DIR / f"{crop_id}.json"
    data = read_json(file_path)
    if isinstance(data, dict):
        data["_file"] = f"database/crops/{file_path.name}"
        return data
    return None


def save_crop(crop_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    clean = dict(payload)
    clean.pop("_file", None)
    clean["id"] = crop_id

    # Keep numeric fields strictly numeric when provided
    int_or_float_fields = [
        "water_mm_min",
        "water_mm_max",
        "water_litres_per_bigha_min",
        "water_litres_per_bigha_max",
        "temp_min_c",
        "temp_max_c",
        "duration_days",
        "soil_moisture_min_pct",
        "soil_moisture_max_pct",
    ]
    for field in int_or_float_fields:
        if field in clean and clean[field] is not None and clean[field] != "":
            val = float(clean[field])
            clean[field] = int(val) if val.is_integer() else round(val, 2)

    clean.setdefault("arduino_rules", {
        "pump_pin_profile": "ZONE_1",
        "default_flow_rate_lpm": 100,
        "max_continuous_run_minutes": 60,
        "check_interval_seconds": 10,
        "temperature_alert_enabled": True,
    })
    clean.setdefault("future_database_slot", {
        "soil_ph_range": None,
        "npk_schedule": None,
        "growth_stages": [],
        "custom_notes": "",
    })

    file_path = CROPS_DIR / f"{crop_id}.json"
    write_json_atomic(file_path, clean)
    clean["_file"] = f"database/crops/{file_path.name}"
    return clean


def sanitize_slug(raw: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", raw.lower()).strip("_")
    return slug[:48]


def compute_targets(crop: Dict[str, Any], field_size_bigha: float, target_mode: str = "recommended") -> Dict[str, Any]:
    min_l = float(crop.get("water_litres_per_bigha_min", 0)) * field_size_bigha
    max_l = float(crop.get("water_litres_per_bigha_max", 0)) * field_size_bigha
    avg_l = (min_l + max_l) / 2.0
    if target_mode == "min":
        target_l = min_l
    elif target_mode == "max":
        target_l = max_l
    else:
        target_l = avg_l
    duration_days = max(1, int(crop.get("duration_days", 90)))
    return {
        "target_min_litres": round(min_l),
        "target_max_litres": round(max_l),
        "target_litres": round(target_l),
        "estimated_daily_litres": round(target_l / duration_days),
        "field_area_sqm": round(field_size_bigha * BIGHA_TO_SQM, 1),
    }


def enrich_job_status(job: Optional[Dict[str, Any]], telemetry: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if not job:
        return None
    target = max(1.0, float(job.get("target_litres", 1)))
    delivered = max(0.0, float(job.get("delivered_litres", 0)))
    progress_pct = min(100.0, round((delivered / target) * 100.0, 2))
    remaining = max(0.0, target - delivered)

    flow_rate = float(telemetry.get("flow_rate_lpm") or job.get("default_flow_rate_lpm") or 100)
    est_minutes_remaining = round(remaining / flow_rate, 1) if flow_rate > 0 else 0

    enriched = dict(job)
    enriched["progress_pct"] = progress_pct
    enriched["remaining_litres"] = round(remaining)
    enriched["delivered_litres"] = round(delivered)
    enriched["estimated_minutes_remaining"] = est_minutes_remaining
    enriched["telemetry"] = telemetry
    return enriched


class IrrigationHandler(BaseHTTPRequestHandler):
    server_version = "KisanJalServer/1.0"

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console logs readable and concise
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {self.address_string()} - {format % args}")

    def _set_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, status: int, data: Any) -> None:
        body = json.dumps(data, indent=2, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._set_cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def _read_body_json(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        if not raw:
            return {}
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._set_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            with LOCK:
                count = len(list_crops())
            return self._send_json(200, {
                "ok": True,
                "service": "KisanJal Smart Irrigation",
                "crops_loaded": count,
                "server_time": utc_now_iso(),
            })

        if path == "/api/crops":
            with LOCK:
                return self._send_json(200, {
                    "crops": list_crops(),
                    "database_folder": "database/crops",
                    "bigha_to_sqm": BIGHA_TO_SQM,
                })

        if path.startswith("/api/crops/"):
            crop_id = path.split("/api/crops/", 1)[1].strip("/")
            with LOCK:
                crop = get_crop(crop_id)
            if not crop:
                return self._send_json(404, {"error": f"Crop '{crop_id}' not found"})
            return self._send_json(200, crop)

        if path == "/api/job":
            with LOCK:
                job = read_json(ACTIVE_JOB_FILE)
                telemetry = read_json(TELEMETRY_FILE, default_telemetry())
            return self._send_json(200, {"job": enrich_job_status(job, telemetry), "telemetry": telemetry})

        if path == "/api/arduino/command":
            # Lightweight flat JSON optimized for Arduino UNO/ESP8266/ESP32 parsing
            with LOCK:
                job = read_json(ACTIVE_JOB_FILE)
                telemetry = read_json(TELEMETRY_FILE, default_telemetry())
                if not job:
                    return self._send_json(200, {
                        "has_job": False,
                        "pump_command": "OFF",
                        "crop_id": "",
                        "target_litres": 0,
                        "delivered_litres": 0,
                        "progress_pct": 0,
                        "message": "No active farmer job",
                    })
                crop = get_crop(job.get("crop_id", "")) or {}
                rules = crop.get("arduino_rules", {})
                delivered = float(job.get("delivered_litres", 0))
                target = max(1.0, float(job.get("target_litres", 1)))
                pump_on = job.get("status") == "in_progress" and delivered < target
                return self._send_json(200, {
                    "has_job": True,
                    "job_id": job.get("job_id"),
                    "status": job.get("status"),
                    "pump_command": "ON" if pump_on else "OFF",
                    "crop_id": job.get("crop_id"),
                    "crop_name": job.get("crop_name_en"),
                    "field_size_bigha": job.get("field_size_bigha"),
                    "target_litres": round(target),
                    "delivered_litres": round(delivered),
                    "remaining_litres": round(max(0.0, target - delivered)),
                    "progress_pct": min(100.0, round((delivered / target) * 100.0, 2)),
                    "temp_min_c": crop.get("temp_min_c"),
                    "temp_max_c": crop.get("temp_max_c"),
                    "soil_moisture_min_pct": crop.get("soil_moisture_min_pct"),
                    "soil_moisture_max_pct": crop.get("soil_moisture_max_pct"),
                    "zone": rules.get("pump_pin_profile", "ZONE_1"),
                    "check_interval_seconds": rules.get("check_interval_seconds", 10),
                    "last_sensor_temp_c": telemetry.get("temperature_c"),
                })

        # Serve static files from ./public
        return self._serve_static(path)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            body = self._read_body_json()
        except Exception:
            return self._send_json(400, {"error": "Invalid JSON body"})

        if path == "/api/crops":
            raw_id = body.get("id") or body.get("name_en", "")
            crop_id = sanitize_slug(str(raw_id))
            if not SAFE_ID_RE.match(crop_id):
                return self._send_json(400, {"error": "Invalid crop ID. Use letters, numbers, or underscores."})
            if not body.get("name_en"):
                return self._send_json(400, {"error": "name_en is required"})
            with LOCK:
                if (CROPS_DIR / f"{crop_id}.json").exists():
                    return self._send_json(409, {"error": f"Crop '{crop_id}' already exists. Edit it instead."})
                saved = save_crop(crop_id, body)
            return self._send_json(201, saved)

        if path == "/api/job":
            crop_id = str(body.get("crop_id", "")).strip()
            try:
                field_size = float(body.get("field_size_bigha", 0))
            except (TypeError, ValueError):
                return self._send_json(400, {"error": "field_size_bigha must be a number"})

            if field_size <= 0 or field_size > 10000:
                return self._send_json(400, {"error": "Field size must be between 0.01 and 10,000 bigha"})

            target_mode = str(body.get("target_mode", "recommended"))
            if target_mode not in ("min", "recommended", "max"):
                target_mode = "recommended"
            farmer_name = str(body.get("farmer_name", "")).strip()[:80]
            auto_start = bool(body.get("auto_start", True))

            with LOCK:
                crop = get_crop(crop_id)
                if not crop:
                    return self._send_json(404, {"error": f"Crop '{crop_id}' not found"})
                calc = compute_targets(crop, field_size, target_mode)
                rules = crop.get("arduino_rules", {})
                now = utc_now_iso()
                job = {
                    "job_id": f"JOB-{int(datetime.now().timestamp())}",
                    "farmer_name": farmer_name or "Farmer",
                    "crop_id": crop["id"],
                    "crop_name_en": crop.get("name_en", crop["id"]),
                    "crop_name_hi": crop.get("name_hi", crop.get("name_en", crop["id"])),
                    "crop_icon": crop.get("icon", "wheat"),
                    "season": crop.get("season", ""),
                    "season_hi": crop.get("season_hi", ""),
                    "field_size_bigha": round(field_size, 2),
                    "field_area_sqm": calc["field_area_sqm"],
                    "target_mode": target_mode,
                    "target_min_litres": calc["target_min_litres"],
                    "target_max_litres": calc["target_max_litres"],
                    "target_litres": calc["target_litres"],
                    "estimated_daily_litres": calc["estimated_daily_litres"],
                    "delivered_litres": 0,
                    "temp_min_c": crop.get("temp_min_c"),
                    "temp_max_c": crop.get("temp_max_c"),
                    "temp_optimal_c": crop.get("temp_optimal_c"),
                    "soil_moisture_min_pct": crop.get("soil_moisture_min_pct"),
                    "soil_moisture_max_pct": crop.get("soil_moisture_max_pct"),
                    "default_flow_rate_lpm": rules.get("default_flow_rate_lpm", 100),
                    "duration_days": crop.get("duration_days", 90),
                    "status": "in_progress" if auto_start else "queued",
                    "created_at": now,
                    "updated_at": now,
                }
                write_json_atomic(ACTIVE_JOB_FILE, job)

                telemetry = read_json(TELEMETRY_FILE, default_telemetry())
                telemetry["pump_on"] = auto_start
                telemetry["delivered_litres_total"] = 0.0
                telemetry["flow_rate_lpm"] = float(rules.get("default_flow_rate_lpm", 100)) if auto_start else 0.0
                telemetry["mode"] = "queued_for_arduino"
                telemetry["notes"] = "Job sent to Arduino command endpoint (/api/arduino/command)."
                write_json_atomic(TELEMETRY_FILE, telemetry)

            return self._send_json(201, {"job": enrich_job_status(job, telemetry), "telemetry": telemetry})

        if path == "/api/arduino/telemetry":
            with LOCK:
                telemetry = read_json(TELEMETRY_FILE, default_telemetry())
                job = read_json(ACTIVE_JOB_FILE)

                telemetry["connected"] = True
                telemetry["mode"] = "arduino_live"
                telemetry["last_seen"] = utc_now_iso()
                if "device_id" in body:
                    telemetry["device_id"] = str(body["device_id"])[:64]
                if "soil_moisture_pct" in body:
                    telemetry["soil_moisture_pct"] = round(float(body["soil_moisture_pct"]), 1)
                if "temperature_c" in body:
                    telemetry["temperature_c"] = round(float(body["temperature_c"]), 1)
                if "flow_rate_lpm" in body:
                    telemetry["flow_rate_lpm"] = round(max(0.0, float(body["flow_rate_lpm"])), 1)
                if "pump_on" in body:
                    telemetry["pump_on"] = bool(body["pump_on"])
                if "notes" in body:
                    telemetry["notes"] = str(body["notes"])[:200]

                pump_command = "OFF"
                if job:
                    if "delivered_litres" in body:
                        job["delivered_litres"] = max(0.0, float(body["delivered_litres"]))
                    elif "add_litres" in body:
                        job["delivered_litres"] = max(0.0, float(job.get("delivered_litres", 0)) + float(body["add_litres"]))

                    telemetry["delivered_litres_total"] = round(job["delivered_litres"], 1)
                    if job["delivered_litres"] >= float(job.get("target_litres", 1)):
                        job["delivered_litres"] = float(job["target_litres"])
                        job["status"] = "completed"
                        telemetry["pump_on"] = False
                        telemetry["flow_rate_lpm"] = 0.0
                        pump_command = "OFF"
                    elif job.get("status") == "in_progress":
                        pump_command = "ON"
                    job["updated_at"] = utc_now_iso()
                    write_json_atomic(ACTIVE_JOB_FILE, job)

                write_json_atomic(TELEMETRY_FILE, telemetry)

            return self._send_json(200, {
                "ok": True,
                "pump_command": pump_command,
                "job": enrich_job_status(job, telemetry),
                "telemetry": telemetry,
            })

        if path == "/api/arduino/simulate":
            # Smooth demo tick so the user can test progress tracking before wiring the real Arduino
            step_pct = float(body.get("step_pct", 5.0))
            step_pct = max(0.5, min(25.0, step_pct))
            with LOCK:
                job = read_json(ACTIVE_JOB_FILE)
                telemetry = read_json(TELEMETRY_FILE, default_telemetry())
                if not job:
                    return self._send_json(400, {"error": "No active job to simulate. Start a field plan first."})

                target = max(1.0, float(job.get("target_litres", 1)))
                delivered = float(job.get("delivered_litres", 0))
                if job.get("status") != "in_progress":
                    job["status"] = "in_progress"

                increment = target * (step_pct / 100.0)
                delivered = min(target, delivered + increment)
                job["delivered_litres"] = round(delivered)
                job["updated_at"] = utc_now_iso()

                t_min = float(job.get("temp_min_c", 20))
                t_max = float(job.get("temp_max_c", 30))
                m_min = float(job.get("soil_moisture_min_pct", 45))
                m_max = float(job.get("soil_moisture_max_pct", 70))
                ratio = delivered / target

                telemetry["connected"] = True
                telemetry["mode"] = "demo_simulation"
                telemetry["last_seen"] = utc_now_iso()
                telemetry["delivered_litres_total"] = round(delivered)
                telemetry["temperature_c"] = round((t_min + t_max) / 2.0 + random.uniform(-1.8, 1.8), 1)
                telemetry["soil_moisture_pct"] = round(m_min + (m_max - m_min) * ratio, 1)

                if delivered >= target:
                    job["status"] = "completed"
                    telemetry["pump_on"] = False
                    telemetry["flow_rate_lpm"] = 0.0
                    telemetry["notes"] = "Target water reached! Simulation automatically turned pump OFF."
                else:
                    telemetry["pump_on"] = True
                    telemetry["flow_rate_lpm"] = round(float(job.get("default_flow_rate_lpm", 120)) + random.uniform(-6, 6), 1)
                    telemetry["notes"] = "Demo mode simulating live Arduino water flow & soil sensors."

                write_json_atomic(ACTIVE_JOB_FILE, job)
                write_json_atomic(TELEMETRY_FILE, telemetry)

            return self._send_json(200, {"job": enrich_job_status(job, telemetry), "telemetry": telemetry})

        return self._send_json(404, {"error": "Endpoint not found"})

    def do_PUT(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        if not path.startswith("/api/crops/"):
            return self._send_json(404, {"error": "Endpoint not found"})

        crop_id = path.split("/api/crops/", 1)[1].strip("/")
        if not SAFE_ID_RE.match(crop_id):
            return self._send_json(400, {"error": "Invalid crop ID"})

        try:
            body = self._read_body_json()
        except Exception:
            return self._send_json(400, {"error": "Invalid JSON body"})

        with LOCK:
            if not (CROPS_DIR / f"{crop_id}.json").exists():
                return self._send_json(404, {"error": f"Crop '{crop_id}' not found"})
            saved = save_crop(crop_id, body)
        return self._send_json(200, saved)

    def do_PATCH(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/api/job":
            return self._send_json(404, {"error": "Endpoint not found"})

        try:
            body = self._read_body_json()
        except Exception:
            return self._send_json(400, {"error": "Invalid JSON body"})

        action = str(body.get("action", "")).lower()
        with LOCK:
            job = read_json(ACTIVE_JOB_FILE)
            telemetry = read_json(TELEMETRY_FILE, default_telemetry())
            if not job:
                return self._send_json(404, {"error": "No active job"})

            if action in ("start", "resume"):
                if float(job.get("delivered_litres", 0)) < float(job.get("target_litres", 1)):
                    job["status"] = "in_progress"
                    telemetry["pump_on"] = True
                    telemetry["flow_rate_lpm"] = float(job.get("default_flow_rate_lpm", 100))
            elif action == "pause":
                job["status"] = "paused"
                telemetry["pump_on"] = False
                telemetry["flow_rate_lpm"] = 0.0
            elif action == "complete":
                job["delivered_litres"] = job["target_litres"]
                job["status"] = "completed"
                telemetry["pump_on"] = False
                telemetry["flow_rate_lpm"] = 0.0
            elif action == "reset_progress":
                job["delivered_litres"] = 0
                job["status"] = "in_progress"
                telemetry["delivered_litres_total"] = 0.0
                telemetry["pump_on"] = True
                telemetry["flow_rate_lpm"] = float(job.get("default_flow_rate_lpm", 100))
            elif "delivered_litres" in body:
                delivered = max(0.0, min(float(job["target_litres"]), float(body["delivered_litres"])))
                job["delivered_litres"] = round(delivered)
                telemetry["delivered_litres_total"] = round(delivered)
                if delivered >= float(job["target_litres"]):
                    job["status"] = "completed"
                    telemetry["pump_on"] = False
                    telemetry["flow_rate_lpm"] = 0.0
            else:
                return self._send_json(400, {"error": "Unknown action"})

            job["updated_at"] = utc_now_iso()
            write_json_atomic(ACTIVE_JOB_FILE, job)
            write_json_atomic(TELEMETRY_FILE, telemetry)

        return self._send_json(200, {"job": enrich_job_status(job, telemetry), "telemetry": telemetry})

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/job":
            with LOCK:
                if ACTIVE_JOB_FILE.exists():
                    ACTIVE_JOB_FILE.unlink()
                write_json_atomic(TELEMETRY_FILE, default_telemetry())
            return self._send_json(200, {"ok": True})

        if path.startswith("/api/crops/"):
            crop_id = path.split("/api/crops/", 1)[1].strip("/")
            if not SAFE_ID_RE.match(crop_id):
                return self._send_json(400, {"error": "Invalid crop ID"})
            target = CROPS_DIR / f"{crop_id}.json"
            with LOCK:
                if not target.exists():
                    return self._send_json(404, {"error": "Crop not found"})
                target.unlink()
            return self._send_json(200, {"ok": True, "deleted": crop_id})

        return self._send_json(404, {"error": "Endpoint not found"})

    def _serve_static(self, req_path: str) -> None:
        if req_path == "/" or req_path == "":
            rel = "index.html"
        else:
            rel = req_path.lstrip("/")

        file_path = (PUBLIC_DIR / rel).resolve()
        if not str(file_path).startswith(str(PUBLIC_DIR.resolve())) or not file_path.is_file():
            file_path = PUBLIC_DIR / "index.html"
            if not file_path.is_file():
                return self._send_json(404, {"error": "Frontend files not found in ./public"})

        mime_type, _ = mimetypes.guess_type(str(file_path))
        content = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", f"{mime_type or 'application/octet-stream'}; charset=utf-8" if (mime_type or "").startswith("text/") or mime_type in ("application/javascript", "application/json") else (mime_type or "application/octet-stream"))
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)


def main() -> None:
    port = int(os.environ.get("PORT", "8000"))
    host = os.environ.get("HOST", "0.0.0.0")
    if not TELEMETRY_FILE.exists():
        write_json_atomic(TELEMETRY_FILE, default_telemetry())

    server = ThreadingHTTPServer((host, port), IrrigationHandler)
    print("=" * 60)
    print("  KisanJal Smart Irrigation Server is running!")
    print(f"  Website:          http://localhost:{port}")
    print(f"  Crop DB folder:   {CROPS_DIR}")
    print(f"  Arduino Command:  http://localhost:{port}/api/arduino/command")
    print(f"  Arduino Report:   http://localhost:{port}/api/arduino/telemetry")
    print("=" * 60)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.server_close()


if __name__ == "__main__":
    main()
