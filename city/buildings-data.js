// ============================================================
// RastaCity Buildings Data
// Each project building maps to a PROJECTS_DATA entry
// Filler buildings provide city atmosphere
// ============================================================

const CITY_BUILDINGS = [

  // ── WEB_DEV District (x: -100 to 0) ──────────────────────

  {
    id: 'project-001',
    name: 'Bit1 x EndoTech Landing Page',
    district: 'WEB_DEV',
    position: { x: -80, y: 0, z: 0 },
    height: 120,
    width: 30,
    depth: 28,
    glowColor: 0x00d4ff,
    description: 'Stunning, high-conversion landing page for a fintech/crypto partnership. Built with modern animations and responsive design.',
    tags: ['HTML', 'CSS', 'JavaScript', 'GSAP', 'Netlify']
  },
  {
    id: 'project-002',
    name: 'Social Media Automation Bot',
    district: 'WEB_DEV',
    position: { x: -40, y: 0, z: 10 },
    height: 100,
    width: 26,
    depth: 24,
    glowColor: 0x00d4ff,
    description: 'Intelligent social media automation system using n8n workflows, Claude AI for content generation, and multi-platform scheduling.',
    tags: ['n8n', 'Node.js', 'Claude API', 'Automation']
  },
  {
    id: 'project-005',
    name: 'Food Delivery Dashboard',
    district: 'WEB_DEV',
    position: { x: -60, y: 0, z: 50 },
    height: 110,
    width: 28,
    depth: 30,
    glowColor: 0x00d4ff,
    description: 'Full-stack food delivery management dashboard with real-time order tracking, analytics, and admin panel.',
    tags: ['React', 'Next.js', 'Supabase', 'TailwindCSS']
  },
  {
    id: 'project-006',
    name: 'RastamanOS Portfolio',
    district: 'WEB_DEV',
    position: { x: -20, y: 0, z: 30 },
    height: 180,
    width: 35,
    depth: 35,
    glowColor: 0x00d4ff,
    description: 'This very portfolio! A fully interactive browser-based operating system with 3D city, terminal emulator, and 14+ apps.',
    tags: ['Vanilla JS', 'Three.js', 'GSAP', 'Xterm.js', 'Tone.js']
  },

  // ── BLOCKCHAIN District (x: 50 to 150) ───────────────────

  {
    id: 'project-003',
    name: 'Blockchain Smart Contract',
    district: 'BLOCKCHAIN',
    position: { x: 80, y: 0, z: 0 },
    height: 140,
    width: 32,
    depth: 28,
    glowColor: 0xff4444,
    description: 'Production smart contracts deployed on Base Sepolia testnet. Includes token contracts, staking mechanisms, and DeFi protocol integrations.',
    tags: ['Solidity', 'Hardhat', 'Ethereum', 'Base Sepolia']
  },
  {
    id: 'project-008',
    name: 'DeFi Yield Aggregator',
    district: 'BLOCKCHAIN',
    position: { x: 130, y: 0, z: 20 },
    height: 130,
    width: 30,
    depth: 26,
    glowColor: 0xff4444,
    description: 'Decentralized yield aggregator protocol that automatically optimizes yield farming strategies across multiple DeFi protocols.',
    tags: ['Solidity', 'Hardhat', 'DeFi', 'Ethereum']
  },

  // ── ML_DATA District (x: -50 to 50, z: 80-160) ──────────

  {
    id: 'project-004',
    name: 'ML Trading Strategy Model',
    district: 'ML_DATA',
    position: { x: -10, y: 0, z: 120 },
    height: 160,
    width: 34,
    depth: 30,
    glowColor: 0x00ff88,
    description: 'Machine learning model for algorithmic trading strategies. Uses XGBoost and LightGBM ensemble methods with feature engineering pipeline.',
    tags: ['Python', 'XGBoost', 'LightGBM', 'Pandas', 'Scikit-learn']
  },
  {
    id: 'project-007',
    name: 'Data Visualization Platform',
    district: 'ML_DATA',
    position: { x: 40, y: 0, z: 100 },
    height: 95,
    width: 24,
    depth: 24,
    glowColor: 0x00ff88,
    description: 'Interactive data visualization platform for exploring datasets with auto-generated charts and statistical summaries.',
    tags: ['Python', 'Pandas', 'Chart.js', 'D3.js']
  },

  // ── FILLER BUILDINGS (city decor, no project data) ───────

  // WEB_DEV district fillers
  { id: null, name: null, district: 'WEB_DEV', position: { x: -95, y: 0, z: 30 },  height: 45, width: 20, depth: 20, glowColor: 0x00d4ff, description: null, tags: null },
  { id: null, name: null, district: 'WEB_DEV', position: { x: -70, y: 0, z: -30 }, height: 55, width: 22, depth: 20, glowColor: 0x00d4ff, description: null, tags: null },
  { id: null, name: null, district: 'WEB_DEV', position: { x: -30, y: 0, z: -20 }, height: 35, width: 20, depth: 22, glowColor: 0x0099cc, description: null, tags: null },
  { id: null, name: null, district: 'WEB_DEV', position: { x: -50, y: 0, z: -40 }, height: 60, width: 24, depth: 20, glowColor: 0x0099cc, description: null, tags: null },

  // BLOCKCHAIN district fillers
  { id: null, name: null, district: 'BLOCKCHAIN', position: { x: 60, y: 0, z: -25 },  height: 50, width: 22, depth: 20, glowColor: 0xff4444, description: null, tags: null },
  { id: null, name: null, district: 'BLOCKCHAIN', position: { x: 110, y: 0, z: -10 }, height: 40, width: 20, depth: 22, glowColor: 0xcc3333, description: null, tags: null },
  { id: null, name: null, district: 'BLOCKCHAIN', position: { x: 100, y: 0, z: 45 },  height: 65, width: 24, depth: 22, glowColor: 0xff4444, description: null, tags: null },
  { id: null, name: null, district: 'BLOCKCHAIN', position: { x: 140, y: 0, z: -20 }, height: 38, width: 20, depth: 20, glowColor: 0xcc3333, description: null, tags: null },

  // ML_DATA district fillers
  { id: null, name: null, district: 'ML_DATA', position: { x: -40, y: 0, z: 90 },  height: 42, width: 20, depth: 20, glowColor: 0x00ff88, description: null, tags: null },
  { id: null, name: null, district: 'ML_DATA', position: { x: 20, y: 0, z: 140 },  height: 55, width: 22, depth: 24, glowColor: 0x00cc66, description: null, tags: null },
  { id: null, name: null, district: 'ML_DATA', position: { x: -25, y: 0, z: 150 }, height: 35, width: 20, depth: 20, glowColor: 0x00ff88, description: null, tags: null },
  { id: null, name: null, district: 'ML_DATA', position: { x: 45, y: 0, z: 130 },  height: 48, width: 22, depth: 20, glowColor: 0x00cc66, description: null, tags: null },

  // TOOLS / scattered fillers
  { id: null, name: null, district: 'TOOLS', position: { x: -110, y: 0, z: -50 }, height: 30, width: 20, depth: 20, glowColor: 0xffaa00, description: null, tags: null },
  { id: null, name: null, district: 'TOOLS', position: { x: 150, y: 0, z: 60 },   height: 44, width: 22, depth: 20, glowColor: 0xffaa00, description: null, tags: null },
  { id: null, name: null, district: 'TOOLS', position: { x: 0, y: 0, z: -50 },     height: 36, width: 20, depth: 22, glowColor: 0xcc8800, description: null, tags: null },
  { id: null, name: null, district: 'TOOLS', position: { x: -90, y: 0, z: 70 },    height: 28, width: 20, depth: 20, glowColor: 0xffaa00, description: null, tags: null },
  { id: null, name: null, district: 'TOOLS', position: { x: 70, y: 0, z: 70 },     height: 52, width: 24, depth: 22, glowColor: 0xcc8800, description: null, tags: null }
];
