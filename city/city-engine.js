// ============================================================
// RastaCity 3D Engine
// Three.js city renderer with neon aesthetics
// Requires: THREE (r128 global), gsap (global), CITY_BUILDINGS
// ============================================================

const CityEngine = (function () {

  // ── Internal state ────────────────────────────────────────
  let _scene, _camera, _renderer, _container;
  let _animFrameId = null;
  let _isNight = true;
  let _clock = new THREE.Clock();

  // Collections
  const _buildingMeshes = [];     // all building groups
  const _projectBuildings = [];   // only project buildings (have userData.buildingId)
  const _vehicles = [];
  const _allLights = [];

  // Raycaster
  const _raycaster = new THREE.Raycaster();
  const _mouseNDC = new THREE.Vector2();
  let _hoveredBuilding = null;
  let _tooltip = null;

  // Callbacks
  let _onBuildingClick = null;

  // Instanced filler geometry (for performance)
  let _fillerMesh = null;

  // ── Texture generators ────────────────────────────────────

  function _createWindowTexture(glowColor, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Dark base
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, 128, 256);

    // Window grid
    const cols = 6;
    const rows = 12;
    const ww = 10;
    const wh = 12;
    const gapX = (128 - cols * ww) / (cols + 1);
    const gapY = (256 - rows * wh) / (rows + 1);

    const hex = '#' + (glowColor & 0xffffff).toString(16).padStart(6, '0');

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Random chance window is lit
        if (Math.random() > 0.35) {
          const brightness = 0.4 + Math.random() * 0.6;
          ctx.globalAlpha = brightness;
          ctx.fillStyle = hex;
          const x = gapX + c * (ww + gapX);
          const y = gapY + r * (wh + gapY);
          ctx.fillRect(x, y, ww, wh);
        }
      }
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.ceil(width / 20), Math.ceil(height / 30));
    return tex;
  }

  function _createGridTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#080812';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 1;
    const step = 32;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Brighter lines every 4th
    ctx.strokeStyle = '#2a2a4a';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= size; i += step * 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(20, 20);
    return tex;
  }

  // ── Building creation ─────────────────────────────────────

  function _createBuilding(data) {
    const group = new THREE.Group();
    const w = data.width || 25;
    const h = data.height || 60;
    const d = data.depth || 25;
    const glow = data.glowColor || 0x00d4ff;
    const isProject = !!data.id;

    // Body geometry
    const geo = new THREE.BoxGeometry(w, h, d);
    const windowTex = _createWindowTexture(glow, w, h);

    const mat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      emissive: glow,
      emissiveIntensity: _isNight ? 0.15 : 0.04,
      emissiveMap: windowTex,
      metalness: 0.8,
      roughness: 0.2,
      transparent: false
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = h / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Neon edge strips
    const edgesGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({
      color: glow,
      transparent: true,
      opacity: _isNight ? 0.6 : 0.15,
      linewidth: 1
    });
    const edges = new THREE.LineSegments(edgesGeo, edgeMat);
    edges.position.y = h / 2;
    group.add(edges);

    // Rooftop point light (only for project buildings to save on light count)
    if (isProject) {
      const roofLight = new THREE.PointLight(glow, 0.6, h * 0.8, 2);
      roofLight.position.set(0, h + 4, 0);
      group.add(roofLight);
      _allLights.push(roofLight);
    }

    // Position in world
    group.position.set(data.position.x, data.position.y || 0, data.position.z);

    // Metadata
    group.userData = {
      buildingId: data.id,
      name: data.name,
      description: data.description,
      tags: data.tags,
      district: data.district,
      height: h,
      glowColor: glow,
      isProject: isProject,
      edgeMat: edgeMat,
      bodyMat: mat,
      baseScale: 1
    };

    return group;
  }

  // ── Filler buildings via InstancedMesh ────────────────────

  function _createFillerInstanced(fillerData) {
    if (fillerData.length === 0) return;

    // We group fillers by similar height ranges for better instancing
    // Use a single representative box and transform instances
    const baseGeo = new THREE.BoxGeometry(1, 1, 1);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      emissive: 0x222244,
      emissiveIntensity: _isNight ? 0.1 : 0.02,
      metalness: 0.8,
      roughness: 0.2
    });

    _fillerMesh = new THREE.InstancedMesh(baseGeo, baseMat, fillerData.length);
    _fillerMesh.castShadow = true;
    _fillerMesh.receiveShadow = true;

    const dummy = new THREE.Object3D();

    for (let i = 0; i < fillerData.length; i++) {
      const fd = fillerData[i];
      const w = fd.width || 20;
      const h = fd.height || 40;
      const d = fd.depth || 20;

      dummy.position.set(fd.position.x, h / 2, fd.position.z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      _fillerMesh.setMatrixAt(i, dummy.matrix);

      // Tint per instance
      const col = new THREE.Color(fd.glowColor || 0x222244);
      col.multiplyScalar(0.15);
      _fillerMesh.setColorAt(i, col);
    }

    _fillerMesh.instanceMatrix.needsUpdate = true;
    if (_fillerMesh.instanceColor) _fillerMesh.instanceColor.needsUpdate = true;

    _scene.add(_fillerMesh);

    // Still create individual edge groups for neon look on fillers
    fillerData.forEach(function (fd) {
      var bGroup = _createBuilding(fd);
      _scene.add(bGroup);
      _buildingMeshes.push(bGroup);
    });
  }

  // ── Ground plane ──────────────────────────────────────────

  function _createGround() {
    const gridTex = _createGridTexture();
    const groundGeo = new THREE.PlaneGeometry(800, 800);
    const groundMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      color: 0x080812,
      metalness: 0.3,
      roughness: 0.9
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    _scene.add(ground);
  }

  // ── Street lights ─────────────────────────────────────────

  function _createStreetLights() {
    // Along x-axis roads every 40 units
    for (let x = -160; x <= 160; x += 40) {
      // Road at z = -10
      _addStreetLight(x, -10);
      // Road at z = 60
      _addStreetLight(x, 60);
    }
    // Cross streets
    for (let z = -60; z <= 160; z += 40) {
      _addStreetLight(10, z);
    }
  }

  function _addStreetLight(x, z) {
    // Pole
    const poleGeo = new THREE.CylinderGeometry(0.3, 0.3, 12, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x333344, metalness: 0.9, roughness: 0.3 });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 6, z);
    _scene.add(pole);

    // Light
    const light = new THREE.PointLight(0xffcc66, _isNight ? 0.5 : 0.1, 30, 2);
    light.position.set(x, 13, z);
    _scene.add(light);
    _allLights.push(light);

    // Small glowing bulb
    const bulbGeo = new THREE.SphereGeometry(0.6, 6, 6);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffcc66 });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(x, 12.5, z);
    _scene.add(bulb);
  }

  // ── Flying vehicles ───────────────────────────────────────

  function _createVehicles() {
    var colors = [0x00d4ff, 0xff4444, 0x00ff88, 0xffaa00, 0xff44ff];
    var paths = [
      [{ x: -150, y: 60, z: -30 }, { x: 0, y: 80, z: 20 }, { x: 150, y: 55, z: -10 }, { x: 50, y: 70, z: -50 }, { x: -150, y: 60, z: -30 }],
      [{ x: 150, y: 90, z: 50 },  { x: 50, y: 75, z: 100 }, { x: -80, y: 85, z: 70 }, { x: -120, y: 70, z: 10 }, { x: 150, y: 90, z: 50 }],
      [{ x: -100, y: 50, z: 140 }, { x: 50, y: 65, z: 120 }, { x: 120, y: 50, z: 60 }, { x: -30, y: 55, z: 30 }, { x: -100, y: 50, z: 140 }],
      [{ x: 0, y: 100, z: -40 },   { x: 80, y: 110, z: 40 }, { x: -50, y: 95, z: 100 }, { x: -100, y: 105, z: 0 }, { x: 0, y: 100, z: -40 }],
      [{ x: 60, y: 45, z: 0 },    { x: -40, y: 55, z: -30 }, { x: -120, y: 48, z: 50 }, { x: 30, y: 52, z: 80 }, { x: 60, y: 45, z: 0 }]
    ];

    for (var i = 0; i < 5; i++) {
      var bodyGeo = new THREE.BoxGeometry(4, 1.5, 2);
      var bodyMat = new THREE.MeshStandardMaterial({
        color: 0x111122,
        emissive: colors[i],
        emissiveIntensity: 0.8,
        metalness: 0.9,
        roughness: 0.1
      });
      var vMesh = new THREE.Mesh(bodyGeo, bodyMat);

      // Tail light
      var tailGeo = new THREE.SphereGeometry(0.4, 4, 4);
      var tailMat = new THREE.MeshBasicMaterial({ color: colors[i] });
      var tail = new THREE.Mesh(tailGeo, tailMat);
      tail.position.set(-2.5, 0, 0);
      vMesh.add(tail);

      _scene.add(vMesh);
      _vehicles.push({ mesh: vMesh, path: paths[i] });

      // Animate along path using GSAP
      _animateVehicle(vMesh, paths[i], 12 + i * 4);
    }
  }

  function _animateVehicle(mesh, pathPoints, duration) {
    // Build a simple keyframe animation cycling through waypoints
    var tl = gsap.timeline({ repeat: -1 });
    for (var i = 1; i < pathPoints.length; i++) {
      var segDuration = duration / (pathPoints.length - 1);
      (function (idx, dur) {
        tl.to(mesh.position, {
          x: pathPoints[idx].x,
          y: pathPoints[idx].y,
          z: pathPoints[idx].z,
          duration: dur,
          ease: 'none',
          onUpdate: function () {
            // Face direction of travel
            if (idx < pathPoints.length - 1) {
              mesh.lookAt(pathPoints[idx].x, pathPoints[idx].y, pathPoints[idx].z);
            }
          }
        });
      })(i, segDuration);
    }

    // Set initial position
    mesh.position.set(pathPoints[0].x, pathPoints[0].y, pathPoints[0].z);
  }

  // ── Tooltip ───────────────────────────────────────────────

  function _createTooltip() {
    _tooltip = document.createElement('div');
    _tooltip.style.cssText = 'position:absolute;pointer-events:none;background:rgba(10,10,26,0.92);' +
      'border:1px solid rgba(0,212,255,0.5);border-radius:6px;padding:8px 14px;color:#e0e0ff;' +
      'font-family:monospace;font-size:12px;max-width:250px;display:none;z-index:9999;' +
      'backdrop-filter:blur(4px);box-shadow:0 0 20px rgba(0,212,255,0.15);';
    _container.appendChild(_tooltip);
  }

  function _showTooltip(building, x, y) {
    if (!_tooltip) return;
    var name = building.userData.name || 'City Structure';
    var district = building.userData.district || '';
    var tags = building.userData.tags ? building.userData.tags.join(', ') : '';
    _tooltip.innerHTML = '<div style="color:#00d4ff;font-weight:bold;margin-bottom:4px;">' + name + '</div>' +
      (district ? '<div style="color:#888;font-size:10px;margin-bottom:2px;">' + district + '</div>' : '') +
      (tags ? '<div style="color:#aaa;font-size:10px;">' + tags + '</div>' : '');
    _tooltip.style.display = 'block';
    _tooltip.style.left = (x + 15) + 'px';
    _tooltip.style.top = (y - 10) + 'px';
  }

  function _hideTooltip() {
    if (_tooltip) _tooltip.style.display = 'none';
  }

  // ── Hover / Click detection ───────────────────────────────

  function _onPointerMove(e) {
    var rect = _renderer.domElement.getBoundingClientRect();
    _mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    _raycaster.setFromCamera(_mouseNDC, _camera);
    var intersects = _raycaster.intersectObjects(_scene.children, true);

    var found = null;
    for (var i = 0; i < intersects.length; i++) {
      var obj = intersects[i].object;
      while (obj && !obj.userData.buildingId) {
        obj = obj.parent;
      }
      if (obj && obj.userData.isProject) {
        found = obj;
        break;
      }
    }

    if (found !== _hoveredBuilding) {
      // Un-hover previous
      if (_hoveredBuilding) {
        gsap.to(_hoveredBuilding.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'power2.out' });
        _hideTooltip();
      }
      _hoveredBuilding = found;
      // Hover new
      if (_hoveredBuilding) {
        gsap.to(_hoveredBuilding.scale, { x: 1.05, y: 1.05, z: 1.05, duration: 0.3, ease: 'power2.out' });
        _showTooltip(_hoveredBuilding, e.clientX - _container.getBoundingClientRect().left, e.clientY - _container.getBoundingClientRect().top);
        _renderer.domElement.style.cursor = 'pointer';
      } else {
        _renderer.domElement.style.cursor = 'grab';
      }
    } else if (_hoveredBuilding) {
      // Update tooltip position
      _showTooltip(_hoveredBuilding, e.clientX - _container.getBoundingClientRect().left, e.clientY - _container.getBoundingClientRect().top);
    }
  }

  function _onClick(e) {
    if (!_onBuildingClick) return;

    var rect = _renderer.domElement.getBoundingClientRect();
    _mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    _raycaster.setFromCamera(_mouseNDC, _camera);
    var intersects = _raycaster.intersectObjects(_scene.children, true);

    for (var i = 0; i < intersects.length; i++) {
      var obj = intersects[i].object;
      while (obj && !obj.userData.buildingId) {
        obj = obj.parent;
      }
      if (obj && obj.userData.isProject) {
        _onBuildingClick({
          id: obj.userData.buildingId,
          name: obj.userData.name,
          description: obj.userData.description,
          tags: obj.userData.tags,
          district: obj.userData.district,
          position: obj.position.clone()
        });
        return;
      }
    }
  }

  // ── Lighting setup ────────────────────────────────────────

  var _ambientLight, _dirLight;

  function _createLighting() {
    // Ambient
    _ambientLight = new THREE.AmbientLight(0x222244, _isNight ? 0.3 : 0.8);
    _scene.add(_ambientLight);

    // Directional (moonlight / sunlight)
    _dirLight = new THREE.DirectionalLight(
      _isNight ? 0x4444aa : 0xffeedd,
      _isNight ? 0.3 : 1.0
    );
    _dirLight.position.set(100, 200, 50);
    _dirLight.castShadow = true;
    _dirLight.shadow.mapSize.width = 1024;
    _dirLight.shadow.mapSize.height = 1024;
    _dirLight.shadow.camera.near = 10;
    _dirLight.shadow.camera.far = 500;
    _dirLight.shadow.camera.left = -200;
    _dirLight.shadow.camera.right = 200;
    _dirLight.shadow.camera.top = 200;
    _dirLight.shadow.camera.bottom = -200;
    _scene.add(_dirLight);

    // Hemisphere for subtle fill
    var hemi = new THREE.HemisphereLight(0x1a1a3a, 0x080812, 0.2);
    _scene.add(hemi);
  }

  // ── Animate loop ──────────────────────────────────────────

  function _animate() {
    _animFrameId = requestAnimationFrame(_animate);
    _renderer.render(_scene, _camera);
  }

  // ── Resize handler ────────────────────────────────────────

  function _onResize() {
    if (!_container || !_camera || !_renderer) return;
    var w = _container.clientWidth;
    var h = _container.clientHeight;
    _camera.aspect = w / h;
    _camera.updateProjectionMatrix();
    _renderer.setSize(w, h);
  }

  // ── Public API ────────────────────────────────────────────

  return {

    /**
     * Initialize the 3D city scene.
     * @param {HTMLElement} container - DOM element to render into
     */
    init: function (container) {
      _container = container;
      _container.style.position = 'relative';

      // Scene
      _scene = new THREE.Scene();
      _scene.background = new THREE.Color(0x0a0a1a);
      _scene.fog = new THREE.FogExp2(0x0a0a1a, 0.0015);

      // Camera
      var w = container.clientWidth || 800;
      var h = container.clientHeight || 600;
      _camera = new THREE.PerspectiveCamera(60, w / h, 1, 1500);
      _camera.position.set(150, 200, 200);
      _camera.lookAt(0, 0, 40);

      // Renderer
      _renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      _renderer.setSize(w, h);
      _renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      _renderer.shadowMap.enabled = true;
      _renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      _renderer.toneMapping = THREE.ACESFilmicToneMapping;
      _renderer.toneMappingExposure = _isNight ? 0.8 : 1.2;
      container.appendChild(_renderer.domElement);

      // Ground
      _createGround();

      // Lighting
      _createLighting();

      // Buildings from CITY_BUILDINGS data
      var fillerList = [];
      if (typeof CITY_BUILDINGS !== 'undefined') {
        CITY_BUILDINGS.forEach(function (bData) {
          if (bData.id) {
            // Project building - full detail
            var bGroup = _createBuilding(bData);
            _scene.add(bGroup);
            _buildingMeshes.push(bGroup);
            _projectBuildings.push(bGroup);
          } else {
            fillerList.push(bData);
          }
        });
      }

      // Filler buildings
      fillerList.forEach(function (fd) {
        var bGroup = _createBuilding(fd);
        _scene.add(bGroup);
        _buildingMeshes.push(bGroup);
      });

      // Street lights
      _createStreetLights();

      // Flying vehicles
      _createVehicles();

      // Tooltip
      _createTooltip();

      // Events
      _renderer.domElement.addEventListener('pointermove', _onPointerMove, false);
      _renderer.domElement.addEventListener('click', _onClick, false);
      window.addEventListener('resize', _onResize, false);
      _renderer.domElement.style.cursor = 'grab';

      // Navigation
      if (typeof CityNavigation !== 'undefined') {
        CityNavigation.init(_camera, _renderer, _scene);
      }

      // Start render loop
      _animate();

      return { scene: _scene, camera: _camera, renderer: _renderer };
    },

    /**
     * Toggle day/night mode.
     * @param {boolean} [night] - force night if true, day if false; toggle if omitted
     */
    toggleDayNight: function (night) {
      _isNight = night !== undefined ? night : !_isNight;

      // Sky
      var skyColor = _isNight ? 0x0a0a1a : 0x4a6fa5;
      gsap.to(_scene.background, {
        r: ((skyColor >> 16) & 0xff) / 255,
        g: ((skyColor >> 8) & 0xff) / 255,
        b: (skyColor & 0xff) / 255,
        duration: 1.5
      });
      _scene.fog.color.set(skyColor);

      // Ambient
      gsap.to(_ambientLight, { intensity: _isNight ? 0.3 : 0.8, duration: 1.5 });
      _dirLight.color.set(_isNight ? 0x4444aa : 0xffeedd);
      gsap.to(_dirLight, { intensity: _isNight ? 0.3 : 1.0, duration: 1.5 });

      // Renderer exposure
      gsap.to(_renderer, { toneMappingExposure: _isNight ? 0.8 : 1.2, duration: 1.5 });

      // Building emissives
      _buildingMeshes.forEach(function (group) {
        var ud = group.userData;
        if (ud.bodyMat) {
          gsap.to(ud.bodyMat, { emissiveIntensity: _isNight ? 0.15 : 0.04, duration: 1.5 });
        }
        if (ud.edgeMat) {
          gsap.to(ud.edgeMat, { opacity: _isNight ? 0.6 : 0.15, duration: 1.5 });
        }
      });

      // Street / rooftop lights
      _allLights.forEach(function (l) {
        gsap.to(l, { intensity: _isNight ? l.intensity : l.intensity * 0.2, duration: 1.5 });
      });
    },

    /**
     * Set a callback for when a project building is clicked.
     * @param {function} cb - receives { id, name, description, tags, district, position }
     */
    onBuildingClick: function (cb) {
      _onBuildingClick = cb;
    },

    /**
     * Get the Three.js scene.
     */
    getScene: function () { return _scene; },

    /**
     * Get the camera.
     */
    getCamera: function () { return _camera; },

    /**
     * Get the renderer.
     */
    getRenderer: function () { return _renderer; },

    /**
     * Stop rendering and clean up.
     */
    dispose: function () {
      if (_animFrameId) {
        cancelAnimationFrame(_animFrameId);
        _animFrameId = null;
      }

      // Kill gsap tweens for vehicles
      _vehicles.forEach(function (v) {
        gsap.killTweensOf(v.mesh.position);
      });

      // Remove event listeners
      if (_renderer && _renderer.domElement) {
        _renderer.domElement.removeEventListener('pointermove', _onPointerMove);
        _renderer.domElement.removeEventListener('click', _onClick);
      }
      window.removeEventListener('resize', _onResize);

      // Navigation cleanup
      if (typeof CityNavigation !== 'undefined') {
        CityNavigation.dispose();
      }

      // Tooltip
      if (_tooltip && _tooltip.parentNode) {
        _tooltip.parentNode.removeChild(_tooltip);
      }

      // Dispose Three.js objects
      if (_scene) {
        _scene.traverse(function (obj) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach(function (m) {
                if (m.map) m.map.dispose();
                if (m.emissiveMap) m.emissiveMap.dispose();
                m.dispose();
              });
            } else {
              if (obj.material.map) obj.material.map.dispose();
              if (obj.material.emissiveMap) obj.material.emissiveMap.dispose();
              obj.material.dispose();
            }
          }
        });
      }

      if (_renderer) {
        _renderer.dispose();
        if (_renderer.domElement && _renderer.domElement.parentNode) {
          _renderer.domElement.parentNode.removeChild(_renderer.domElement);
        }
      }

      // Clear arrays
      _buildingMeshes.length = 0;
      _projectBuildings.length = 0;
      _vehicles.length = 0;
      _allLights.length = 0;
      _hoveredBuilding = null;
      _scene = null;
      _camera = null;
      _renderer = null;
    }
  };

})();
