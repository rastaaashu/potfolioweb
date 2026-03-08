// ============================================================
// RastaCity Camera Navigation
// Google Earth-style controls with smooth GSAP animations
// Requires: THREE (global), gsap (global)
// ============================================================

const CityNavigation = (function () {

  // ── Internal state ────────────────────────────────────────
  let _camera, _renderer, _scene, _domElement;
  let _isInitialized = false;

  // Spherical coordinates for orbit
  let _spherical = { radius: 300, phi: Math.PI / 4, theta: Math.PI / 4 };
  let _target = new THREE.Vector3(0, 0, 40);

  // Interaction state
  let _isDragging = false;
  let _isRightDragging = false;
  let _lastMouse = { x: 0, y: 0 };
  let _lastPinchDist = 0;
  let _lastTouchCenter = { x: 0, y: 0 };
  let _touchCount = 0;

  // Raycaster for double-click
  const _raycaster = new THREE.Raycaster();
  const _mouseNDC = new THREE.Vector2();

  // Limits
  const BOUNDS = {
    minRadius: 60,
    maxRadius: 600,
    minPhi: 0.1,            // don't go underground
    maxPhi: Math.PI / 2.1,  // don't flip past horizon
    panExtent: 250          // max pan distance from origin
  };

  const DEFAULT_VIEW = {
    radius: 300,
    phi: Math.PI / 4,
    theta: Math.PI / 4,
    target: { x: 0, y: 0, z: 40 }
  };

  // ── Helpers ───────────────────────────────────────────────

  function _updateCameraFromSpherical() {
    const r = _spherical.radius;
    const sinPhi = Math.sin(_spherical.phi);
    _camera.position.set(
      _target.x + r * sinPhi * Math.sin(_spherical.theta),
      _target.y + r * Math.cos(_spherical.phi),
      _target.z + r * sinPhi * Math.cos(_spherical.theta)
    );
    _camera.lookAt(_target);
  }

  function _clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function _clampTarget() {
    _target.x = _clamp(_target.x, -BOUNDS.panExtent, BOUNDS.panExtent);
    _target.z = _clamp(_target.z, -BOUNDS.panExtent, BOUNDS.panExtent);
    _target.y = _clamp(_target.y, 0, 80);
  }

  function _pinchDistance(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // ── Mouse handlers ───────────────────────────────────────

  function _onMouseDown(e) {
    if (e.button === 0) {
      _isDragging = true;
    } else if (e.button === 2) {
      _isRightDragging = true;
    }
    _lastMouse.x = e.clientX;
    _lastMouse.y = e.clientY;
  }

  function _onMouseMove(e) {
    const dx = e.clientX - _lastMouse.x;
    const dy = e.clientY - _lastMouse.y;
    _lastMouse.x = e.clientX;
    _lastMouse.y = e.clientY;

    if (_isDragging) {
      // Pan: move target in the camera's local xz plane
      const panSpeed = _spherical.radius * 0.002;
      const right = new THREE.Vector3();
      const forward = new THREE.Vector3();
      _camera.getWorldDirection(forward);
      right.crossVectors(forward, _camera.up).normalize();
      forward.y = 0;
      forward.normalize();

      _target.addScaledVector(right, -dx * panSpeed);
      _target.addScaledVector(forward, dy * panSpeed);
      _clampTarget();
      _updateCameraFromSpherical();
    }

    if (_isRightDragging) {
      // Orbit
      const orbitSpeed = 0.005;
      _spherical.theta -= dx * orbitSpeed;
      _spherical.phi = _clamp(
        _spherical.phi - dy * orbitSpeed,
        BOUNDS.minPhi,
        BOUNDS.maxPhi
      );
      _updateCameraFromSpherical();
    }
  }

  function _onMouseUp(e) {
    if (e.button === 0) _isDragging = false;
    if (e.button === 2) _isRightDragging = false;
  }

  function _onWheel(e) {
    e.preventDefault();
    const zoomSpeed = 1 + Math.abs(e.deltaY) * 0.001;
    if (e.deltaY > 0) {
      _spherical.radius *= zoomSpeed;
    } else {
      _spherical.radius /= zoomSpeed;
    }
    _spherical.radius = _clamp(_spherical.radius, BOUNDS.minRadius, BOUNDS.maxRadius);

    // Smooth interpolation via gsap
    const currentPos = _camera.position.clone();
    _updateCameraFromSpherical();
    const targetPos = _camera.position.clone();
    _camera.position.copy(currentPos);

    gsap.to(_camera.position, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration: 0.3,
      ease: 'power2.out',
      onUpdate: function () {
        _camera.lookAt(_target);
      }
    });
  }

  function _onDblClick(e) {
    const rect = _domElement.getBoundingClientRect();
    _mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    _raycaster.setFromCamera(_mouseNDC, _camera);
    const intersects = _raycaster.intersectObjects(_scene.children, true);

    for (let i = 0; i < intersects.length; i++) {
      let obj = intersects[i].object;
      // Walk up to find building group
      while (obj && !obj.userData.buildingId) {
        obj = obj.parent;
      }
      if (obj && obj.userData.buildingId) {
        const pos = new THREE.Vector3();
        obj.getWorldPosition(pos);
        const buildingHeight = obj.userData.height || 80;
        CityNavigation.flyTo(
          { x: pos.x + 60, y: buildingHeight * 0.7 + 30, z: pos.z + 60 },
          { x: pos.x, y: buildingHeight * 0.4, z: pos.z }
        );
        return;
      }
    }
  }

  function _onContextMenu(e) {
    e.preventDefault();
  }

  // ── Touch handlers ───────────────────────────────────────

  function _onTouchStart(e) {
    _touchCount = e.touches.length;
    if (_touchCount === 1) {
      _lastMouse.x = e.touches[0].clientX;
      _lastMouse.y = e.touches[0].clientY;
      _isDragging = true;
    } else if (_touchCount === 2) {
      _isDragging = false;
      _lastPinchDist = _pinchDistance(e.touches[0], e.touches[1]);
      _lastTouchCenter.x = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      _lastTouchCenter.y = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    }
  }

  function _onTouchMove(e) {
    e.preventDefault();

    if (_touchCount === 1 && e.touches.length === 1) {
      // Single touch pan
      const dx = e.touches[0].clientX - _lastMouse.x;
      const dy = e.touches[0].clientY - _lastMouse.y;
      _lastMouse.x = e.touches[0].clientX;
      _lastMouse.y = e.touches[0].clientY;

      const panSpeed = _spherical.radius * 0.003;
      const right = new THREE.Vector3();
      const forward = new THREE.Vector3();
      _camera.getWorldDirection(forward);
      right.crossVectors(forward, _camera.up).normalize();
      forward.y = 0;
      forward.normalize();

      _target.addScaledVector(right, -dx * panSpeed);
      _target.addScaledVector(forward, dy * panSpeed);
      _clampTarget();
      _updateCameraFromSpherical();
    } else if (_touchCount === 2 && e.touches.length === 2) {
      // Pinch zoom
      const dist = _pinchDistance(e.touches[0], e.touches[1]);
      const scale = _lastPinchDist / dist;
      _spherical.radius = _clamp(
        _spherical.radius * scale,
        BOUNDS.minRadius,
        BOUNDS.maxRadius
      );
      _lastPinchDist = dist;

      // Two-finger rotate
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      const rotDx = cx - _lastTouchCenter.x;
      const rotDy = cy - _lastTouchCenter.y;
      _lastTouchCenter.x = cx;
      _lastTouchCenter.y = cy;

      const orbitSpeed = 0.005;
      _spherical.theta -= rotDx * orbitSpeed;
      _spherical.phi = _clamp(
        _spherical.phi - rotDy * orbitSpeed,
        BOUNDS.minPhi,
        BOUNDS.maxPhi
      );

      _updateCameraFromSpherical();
    }
  }

  function _onTouchEnd() {
    _isDragging = false;
    _touchCount = 0;
  }

  // ── Public API ────────────────────────────────────────────

  return {

    init: function (camera, renderer, scene) {
      _camera = camera;
      _renderer = renderer;
      _scene = scene;
      _domElement = renderer.domElement;

      // Apply default view
      _spherical.radius = DEFAULT_VIEW.radius;
      _spherical.phi = DEFAULT_VIEW.phi;
      _spherical.theta = DEFAULT_VIEW.theta;
      _target.set(DEFAULT_VIEW.target.x, DEFAULT_VIEW.target.y, DEFAULT_VIEW.target.z);
      _updateCameraFromSpherical();

      // Mouse events
      _domElement.addEventListener('mousedown', _onMouseDown, false);
      window.addEventListener('mousemove', _onMouseMove, false);
      window.addEventListener('mouseup', _onMouseUp, false);
      _domElement.addEventListener('wheel', _onWheel, { passive: false });
      _domElement.addEventListener('dblclick', _onDblClick, false);
      _domElement.addEventListener('contextmenu', _onContextMenu, false);

      // Touch events
      _domElement.addEventListener('touchstart', _onTouchStart, { passive: false });
      _domElement.addEventListener('touchmove', _onTouchMove, { passive: false });
      _domElement.addEventListener('touchend', _onTouchEnd, false);

      _isInitialized = true;
    },

    /**
     * Fly camera smoothly to a position, looking at a target.
     * @param {{ x:number, y:number, z:number }} position
     * @param {{ x:number, y:number, z:number }} lookAt
     */
    flyTo: function (position, lookAt) {
      if (!_camera) return;

      // Animate camera position
      gsap.to(_camera.position, {
        x: position.x,
        y: position.y,
        z: position.z,
        duration: 1.5,
        ease: 'power2.inOut',
        onUpdate: function () {
          if (lookAt) {
            _camera.lookAt(lookAt.x, lookAt.y, lookAt.z);
          }
        },
        onComplete: function () {
          // Sync spherical from final camera state so manual controls resume cleanly
          if (lookAt) {
            _target.set(lookAt.x, lookAt.y, lookAt.z);
          }
          const offset = new THREE.Vector3().subVectors(_camera.position, _target);
          _spherical.radius = offset.length();
          _spherical.phi = Math.acos(_clamp(offset.y / _spherical.radius, -1, 1));
          _spherical.theta = Math.atan2(offset.x, offset.z);
        }
      });
    },

    /**
     * Reset camera to the default overview position.
     */
    resetView: function () {
      const targetPos = { x: DEFAULT_VIEW.target.x, y: DEFAULT_VIEW.target.y, z: DEFAULT_VIEW.target.z };

      // Reset spherical
      _spherical.radius = DEFAULT_VIEW.radius;
      _spherical.phi = DEFAULT_VIEW.phi;
      _spherical.theta = DEFAULT_VIEW.theta;

      const endPos = new THREE.Vector3();
      const r = _spherical.radius;
      const sinPhi = Math.sin(_spherical.phi);
      endPos.set(
        targetPos.x + r * sinPhi * Math.sin(_spherical.theta),
        targetPos.y + r * Math.cos(_spherical.phi),
        targetPos.z + r * sinPhi * Math.cos(_spherical.theta)
      );

      gsap.to(_camera.position, {
        x: endPos.x,
        y: endPos.y,
        z: endPos.z,
        duration: 1.5,
        ease: 'power2.inOut',
        onUpdate: function () {
          // Smoothly move target too
          _target.lerp(new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z), 0.08);
          _camera.lookAt(_target);
        },
        onComplete: function () {
          _target.set(targetPos.x, targetPos.y, targetPos.z);
          _updateCameraFromSpherical();
        }
      });
    },

    /**
     * Remove all event listeners.
     */
    dispose: function () {
      if (!_domElement) return;
      _domElement.removeEventListener('mousedown', _onMouseDown);
      window.removeEventListener('mousemove', _onMouseMove);
      window.removeEventListener('mouseup', _onMouseUp);
      _domElement.removeEventListener('wheel', _onWheel);
      _domElement.removeEventListener('dblclick', _onDblClick);
      _domElement.removeEventListener('contextmenu', _onContextMenu);
      _domElement.removeEventListener('touchstart', _onTouchStart);
      _domElement.removeEventListener('touchmove', _onTouchMove);
      _domElement.removeEventListener('touchend', _onTouchEnd);
      _isInitialized = false;
    }
  };

})();
