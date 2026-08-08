const NASA_API_KEY = "DEMO_KEY";
const APOD_URL = "https://api.nasa.gov/planetary/apod";

const LAUNCHES_URL =
  "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";

const PLANETS_API_URL =
  "https://solar-system-opendata-proxy.vercel.app/api/planets";

const PLANET_ORDER = [
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
];

const PLANET_COLORS = {
  Mercury: "#eab308",
  Venus: "#f97316",
  Earth: "#3b82f6",
  Mars: "#ef4444",
  Jupiter: "#fb923c",
  Saturn: "#facc15",
  Uranus: "#06b6d4",
  Neptune: "#2563eb",
};

const AU_IN_KM = 149597870.7;

function fmtDate(iso) {
  const date = new Date(iso + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function fmtNumber(n, digits) {
  if (digits === undefined) digits = 0;
  if (n === null || n === undefined) return "N/A";
  return Number(n).toLocaleString("en-US", { maximumFractionDigits: digits });
}

// e.g. 149600000 -> "149.6M km"
function fmtDistanceKm(km) {
  if (!km) return "N/A";
  if (km >= 1000000) return (km / 1000000).toFixed(1) + "M km";
  return fmtNumber(km) + " km";
}

function fmtMass(mass) {
  if (!mass) return "N/A";
  return mass.massValue + " × 10" + toSuperscript(mass.massExponent) + " kg";
}

function toSuperscript(num) {
  const map = {
    "-": "⁻",
    0: "⁰",
    1: "¹",
    2: "²",
    3: "³",
    4: "⁴",
    5: "⁵",
    6: "⁶",
    7: "⁷",
    8: "⁸",
    9: "⁹",
  };
  let result = "";
  const chars = String(num).split("");
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];
    if (map[char] !== undefined) {
      result += map[char];
    } else {
      result += char;
    }
  }
  return result;
}

function fmtPeriodDays(days) {
  if (!days) return "N/A";
  if (days >= 365) return (days / 365.25).toFixed(1) + " years";
  return fmtNumber(days, 1) + " days";
}

function fmtRotation(hours) {
  if (!hours) return "N/A";
  let retro = "";
  if (hours < 0) retro = " (retrograde)";
  const abs = Math.abs(hours);
  if (abs >= 24) return (abs / 24).toFixed(1) + " days" + retro;
  return abs.toFixed(1) + " hours" + retro;
}

function kelvinToCelsius(k) {
  if (!k) return "N/A";
  return Math.round(k - 273.15) + "°C";
}

function timeUntil(isoDate) {
  const diffMs = new Date(isoDate) - new Date();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) return "Launched";
  return days;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = value;
  }
}

/* ---------- 3. Section navigation (sidebar) ---------- */

function initNavigation() {
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".app-section");
  const sidebar = document.getElementById("sidebar");
  const sidebarToggle = document.getElementById("sidebar-toggle");

  for (let i = 0; i < navLinks.length; i++) {
    const link = navLinks[i];

    link.addEventListener("click", function (e) {
      e.preventDefault();
      const target = link.dataset.section;

      sections.forEach(function (s) {
        if (s.dataset.section === target) {
          s.classList.remove("hidden");
        } else {
          s.classList.add("hidden");
        }
      });

      navLinks.forEach(function (l) {
        const isActive = l === link;
        l.classList.toggle("bg-blue-500/10", isActive);
        l.classList.toggle("text-blue-400", isActive);
        l.classList.toggle("text-slate-300", !isActive);
        l.classList.toggle("hover:bg-slate-800", !isActive);
      });

      sidebar.classList.remove("sidebar-open");
    });
  }

  if (sidebarToggle) {
    sidebarToggle.addEventListener("click", function () {
      sidebar.classList.toggle("sidebar-open");
    });
  }
}

/* ---------- 4. Today in Space (NASA APOD) ---------- */

function initAPOD() {
  const dateInput = document.getElementById("apod-date-input");
  const loadBtn = document.getElementById("load-date-btn");
  const todayBtn = document.getElementById("today-apod-btn");

  const today = new Date().toISOString().split("T")[0];
  dateInput.max = today;
  dateInput.value = today;

  loadAPOD(today);

  loadBtn.addEventListener("click", function () {
    loadAPOD(dateInput.value);
  });

  todayBtn.addEventListener("click", function () {
    dateInput.value = today;
    loadAPOD(today);
  });
}

async function loadAPOD(date) {
  const loading = document.getElementById("apod-loading");
  const img = document.getElementById("apod-image");
  const dateLabel = document.getElementById("apod-date");

  loading.classList.remove("hidden");
  img.classList.add("opacity-0");

  try {
    const res = await fetch(
      APOD_URL + "?api_key=" + NASA_API_KEY + "&date=" + date,
    );
    if (!res.ok) {
      throw new Error("APOD request failed (" + res.status + ")");
    }
    const data = await res.json();

    if (data.media_type === "image") {
      if (data.hdurl) {
        img.src = data.hdurl;
      } else {
        img.src = data.url;
      }
      img.alt = data.title;
      img.classList.remove("hidden");
    } else {
      img.classList.add("hidden");
    }

    setText("apod-title", data.title);
    setText("apod-explanation", data.explanation);

    if (data.copyright) {
      setText("apod-copyright", "© " + data.copyright.trim());
    } else {
      setText("apod-copyright", "Public Domain — NASA");
    }

    document.getElementById("apod-date-detail").innerHTML =
      '<i class="far fa-calendar mr-2"></i>' + data.date;
    setText("apod-date-info", data.date);

    if (data.media_type === "image") {
      setText("apod-media-type", "Image");
    } else {
      setText("apod-media-type", "Video");
    }

    dateLabel.textContent =
      "Astronomy Picture of the Day - " + fmtDate(data.date);
  } catch (err) {
    console.error(err);
    setText("apod-title", "Couldn't load today's picture");
    setText(
      "apod-explanation",
      "Something went wrong reaching NASA's APOD API. Please try again in a moment.",
    );
  } finally {
    loading.classList.add("hidden");
    img.classList.remove("opacity-0");
  }
}

/* ---------- 5. Launches (SpaceDevs Launch Library 2) ---------- */

async function initLaunches() {
  const featuredContainer = document.getElementById("featured-launch");
  const gridContainer = document.getElementById("launches-grid");

  try {
    const res = await fetch(LAUNCHES_URL);
    if (!res.ok) {
      throw new Error("Launch Library request failed (" + res.status + ")");
    }
    const data = await res.json();
    const launches = data.results;

    setText("launches-count", launches.length + " Launches");
    setText("launches-count-mobile", launches.length);

    if (launches.length === 0) return;

    featuredContainer.innerHTML = renderFeaturedLaunch(launches[0]);

    const restOfLaunches = launches.slice(1);
    const cardsHtml = [];
    for (let i = 0; i < restOfLaunches.length; i++) {
      cardsHtml.push(renderLaunchCard(restOfLaunches[i]));
    }
    gridContainer.innerHTML = cardsHtml.join("");
  } catch (err) {
    console.error(err);
    featuredContainer.innerHTML =
      '<p class="text-slate-400">Couldn\'t load launch data right now — please try again shortly.</p>';
    gridContainer.innerHTML = "";
  }
}

function statusBadgeClasses(abbrev) {
  if (abbrev === "Go") return "bg-green-500/90";
  if (abbrev === "TBD") return "bg-blue-500/90";
  if (abbrev === "TBC") return "bg-yellow-500/90";
  if (abbrev === "Hold") return "bg-red-500/90";
  return "bg-slate-500/90";
}

function getLaunchFields(launch) {
  let provider = "Unknown provider";
  if (launch.launch_service_provider && launch.launch_service_provider.name) {
    provider = launch.launch_service_provider.name;
  }

  let rocket = "Unknown vehicle";
  if (
    launch.rocket &&
    launch.rocket.configuration &&
    launch.rocket.configuration.name
  ) {
    rocket = launch.rocket.configuration.name;
  }

  let pad = "TBD";
  let country = "";
  if (launch.pad) {
    if (launch.pad.name) pad = launch.pad.name;
    if (launch.pad.location && launch.pad.location.country_code) {
      country = launch.pad.location.country_code;
    }
  }

  let status = "TBD";
  if (launch.status && launch.status.abbrev) {
    status = launch.status.abbrev;
  }

  let image = null;
  if (launch.image && launch.image.image_url) {
    image = launch.image.image_url;
  }

  let description = "No mission description available yet.";
  if (launch.mission && launch.mission.description) {
    description = launch.mission.description;
  }

  return {
    provider: provider,
    rocket: rocket,
    pad: pad,
    country: country,
    status: status,
    image: image,
    description: description,
  };
}

function renderFeaturedLaunch(launch) {
  const fields = getLaunchFields(launch);
  const launchDate = launch.net;
  const days = timeUntil(launchDate);

  let imageHtml =
    '<div class="flex items-center justify-center h-full min-h-[400px] bg-slate-800"><i class="fas fa-rocket text-9xl text-slate-700/50"></i></div>';
  if (fields.image) {
    imageHtml =
      '<img src="' +
      fields.image +
      '" alt="' +
      launch.name +
      '" class="w-full h-full object-cover" onerror="this.parentElement.innerHTML=\'<div class=&quot;flex items-center justify-center h-full min-h-[400px] bg-slate-800&quot;><i class=&quot;fas fa-rocket text-9xl text-slate-700/50&quot;></i></div>\'" />';
  }

  return `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i> Featured Launch
              </span>
              <span class="px-4 py-1.5 ${statusBadgeClasses(fields.status)} text-white rounded-full text-sm font-semibold">${fields.status}</span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2"><i class="fas fa-building"></i><span>${fields.provider}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-rocket"></i><span>${fields.rocket}</span></div>
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${days}</p>
                <p class="text-xs text-slate-400">Days Until Launch</p>
              </div>
            </div>
            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-calendar"></i>Launch Date</p>
                <p class="font-semibold">${fmtDate(launchDate.split("T")[0])}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-clock"></i>Launch Time</p>
                <p class="font-semibold">${new Date(launchDate).toUTCString().split(" ")[4]} UTC</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-map-marker-alt"></i>Location</p>
                <p class="font-semibold text-sm">${fields.pad}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-globe"></i>Country</p>
                <p class="font-semibold">${fields.country}</p>
              </div>
            </div>
            <p class="text-slate-300 leading-relaxed mb-6">${fields.description}</p>
          </div>
        </div>
        <div class="relative">
          <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
            ${imageHtml}
            <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
          </div>
        </div>
      </div>
    </div>`;
}

function renderLaunchCard(launch) {
  const fields = getLaunchFields(launch);
  const date = new Date(launch.net);

  let imageHtml =
    '<i class="fas fa-space-shuttle text-5xl text-slate-700"></i>';
  if (fields.image) {
    imageHtml =
      '<img src="' +
      fields.image +
      '" alt="' +
      launch.name +
      '" class="w-full h-full object-cover" onerror="this.outerHTML=\'<i class=&quot;fas fa-space-shuttle text-5xl text-slate-700&quot;></i>\'" />';
  }

  return `
    <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
      <div class="relative h-48 bg-slate-900/50 flex items-center justify-center">
        ${imageHtml}
        <div class="absolute top-3 right-3">
          <span class="px-3 py-1 ${statusBadgeClasses(fields.status)} text-white backdrop-blur-sm rounded-full text-xs font-semibold">${fields.status}</span>
        </div>
      </div>
      <div class="p-5">
        <div class="mb-3">
          <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${launch.name}</h4>
          <p class="text-sm text-slate-400 flex items-center gap-2"><i class="fas fa-building text-xs"></i>${fields.provider}</p>
        </div>
        <div class="space-y-2 mb-4">
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-calendar text-slate-500 w-4"></i><span class="text-slate-300">${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-clock text-slate-500 w-4"></i><span class="text-slate-300">${date.toUTCString().split(" ")[4]} UTC</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-rocket text-slate-500 w-4"></i><span class="text-slate-300">${fields.rocket}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-map-marker-alt text-slate-500 w-4"></i><span class="text-slate-300 line-clamp-1">${fields.pad}</span></div>
        </div>
        <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
          <a href="${launch.url ? launch.url : "#"}" target="_blank" rel="noopener" class="flex-1 text-center px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">Details</a>
          <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors"><i class="far fa-heart"></i></button>
        </div>
      </div>
    </div>`;
}

/* ---------- 6. Planets (Solar System OpenData) ---------- */

function initPlanets() {
  const planetCards = document.querySelectorAll(".planet-card");
  planetCards.forEach(function (card) {
    card.addEventListener("click", function () {
      // data-planet-id is lowercase ("mercury"); the API matches on englishName ("Mercury")
      const id = card.dataset.planetId;
      const englishName = id.charAt(0).toUpperCase() + id.slice(1);
      loadPlanetDetail(englishName);
    });
  });

  // Show Earth by default and build the comparison table
  loadPlanetDetail("Earth");
  loadComparisonTable();
}

// Same async/await/fetch pattern throughout — one request gets all 8 planets,
// then we just look up whichever one we need from the cached list.
let planetsCache = null;

async function fetchAllPlanets() {
  if (!planetsCache) {
    const response = await fetch(PLANETS_API_URL);
    const data = await response.json();
    planetsCache = data.bodies;
  }
  return planetsCache;
}

async function fetchPlanetByName(englishName) {
  const bodies = await fetchAllPlanets();
  for (let i = 0; i < bodies.length; i++) {
    if (bodies[i].englishName === englishName) {
      return bodies[i];
    }
  }
  return undefined;
}

async function loadPlanetDetail(englishName) {
  try {
    const p = await fetchPlanetByName(englishName);
    if (!p) return;

    setText("planet-detail-name", p.englishName);
    document.getElementById("planet-detail-image").src = p.image;
    document.getElementById("planet-detail-image").alt = p.englishName;
    setText("planet-detail-description", p.description);

    setText("planet-distance", fmtDistanceKm(p.semimajorAxis));
    setText("planet-radius", fmtNumber(p.meanRadius) + " km");
    setText("planet-mass", fmtMass(p.mass));

    if (p.density) {
      setText("planet-density", p.density + " g/cm³");
    } else {
      setText("planet-density", "N/A");
    }

    setText("planet-orbital-period", fmtPeriodDays(p.sideralOrbit));
    setText("planet-rotation", fmtRotation(p.sideralRotation));

    if (p.moons) {
      setText("planet-moons", p.moons.length);
    } else {
      setText("planet-moons", 0);
    }

    if (p.gravity) {
      setText("planet-gravity", p.gravity + " m/s²");
    } else {
      setText("planet-gravity", "N/A");
    }

    if (p.discoveredBy) {
      setText("planet-discoverer", p.discoveredBy);
    } else {
      setText("planet-discoverer", "Known since antiquity");
    }

    if (p.discoveryDate) {
      setText("planet-discovery-date", p.discoveryDate);
    } else {
      setText("planet-discovery-date", "Ancient");
    }

    if (p.bodyType) {
      setText("planet-body-type", p.bodyType);
    } else {
      setText("planet-body-type", "Planet");
    }

    if (p.vol) {
      setText(
        "planet-volume",
        p.vol.volValue + " × 10" + toSuperscript(p.vol.volExponent) + " km³",
      );
    } else {
      setText("planet-volume", "N/A");
    }

    setText("planet-perihelion", fmtDistanceKm(p.perihelion));
    setText("planet-aphelion", fmtDistanceKm(p.aphelion));

    if (p.eccentricity !== undefined && p.eccentricity !== null) {
      setText("planet-eccentricity", p.eccentricity);
    } else {
      setText("planet-eccentricity", "N/A");
    }

    if (p.inclination !== undefined) {
      setText("planet-inclination", p.inclination + "°");
    } else {
      setText("planet-inclination", "N/A");
    }

    if (p.axialTilt !== undefined) {
      setText("planet-axial-tilt", p.axialTilt + "°");
    } else {
      setText("planet-axial-tilt", "N/A");
    }

    setText("planet-temp", kelvinToCelsius(p.avgTemp));

    if (p.escape) {
      setText("planet-escape", (p.escape / 1000).toFixed(1) + " km/s");
    } else {
      setText("planet-escape", "N/A");
    }
  } catch (err) {
    console.error(err);
  }
}

async function loadComparisonTable() {
  const tbody = document.getElementById("planet-comparison-tbody");
  try {
    const bodies = await fetchAllPlanets();

    const ordered = [];
    for (let i = 0; i < PLANET_ORDER.length; i++) {
      const name = PLANET_ORDER[i];
      for (let j = 0; j < bodies.length; j++) {
        if (bodies[j].englishName === name) {
          ordered.push(bodies[j]);
          break;
        }
      }
    }

    const rowsHtml = [];
    for (let i = 0; i < ordered.length; i++) {
      const p = ordered[i];

      let distanceAu = "N/A";
      if (p.semimajorAxis) {
        distanceAu = (p.semimajorAxis / AU_IN_KM).toFixed(2);
      }

      let diameter = "N/A";
      if (p.meanRadius) {
        diameter = Math.round(p.meanRadius * 2).toLocaleString("en-US");
      }

      let color = "#64748b";
      if (PLANET_COLORS[p.englishName]) {
        color = PLANET_COLORS[p.englishName];
      }

      let moonCount = 0;
      if (p.moons) {
        moonCount = p.moons.length;
      }

      let type = "Planet";
      if (p.type) {
        type = p.type;
      }

      rowsHtml.push(`
          <tr class="hover:bg-slate-800/30 transition-colors">
            <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">
              <div class="flex items-center space-x-2 md:space-x-3">
                <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color: ${color}"></div>
                <span class="font-semibold text-sm md:text-base whitespace-nowrap">${p.englishName}</span>
              </div>
            </td>
            <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${distanceAu}</td>
            <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${diameter}</td>
            <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${fmtMass(p.mass)}</td>
            <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${fmtPeriodDays(p.sideralOrbit)}</td>
            <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${moonCount}</td>
            <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
              <span class="px-2 py-1 rounded text-xs bg-slate-500/50 text-slate-200">${type}</span>
            </td>
          </tr>`);
    }

    tbody.innerHTML = rowsHtml.join("");
  } catch (err) {
    console.error(err);
  }
}

/* ---------- 7. Init ---------- */

document.addEventListener("DOMContentLoaded", function () {
  initNavigation();
  initAPOD();
  initLaunches();
  initPlanets();
});
