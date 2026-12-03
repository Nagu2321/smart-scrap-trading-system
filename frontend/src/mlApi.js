// AI client for Smart Scrap.
//  - Prices come from the Python backend (server.py -> /api/rates)
//  - Image category prediction runs in the browser with MobileNet (no TensorFlow install needed)
const ML_API_URL = "http://localhost:5001/api";
 
/* ---------------------------------------------------------------
 * 1. PRICES (from Python backend, with offline fallback)
 * ------------------------------------------------------------- */
const FALLBACK_RATES = { Plastic: 30, Metal: 50, Paper: 15, Glass: 10, Cardboard: 12, "E-Waste": 80, "Organic Waste": 5 };
let rates = { ...FALLBACK_RATES };
 
export const wasteTypes = Object.keys(FALLBACK_RATES);
 
export async function loadRates() {
  try {
    const response = await fetch(`${ML_API_URL}/rates`);
    const data = await response.json();
    if (data.rates) rates = data.rates;
  } catch {}
}
 
export function getReferencePrice(type) {
  return rates[type] ?? 0;
}
 
/* ---------------------------------------------------------------
 * 2. MODEL LOADING (MobileNet from CDN, runs in the browser)
 * ------------------------------------------------------------- */
let modelPromise;
const modelScripts = [
  "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js",
  "https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js"
];
 
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error("The AI model could not be downloaded. Check your internet connection and try again."));
    document.head.appendChild(script);
  });
}
 
function loadModel() {
  if (!modelPromise) {
    modelPromise = loadScript(modelScripts[0])
      .then(() => loadScript(modelScripts[1]))
      .then(() => window.mobilenet.load({ version: 2, alpha: 1.0 }))
      .catch((error) => { modelPromise = undefined; throw error; });
  }
  return modelPromise;
}
 
/* ---------------------------------------------------------------
 * 3. LABEL -> WASTE CATEGORY RULES (whole-word matching:
 *    "candle" must not match "can")
 * ------------------------------------------------------------- */
const wasteLabelRules = [
  { type: "E-Waste", words: ["computer", "laptop", "keyboard", "mouse", "monitor", "screen", "television", "remote control", "cellular telephone", "phone", "ipod", "printer", "router", "modem", "console", "joystick", "microphone", "headphone", "camera"] },
  { type: "Glass", words: ["wine bottle", "beer bottle", "goblet", "vase", "glass", "pitcher", "jar"] },
  { type: "Metal", words: ["can", "tin", "chain", "hook", "screw", "nail", "spoon", "fork", "wrench", "hammer", "radiator"] },
  { type: "Cardboard", words: ["carton", "box", "crate", "package", "envelope"] },
  { type: "Paper", words: ["paper", "notebook", "book", "menu", "newspaper", "comic book", "letter"] },
  { type: "Organic Waste", words: ["banana", "apple", "orange", "lemon", "pineapple", "broccoli", "cauliflower", "cucumber", "mushroom", "pizza", "sandwich", "food", "potato", "tomato", "strawberry"] },
  { type: "Plastic", words: ["plastic", "water bottle", "squeeze bottle", "pill bottle", "bottle", "bucket", "bag", "container", "toiletry"] }
];
 
const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const labelHasPhrase = (label, phrase) => ` ${normalize(label)} `.includes(` ${normalize(phrase)} `);
 
function classify(predictions) {
  const fallbackLabel = predictions[0]?.className || "No matching label";
  const scores = Object.fromEntries(wasteTypes.map((type) => [type, 0]));
  const matches = [];
 
  for (const prediction of predictions) {
    const probability = Number(prediction.probability) || 0;
    for (const rule of wasteLabelRules) {
      const hits = rule.words.filter((word) => labelHasPhrase(prediction.className, word));
      if (!hits.length) continue;
      const specificity = Math.max(...hits.map((word) => normalize(word).split(" ").length));
      const weighted = probability * (1 + specificity * 0.08);
      matches.push({ label: prediction.className, probability: weighted, specificity });
      scores[rule.type] += weighted;
    }
  }
 
  if (!matches.length) {
    Object.assign(scores, { Plastic: 0.34, Paper: 0.2, Cardboard: 0.16, Metal: 0.12, Glass: 0.1, "Organic Waste": 0.05, "E-Waste": 0.03 });
  }
 
  const total = Object.values(scores).reduce((sum, value) => sum + value, 0) || 1;
  const distribution = wasteTypes
    .map((type) => ({ type, percentage: Math.round((scores[type] / total) * 100) }))
    .sort((a, b) => b.percentage - a.percentage);
  distribution[0].percentage += 100 - distribution.reduce((sum, item) => sum + item.percentage, 0);
 
  const best = [...matches].sort((a, b) => b.probability - a.probability || b.specificity - a.specificity)[0];
  const predictedType = distribution[0].type;
 
  return {
    predictedType,
    confidence: distribution[0].percentage / 100,
    majorPercentage: distribution[0].percentage,
    distribution,
    pricePerKg: getReferencePrice(predictedType), // price from the Python backend
    matchedLabel: best?.label || fallbackLabel,
    message: matches.length
      ? "Estimated from the uploaded image. Verify the material before publishing."
      : "The image was analyzed with a balanced waste estimate. Verify the material before publishing."
  };
}
 
/* ---------------------------------------------------------------
 * 4. PUBLIC ENTRY POINT
 * ------------------------------------------------------------- */
export async function predictWasteFromImage(file) {
  const model = await loadModel();
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("The selected image could not be read."));
      element.src = url;
    });
    return classify(await model.classify(image, 5));
  } finally {
    URL.revokeObjectURL(url);
  }
}