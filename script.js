// ==============================================================
// 1. PENGATURAN UTAMA (Dijalankan saat halaman selesai dimuat)
// ==============================================================
document.addEventListener("DOMContentLoaded", function () {
  // 1. Jalankan grafik statis (Halaman Index)
  initStaticCharts();

  // 2. Jalankan Dashboard Pressure JIKA elemennya ada di halaman ini
  if (document.getElementById("pressureChart")) {
    initPressureDashboard();
    setInterval(initPressureDashboard, 60000); // Refresh tiap 60 detik
  }

  // 3. Jalankan Dashboard Plant Botanic JIKA elemennya ada di halaman ini
  if (document.getElementById("last-update")) {
    fetchBotanicData();
    setInterval(fetchBotanicData, 15000); // Refresh tiap 15 detik
  }

  // 4. Jalankan Dashboard Plant PS Temp JIKA elemennya ada di halaman ini
  if (document.getElementById("last-update-ps")) {
    fetchPlantPSTempData();
    setInterval(fetchPlantPSTempData, 15000); // Refresh tiap 15 detik
  }
});

let pressureChart; // Variabel global untuk chart pressure

// ==============================================================
// FUNGSI 1: GRAFIK STATIS (Untuk halaman index.html)
// ==============================================================
function initStaticCharts() {
  const barElem = document.getElementById("barChart");
  if (barElem) {
    new Chart(barElem.getContext("2d"), {
      type: "bar",
      data: {
        labels: ["Cooling", "Cooking", "Machining", "Flushing", "Quenching"],
        datasets: [
          {
            data: [60, 40, 120, 30, 45],
            backgroundColor: [
              "#bfdbfe",
              "#bfdbfe",
              "#1d4ed8",
              "#bfdbfe",
              "#bfdbfe",
            ],
            borderRadius: 6,
            barPercentage: 0.6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });
  }

  const donutElem = document.getElementById("donutChart");
  if (donutElem) {
    new Chart(donutElem.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: ["KWA", "Rainwater", "South", "North"],
        datasets: [
          {
            data: [40, 10, 20, 30],
            backgroundColor: ["#93c5fd", "#bfdbfe", "#5eead4", "#1d4ed8"],
            borderWidth: 2,
            borderColor: "#ffffff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "65%",
        plugins: { legend: { display: false } },
      },
    });
  }
}

// ==============================================================
// FUNGSI 2: DASHBOARD PRESSURE (Halaman pressure-monitoring.html)
// ==============================================================
async function initPressureDashboard() {
  const chartCanvas = document.getElementById("pressureChart");
  if (!chartCanvas) return;

  const GAS_URL =
    "https://script.google.com/macros/s/AKfycbx5UkUJxeG01yYA8x2okJFyRmtxIKfn1nIsl48nbB_opx9EsyyjxPxAaiVE21MVcFblqg/exec";

  try {
    const response = await fetch(GAS_URL, { cache: "no-store" });
    const json = await response.json();

    if (json.status === "success") {
      const current = json.current;

      const clusters = [
        { key: "wtp_ps", name: "WTP-PS" },
        { key: "wtp_btn", name: "WTP-BTN" },
        { key: "prive", name: "PRIVE" },
        { key: "hills", name: "HILLS" },
        { key: "charm", name: "CHARM" },
      ];

      let alertLocations = [];

      clusters.forEach((cluster) => {
        const conditionStatus = current[cluster.key]?.condition || "";
        if (conditionStatus.toUpperCase().includes("ALERT")) {
          alertLocations.push(cluster.name);
        }
      });

      let alarmEl = document.getElementById("connection-alarm");
      let alarmText = document.getElementById("alarm-text");

      if (alarmEl) {
        if (alertLocations.length > 0) {
          alarmEl.classList.remove("hidden");
          if (alarmText) {
            alarmText.innerText = `STATUS ALERT: ${alertLocations.join(", ")}!`;
          }
        } else {
          alarmEl.classList.add("hidden");
        }
      }

      const updateKPI = (idVal, idTime, idCond, dataObj) => {
        const elVal = document.getElementById(idVal);
        const elTime = document.getElementById(idTime);
        const elCond = document.getElementById(idCond);

        if (elVal && elTime && elCond) {
          elVal.innerText = (dataObj.val || "0") + " Bar";
          elTime.innerText = "Update: " + (dataObj.time || "-");

          const conditionText = dataObj.condition || "UNKNOWN";

          let badgeClass = "inactive";
          if (conditionText.toUpperCase().includes("RUNNING"))
            badgeClass = "active";
          if (conditionText.toUpperCase().includes("ALERT"))
            badgeClass = "danger";

          elCond.innerHTML = `<span class="status-badge ${badgeClass}">${conditionText}</span>`;
        }
      };

      updateKPI("val-wtp-ps", "time-wtp-ps", "cond-wtp-ps", current.wtp_ps);
      updateKPI("val-wtp-btn", "time-wtp-btn", "cond-wtp-btn", current.wtp_btn);
      updateKPI("val-prive", "time-prive", "cond-prive", current.prive);
      updateKPI("val-hills", "time-hills", "cond-hills", current.hills);
      updateKPI("val-charm", "time-charm", "cond-charm", current.charm);

      const tbody = document.getElementById("table-body-monitoring");
      const thCurrent = document.getElementById("th-current");
      const thPrev = document.getElementById("th-prev");

      if (tbody && json.data.length >= 2) {
        const currentHourData = json.data[0];
        const prevHourData = json.data[1];

        thCurrent.innerText = `TEKANAN SAAT INI (${currentHourData.jam})`;
        thPrev.innerText = `TEKANAN (${prevHourData.jam})`;

        tbody.innerHTML = "";

        clusters.forEach((cluster) => {
          const conditionStatus = current[cluster.key]?.condition || "UNKNOWN";

          let badgeClass = "inactive";
          if (conditionStatus.toUpperCase().includes("RUNNING"))
            badgeClass = "active";
          if (conditionStatus.toUpperCase().includes("ALERT"))
            badgeClass = "danger";

          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td>${cluster.name}</td>
            <td>${currentHourData[cluster.key] ? currentHourData[cluster.key] + " Bar" : "-"}</td>
            <td>${prevHourData[cluster.key] ? prevHourData[cluster.key] + " Bar" : "-"}</td>
            <td>${current[cluster.key]?.time || "-"}</td> 
            <td><span class="status-badge ${badgeClass}">${conditionStatus}</span></td>
          `;
          tbody.appendChild(tr);
        });
      }

      if (json.data && json.data.length > 0) {
        let chartRows = json.data.slice(0, 6).reverse();
        let labels = [],
          wtpPs = [],
          wtpBtn = [],
          prive = [],
          hills = [],
          charm = [];

        chartRows.forEach((row) => {
          labels.push(row.jam ? row.jam.substring(0, 5) : "");
          wtpPs.push(row.wtp_ps ? parseFloat(row.wtp_ps) : null);
          wtpBtn.push(row.wtp_btn ? parseFloat(row.wtp_btn) : null);
          prive.push(row.prive ? parseFloat(row.prive) : null);
          hills.push(row.hills ? parseFloat(row.hills) : null);
          charm.push(row.charm ? parseFloat(row.charm) : null);
        });

        const ctx = chartCanvas.getContext("2d");
        if (pressureChart) {
          pressureChart.destroy();
        }

        pressureChart = new Chart(ctx, {
          type: "line",
          data: {
            labels: labels,
            datasets: [
              {
                label: "WTP-PS",
                data: wtpPs,
                borderColor: "#1d4ed8",
                borderWidth: 2.5,
                tension: 0.3,
                fill: false,
              },
              {
                label: "WTP-BTN",
                data: wtpBtn,
                borderColor: "#93c5fd",
                borderWidth: 2.5,
                tension: 0.3,
                fill: false,
              },
              {
                label: "PRIVE",
                data: prive,
                borderColor: "#5eead4",
                borderWidth: 2.5,
                tension: 0.3,
                fill: false,
              },
              {
                label: "HILLS",
                data: hills,
                borderColor: "#34d399",
                borderWidth: 2.5,
                tension: 0.3,
                fill: false,
              },
              {
                label: "CHARM",
                data: charm,
                borderColor: "#f87171",
                borderWidth: 2.5,
                tension: 0.3,
                fill: false,
                spanGaps: true,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { mode: "index", intersect: false },
            },
            scales: {
              y: { min: 0, max: 2.5, grid: { color: "#f1f5f9" } },
              x: { grid: { display: false } },
            },
          },
        });
      }
    }
  } catch (error) {
    console.error("Gagal mengambil data via GAS:", error);
  }
}

// ==============================================================
// FUNGSI 3: DASHBOARD PLANT BOTANIC (Halaman plant-botanic.html)
// ==============================================================
async function fetchBotanicData() {
  const GAS_URL =
    "https://script.google.com/macros/s/AKfycby9qLsFKoWwWMBG43S5Lg0xnkA9SVP2wIGRI8HypsduI8cT-t_MRFJh4uN5a5Vtl8WcFA/exec";

  try {
    const response = await fetch(GAS_URL, { cache: "no-store" });
    const json = await response.json();

    if (json.status === "success") {
      document.getElementById("last-update").innerText =
        "Last Update: " + (json.timestamp || "-");
      checkDataFreshness(json.timestamp);

      const isTrue = (val) =>
        val == "1" || (val && val.toString().toLowerCase() === "true");

      // Card Distribusi 1
      let d1StatusText = "Off";
      let d1StatusClass = "inactive";
      if (isTrue(json.d1.trip)) {
        d1StatusText = "Trip";
        d1StatusClass = "danger";
      } else if (isTrue(json.d1.running)) {
        d1StatusText = "Running";
        d1StatusClass = "active";
      }
      document.getElementById("d1-status").innerText = d1StatusText;
      document.getElementById("d1-status").className =
        `status-badge ${d1StatusClass}`;

      let d1Mode = "None";
      if (isTrue(json.d1.auto)) d1Mode = "Auto";
      else if (isTrue(json.d1.manual)) d1Mode = "Manual";
      document.getElementById("d1-mode").innerText = d1Mode;
      document.getElementById("d1-load").innerText = json.d1.load + " %";
      document.getElementById("d1-amp").innerText = json.d1.ampere + " A";
      document.getElementById("d1-rpm").innerText = json.d1.rpm;
      document.getElementById("d1-rh").innerText = json.d1.runhour + " H";
      document.getElementById("d1-en").innerText = json.d1.energi + " kWh";

      // Card Distribusi 2
      let d2StatusText = "Off";
      let d2StatusClass = "inactive";
      if (isTrue(json.d2.trip)) {
        d2StatusText = "Trip";
        d2StatusClass = "danger";
      } else if (isTrue(json.d2.running)) {
        d2StatusText = "Running";
        d2StatusClass = "active";
      }
      document.getElementById("d2-status").innerText = d2StatusText;
      document.getElementById("d2-status").className =
        `status-badge ${d2StatusClass}`;

      let d2Mode = "None";
      if (isTrue(json.d2.auto)) d2Mode = "Auto";
      else if (isTrue(json.d2.manual)) d2Mode = "Manual";
      document.getElementById("d2-mode").innerText = d2Mode;
      document.getElementById("d2-load").innerText = json.d2.load + " %";
      document.getElementById("d2-amp").innerText = json.d2.ampere + " A";
      document.getElementById("d2-rpm").innerText = json.d2.rpm;
      document.getElementById("d2-rh").innerText = json.d2.runhour + " H";
      document.getElementById("d2-en").innerText = json.d2.energi + " kWh";

      // Card Filter A
      let faStatusText = isTrue(json.fa.running) ? "Running" : "Off";
      let faStatusClass = faStatusText === "Running" ? "active" : "inactive";
      document.getElementById("fa-status").innerText = faStatusText;
      document.getElementById("fa-status").className =
        `status-badge ${faStatusClass}`;

      let faMode = isTrue(json.fa.remote) ? "Remote" : "Local";
      document.getElementById("fa-mode").innerText = faMode;
      document.getElementById("fa-rh").innerText =
        (json.fa.runhour || "0") + "";
      document.getElementById("fa-val").innerText =
        (json.fa.value || "0") + " H";

      // Card Filter B
      let fbStatusText = isTrue(json.fb.running) ? "Running" : "Off";
      let fbStatusClass = fbStatusText === "Running" ? "active" : "inactive";
      const fbStatusEl = document.getElementById("fb-status");
      if (fbStatusEl) {
        fbStatusEl.innerText = fbStatusText;
        fbStatusEl.className = `status-badge ${fbStatusClass}`;
      }
      const fbModeEl = document.getElementById("fb-mode");
      if (fbModeEl)
        fbModeEl.innerText = isTrue(json.fb.remote) ? "Remote" : "Local";
      const fbRhEl = document.getElementById("fb-rh");
      if (fbRhEl) fbRhEl.innerText = (json.fb.runhour || "0") + "";
      const fbValEl = document.getElementById("fb-val");
      if (fbValEl) fbValEl.innerText = (json.fb.value || "0") + " H";

      // Card Pressure & Tangki
      const pressValEl = document.getElementById("press-val");
      if (pressValEl)
        pressValEl.innerText = (json.pressure.value || "0") + " Bar";
      const rwtLevelEl = document.getElementById("rwt-level");
      if (rwtLevelEl)
        rwtLevelEl.innerText = (json.level_rwt.value || "0") + " cm";
      const rwtVolEl = document.getElementById("rwt-vol");
      if (rwtVolEl) rwtVolEl.innerText = (json.level_rwt.volume || "0") + " m³";
      const cwtLevelEl = document.getElementById("cwt-level");
      if (cwtLevelEl)
        cwtLevelEl.innerText = (json.level_cwt.value || "0") + " cm";
      const cwtVolEl = document.getElementById("cwt-vol");
      if (cwtVolEl) cwtVolEl.innerText = (json.level_cwt.volume || "0") + " m³";

      // Water Quality
      const turbidInEl = document.getElementById("turb-in");
      if (turbidInEl)
        turbidInEl.innerText = (json.turb_in.value || "0") + " Ntu";
      const tdsInEl = document.getElementById("tds-in");
      if (tdsInEl) tdsInEl.innerText = (json.tds_in.value || "0") + " ppm";
      const turbDistEl = document.getElementById("turb-dist");
      if (turbDistEl)
        turbDistEl.innerText = (json.turb_dist.value || "0") + " Ntu";
      const tdsDistEl = document.getElementById("tds-dist");
      if (tdsDistEl)
        tdsDistEl.innerText = (json.tds_dist.value || "0") + " ppm";
    }
  } catch (error) {
    console.error("Gagal mengambil data via GAS:", error);
    document.getElementById("last-update").innerText =
      "Last Update: Gagal memuat data!";
  }
}

// ==============================================================
// FUNGSI 4: DASHBOARD PLANT PS TEMP (Halaman plant-ps-temp.html)
// ==============================================================
async function fetchPlantPSTempData() {
  // Ganti URL di bawah ini dengan URL Web App Google Apps Script Khusus Data Plant PS Anda
  const GAS_URL =
    "https://script.google.com/macros/s/AKfycbx0oyhKgfrXfUh-nIRQ5WR-IG5LpxJmYXbN2l2EFt0bxHWu2FYALakOTMggId0OnI_N9Q/exec";

  try {
    const response = await fetch(GAS_URL, { cache: "no-store" });
    const json = await response.json();

    if (json.status === "success") {
      // Update Waktu
      document.getElementById("last-update-ps").innerText =
        "Last Update: " + (json.timestamp || "-");
      checkDataFreshness(json.timestamp);

      // Helper function untuk membaca status boolean dari JSON
      const isTrue = (val) => val === "TRUE" || val === true || val === "1";

      // Helper function untuk update badge status (Running/Off)
      const updateStatusBadge = (id, isRunning) => {
        const el = document.getElementById(id);
        if (el) {
          if (isRunning) {
            el.innerText = "Running";
            el.className = "status-badge active";
          } else {
            el.innerText = "Off";
            el.className = "status-badge inactive";
          }
        }
      };

      // 1. Update PRESSURE
      if (json.pressure) {
        document.getElementById("press-val").innerText =
          (json.pressure.value || "-") + " Bar";
      }

      // 2. Update TANGKI RWT & CWT
      if (json.level_rwt) {
        document.getElementById("rwt-level").innerText =
          (json.level_rwt.value || "-") + " cm";
        document.getElementById("rwt-vol").innerText =
          (json.level_rwt.volume || "-") + " m³";
      }
      if (json.level_cwt) {
        document.getElementById("cwt-level").innerText =
          (json.level_cwt.value || "-") + " cm";
        document.getElementById("cwt-vol").innerText =
          (json.level_cwt.volume || "-") + " m³";
      }

      // 3. Update WATER QUALITY
      document.getElementById("turb-inlet").innerText =
        (json.turb_inlet?.value || "-") + " NTU";
      document.getElementById("tds-inlet").innerText =
        (json.tds_inlet?.value || "-") + " ppm";

      document.getElementById("turb-before").innerText =
        (json.turb_before?.value || "-") + " NTU";
      document.getElementById("tds-before").innerText =
        (json.tds_before?.value || "-") + " ppm";

      document.getElementById("turb-after").innerText =
        (json.turb_after?.value || "-") + " NTU";
      document.getElementById("tds-after").innerText =
        (json.tds_after?.value || "-") + " ppm";

      document.getElementById("turb-out").innerText =
        (json.turb_out?.value || "-") + " NTU";
      document.getElementById("tds-out").innerText =
        (json.tds_out?.value || "-") + " ppm";

      // 4. Update POMPA DISTRIBUSI 1, 2, 3
      if (json.d1) {
        updateStatusBadge("d1-status", isTrue(json.d1.running));
        document.getElementById("d1-rh").innerText =
          (json.d1.runhour || "-") + " H";
        document.getElementById("d1-amp").innerText =
          (json.d1.ampere || "0") + " A";
        document.getElementById("d1-tv").innerText = (json.d1.tv || "-") + " s";
      }
      if (json.d2) {
        updateStatusBadge("d2-status", isTrue(json.d2.running));
        document.getElementById("d2-rh").innerText =
          (json.d2.runhour || "-") + " H";
        document.getElementById("d2-amp").innerText =
          (json.d2.ampere || "0") + " A";
        document.getElementById("d2-tv").innerText = (json.d2.tv || "-") + " s";
      }
      if (json.d3) {
        updateStatusBadge("d3-status", isTrue(json.d3.running));
        document.getElementById("d3-rh").innerText =
          (json.d3.runhour || "-") + " H";
        document.getElementById("d3-amp").innerText =
          (json.d3.ampere || "0") + " A";
        document.getElementById("d3-tv").innerText = (json.d3.tv || "-") + " s";
      }

      // 5. Update MODE (Auto/Manual)
      if (json.mode) {
        let modeText = "Off";
        let modeClass = "inactive";
        if (isTrue(json.mode.auto)) {
          modeText = "Auto";
          modeClass = "active";
        } else if (isTrue(json.mode.manual)) {
          modeText = "Manual";
          modeClass = "active";
        }

        const modeEl = document.getElementById("mode");
        if (modeEl) {
          modeEl.innerText = modeText;
          modeEl.className = `status-badge ${modeClass}`;
        }
      }

      // 6. Update POMPA FILTER A & B
      if (json.fa) {
        updateStatusBadge("fa-status", isTrue(json.fa.running));
        document.getElementById("fa-rh").innerText =
          (json.fa.runhour || "-") + " H";
        document.getElementById("fa-amp").innerText =
          (json.fa.ampere || "0") + " A";
      }
      if (json.fb) {
        updateStatusBadge("fb-status", isTrue(json.fb.running));
        document.getElementById("fb-rh").innerText =
          (json.fb.runhour || "-") + " H";
        document.getElementById("fb-amp").innerText =
          (json.fb.ampere || "0") + " A";
      }

      // 7. Update POMPA SUMPIT 1 & 2
      if (json.sa) {
        updateStatusBadge("sa-status", isTrue(json.sa.running));
        document.getElementById("sa-rh").innerText =
          (json.sa.runhour || "-") + " H";
        // Catatan: Sesuai ID HTML Anda, ampere sumpit 1 menggunakan id "sba-amp"
        document.getElementById("sba-amp").innerText =
          (json.sa.ampere || "0") + " A";
      }
      if (json.sb) {
        updateStatusBadge("sb-status", isTrue(json.sb.running));
        document.getElementById("sb-rh").innerText =
          (json.sb.runhour || "-") + " H";
        document.getElementById("sb-amp").innerText =
          (json.sb.ampere || "0") + " A";
      }
    }
  } catch (error) {
    console.error("Gagal mengambil data Plant PS Temp:", error);
    document.getElementById("last-update-ps").innerText =
      "Last Update: Gagal memuat data!";
  }
}

// ==============================================================
// FUNGSI 5: LOGIKA ALARM TIMEOUT KONEKSI
// ==============================================================
function checkDataFreshness(timestampStr) {
  if (!timestampStr || timestampStr === "-") return;

  try {
    let lastUpdateDate;
    let parts = timestampStr.split(" ");

    if (parts.length >= 2 && parts[0].includes("/")) {
      let dateParts = parts[0].split("/");
      let timeParts = parts[1].split(":");

      if (parseInt(dateParts[0], 10) > 12) {
        lastUpdateDate = new Date(
          parseInt(dateParts[2], 10),
          parseInt(dateParts[1], 10) - 1,
          parseInt(dateParts[0], 10),
          parseInt(timeParts[0], 10),
          parseInt(timeParts[1], 10),
          parseInt(timeParts[2] || 0, 10),
        );
      } else {
        lastUpdateDate = new Date(timestampStr);
      }
    } else {
      lastUpdateDate = new Date(timestampStr);
    }

    if (isNaN(lastUpdateDate.getTime())) return;

    let now = new Date();
    let diffMs = now - lastUpdateDate;
    let diffMins = Math.floor(diffMs / (1000 * 60));

    let alarmEl = document.getElementById("connection-alarm");
    let alarmText = document.getElementById("alarm-text");

    if (alarmEl) {
      if (diffMins > 5) {
        alarmEl.classList.remove("hidden");
        if (alarmText) {
          alarmText.innerText = `Data tidak Update/Error! (${diffMins} mnt)`;
        }
      } else {
        alarmEl.classList.add("hidden");
      }
    }
  } catch (err) {
    console.error("Gagal memparsing waktu untuk alarm:", err);
  }
}
