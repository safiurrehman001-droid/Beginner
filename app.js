import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";

const pdfInput = document.getElementById("pdfInput");
const scaleMode = document.getElementById("scaleMode");
const ratioWrap = document.getElementById("ratioWrap");
const ratioSelect = document.getElementById("ratioSelect");
const calibrationWrap = document.getElementById("calibrationWrap");
const startCalibration = document.getElementById("startCalibration");
const knownDistance = document.getElementById("knownDistance");
const scaleInfo = document.getElementById("scaleInfo");

const startPolygon = document.getElementById("startPolygon");
const finishPolygon = document.getElementById("finishPolygon");
const clearPolygon = document.getElementById("clearPolygon");
const fillColor = document.getElementById("fillColor");
const fillOpacity = document.getElementById("fillOpacity");
const areaInfo = document.getElementById("areaInfo");

const loadG = document.getElementById("loadG");
const loadQ = document.getElementById("loadQ");
const loadS = document.getElementById("loadS");
const calcLoads = document.getElementById("calcLoads");
const loadResults = document.getElementById("loadResults");

const pdfCanvas = document.getElementById("pdfCanvas");
const overlayCanvas = document.getElementById("overlayCanvas");
const pdfCtx = pdfCanvas.getContext("2d");
const overlayCtx = overlayCanvas.getContext("2d");

let meterPerPixel = null;
let polygon = [];
let drawingMode = false;
let draggingPointIndex = -1;
let calibrating = false;
let calibrationClicks = [];

scaleMode.addEventListener("change", () => {
  const mode = scaleMode.value;
  ratioWrap.classList.toggle("hidden", mode !== "ratio");
  calibrationWrap.classList.toggle("hidden", mode !== "calibration");
  if (mode === "ratio") {
    updateScaleFromRatio();
  } else {
    scaleInfo.textContent = "Calibration mode: click two points with known distance.";
  }
});

ratioSelect.addEventListener("change", updateScaleFromRatio);

startCalibration.addEventListener("click", () => {
  calibrating = true;
  calibrationClicks = [];
  scaleInfo.textContent = "Calibration started: click first and second points.";
});

pdfInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) {
    return;
  }

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 1.5 });

  pdfCanvas.width = viewport.width;
  pdfCanvas.height = viewport.height;
  overlayCanvas.width = viewport.width;
  overlayCanvas.height = viewport.height;

  await page.render({ canvasContext: pdfCtx, viewport }).promise;
  drawOverlay();

  if (scaleMode.value === "ratio") {
    updateScaleFromRatio();
  }
});

function updateScaleFromRatio() {
  const ratio = Number(ratioSelect.value);
  meterPerPixel = ratio / 1000;
  scaleInfo.textContent = `Approx. scale set: 1:${ratio} (assuming 1 px ≈ 1 mm on drawing plane). Better accuracy: use calibration.`;
  updateAreaText();
}

startPolygon.addEventListener("click", () => {
  polygon = [];
  drawingMode = true;
  drawOverlay();
});

finishPolygon.addEventListener("click", () => {
  drawingMode = false;
  updateAreaText();
  drawOverlay();
});

clearPolygon.addEventListener("click", () => {
  polygon = [];
  drawingMode = false;
  updateAreaText();
  drawOverlay();
});

overlayCanvas.addEventListener("mousedown", (e) => {
  const pt = getCanvasPoint(e);

  if (calibrating) {
    calibrationClicks.push(pt);
    if (calibrationClicks.length === 2) {
      const [a, b] = calibrationClicks;
      const pxDist = Math.hypot(b.x - a.x, b.y - a.y);
      const realDistM = Number(knownDistance.value);
      if (pxDist > 0 && realDistM > 0) {
        meterPerPixel = realDistM / pxDist;
        scaleInfo.textContent = `Calibrated: ${meterPerPixel.toExponential(4)} m/px (${pxDist.toFixed(2)} px = ${realDistM} m).`;
        updateAreaText();
      }
      calibrating = false;
      calibrationClicks = [];
    }
    drawOverlay();
    return;
  }

  const hit = findPointHit(pt, 8);
  if (hit >= 0) {
    draggingPointIndex = hit;
    return;
  }

  if (drawingMode) {
    polygon.push(pt);
    drawOverlay();
    updateAreaText();
  }
});

overlayCanvas.addEventListener("mousemove", (e) => {
  if (draggingPointIndex < 0) {
    return;
  }
  const pt = getCanvasPoint(e);
  polygon[draggingPointIndex] = pt;
  drawOverlay();
  updateAreaText();
});

window.addEventListener("mouseup", () => {
  draggingPointIndex = -1;
});

fillColor.addEventListener("input", drawOverlay);
fillOpacity.addEventListener("input", drawOverlay);

calcLoads.addEventListener("click", () => {
  const area = computeAreaM2();
  const g = Number(loadG.value) || 0;
  const q = Number(loadQ.value) || 0;
  const s = Number(loadS.value) || 0;

  const Gk = g * area;
  const Qk = q * area;
  const Sk = s * area;
  const ULS = 1.15 * Gk + 1.5 * Qk + 1.5 * Sk;

  loadResults.textContent = [
    `Area = ${area.toFixed(3)} m²`,
    `Dead load Gk = ${Gk.toFixed(2)} kN`,
    `Live load Qk = ${Qk.toFixed(2)} kN`,
    `Snow load Sk = ${Sk.toFixed(2)} kN`,
    `ULS preview (FI style) = 1.15*Gk + 1.5*Qk + 1.5*Sk = ${ULS.toFixed(2)} kN`
  ].join("\n");
});

function getCanvasPoint(e) {
  const rect = overlayCanvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  };
}

function findPointHit(pt, radius) {
  return polygon.findIndex((p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= radius);
}

function drawOverlay() {
  overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

  if (polygon.length > 0) {
    overlayCtx.beginPath();
    overlayCtx.moveTo(polygon[0].x, polygon[0].y);
    for (let i = 1; i < polygon.length; i += 1) {
      overlayCtx.lineTo(polygon[i].x, polygon[i].y);
    }
    if (!drawingMode && polygon.length >= 3) {
      overlayCtx.closePath();
      overlayCtx.fillStyle = hexToRgba(fillColor.value, Number(fillOpacity.value));
      overlayCtx.fill();
    }
    overlayCtx.lineWidth = 2;
    overlayCtx.strokeStyle = fillColor.value;
    overlayCtx.stroke();
  }

  polygon.forEach((p) => {
    overlayCtx.beginPath();
    overlayCtx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    overlayCtx.fillStyle = "#ffffff";
    overlayCtx.fill();
    overlayCtx.lineWidth = 2;
    overlayCtx.strokeStyle = "#1c2430";
    overlayCtx.stroke();
  });

  calibrationClicks.forEach((p) => {
    overlayCtx.beginPath();
    overlayCtx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    overlayCtx.fillStyle = "#ff5252";
    overlayCtx.fill();
  });
}

function computeAreaM2() {
  if (!meterPerPixel || polygon.length < 3) {
    return 0;
  }
  const areaPx2 = polygonAreaAbs(polygon);
  return areaPx2 * meterPerPixel * meterPerPixel;
}

function polygonAreaAbs(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const j = (i + 1) % points.length;
    sum += points[i].x * points[j].y - points[j].x * points[i].y;
  }
  return Math.abs(sum) * 0.5;
}

function updateAreaText() {
  const area = computeAreaM2();
  areaInfo.textContent = `Area: ${area.toFixed(3)} m²`;
}

function hexToRgba(hex, alpha) {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
