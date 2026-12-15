import * as THREE from 'three';
import { getBuildingInfo } from '../content/konten.js';

export const BUILDING_META = {
  desa: {
    kickerId: 'ARSITEKTUR VERNAKULAR · SUKU SASAK',
    kickerSas: 'GUBUK ADAT · BUMI SASAK LOMBOK',
    titleText: 'Desa Sasak 3D',
    titleAccent: '3D',
    location: 'Desa Sade · Lombok Tengah, NTB',
    copyId: 'Jelajahi rekonstruksi prosedural tiga bangunan adat Suku Sasak: Bale Tani (hunian), Bale Bonder (balai adat), dan Bale Lumbung (lumbung padi panggung).',
    copySas: 'Tilik telu bale adat Sasak: Bale Tani (bale unggah), Bale Bonder (gedeng pengukuhan), kance Alang (lumbung pare).',
  },
  'Bale Tani': {
    kickerId: 'RUMAH TINGGAL ADAT · DESA SADE',
    kickerSas: 'BALE TANI · PETARAN, SESANGKOK & BALE DALEM',
    titleText: 'Bale Tani',
    titleAccent: 'Tani',
  },
  'Bale Bonder': {
    kickerId: 'BALAI ADAT & PUSAKA · GEDENG PENGUKUHAN',
    kickerSas: 'BALE BONDER · GEDENG PENGUKUHAN',
    titleText: 'Bale Bonder',
    titleAccent: 'Bonder',
  },
  'Bale Lumbung': {
    kickerId: 'LUMBUNG PADI PANGGUNG · ALANG',
    kickerSas: 'ALANG SASAK · JELEPENG & BERUGAQ',
    titleText: 'Bale Lumbung',
    titleAccent: 'Lumbung',
  },
};

/** Format jam desimal [0, 24) menjadi string 'HH:MM'. */
export function formatClock(hours) {
  const totalMin = Math.round((((hours % 24) + 24) % 24) * 60);
  const hh = String(Math.floor(totalMin / 60) % 24).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Format id bagian fallback menjadi label terbaca (mis. 'atap-atas' → 'Atap atas'). */
export function formatPartLabel(id) {
  const clean = String(id ?? '').replace(/-/g, ' ').trim();
  return clean ? clean[0].toUpperCase() + clean.slice(1) : '';
}

/**
 * Daftar bagian unik untuk satu bangunan: memakai tabel reference/konten.md bila tersedia, atau membaca mesh
 * pickable pada objek Three.js bila bangunan belum punya tabel bagian.
 */
export function collectBuildingParts(building, buildingInfo) {
  if (buildingInfo?.parts?.length > 0) return buildingInfo.parts;
  if (!building) return [];
  const map = new Map();
  building.traverse((o) => {
    if (o.isMesh && o.userData?.id && !map.has(o.userData.id)) {
      map.set(o.userData.id, {
        id: o.userData.id,
        namaIndonesia: o.userData.namaIndonesia && o.userData.namaIndonesia !== o.userData.id
          ? o.userData.namaIndonesia
          : formatPartLabel(o.userData.id),
        namaSasak: o.userData.namaSasak ?? null,
        fungsi: o.userData.fungsi ?? null,
      });
    }
  });
  return [...map.values()];
}

/** Teks kartu detail untuk satu komponen arsitektur terpilih. */
export function partDetailContent(part, buildingInfo, lang = 'id') {
  const sasak = part.namaSasak ?? null;
  const fallbackName = part.namaIndonesia ?? formatPartLabel(part.id);
  return {
    category: sasak
      ? (lang === 'sas' ? `ARAN SASAK · ${sasak}` : `ISTILAH SASAK · ${sasak}`)
      : 'KOMPONEN ARSITEKTUR',
    title: lang === 'sas' && sasak ? sasak : fallbackName,
    description: part.fungsi ?? 'Komponen konstruksi bangunan tradisional Sasak. Keterangan rinci akan dilengkapi dari sumber literatur.',
    source: buildingInfo?.sumber ? `Sumber: ${buildingInfo.sumber}` : 'Sumber: dokumentasi arsitektur Sasak (reference/README.md).',
  };
}

/** Teks sidebar untuk tampilan Desa (buildingName = null) atau satu bangunan. */
export function buildingSidebarContent(buildingName, buildingInfo, lang = 'id') {
  if (!buildingName) {
    const m = BUILDING_META.desa;
    return {
      kicker: lang === 'sas' ? m.kickerSas : m.kickerId,
      titlePrefix: 'Desa Sasak ',
      titleAccent: m.titleAccent,
      location: m.location,
      introCopy: lang === 'sas' ? m.copySas : m.copyId,
      partsHeading: lang === 'sas' ? 'Bale Adat Sasak' : 'Bangunan Adat',
      detailCategory: lang === 'sas' ? 'KAJIAN GUBUK & BALE' : 'KAJIAN STRUKTUR & RUANG',
      detailTitle: lang === 'sas' ? 'Piliq bale adat leq atas atawa klik model 3D.' : 'Pilih bangunan di atas atau klik bagian pada model 3D.',
      detailDesc: 'Setiap bangunan adat menampilkan penjelasan fungsi sosial, istilah Sasak, potongan atap untuk melihat interior, serta mode jalan orang pertama.',
      detailSource: 'Seluruh geometri dibangun prosedural dengan three.js dan tekstur CC0.',
    };
  }
  const m = BUILDING_META[buildingName] ?? {
    kickerId: 'BANGUNAN ADAT SASAK',
    kickerSas: 'BALE ADAT SASAK',
    titleAccent: buildingName,
  };
  const spaceIdx = buildingName.indexOf(' ');
  const titlePrefix = spaceIdx >= 0 ? buildingName.slice(0, spaceIdx + 1) : '';
  const titleAccent = spaceIdx >= 0 ? buildingName.slice(spaceIdx + 1) : buildingName;
  return {
    kicker: lang === 'sas' ? m.kickerSas : m.kickerId,
    titlePrefix,
    titleAccent,
    location: buildingInfo?.lokasi ? `${buildingInfo.lokasi} · NTB` : 'Lombok · Nusa Tenggara Barat',
    introCopy: buildingInfo?.deskripsi ?? '',
    partsHeading: lang === 'sas' ? 'Bagian Bale' : 'Komponen Arsitektur',
    detailCategory: lang === 'sas' ? 'FUNGSI BALE ADAT' : 'FUNGSI & RINGKASAN BANGUNAN',
    detailTitle: buildingName,
    detailDesc: buildingInfo?.fungsi ?? 'Pilih komponen di atas atau klik langsung pada model 3D untuk melihat fungsinya.',
    detailSource: buildingInfo?.sumber ? `Sumber: ${buildingInfo.sumber}` : 'Sumber: reference/konten.md',
  };
}

function setSplitTitle(el, prefix, accent) {
  const span = document.createElement('span');
  span.textContent = accent;
  el.replaceChildren(document.createTextNode(prefix), span);
}

function makePartButton(tagText, nameText) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'part-button';

  const meta = document.createElement('span');
  meta.className = 'part-meta';
  const tag = document.createElement('span');
  tag.className = 'part-tag';
  tag.textContent = tagText;
  const name = document.createElement('span');
  name.className = 'part-name';
  name.textContent = nameText;
  meta.append(tag, name);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'part-arrow');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M3 9L9 3M4 3h5v5');
  svg.append(path);

  btn.append(meta, svg);
  return btn;
}

/**
 * Menghubungkan DOM tata letak Museum Arsitektur Desa Sasak dengan scene & kontroler kamera Three.js.
 */
export function createWorkspaceUI({
  buildings,
  views,
  initialSolarHour,
  onSelectView,
  onSelectPart,
  onClearPick,
  onToggleCutaway,
  onToggleTour,
  onToggleWalk,
  onTogglePlayerLight = () => {},
  onResetCamera,
  onZoom,
  onSolarHour,
  onExposure,
  onToggleDebug,
  onFullscreenChange = () => {},
}) {
  const els = {
    introKicker: document.getElementById('intro-kicker'),
    introTitle: document.getElementById('intro-title'),
    locationLabel: document.getElementById('location-label'),
    introCopy: document.getElementById('intro-copy'),
    partsHeading: document.getElementById('parts-heading'),
    partsCount: document.getElementById('parts-count'),
    partsList: document.getElementById('parts-list'),
    detailIndex: document.getElementById('detail-index'),
    detailTitle: document.getElementById('detail-title'),
    detailDesc: document.getElementById('detail-description'),
    detailEvidence: document.getElementById('detail-evidence'),
    clearSelection: document.getElementById('clear-selection'),
    viewSwitch: document.getElementById('view-switch'),
    viewLabel: document.getElementById('view-label'),
    sceneStatus: document.getElementById('scene-status'),
    walkHud: document.getElementById('walk-hud'),
    walkCrosshair: document.getElementById('walk-crosshair'),
    cutawayBtn: document.getElementById('cutaway-button'),
    tourBtn: document.getElementById('tour-button'),
    walkBtn: document.getElementById('walk-button'),
    playerLightBtn: document.getElementById('player-light-button'),
    dayNightBtn: document.getElementById('day-night'),
    resetBtn: document.getElementById('reset-camera'),
    fullscreenBtn: document.getElementById('fullscreen-button'),
    exitFullscreenBtn: document.getElementById('exit-fullscreen'),
    zoomInBtn: document.getElementById('zoom-in'),
    zoomOutBtn: document.getElementById('zoom-out'),
    lightLabel: document.getElementById('light-label'),
    solarHour: document.getElementById('solar-hour'),
    solarTime: document.getElementById('solar-time'),
    solarCycle: document.getElementById('solar-cycle'),
    debugBtn: document.getElementById('debug-helpers'),
    exposure: document.getElementById('exposure'),
    exposureVal: document.getElementById('exposure-value'),
    langToggle: document.getElementById('lang-toggle'),
    langPillId: document.getElementById('lang-pill-id'),
    langPillSas: document.getElementById('lang-pill-sas'),
    langLabel: document.getElementById('lang-label'),
    helpDialog: document.getElementById('help-dialog'),
    refDialog: document.getElementById('references-dialog'),
  };

  let lang = 'id';
  let activeView = views[0];
  let pickedPart = null;
  let night = false;
  let solarAuto = false;
  let solarHour = initialSolarHour;

  const viewButtons = views.map((v, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = v.label;
    btn.title = `${v.label} (tombol ${i + 1})`;
    btn.addEventListener('click', () => onSelectView(v.id));
    els.viewSwitch.append(btn);
    return [v.id, btn];
  });

  function renderDetail() {
    const info = activeView.building ? getBuildingInfo(activeView.building) : null;
    if (pickedPart && activeView.building) {
      const c = partDetailContent(pickedPart, info, lang);
      els.detailIndex.textContent = c.category;
      els.detailTitle.textContent = c.title;
      els.detailDesc.textContent = c.description;
      els.detailEvidence.textContent = c.source;
      els.clearSelection.hidden = false;
      return;
    }
    const c = buildingSidebarContent(activeView.building, info, lang);
    els.detailIndex.textContent = c.detailCategory;
    els.detailTitle.textContent = c.detailTitle;
    els.detailDesc.textContent = c.detailDesc;
    els.detailEvidence.textContent = c.detailSource;
    els.clearSelection.hidden = true;
  }

  function renderSidebar() {
    const info = activeView.building ? getBuildingInfo(activeView.building) : null;
    const c = buildingSidebarContent(activeView.building, info, lang);
    els.introKicker.textContent = c.kicker;
    setSplitTitle(els.introTitle, c.titlePrefix, c.titleAccent);
    els.locationLabel.textContent = c.location;
    els.introCopy.textContent = c.introCopy;
    els.partsHeading.textContent = c.partsHeading;

    if (!activeView.building) {
      els.partsCount.textContent = `${buildings.length} Bangunan`;
      els.partsList.replaceChildren(...buildings.map((b) => {
        const btn = makePartButton(b.userData.namaSasak ?? 'SASAK', b.userData.namaIndonesia);
        btn.addEventListener('click', () => onSelectView(b.userData.id));
        return btn;
      }));
    } else {
      const building = buildings.find((b) => b.userData.namaIndonesia === activeView.building);
      const parts = collectBuildingParts(building, info);
      els.partsCount.textContent = `${parts.length} Elemen`;
      els.partsList.replaceChildren(...parts.map((part) => {
        const tag = (part.namaSasak ?? part.id).split(/[(/,]/)[0].trim();
        const label = lang === 'sas' && part.namaSasak
          ? part.namaSasak.split('(')[0].trim()
          : (part.namaIndonesia ?? formatPartLabel(part.id));
        const btn = makePartButton(tag, label);
        btn.dataset.partId = part.id;
        btn.classList.toggle('active', pickedPart?.id === part.id);
        btn.addEventListener('click', () => onSelectPart(part));
        return btn;
      }));
    }
    renderDetail();
  }

  function setSolarHour(hours, exposureFromEnv = null) {
    solarHour = hours;
    els.solarHour.value = hours.toFixed(2);
    els.solarTime.textContent = formatClock(hours);
    night = hours < 6.4 || hours > 17.7;
    document.body.classList.toggle('night', night);
    els.dayNightBtn.setAttribute('aria-pressed', String(night));
    els.lightLabel.textContent = night ? 'Senja' : 'Sore';
    if (exposureFromEnv != null) {
      els.exposure.value = exposureFromEnv.toFixed(2);
      els.exposureVal.textContent = exposureFromEnv.toFixed(2);
    }
  }

  function toggleLang() {
    lang = lang === 'id' ? 'sas' : 'id';
    els.langToggle.setAttribute('aria-pressed', String(lang === 'sas'));
    els.langPillId.classList.toggle('active', lang === 'id');
    els.langPillSas.classList.toggle('active', lang === 'sas');
    els.langLabel.textContent = lang === 'sas' ? 'Indonesia' : 'Basa Sasak';
    renderSidebar();
  }

  // Binding kontrol & dialog
  els.clearSelection.addEventListener('click', onClearPick);
  els.cutawayBtn.addEventListener('click', onToggleCutaway);
  els.tourBtn.addEventListener('click', onToggleTour);
  els.walkBtn.addEventListener('click', onToggleWalk);
  els.playerLightBtn?.addEventListener('click', onTogglePlayerLight);
  els.dayNightBtn.addEventListener('click', () => {
    solarAuto = false;
    els.solarCycle.setAttribute('aria-pressed', 'false');
    onSolarHour(night ? 16.32 : 18.15);
  });
  els.resetBtn.addEventListener('click', onResetCamera);
  els.zoomInBtn.addEventListener('click', () => onZoom(0.8));
  els.zoomOutBtn.addEventListener('click', () => onZoom(1.25));
  els.langToggle.addEventListener('click', toggleLang);

  els.solarHour.addEventListener('input', () => {
    solarAuto = false;
    els.solarCycle.setAttribute('aria-pressed', 'false');
    onSolarHour(Number(els.solarHour.value));
  });
  els.solarCycle.addEventListener('click', () => {
    solarAuto = !solarAuto;
    els.solarCycle.setAttribute('aria-pressed', String(solarAuto));
  });
  els.debugBtn.addEventListener('click', () => {
    const on = els.debugBtn.getAttribute('aria-pressed') !== 'true';
    els.debugBtn.setAttribute('aria-pressed', String(on));
    onToggleDebug(on);
  });
  els.exposure.addEventListener('input', () => {
    const v = Number(els.exposure.value);
    els.exposureVal.textContent = v.toFixed(2);
    onExposure(v);
  });

  function syncFullscreenState(on) {
    document.body.classList.toggle('stage-fullscreen', on);
    els.fullscreenBtn?.setAttribute('aria-pressed', String(on));
    onFullscreenChange(on);
  }

  async function toggleFullscreen(force) {
    const want = force ?? !document.body.classList.contains('stage-fullscreen');
    if (want) {
      syncFullscreenState(true);
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        try { await document.documentElement.requestFullscreen(); } catch {}
      }
    } else {
      syncFullscreenState(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        try { await document.exitFullscreen(); } catch {}
      }
    }
  }

  els.fullscreenBtn?.addEventListener('click', () => toggleFullscreen(true));
  els.exitFullscreenBtn?.addEventListener('click', () => toggleFullscreen(false));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('stage-fullscreen')) {
      syncFullscreenState(false);
    }
  });

  document.getElementById('help-button').addEventListener('click', () => els.helpDialog.showModal());
  document.getElementById('references-button').addEventListener('click', () => els.refDialog.showModal());
  for (const dlg of [els.helpDialog, els.refDialog]) {
    dlg.querySelector('.dialog-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }

  return {
    setView(view) {
      activeView = view;
      pickedPart = null;
      els.viewLabel.textContent = view.building ? view.label : 'Tampilan Desa';
      for (const [id, btn] of viewButtons) {
        const active = id === view.id;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      }
      renderSidebar();
    },
    setPickedPart(part) {
      pickedPart = part;
      els.partsList.querySelectorAll('.part-button').forEach((btn) => {
        btn.classList.toggle('active', Boolean(part) && btn.dataset.partId === part.id);
      });
      renderDetail();
    },
    setCutaway(on) {
      els.cutawayBtn.setAttribute('aria-pressed', String(on));
    },
    setTour(on) {
      els.tourBtn.setAttribute('aria-pressed', String(on));
    },
    setPlayerLight(on) {
      els.playerLightBtn?.setAttribute('aria-pressed', String(on));
    },
    setWalkPrompt(promptText, playerLightOn = false, targetReady = false) {
      const lightTag = playerLightOn ? 'NYALA' : 'MATI';
      const base = `MODE JALAN · WASD: jalan · Shift: lari · Klik: info bagian · L: lampu (${lightTag}) · C: potong atap · F/Esc: keluar`;
      els.walkHud.textContent = promptText ? `${base}\n▸ ${promptText}` : base;
      els.walkCrosshair?.classList.toggle('ready', targetReady);
    },
    setMode(mode) {
      const walking = mode === 'walk';
      document.body.classList.toggle('walking', walking);
      els.walkHud.hidden = !walking;
      if (els.walkCrosshair) els.walkCrosshair.hidden = !walking;
      els.walkBtn.setAttribute('aria-pressed', String(walking));
      els.sceneStatus.textContent = walking ? 'MODE JALAN AKTIF' : 'MODEL 3D AKTIF';
    },
    setSolarHour,
    toggleDayNight() {
      solarAuto = false;
      els.solarCycle.setAttribute('aria-pressed', 'false');
      onSolarHour(night ? 16.32 : 18.15);
    },
    toggleLang,
    toggleFullscreen,
    isFullscreen: () => document.body.classList.contains('stage-fullscreen'),
    isDialogOpen: () => els.helpDialog.open || els.refDialog.open,
    stepSolarAuto(dt) {
      if (!solarAuto) return null;
      const next = solarHour + dt * 0.6;
      return next > 19.5 ? 5.5 : next;
    },
  };
}

/** Hitung Box3 gabungan untuk semua mesh terlihat dengan `userData.id === partId` pada satu bangunan. */
export function boxForPart(building, partId, isVisibleFn) {
  if (!building) return null;
  const box = new THREE.Box3();
  let found = false;
  building.traverse((o) => {
    if (o.isMesh && o.userData?.id === partId && isVisibleFn(o)) {
      box.union(new THREE.Box3().setFromObject(o));
      found = true;
    }
  });
  return found ? box : null;
}
