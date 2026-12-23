/* KisanJal Smart Irrigation Frontend */

const BIGHA_TO_SQM = 1337.8;
const IN_NUM = new Intl.NumberFormat("en-IN");

// Embedded fallback ONLY used if index.html is opened directly as file:// without server.py
const FALLBACK_CROPS = [
  { id: "rice_paddy", name_en: "Rice (Paddy)", name_hi: "धान (चावल)", icon: "rice", season: "Kharif", season_hi: "खरीफ", database_status: "screenshot_verified", water_mm_min: 2300, water_mm_max: 2600, water_litres_per_bigha_min: 3076940, water_litres_per_bigha_max: 3478280, temp_min_c: 20, temp_max_c: 35, temp_optimal_c: "25–30°C", duration_days: 135, soil_moisture_min_pct: 65, soil_moisture_max_pct: 85, farmer_tip_en: "Keep shallow water level during transplanting and flowering stages.", farmer_tip_hi: "रोपाई और फूल आने के समय खेत में हल्का पानी बनाए रखें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 180 }, future_database_slot: {} },
  { id: "maize", name_en: "Maize", name_hi: "मक्का", icon: "maize", season: "Kharif / Rabi", season_hi: "खरीफ / रबी", database_status: "screenshot_verified", water_mm_min: 550, water_mm_max: 600, water_litres_per_bigha_min: 735790, water_litres_per_bigha_max: 802680, temp_min_c: 18, temp_max_c: 32, temp_optimal_c: "21–27°C", duration_days: 100, soil_moisture_min_pct: 50, soil_moisture_max_pct: 70, farmer_tip_en: "Critical watering stages are tasseling and grain filling. Avoid waterlogging.", farmer_tip_hi: "बाली आने और दाना भरने के समय सिंचाई जरूरी है। जलभराव से बचें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 140 }, future_database_slot: {} },
  { id: "wheat", name_en: "Wheat", name_hi: "गेहूं", icon: "wheat", season: "Rabi", season_hi: "रबी", database_status: "screenshot_verified", water_mm_min: 350, water_mm_max: 400, water_litres_per_bigha_min: 468230, water_litres_per_bigha_max: 535120, temp_min_c: 10, temp_max_c: 25, temp_optimal_c: "15–22°C", duration_days: 130, soil_moisture_min_pct: 45, soil_moisture_max_pct: 65, farmer_tip_en: "First irrigation at crown root initiation (21 days after sowing) is most important.", farmer_tip_hi: "बुवाई के 21 दिन बाद पहली सिंचाई सबसे महत्वपूर्ण होती है।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 120 }, future_database_slot: {} },
  { id: "groundnut_summer", name_en: "Groundnut (Summer)", name_hi: "मूंगफली (गर्मी)", icon: "groundnut", season: "Summer / Zaid", season_hi: "गर्मी / जायद", database_status: "screenshot_verified", water_mm_min: 380, water_mm_max: 450, water_litres_per_bigha_min: 508364, water_litres_per_bigha_max: 602010, temp_min_c: 22, temp_max_c: 32, temp_optimal_c: "25–30°C", duration_days: 110, soil_moisture_min_pct: 45, soil_moisture_max_pct: 65, farmer_tip_en: "Regular light irrigation during flowering and pegging improves pod yield.", farmer_tip_hi: "फूल और सूई बनते समय हल्की नियमित सिंचाई से पैदावार बढ़ती है।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 110 }, future_database_slot: {} },
  { id: "groundnut_kharif", name_en: "Groundnut (Kharif)", name_hi: "मूंगफली (खरीफ)", icon: "groundnut", season: "Kharif", season_hi: "खरीफ", database_status: "screenshot_verified", water_mm_min: 310, water_mm_max: 325, water_litres_per_bigha_min: 414718, water_litres_per_bigha_max: 434785, temp_min_c: 20, temp_max_c: 30, temp_optimal_c: "25–28°C", duration_days: 115, soil_moisture_min_pct: 45, soil_moisture_max_pct: 60, farmer_tip_en: "Irrigate during dry spells in monsoon, especially at pod formation stage.", farmer_tip_hi: "मानसून में बारिश रुकने पर और फली बनते समय हल्की सिंचाई करें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 110 }, future_database_slot: {} },
  { id: "mustard", name_en: "Mustard", name_hi: "सरसों", icon: "mustard", season: "Rabi", season_hi: "रबी", database_status: "screenshot_verified", water_mm_min: 175, water_mm_max: 225, water_litres_per_bigha_min: 234115, water_litres_per_bigha_max: 301005, temp_min_c: 10, temp_max_c: 25, temp_optimal_c: "15–22°C", duration_days: 105, soil_moisture_min_pct: 35, soil_moisture_max_pct: 55, farmer_tip_en: "Low water crop! Two key irrigations: before flowering and during pod filling.", farmer_tip_hi: "कम पानी वाली फसल! फूल आने से पहले और फली भरने के समय सिंचाई करें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 90 }, future_database_slot: {} },
  { id: "green_gram_moong", name_en: "Green Gram (Moong)", name_hi: "मूंग (हरी दाल)", icon: "moong", season: "Kharif / Summer", season_hi: "खरीफ / गर्मी", database_status: "screenshot_verified", water_mm_min: 230, water_mm_max: 280, water_litres_per_bigha_min: 307694, water_litres_per_bigha_max: 374584, temp_min_c: 25, temp_max_c: 35, temp_optimal_c: "28–32°C", duration_days: 70, soil_moisture_min_pct: 40, soil_moisture_max_pct: 60, farmer_tip_en: "Avoid excess water at maturity so pods ripen evenly.", farmer_tip_hi: "फसल पकते समय अधिक पानी न दें ताकि फलियां एक साथ पकें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 95 }, future_database_slot: {} },
  { id: "green_peas", name_en: "Green Peas", name_hi: "हरी मटर", icon: "peas", season: "Rabi", season_hi: "रबी", database_status: "screenshot_verified", water_mm_min: 250, water_mm_max: 300, water_litres_per_bigha_min: 334450, water_litres_per_bigha_max: 401340, temp_min_c: 10, temp_max_c: 22, temp_optimal_c: "13–18°C", duration_days: 80, soil_moisture_min_pct: 45, soil_moisture_max_pct: 65, farmer_tip_en: "Water lightly at flowering and pod development.", farmer_tip_hi: "फूल और फली बनते समय हल्की सिंचाई करें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 100 }, future_database_slot: {} },
  { id: "okra_ladyfinger", name_en: "Okra (Ladyfinger)", name_hi: "भिंडी", icon: "okra", season: "Kharif / Summer", season_hi: "खरीफ / गर्मी", database_status: "screenshot_verified", water_mm_min: 400, water_mm_max: 450, water_litres_per_bigha_min: 535120, water_litres_per_bigha_max: 602010, temp_min_c: 22, temp_max_c: 35, temp_optimal_c: "25–30°C", duration_days: 95, soil_moisture_min_pct: 50, soil_moisture_max_pct: 70, farmer_tip_en: "Maintain steady moisture every 4–5 days in summer for tender pods.", farmer_tip_hi: "गर्मी में हर 4–5 दिन में नमी बनाए रखें ताकि भिंडी नरम रहे।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 115 }, future_database_slot: {} },
  { id: "cowpea", name_en: "Cowpea", name_hi: "लोबिया", icon: "cowpea", season: "Kharif / Summer", season_hi: "खरीफ / गर्मी", database_status: "screenshot_verified", water_mm_min: 400, water_mm_max: 450, water_litres_per_bigha_min: 535120, water_litres_per_bigha_max: 602010, temp_min_c: 20, temp_max_c: 35, temp_optimal_c: "25–30°C", duration_days: 80, soil_moisture_min_pct: 45, soil_moisture_max_pct: 65, farmer_tip_en: "Prioritize watering during flowering and pod setting.", farmer_tip_hi: "फूल आने और फली बनते समय पानी की कमी न होने दें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 110 }, future_database_slot: {} },
  { id: "onion", name_en: "Onion", name_hi: "प्याज", icon: "onion", season: "Rabi / Kharif", season_hi: "रबी / खरीफ", database_status: "screenshot_verified", water_mm_min: 575, water_mm_max: 675, water_litres_per_bigha_min: 769235, water_litres_per_bigha_max: 903015, temp_min_c: 13, temp_max_c: 24, temp_optimal_c: "15–24°C", duration_days: 135, soil_moisture_min_pct: 55, soil_moisture_max_pct: 75, farmer_tip_en: "Give frequent light watering and stop 10–15 days before harvest.", farmer_tip_hi: "कम-कम पानी बार-बार दें और खुदाई से 10–15 दिन पहले बंद करें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 125 }, future_database_slot: {} },
  { id: "potato", name_en: "Potato", name_hi: "आलू", icon: "potato", season: "Rabi", season_hi: "रबी", database_status: "screenshot_verified", water_mm_min: 300, water_mm_max: 320, water_litres_per_bigha_min: 401340, water_litres_per_bigha_max: 428096, temp_min_c: 15, temp_max_c: 25, temp_optimal_c: "15–20°C", duration_days: 95, soil_moisture_min_pct: 55, soil_moisture_max_pct: 72, farmer_tip_en: "Fill furrows only up to 2/3 ridge height so tubers get enough air.", farmer_tip_hi: "कूड़ों में केवल मेड़ की दो-तिहाई ऊंचाई तक ही पानी भरें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 110 }, future_database_slot: {} },
  { id: "broccoli", name_en: "Broccoli", name_hi: "ब्रोकली", icon: "broccoli", season: "Rabi", season_hi: "रबी", database_status: "screenshot_verified", water_mm_min: 250, water_mm_max: 270, water_litres_per_bigha_min: 334450, water_litres_per_bigha_max: 361206, temp_min_c: 15, temp_max_c: 23, temp_optimal_c: "16–20°C", duration_days: 85, soil_moisture_min_pct: 55, soil_moisture_max_pct: 75, farmer_tip_en: "Keep soil moist during head formation; avoid wetting crowns in hot sun.", farmer_tip_hi: "फूल बनते समय मिट्टी में लगातार नमी रखें।", arduino_rules: { pump_pin_profile: "ZONE_1", default_flow_rate_lpm: 100 }, future_database_slot: {} }
];

const I18N = {
  en: {
    brandName: "KisanJal",
    brandSub: "Smart Irrigation System",
    navFarmer: "Farmer Portal",
    navDatabase: "Crop Database",
    navArduino: "Arduino Setup",
    heroEyebrow: "Simple & Smart Water Management",
    heroTitle: "Plan water for your field & track irrigation live",
    heroDesc: "Enter your field size in Bigha, pick the crop you want to grow, and see exact water and temperature needs. Your Arduino machine will run using this plan.",
    statCrops: "Supported Crops",
    statBigha: "Per 1 Bigha",
    step1Title: "Enter Your Field Size",
    step1Desc: "Enter how many Bigha of land you want to irrigate",
    farmerNameLbl: "Farmer Name (Optional)",
    farmerNamePh: "e.g., Ramesh Kumar",
    bighaInputLbl: "Field Size (in Bigha)",
    bighaUnit: "Bigha",
    waterModeLbl: "Water Target Plan",
    modeMin: "Minimum",
    modeRec: "Recommended",
    modeMax: "Full Season",
    summaryEyebrow: "Your Crop Plan Summary",
    sumWaterNeeded: "Total Water Required",
    sumTempNeeded: "Ideal Temperature Needed",
    sumDaily: "Avg. Daily Water",
    sumDuration: "Crop Duration",
    sumMoisture: "Soil Moisture",
    startBtn: "Start Irrigation & Send to Arduino",
    step2Title: "Choose the Crop You Want to Grow",
    step2Desc: "Tap any crop below to calculate water & temperature for your field",
    searchCropPh: "Search crop (e.g., Wheat, धान)...",
    filterAll: "All Crops",
    filterKharif: "Kharif (Monsoon)",
    filterRabi: "Rabi (Winter)",
    filterSummer: "Summer / Zaid",
    tableTitle: "Water & Temperature Guide (For 1 Bigha)",
    thCrop: "Crop",
    thSeason: "Season",
    thMm: "Water (mm/season)",
    thLitres: "Water for 1 Bigha (L)",
    thTemp: "Temp Needed (°C)",
    thYourField: "For Your Field",
    wfStep1: "Crop Selected",
    wfStep2: "Sent to Machine",
    wfStep3: "Watering Field",
    wfStep4: "Completed",
    workDone: "Work Done",
    waterProgressLbl: "Water Delivery Progress",
    metricDelivered: "Delivered So Far",
    metricRemaining: "Water Remaining",
    metricEta: "Est. Time Left",
    sensorPump: "Pump Status",
    sensorTemp: "Field Temperature",
    sensorMoisture: "Soil Moisture",
    sensorFlow: "Flow Rate",
    simHint: "Arduino not connected yet? Test the live progress tracker with one click:",
    daysUnit: "days",
  },
  hi: {
    brandName: "किसानजल",
    brandSub: "स्मार्ट सिंचाई प्रणाली",
    navFarmer: "किसान पोर्टल",
    navDatabase: "फसल डेटाबेस",
    navArduino: "Arduino सेटअप",
    heroEyebrow: "आसान और स्मार्ट जल प्रबंधन",
    heroTitle: "अपने खेत का पानी तय करें और सिंचाई की प्रगति लाइव देखें",
    heroDesc: "बीघा में खेत का आकार डालें, फसल चुनें, और देखें कि कितना पानी और तापमान चाहिए। आपकी Arduino मशीन इसी जानकारी से काम करेगी।",
    statCrops: "उपलब्ध फसलें",
    statBigha: "प्रति 1 बीघा",
    step1Title: "खेत का आकार दर्ज करें",
    step1Desc: "बताएं कि आप कितने बीघा खेत की सिंचाई करना चाहते हैं",
    farmerNameLbl: "किसान का नाम (वैकल्पिक)",
    farmerNamePh: "जैसे: रमेश कुमार",
    bighaInputLbl: "खेत का आकार (बीघा में)",
    bighaUnit: "बीघा",
    waterModeLbl: "पानी का लक्ष्य चुनें",
    modeMin: "न्यूनतम",
    modeRec: "अनुशंसित",
    modeMax: "पूरा सीजन",
    summaryEyebrow: "आपकी फसल योजना का सारांश",
    sumWaterNeeded: "कुल पानी की आवश्यकता",
    sumTempNeeded: "उपयुक्त तापमान",
    sumDaily: "औसत दैनिक पानी",
    sumDuration: "फसल की अवधि",
    sumMoisture: "मिट्टी की नमी",
    startBtn: "सिंचाई शुरू करें और Arduino को भेजें",
    step2Title: "जो फसल उगानी है उसे चुनें",
    step2Desc: "पानी और तापमान देखने के लिए नीचे किसी भी फसल पर क्लिक करें",
    searchCropPh: "फसल खोजें (जैसे: गेहूं, Rice)...",
    filterAll: "सभी फसलें",
    filterKharif: "खरीफ (बारिश)",
    filterRabi: "रबी (सर्दी)",
    filterSummer: "गर्मी / जायद",
    tableTitle: "पानी और तापमान तालिका (1 बीघा के लिए)",
    thCrop: "फसल",
    thSeason: "सीजन",
    thMm: "पानी (mm/सीजन)",
    thLitres: "1 बीघा के लिए पानी (L)",
    thTemp: "तापमान (°C)",
    thYourField: "आपके खेत के लिए",
    wfStep1: "फसल चुनी गई",
    wfStep2: "मशीन को भेजा",
    wfStep3: "सिंचाई जारी",
    wfStep4: "कार्य पूर्ण",
    workDone: "कार्य पूर्ण",
    waterProgressLbl: "पानी वितरण प्रगति",
    metricDelivered: "अब तक दिया पानी",
    metricRemaining: "शेष पानी",
    metricEta: "अनुमानित शेष समय",
    sensorPump: "पंप की स्थिति",
    sensorTemp: "खेत का तापमान",
    sensorMoisture: "मिट्टी की नमी",
    sensorFlow: "पानी का बहाव",
    simHint: "Arduino अभी नहीं जुड़ा है? एक क्लिक में लाइव प्रगति जांचें:",
    daysUnit: "दिन",
  }
};

// Clean inline SVG illustrations for every crop
function getCropSvg(iconKey) {
  const svgs = {
    rice: `<svg viewBox="0 0 40 40" fill="none"><path d="M20 35V12" stroke="#15803D" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="14" cy="14" rx="4.5" ry="2.2" transform="rotate(-35 14 14)" fill="#EAB308"/><ellipse cx="26" cy="16" rx="4.5" ry="2.2" transform="rotate(35 26 16)" fill="#EAB308"/><ellipse cx="13" cy="21" rx="4.8" ry="2.3" transform="rotate(-35 13 21)" fill="#CA8A04"/><ellipse cx="27" cy="23" rx="4.8" ry="2.3" transform="rotate(35 27 23)" fill="#CA8A04"/><ellipse cx="20" cy="8.5" rx="2.4" ry="4.6" fill="#FACC15"/></svg>`,
    maize: `<svg viewBox="0 0 40 40" fill="none"><path d="M13 33C11 26 10 20 14 16C13 22 15 28 20 33" fill="#22C55E"/><path d="M27 33C29 26 30 20 26 16C27 22 25 28 20 33" fill="#16A34A"/><ellipse cx="20" cy="19" rx="6.5" ry="11.5" fill="#FACC15" stroke="#CA8A04" stroke-width="1.4"/><path d="M16 14H24M14.5 19H25.5M15.5 24H24.5M20 8V29" stroke="#CA8A04" stroke-width="1.2"/></svg>`,
    wheat: `<svg viewBox="0 0 40 40" fill="none"><path d="M20 35V9" stroke="#A16207" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="15" cy="13" rx="4" ry="2.2" transform="rotate(-40 15 13)" fill="#D97706"/><ellipse cx="25" cy="13" rx="4" ry="2.2" transform="rotate(40 25 13)" fill="#F59E0B"/><ellipse cx="14.5" cy="20" rx="4.2" ry="2.2" transform="rotate(-40 14.5 20)" fill="#F59E0B"/><ellipse cx="25.5" cy="20" rx="4.2" ry="2.2" transform="rotate(40 25.5 20)" fill="#D97706"/><ellipse cx="20" cy="8" rx="2.3" ry="4" fill="#FBBF24"/></svg>`,
    groundnut: `<svg viewBox="0 0 40 40" fill="none"><path d="M13 18C9 15 10 9 15.5 9C20.5 9 20.5 14 23 16.5C25.5 19 30 19 30 24.5C30 30 24.5 31 21 27.5C18 24.5 16 21 13 18Z" fill="#D4A373" stroke="#9C6644" stroke-width="1.8"/><circle cx="15.5" cy="14" r="1.6" fill="#9C6644"/><circle cx="24" cy="24" r="1.6" fill="#9C6644"/></svg>`,
    mustard: `<svg viewBox="0 0 40 40" fill="none"><path d="M20 34V14" stroke="#15803D" stroke-width="2.5" stroke-linecap="round"/><circle cx="20" cy="11" r="4.5" fill="#FACC15"/><circle cx="13" cy="16" r="4" fill="#EAB308"/><circle cx="27" cy="16" r="4" fill="#FDE047"/><circle cx="20" cy="16" r="3.2" fill="#CA8A04"/><path d="M20 27C14 27 12 23 12 23M20 25C26 25 28 21 28 21" stroke="#16A34A" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    moong: `<svg viewBox="0 0 40 40" fill="none"><path d="M9 28C11 16 21 10 31 11C29 22 20 30 9 28Z" fill="#65A30D" stroke="#3F6212" stroke-width="1.6"/><circle cx="16.5" cy="22.5" r="2.7" fill="#BEF264"/><circle cx="22.5" cy="18.2" r="2.5" fill="#BEF264"/><circle cx="26.8" cy="14.2" r="1.8" fill="#D9F99D"/></svg>`,
    peas: `<svg viewBox="0 0 40 40" fill="none"><path d="M8 26C12 13 24 9 32 14C28 26 17 31 8 26Z" fill="#22C55E" stroke="#15803D" stroke-width="1.6"/><circle cx="15.5" cy="22" r="3.4" fill="#86EFAC" stroke="#15803D" stroke-width="1"/><circle cx="21.5" cy="18.5" r="3.4" fill="#86EFAC" stroke="#15803D" stroke-width="1"/><circle cx="27" cy="15.5" r="2.4" fill="#BBF7D0" stroke="#15803D" stroke-width="1"/></svg>`,
    okra: `<svg viewBox="0 0 40 40" fill="none"><path d="M16 9H24L22.5 31C22.2 33.5 17.8 33.5 17.5 31L16 9Z" fill="#16A34A" stroke="#14532D" stroke-width="1.6"/><path d="M16.5 10C16.5 7 23.5 7 23.5 10" stroke="#15803D" stroke-width="2.5"/><path d="M20 11V30" stroke="#4ADE80" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    cowpea: `<svg viewBox="0 0 40 40" fill="none"><path d="M11 10C9 21 15 30 29 31" stroke="#4D7C0F" stroke-width="4.2" stroke-linecap="round"/><path d="M18 9C17 18 21 25 31 24" stroke="#65A30D" stroke-width="3.6" stroke-linecap="round"/><circle cx="14" cy="19" r="1.4" fill="#ECFCCB"/><circle cx="21" cy="27" r="1.4" fill="#ECFCCB"/></svg>`,
    onion: `<svg viewBox="0 0 40 40" fill="none"><path d="M20 7C20 11 11 15 11 23C11 29.5 15 33 20 33C25 33 29 29.5 29 23C29 15 20 11 20 7Z" fill="#A21CAF" stroke="#701A75" stroke-width="1.5"/><path d="M20 10C18 16 16 20 16 25C16 29 18 32 20 33C22 32 24 29 24 25C24 20 22 16 20 10Z" fill="#E879F9" fill-opacity="0.45"/><path d="M20 7L18 4M20 7L22 4" stroke="#16A34A" stroke-width="2" stroke-linecap="round"/></svg>`,
    potato: `<svg viewBox="0 0 40 40" fill="none"><path d="M9 22C9 15 15 10 23 11C30 12 32 18 30 24C28 30 19 32 13 29C10 27.5 9 25 9 22Z" fill="#D4A373" stroke="#8C5A32" stroke-width="1.8"/><circle cx="16" cy="18" r="1.4" fill="#8C5A32"/><circle cx="24" cy="22" r="1.4" fill="#8C5A32"/><circle cx="19" cy="26" r="1.1" fill="#8C5A32"/></svg>`,
    broccoli: `<svg viewBox="0 0 40 40" fill="none"><path d="M16 23H24L22.5 33H17.5L16 23Z" fill="#86EFAC" stroke="#15803D" stroke-width="1.5"/><circle cx="14" cy="17" r="6" fill="#16A34A"/><circle cx="26" cy="17" r="6" fill="#15803D"/><circle cx="20" cy="13" r="6.5" fill="#22C55E"/></svg>`,
    default: `<svg viewBox="0 0 40 40" fill="none"><path d="M20 34V18" stroke="#15803D" stroke-width="2.6" stroke-linecap="round"/><path d="M20 20C12 20 10 12 10 12C18 12 20 20 20 20Z" fill="#22C55E"/><path d="M20 18C28 18 30 10 30 10C22 10 20 18 20 18Z" fill="#16A34A"/></svg>`
  };
  return svgs[iconKey] || svgs.default;
}

const state = {
  lang: "en",
  serverOnline: false,
  crops: [],
  selectedCropId: "rice_paddy",
  fieldSizeBigha: 1,
  targetMode: "recommended",
  seasonFilter: "all",
  searchQuery: "",
  activeJob: null,
  telemetry: null,
  editingCropId: null,
  isNewCropMode: false,
  autoSimTimer: null,
  pollTimer: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function showToast(msg, type = "info") {
  const container = $("#toastContainer");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function fmtL(num) {
  return `${IN_NUM.format(Math.round(Number(num) || 0))} L`;
}

function getSelectedCrop() {
  return state.crops.find((c) => c.id === state.selectedCropId) || state.crops[0] || null;
}

function cropDisplayName(crop) {
  if (!crop) return "—";
  return state.lang === "hi" ? (crop.name_hi || crop.name_en) : crop.name_en;
}

function seasonDisplayName(crop) {
  if (!crop) return "";
  return state.lang === "hi" ? (crop.season_hi || crop.season) : crop.season;
}

function applyLanguage() {
  const dict = I18N[state.lang];
  $$("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  $$("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (dict[key]) el.placeholder = dict[key];
  });
  $("#langLabel").textContent = state.lang === "en" ? "हिन्दी" : "English";
  renderCropGrid();
  renderSummary();
  renderReferenceTable();
  renderActiveJob();
}

function switchTab(tabName) {
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
  if (tabName === "database") renderDatabaseSidebar();
  if (tabName === "arduino") refreshArduinoCommandPreview();
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function bootstrap() {
  try {
    const data = await apiFetch("/api/crops");
    state.crops = data.crops || [];
    state.serverOnline = true;
    $("#serverStatusPill").classList.add("online");
    $("#serverStatusPill").classList.remove("offline");
    $("#serverStatusText").textContent = "Server Ready";
    $("#offlineBanner").classList.add("hidden");

    const jobData = await apiFetch("/api/job");
    state.activeJob = jobData.job;
    state.telemetry = jobData.telemetry;
    if (state.activeJob?.crop_id && state.crops.some((c) => c.id === state.activeJob.crop_id)) {
      state.selectedCropId = state.activeJob.crop_id;
    }
    startPolling();
  } catch (err) {
    state.serverOnline = false;
    state.crops = JSON.parse(JSON.stringify(FALLBACK_CROPS));
    $("#serverStatusPill").classList.add("offline");
    $("#serverStatusText").textContent = "Preview Mode";
    $("#offlineBanner").classList.remove("hidden");
  }

  if (!state.crops.some((c) => c.id === state.selectedCropId) && state.crops[0]) {
    state.selectedCropId = state.crops[0].id;
  }

  $("#heroCropCount").textContent = String(state.crops.length);
  renderCropGrid();
  renderSummary();
  renderReferenceTable();
  renderActiveJob();
  if (state.crops[0]) loadCropIntoEditor(state.crops[0]);
  updateEndpointUrls();
}

function updateEndpointUrls() {
  const origin = window.location.origin && window.location.origin.startsWith("http")
    ? window.location.origin
    : "http://localhost:8000";
  $("#cmdEndpointUrl").textContent = `${origin}/api/arduino/command`;
  $("#telEndpointUrl").textContent = `${origin}/api/arduino/telemetry`;
}

function startPolling() {
  if (state.pollTimer) clearInterval(state.pollTimer);
  state.pollTimer = setInterval(async () => {
    if (!state.serverOnline || !state.activeJob) return;
    try {
      const data = await apiFetch("/api/job");
      state.activeJob = data.job;
      state.telemetry = data.telemetry;
      renderActiveJob();
    } catch (_) {}
  }, 5000);
}

function computePlanForCrop(crop, bigha, mode) {
  const minL = Math.round((Number(crop.water_litres_per_bigha_min) || 0) * bigha);
  const maxL = Math.round((Number(crop.water_litres_per_bigha_max) || 0) * bigha);
  const targetL = mode === "min" ? minL : mode === "max" ? maxL : Math.round((minL + maxL) / 2);
  const days = Math.max(1, Number(crop.duration_days) || 90);
  return { minL, maxL, targetL, dailyL: Math.round(targetL / days), days };
}

function renderSummary() {
  const crop = getSelectedCrop();
  if (!crop) return;

  const bigha = Math.max(0.01, Number(state.fieldSizeBigha) || 1);
  const sqm = bigha * BIGHA_TO_SQM;
  const acres = bigha / 3;
  $("#bighaAreaHelper").textContent = state.lang === "hi"
    ? `≈ ${IN_NUM.format(Math.round(sqm))} वर्ग मीटर • ${acres.toFixed(2)} एकड़`
    : `≈ ${IN_NUM.format(Math.round(sqm))} m² • ${acres.toFixed(2)} acres (exact table conversion)`;

  const plan = computePlanForCrop(crop, bigha, state.targetMode);
  $("#summaryCropName").textContent = cropDisplayName(crop);
  $("#summarySeason").textContent = seasonDisplayName(crop);
  $("#summaryCropIcon").innerHTML = getCropSvg(crop.icon);

  $("#sumTargetLitres").textContent = fmtL(plan.targetL);
  $("#sumWaterRange").textContent = state.lang === "hi"
    ? `सीमा: ${IN_NUM.format(plan.minL)} – ${IN_NUM.format(plan.maxL)} L`
    : `Range: ${IN_NUM.format(plan.minL)} – ${IN_NUM.format(plan.maxL)} L`;
  $("#sumWaterMm").textContent = state.lang === "hi"
    ? `वर्षा तुल्य: ${IN_NUM.format(crop.water_mm_min)} – ${IN_NUM.format(crop.water_mm_max)} mm/सीजन`
    : `Rainfall eq.: ${IN_NUM.format(crop.water_mm_min)} – ${IN_NUM.format(crop.water_mm_max)} mm/season`;

  $("#sumTempRange").textContent = `${crop.temp_min_c}°C – ${crop.temp_max_c}°C`;
  $("#sumTempOptimal").textContent = state.lang === "hi"
    ? `सर्वोत्तम वृद्धि: ${crop.temp_optimal_c || `${crop.temp_min_c}–${crop.temp_max_c}°C`}`
    : `Best growth: ${crop.temp_optimal_c || `${crop.temp_min_c}–${crop.temp_max_c}°C`}`;

  const leftPct = Math.max(0, Math.min(100, (Number(crop.temp_min_c) / 40) * 100));
  const rightPct = Math.max(leftPct + 6, Math.min(100, (Number(crop.temp_max_c) / 40) * 100));
  const bar = $("#sumTempGaugeBar");
  bar.style.left = `${leftPct}%`;
  bar.style.width = `${rightPct - leftPct}%`;

  $("#sumDailyLitres").textContent = `${fmtL(plan.dailyL)} / ${state.lang === "hi" ? "दिन" : "day"}`;
  $("#sumDurationDays").textContent = `${plan.days} ${I18N[state.lang].daysUnit}`;
  $("#sumMoistureTarget").textContent = `${crop.soil_moisture_min_pct || 45}–${crop.soil_moisture_max_pct || 65}%`;

  const tip = state.lang === "hi"
    ? (crop.farmer_tip_hi || crop.farmer_tip_en || "")
    : (crop.farmer_tip_en || "");
  $("#sumFarmerTip").textContent = tip ? `💡 ${tip}` : "💡 Tip can be added in Crop Database.";

  const statusText = crop.database_status === "custom_verified"
    ? "Custom Verified Database"
    : crop.database_status === "placeholder_needs_review"
      ? "Placeholder data — update anytime in Crop Database"
      : "Water data from your screenshot • Temp editable in Crop Database";
  $("#sumDbStatusNote").textContent = `${statusText} (${crop._file || `database/crops/${crop.id}.json`})`;
}

function renderCropGrid() {
  const grid = $("#cropGrid");
  const q = state.searchQuery.trim().toLowerCase();
  const sf = state.seasonFilter;

  const filtered = state.crops.filter((c) => {
    const seasonStr = (c.season || "").toLowerCase();
    const matchesSeason = sf === "all"
      || (sf === "kharif" && seasonStr.includes("kharif"))
      || (sf === "rabi" && seasonStr.includes("rabi"))
      || (sf === "summer" && (seasonStr.includes("summer") || seasonStr.includes("zaid")));
    const matchesQuery = !q
      || (c.name_en || "").toLowerCase().includes(q)
      || (c.name_hi || "").toLowerCase().includes(q)
      || (c.id || "").toLowerCase().includes(q);
    return matchesSeason && matchesQuery;
  });

  if (!filtered.length) {
    grid.innerHTML = `<p class="muted">No crops match your search.</p>`;
    return;
  }

  grid.innerHTML = filtered.map((c) => {
    const selected = c.id === state.selectedCropId ? "selected" : "";
    const secondary = state.lang === "hi" ? c.name_en : (c.name_hi || "");
    return `
      <button type="button" class="crop-card ${selected}" data-crop-id="${c.id}" role="radio" aria-checked="${selected ? "true" : "false"}">
        <div class="crop-card-top">
          <div class="crop-badge-sm">${getCropSvg(c.icon)}</div>
          <div>
            <span class="crop-card-title">${cropDisplayName(c)}</span>
            <span class="crop-card-sub">${secondary} • ${seasonDisplayName(c)}</span>
          </div>
        </div>
        <div class="crop-card-meta">
          <div class="meta-row"><span>💧 1 Bigha:</span><strong>${IN_NUM.format(c.water_litres_per_bigha_min)}–${IN_NUM.format(c.water_litres_per_bigha_max)} L</strong></div>
          <div class="meta-row"><span>🌡️ Temp:</span><strong>${c.temp_min_c}°C – ${c.temp_max_c}°C</strong></div>
        </div>
      </button>
    `;
  }).join("");

  $$(".crop-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedCropId = card.dataset.cropId;
      renderCropGrid();
      renderSummary();
      renderReferenceTable();
    });
  });
}

function renderReferenceTable() {
  const tbody = $("#referenceTableBody");
  const bigha = Math.max(0.01, Number(state.fieldSizeBigha) || 1);
  tbody.innerHTML = state.crops.map((c) => {
    const plan = computePlanForCrop(c, bigha, state.targetMode);
    const cls = c.id === state.selectedCropId ? "selected-row" : "";
    return `
      <tr class="${cls}" data-crop-id="${c.id}">
        <td><strong>${cropDisplayName(c)}</strong></td>
        <td>${seasonDisplayName(c)}</td>
        <td>${IN_NUM.format(c.water_mm_min)}–${IN_NUM.format(c.water_mm_max)}</td>
        <td>${IN_NUM.format(c.water_litres_per_bigha_min)}–${IN_NUM.format(c.water_litres_per_bigha_max)} L</td>
        <td>${c.temp_min_c}°C – ${c.temp_max_c}°C</td>
        <td><strong>${fmtL(plan.targetL)}</strong></td>
      </tr>
    `;
  }).join("");

  $$("#referenceTableBody tr").forEach((row) => {
    row.addEventListener("click", () => {
      state.selectedCropId = row.dataset.cropId;
      renderCropGrid();
      renderSummary();
      renderReferenceTable();
      $("#summaryCard").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}

function formatEta(minutes) {
  if (!minutes || minutes <= 0) return state.lang === "hi" ? "पूर्ण" : "Done";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hrs = minutes / 60;
  if (hrs < 24) return `${hrs.toFixed(1)} hrs`;
  const days = hrs / 24;
  return `${days.toFixed(1)} ${state.lang === "hi" ? "दिन" : "days"}`;
}

function renderActiveJob() {
  const card = $("#liveProgressCard");
  const job = state.activeJob;
  if (!job) {
    card.classList.add("hidden");
    return;
  }
  card.classList.remove("hidden");

  const tel = job.telemetry || state.telemetry || {};
  const pct = Math.min(100, Math.max(0, Number(job.progress_pct) || 0));
  const titleCrop = state.lang === "hi" ? (job.crop_name_hi || job.crop_name_en) : job.crop_name_en;

  $("#progressCropIcon").innerHTML = getCropSvg(job.crop_icon);
  $("#progressHeadline").textContent = `${titleCrop} — ${job.field_size_bigha} ${I18N[state.lang].bighaUnit}`;
  $("#progressSubline").textContent = `Job: ${job.job_id} • Farmer: ${job.farmer_name || "Farmer"} • ${IN_NUM.format(job.field_area_sqm || Math.round(job.field_size_bigha * BIGHA_TO_SQM))} m²`;

  const badge = $("#jobStatusBadge");
  badge.className = "job-status-badge";
  if (job.status === "completed") {
    badge.classList.add("completed");
    badge.textContent = state.lang === "hi" ? "कार्य पूर्ण" : "Completed";
  } else if (job.status === "paused") {
    badge.classList.add("paused");
    badge.textContent = state.lang === "hi" ? "रुका हुआ" : "Paused";
  } else {
    badge.textContent = state.lang === "hi" ? "सिंचाई जारी है" : "In Progress";
  }

  const modeBadge = $("#deviceModeBadge");
  modeBadge.textContent = tel.mode === "arduino_live"
    ? "Arduino Live Connected"
    : tel.mode === "demo_simulation"
      ? "Demo Simulation Mode"
      : "Queued for Arduino";

  // Workflow steps
  let activeStep = 3;
  if (job.status === "completed") activeStep = 4;
  else if (job.status === "queued") activeStep = 2;
  $$("#workflowSteps .wf-step").forEach((el) => {
    const s = Number(el.dataset.step);
    el.classList.remove("done", "active");
    if (s < activeStep || (activeStep === 4 && s === 4)) el.classList.add("done");
    else if (s === activeStep) el.classList.add("active");
  });
  $$("#workflowSteps .wf-line").forEach((el) => {
    const l = Number(el.dataset.line);
    el.classList.toggle("done", l < activeStep);
  });

  // Radial & linear progress
  const circumference = 314.16;
  const circle = $("#radialFillCircle");
  circle.style.strokeDashoffset = String(circumference * (1 - pct / 100));
  circle.classList.toggle("done", pct >= 100);
  $("#progressPctText").textContent = `${Math.round(pct)}%`;

  $("#linearBarFill").style.width = `${pct}%`;
  $("#linearBarLabel").textContent = `${fmtL(job.delivered_litres)} / ${fmtL(job.target_litres)}`;
  $("#metricDelivered").textContent = fmtL(job.delivered_litres);
  $("#metricRemaining").textContent = fmtL(job.remaining_litres);
  $("#metricEta").textContent = job.status === "completed" ? (state.lang === "hi" ? "पूर्ण" : "Done") : formatEta(job.estimated_minutes_remaining);

  // Sensors
  const pumpOn = Boolean(tel.pump_on) && job.status === "in_progress";
  $("#sensorPumpVal").textContent = pumpOn ? "ON" : "OFF";
  $("#sensorPumpChip").classList.toggle("pump-active", pumpOn);

  const curTemp = tel.temperature_c != null ? Number(tel.temperature_c) : null;
  $("#sensorTempVal").textContent = curTemp != null ? `${curTemp.toFixed(1)} °C` : "— °C";
  $("#sensorTempRange").textContent = `Ideal: ${job.temp_min_c}°C – ${job.temp_max_c}°C`;
  const tempOut = curTemp != null && (curTemp < Number(job.temp_min_c) || curTemp > Number(job.temp_max_c));
  $("#sensorTempChip").classList.toggle("temp-alert", tempOut);

  $("#sensorMoistureVal").textContent = tel.soil_moisture_pct != null ? `${Number(tel.soil_moisture_pct).toFixed(0)} %` : "— %";
  $("#sensorMoistureRange").textContent = `Target: ${job.soil_moisture_min_pct || 45}–${job.soil_moisture_max_pct || 65}%`;

  $("#sensorFlowVal").textContent = `${Number(tel.flow_rate_lpm || 0).toFixed(0)} L/min`;
  $("#sensorLastSync").textContent = tel.last_seen
    ? `Updated ${new Date(tel.last_seen).toLocaleTimeString()}`
    : "Waiting for signal";

  $("#btnPauseResume").textContent = job.status === "paused" ? "▶ Resume" : "⏸ Pause";
  $("#btnPauseResume").disabled = job.status === "completed";
  if (job.status === "completed" && state.autoSimTimer) stopAutoSim();
}

async function startIrrigationJob() {
  const crop = getSelectedCrop();
  if (!crop) return;
  const fieldSize = Number($("#bighaInput").value);
  if (!fieldSize || fieldSize <= 0) {
    showToast("Please enter a valid field size in Bigha.", "error");
    return;
  }
  const farmerName = $("#farmerNameInput").value.trim();

  if (state.serverOnline) {
    try {
      const data = await apiFetch("/api/job", {
        method: "POST",
        body: JSON.stringify({
          crop_id: crop.id,
          field_size_bigha: fieldSize,
          farmer_name: farmerName,
          target_mode: state.targetMode,
          auto_start: true,
        }),
      });
      state.activeJob = data.job;
      state.telemetry = data.telemetry;
      renderActiveJob();
      showToast(`Started irrigation plan for ${crop.name_en} (${fieldSize} Bigha)!`, "success");
      $("#liveProgressCard").scrollIntoView({ behavior: "smooth", block: "start" });
      refreshArduinoCommandPreview();
    } catch (err) {
      showToast(err.message, "error");
    }
  } else {
    // Local preview simulation
    const plan = computePlanForCrop(crop, fieldSize, state.targetMode);
    state.activeJob = {
      job_id: `PREVIEW-${Math.floor(Date.now() / 1000)}`,
      farmer_name: farmerName || "Farmer",
      crop_id: crop.id,
      crop_name_en: crop.name_en,
      crop_name_hi: crop.name_hi,
      crop_icon: crop.icon,
      field_size_bigha: fieldSize,
      field_area_sqm: Math.round(fieldSize * BIGHA_TO_SQM),
      target_litres: plan.targetL,
      delivered_litres: 0,
      remaining_litres: plan.targetL,
      progress_pct: 0,
      temp_min_c: crop.temp_min_c,
      temp_max_c: crop.temp_max_c,
      soil_moisture_min_pct: crop.soil_moisture_min_pct,
      soil_moisture_max_pct: crop.soil_moisture_max_pct,
      default_flow_rate_lpm: crop.arduino_rules?.default_flow_rate_lpm || 120,
      status: "in_progress",
      telemetry: { mode: "demo_simulation", pump_on: true, temperature_c: (crop.temp_min_c + crop.temp_max_c) / 2, soil_moisture_pct: crop.soil_moisture_min_pct || 45, flow_rate_lpm: 120, last_seen: new Date().toISOString() },
    };
    renderActiveJob();
    showToast("Started in Preview Mode (run python3 server.py for Arduino sync).", "success");
    $("#liveProgressCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function runSimStep(stepPct = 10) {
  if (!state.activeJob) return;
  if (state.serverOnline) {
    try {
      const data = await apiFetch("/api/arduino/simulate", {
        method: "POST",
        body: JSON.stringify({ step_pct: stepPct }),
      });
      state.activeJob = data.job;
      state.telemetry = data.telemetry;
      renderActiveJob();
    } catch (err) {
      showToast(err.message, "error");
    }
  } else {
    const j = state.activeJob;
    j.delivered_litres = Math.min(j.target_litres, Math.round(j.delivered_litres + j.target_litres * (stepPct / 100)));
    j.remaining_litres = Math.max(0, j.target_litres - j.delivered_litres);
    j.progress_pct = Math.min(100, (j.delivered_litres / j.target_litres) * 100);
    if (j.progress_pct >= 100) {
      j.status = "completed";
      j.telemetry.pump_on = false;
      j.telemetry.flow_rate_lpm = 0;
    }
    j.telemetry.last_seen = new Date().toISOString();
    renderActiveJob();
  }
}

function stopAutoSim() {
  if (state.autoSimTimer) {
    clearInterval(state.autoSimTimer);
    state.autoSimTimer = null;
  }
  $("#btnSimToggle").textContent = "▶ Auto Simulate";
}

function toggleAutoSim() {
  if (state.autoSimTimer) {
    stopAutoSim();
    return;
  }
  if (!state.activeJob) return;
  $("#btnSimToggle").textContent = "⏹ Stop Simulation";
  runSimStep(6);
  state.autoSimTimer = setInterval(() => runSimStep(6), 1400);
}

// ==================== DATABASE MANAGER ====================
function renderDatabaseSidebar() {
  $("#dbCropCount").textContent = String(state.crops.length);
  const list = $("#dbCropList");
  list.innerHTML = state.crops.map((c) => {
    const active = !state.isNewCropMode && c.id === state.editingCropId ? "active" : "";
    return `
      <button type="button" class="db-item ${active}" data-id="${c.id}">
        <strong>${c.name_en}</strong>
        <span>${c.id}.json</span>
      </button>
    `;
  }).join("");

  $$(".db-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const crop = state.crops.find((c) => c.id === btn.dataset.id);
      if (crop) loadCropIntoEditor(crop);
    });
  });
}

function loadCropIntoEditor(crop) {
  state.isNewCropMode = false;
  state.editingCropId = crop.id;
  $("#editorFilePath").textContent = crop._file || `database/crops/${crop.id}.json`;
  $("#editorHeading").textContent = `Edit ${crop.name_en}`;
  $("#edId").value = crop.id;
  $("#edId").readOnly = true;
  $("#edNameEn").value = crop.name_en || "";
  $("#edNameHi").value = crop.name_hi || "";
  $("#edSeason").value = crop.season || "";
  $("#edSeasonHi").value = crop.season_hi || "";
  $("#edStatus").value = crop.database_status || "screenshot_verified";
  $("#edMmMin").value = crop.water_mm_min ?? 0;
  $("#edMmMax").value = crop.water_mm_max ?? 0;
  $("#edLMin").value = crop.water_litres_per_bigha_min ?? 0;
  $("#edLMax").value = crop.water_litres_per_bigha_max ?? 0;
  $("#edTempMin").value = crop.temp_min_c ?? 15;
  $("#edTempMax").value = crop.temp_max_c ?? 30;
  $("#edTempOptimal").value = crop.temp_optimal_c || "";
  $("#edDuration").value = crop.duration_days ?? 90;
  $("#edMoistMin").value = crop.soil_moisture_min_pct ?? 45;
  $("#edMoistMax").value = crop.soil_moisture_max_pct ?? 65;
  $("#edFlowRate").value = crop.arduino_rules?.default_flow_rate_lpm ?? 100;
  $("#edZone").value = crop.arduino_rules?.pump_pin_profile || "ZONE_1";
  $("#edTipEn").value = crop.farmer_tip_en || "";
  $("#edTipHi").value = crop.farmer_tip_hi || "";
  $("#edFutureJson").value = JSON.stringify(crop.future_database_slot || {}, null, 2);
  $("#btnDeleteCrop").classList.remove("hidden");
  renderDatabaseSidebar();
}

function openNewCropEditor() {
  state.isNewCropMode = true;
  state.editingCropId = null;
  $("#editorFilePath").textContent = "database/crops/<new_crop_id>.json";
  $("#editorHeading").textContent = "Add New Crop to Database";
  $("#cropEditorForm").reset();
  $("#edId").readOnly = false;
  $("#edStatus").value = "custom_verified";
  $("#edDuration").value = 90;
  $("#edMoistMin").value = 45;
  $("#edMoistMax").value = 65;
  $("#edFlowRate").value = 110;
  $("#edZone").value = "ZONE_1";
  $("#edFutureJson").value = JSON.stringify({ soil_ph_range: null, npk_schedule: null, growth_stages: [], custom_notes: "" }, null, 2);
  $("#btnDeleteCrop").classList.add("hidden");
  renderDatabaseSidebar();
}

async function handleSaveCrop(e) {
  e.preventDefault();
  let futureSlot = {};
  try {
    futureSlot = JSON.parse($("#edFutureJson").value || "{}");
  } catch (err) {
    showToast("Invalid JSON in Reserved Future Database Slot.", "error");
    return;
  }

  const cropId = $("#edId").value.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
  const existing = state.crops.find((c) => c.id === cropId) || {};
  const payload = {
    ...existing,
    id: cropId,
    name_en: $("#edNameEn").value.trim(),
    name_hi: $("#edNameHi").value.trim(),
    icon: existing.icon || "default",
    season: $("#edSeason").value.trim(),
    season_hi: $("#edSeasonHi").value.trim(),
    database_status: $("#edStatus").value,
    water_mm_min: Number($("#edMmMin").value),
    water_mm_max: Number($("#edMmMax").value),
    water_litres_per_bigha_min: Number($("#edLMin").value),
    water_litres_per_bigha_max: Number($("#edLMax").value),
    temp_min_c: Number($("#edTempMin").value),
    temp_max_c: Number($("#edTempMax").value),
    temp_optimal_c: $("#edTempOptimal").value.trim(),
    duration_days: Number($("#edDuration").value),
    soil_moisture_min_pct: Number($("#edMoistMin").value),
    soil_moisture_max_pct: Number($("#edMoistMax").value),
    farmer_tip_en: $("#edTipEn").value.trim(),
    farmer_tip_hi: $("#edTipHi").value.trim(),
    arduino_rules: {
      ...(existing.arduino_rules || {}),
      pump_pin_profile: $("#edZone").value.trim() || "ZONE_1",
      default_flow_rate_lpm: Number($("#edFlowRate").value) || 100,
    },
    future_database_slot: futureSlot,
  };

  if (!state.serverOnline) {
    showToast("Run python3 server.py to save changes directly to disk.", "error");
    return;
  }

  try {
    const saved = state.isNewCropMode
      ? await apiFetch("/api/crops", { method: "POST", body: JSON.stringify(payload) })
      : await apiFetch(`/api/crops/${cropId}`, { method: "PUT", body: JSON.stringify(payload) });

    const listData = await apiFetch("/api/crops");
    state.crops = listData.crops || [];
    $("#heroCropCount").textContent = String(state.crops.length);
    loadCropIntoEditor(saved);
    renderCropGrid();
    renderSummary();
    renderReferenceTable();
    showToast(`Saved ${saved._file || cropId + ".json"}!`, "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function refreshArduinoCommandPreview() {
  const pre = $("#liveCommandPreview");
  if (!state.serverOnline) {
    pre.textContent = JSON.stringify({ info: "Start python3 server.py to inspect live Arduino commands." }, null, 2);
    return;
  }
  try {
    const data = await apiFetch("/api/arduino/command");
    pre.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    pre.textContent = `Error: ${err.message}`;
  }
}

// ==================== EVENT WIRING ====================
function bindEvents() {
  $$(".nav-btn").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
  $("#brandHome").addEventListener("click", () => switchTab("farmer"));
  $("#btnGoToDb").addEventListener("click", () => switchTab("database"));

  $("#langToggle").addEventListener("click", () => {
    state.lang = state.lang === "en" ? "hi" : "en";
    applyLanguage();
  });

  // Field size controls
  const bighaInput = $("#bighaInput");
  const syncBigha = (val) => {
    const num = Math.max(0.1, Math.min(10000, Number(val) || 1));
    state.fieldSizeBigha = num;
    bighaInput.value = num;
    $$("#bighaPresets .chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.val) === num));
    renderSummary();
    renderReferenceTable();
  };

  bighaInput.addEventListener("input", () => {
    const v = Number(bighaInput.value);
    if (v > 0) {
      state.fieldSizeBigha = v;
      $$("#bighaPresets .chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.val) === v));
      renderSummary();
      renderReferenceTable();
    }
  });
  $("#bighaMinus").addEventListener("click", () => syncBigha(Math.max(0.5, Number(state.fieldSizeBigha) - 0.5)));
  $("#bighaPlus").addEventListener("click", () => syncBigha(Number(state.fieldSizeBigha) + 0.5));
  $$("#bighaPresets .chip").forEach((chip) => chip.addEventListener("click", () => syncBigha(chip.dataset.val)));

  $$("#targetModeSeg .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.targetMode = btn.dataset.mode;
      $$("#targetModeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderSummary();
      renderReferenceTable();
    });
  });

  $("#cropSearchInput").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderCropGrid();
  });

  $$("#seasonFilterChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.seasonFilter = chip.dataset.season;
      $$("#seasonFilterChips .chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderCropGrid();
    });
  });

  $("#btnStartIrrigation").addEventListener("click", startIrrigationJob);
  $("#btnSimStep").addEventListener("click", () => runSimStep(10));
  $("#btnSimToggle").addEventListener("click", toggleAutoSim);

  $("#btnPauseResume").addEventListener("click", async () => {
    if (!state.activeJob) return;
    stopAutoSim();
    const action = state.activeJob.status === "paused" ? "resume" : "pause";
    if (state.serverOnline) {
      const data = await apiFetch("/api/job", { method: "PATCH", body: JSON.stringify({ action }) });
      state.activeJob = data.job;
      state.telemetry = data.telemetry;
    } else {
      state.activeJob.status = action === "pause" ? "paused" : "in_progress";
    }
    renderActiveJob();
    refreshArduinoCommandPreview();
  });

  $("#btnResetJob").addEventListener("click", async () => {
    stopAutoSim();
    if (state.serverOnline) {
      await apiFetch("/api/job", { method: "DELETE" });
    }
    state.activeJob = null;
    state.telemetry = null;
    renderActiveJob();
    showToast("Cleared active job. Ready for a new field plan.");
    refreshArduinoCommandPreview();
  });

  // Database manager
  $("#btnNewCrop").addEventListener("click", openNewCropEditor);
  $("#cropEditorForm").addEventListener("submit", handleSaveCrop);
  $("#btnAutoCalcLitres").addEventListener("click", () => {
    const mmMin = Number($("#edMmMin").value) || 0;
    const mmMax = Number($("#edMmMax").value) || 0;
    $("#edLMin").value = Math.round(mmMin * BIGHA_TO_SQM);
    $("#edLMax").value = Math.round(mmMax * BIGHA_TO_SQM);
    showToast("Calculated exact Litres / Bigha using × 1,337.8!");
  });

  $("#btnDownloadCropJson").addEventListener("click", () => {
    const crop = state.crops.find((c) => c.id === state.editingCropId);
    if (!crop) return;
    const copy = { ...crop };
    delete copy._file;
    const blob = new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${crop.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#btnDeleteCrop").addEventListener("click", async () => {
    if (!state.editingCropId || !state.serverOnline) return;
    if (!confirm(`Delete crop database file '${state.editingCropId}.json'?`)) return;
    try {
      await apiFetch(`/api/crops/${state.editingCropId}`, { method: "DELETE" });
      const data = await apiFetch("/api/crops");
      state.crops = data.crops || [];
      if (state.crops[0]) {
        state.selectedCropId = state.crops[0].id;
        loadCropIntoEditor(state.crops[0]);
      }
      renderCropGrid();
      renderSummary();
      renderReferenceTable();
      showToast("Crop file deleted.", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Arduino tab
  $("#btnRefreshCmd").addEventListener("click", refreshArduinoCommandPreview);
  $("#testTelemetryForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.serverOnline) {
      showToast("Start python3 server.py first to send Arduino telemetry.", "error");
      return;
    }
    try {
      const data = await apiFetch("/api/arduino/telemetry", {
        method: "POST",
        body: JSON.stringify({
          device_id: "arduino-test-ui",
          delivered_litres: Number($("#simDelivered").value),
          flow_rate_lpm: Number($("#simFlow").value),
          temperature_c: Number($("#simTemp").value),
          soil_moisture_pct: Number($("#simMoist").value),
          pump_on: true,
        }),
      });
      state.activeJob = data.job;
      state.telemetry = data.telemetry;
      renderActiveJob();
      refreshArduinoCommandPreview();
      showToast(`Telemetry saved! Pump command returned: ${data.pump_command}`, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  bootstrap();
});
