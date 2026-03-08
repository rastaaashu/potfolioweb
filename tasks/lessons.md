# RastamanOS Lessons Learned

## Rules
- Always test window manager with multiple windows open simultaneously
- CDN scripts must load before app scripts - use defer/async correctly
- IndexedDB operations are async - always use promises/callbacks
- Three.js scenes must be disposed properly to prevent memory leaks
- Touch events need passive: false for preventDefault to work
