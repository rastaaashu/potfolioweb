// Blockchain Explorer App - Web3/Blockchain Skills Showcase
(function () {
  window.AppRegistry = window.AppRegistry || {};

  window.AppRegistry['blockchain-explorer'] = {
    instances: {},

    init(bodyEl, winId) {
      // ── Utility helpers ──────────────────────────────────────
      const randomHex = (len) => {
        let h = '';
        for (let i = 0; i < len; i++) h += '0123456789abcdef'[Math.floor(Math.random() * 16)];
        return h;
      };
      const sha256Fake = () => '0x' + randomHex(64);
      const shortHash = (h) => h.slice(0, 10) + '...' + h.slice(-8);
      const randomAddr = () => '0x' + randomHex(40);
      const fmtNum = (n) => n.toLocaleString('en-US');
      const fmtUsd = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

      // ── State ────────────────────────────────────────────────
      const state = {
        activeTab: 'explorer',
        blockchain: [],
        walletBalance: 4.2917,
        walletAddr: randomAddr(),
        txHistory: [],
        defiHistory: { tvl: [], yield: [], price: [] },
        intervals: [],
        animFrame: null,
      };

      // Seed genesis + a few blocks
      const genesisHash = '0x' + '0'.repeat(64);
      state.blockchain.push({
        index: 0,
        timestamp: Date.now() - 60000,
        prevHash: '0x' + '0'.repeat(64),
        hash: sha256Fake(),
        nonce: 0,
        txCount: 0,
        miner: randomAddr(),
      });
      for (let i = 1; i <= 4; i++) {
        const prev = state.blockchain[i - 1];
        state.blockchain.push({
          index: i,
          timestamp: prev.timestamp + Math.floor(Math.random() * 12000 + 3000),
          prevHash: prev.hash,
          hash: sha256Fake(),
          nonce: Math.floor(Math.random() * 900000 + 100000),
          txCount: Math.floor(Math.random() * 120 + 5),
          miner: randomAddr(),
        });
      }

      // Seed wallet tx history
      const txTypes = ['Sent', 'Received', 'Swap', 'Contract Call'];
      for (let i = 0; i < 8; i++) {
        const type = txTypes[Math.floor(Math.random() * txTypes.length)];
        state.txHistory.push({
          hash: sha256Fake(),
          type,
          amount: +(Math.random() * 2).toFixed(4),
          to: randomAddr(),
          from: type === 'Received' ? randomAddr() : state.walletAddr,
          timestamp: Date.now() - Math.floor(Math.random() * 86400000),
          status: Math.random() > 0.1 ? 'Confirmed' : 'Pending',
        });
      }
      state.txHistory.sort((a, b) => b.timestamp - a.timestamp);

      // Seed DeFi chart data
      for (let i = 0; i < 30; i++) {
        state.defiHistory.tvl.push(1800 + Math.random() * 400);
        state.defiHistory.yield.push(3 + Math.random() * 5);
        state.defiHistory.price.push(2400 + Math.random() * 600);
      }

      // ── Main layout ─────────────────────────────────────────
      bodyEl.innerHTML = `
        <div class="bce-app" id="bce-${winId}">
          <nav class="bce-tabs">
            <button class="bce-tab active" data-tab="explorer">Explorer</button>
            <button class="bce-tab" data-tab="wallet">Wallet</button>
            <button class="bce-tab" data-tab="contracts">Smart Contracts</button>
            <button class="bce-tab" data-tab="defi">DeFi Dashboard</button>
            <button class="bce-tab" data-tab="myprojects">My Projects</button>
          </nav>
          <div class="bce-content" id="bce-content-${winId}"></div>
        </div>
        <style>${getStyles()}</style>
      `;

      const app = bodyEl.querySelector('.bce-app');
      const content = document.getElementById(`bce-content-${winId}`);
      const tabs = app.querySelectorAll('.bce-tab');

      tabs.forEach(t => t.addEventListener('click', () => {
        tabs.forEach(b => b.classList.remove('active'));
        t.classList.add('active');
        state.activeTab = t.dataset.tab;
        renderTab();
      }));

      // ── Tab renderers ────────────────────────────────────────

      function renderTab() {
        // Clear previous intervals specific to tabs
        state.intervals.forEach(id => clearInterval(id));
        state.intervals = [];
        if (state.animFrame) { cancelAnimationFrame(state.animFrame); state.animFrame = null; }

        switch (state.activeTab) {
          case 'explorer': renderExplorer(); break;
          case 'wallet': renderWallet(); break;
          case 'contracts': renderContracts(); break;
          case 'defi': renderDeFi(); break;
          case 'myprojects': renderMyProjects(); break;
        }
      }

      // ──────────── EXPLORER TAB ──────────────────────────────
      function renderExplorer() {
        content.innerHTML = `
          <div class="bce-explorer">
            <div class="bce-network-bar">
              <span class="bce-pulse"></span>
              <span class="bce-net-label">RastaNet Mainnet</span>
              <span class="bce-net-stat">Block Height: <strong id="bce-height-${winId}">${state.blockchain.length - 1}</strong></span>
              <span class="bce-net-stat">Gas: <strong>${(Math.random() * 40 + 10).toFixed(1)}</strong> gwei</span>
              <span class="bce-net-stat">TPS: <strong>${(Math.random() * 30 + 12).toFixed(1)}</strong></span>
            </div>
            <div class="bce-chain-scroll" id="bce-chain-${winId}"></div>
            <div class="bce-block-detail" id="bce-detail-${winId}">
              <div class="bce-detail-placeholder">Click a block to inspect details</div>
            </div>
          </div>
        `;
        renderChain();

        // Mine new block every 5 seconds
        const mineInterval = setInterval(() => {
          const prev = state.blockchain[state.blockchain.length - 1];
          state.blockchain.push({
            index: prev.index + 1,
            timestamp: Date.now(),
            prevHash: prev.hash,
            hash: sha256Fake(),
            nonce: Math.floor(Math.random() * 900000 + 100000),
            txCount: Math.floor(Math.random() * 150 + 1),
            miner: randomAddr(),
          });
          const heightEl = document.getElementById(`bce-height-${winId}`);
          if (heightEl) heightEl.textContent = state.blockchain.length - 1;
          renderChain();
        }, 5000);
        state.intervals.push(mineInterval);
      }

      function renderChain() {
        const chainEl = document.getElementById(`bce-chain-${winId}`);
        if (!chainEl) return;
        const blocks = state.blockchain.slice(-10);
        chainEl.innerHTML = blocks.map((b, idx) => `
          <div class="bce-block-wrapper${idx === blocks.length - 1 ? ' bce-block-new' : ''}">
            ${idx > 0 ? '<div class="bce-chain-link"><svg width="32" height="16"><path d="M0 8 H32" stroke="var(--accent-primary)" stroke-width="2" stroke-dasharray="4 3"/></svg></div>' : ''}
            <div class="bce-block" data-idx="${b.index}">
              <div class="bce-block-idx">#${b.index}</div>
              <div class="bce-block-hash" title="${b.hash}">${shortHash(b.hash)}</div>
              <div class="bce-block-txcount">${b.txCount} txns</div>
              <div class="bce-block-time">${new Date(b.timestamp).toLocaleTimeString()}</div>
            </div>
          </div>
        `).join('');

        // Scroll to end
        chainEl.scrollLeft = chainEl.scrollWidth;

        // Click handler
        chainEl.querySelectorAll('.bce-block').forEach(el => {
          el.addEventListener('click', () => {
            const idx = parseInt(el.dataset.idx);
            showBlockDetail(state.blockchain[idx]);
          });
        });
      }

      function showBlockDetail(b) {
        const detailEl = document.getElementById(`bce-detail-${winId}`);
        if (!detailEl || !b) return;
        detailEl.innerHTML = `
          <div class="bce-detail-grid">
            <div class="bce-detail-row"><span class="bce-dlabel">Block</span><span class="bce-dval">#${b.index}</span></div>
            <div class="bce-detail-row"><span class="bce-dlabel">Hash</span><span class="bce-dval bce-mono">${b.hash}</span></div>
            <div class="bce-detail-row"><span class="bce-dlabel">Prev Hash</span><span class="bce-dval bce-mono">${b.prevHash}</span></div>
            <div class="bce-detail-row"><span class="bce-dlabel">Timestamp</span><span class="bce-dval">${new Date(b.timestamp).toLocaleString()}</span></div>
            <div class="bce-detail-row"><span class="bce-dlabel">Nonce</span><span class="bce-dval">${fmtNum(b.nonce)}</span></div>
            <div class="bce-detail-row"><span class="bce-dlabel">Transactions</span><span class="bce-dval">${b.txCount}</span></div>
            <div class="bce-detail-row"><span class="bce-dlabel">Miner</span><span class="bce-dval bce-mono">${b.miner}</span></div>
          </div>
        `;
      }

      // ──────────── WALLET TAB ────────────────────────────────
      function renderWallet() {
        content.innerHTML = `
          <div class="bce-wallet">
            <div class="bce-wallet-card">
              <div class="bce-wallet-header">
                <div class="bce-wallet-icon">&#9830;</div>
                <div>
                  <div class="bce-wallet-label">Wallet Balance</div>
                  <div class="bce-wallet-balance" id="bce-bal-${winId}">${state.walletBalance.toFixed(4)} ETH</div>
                  <div class="bce-wallet-usd">${fmtUsd(state.walletBalance * 2650)}</div>
                </div>
              </div>
              <div class="bce-wallet-addr">
                <span class="bce-mono">${shortHash(state.walletAddr)}</span>
                <button class="bce-copy-btn" id="bce-copy-${winId}" title="Copy address">&#128203;</button>
              </div>
              <div class="bce-wallet-actions">
                <button class="bce-btn bce-btn-send" id="bce-send-${winId}">Send</button>
                <button class="bce-btn bce-btn-recv" id="bce-recv-${winId}">Receive</button>
                <button class="bce-btn bce-btn-swap" id="bce-swap-${winId}">Swap</button>
              </div>
            </div>
            <div class="bce-wallet-tokens">
              <h4 class="bce-section-title">Token Holdings</h4>
              <div class="bce-token-list">
                <div class="bce-token-row"><span class="bce-token-sym">ETH</span><span>${state.walletBalance.toFixed(4)}</span><span class="bce-token-usd">${fmtUsd(state.walletBalance * 2650)}</span></div>
                <div class="bce-token-row"><span class="bce-token-sym">USDC</span><span>1,240.00</span><span class="bce-token-usd">$1,240.00</span></div>
                <div class="bce-token-row"><span class="bce-token-sym">LINK</span><span>85.50</span><span class="bce-token-usd">${fmtUsd(85.5 * 14.2)}</span></div>
                <div class="bce-token-row"><span class="bce-token-sym">UNI</span><span>42.00</span><span class="bce-token-usd">${fmtUsd(42 * 7.8)}</span></div>
              </div>
            </div>
            <div class="bce-wallet-history">
              <h4 class="bce-section-title">Transaction History</h4>
              <div class="bce-tx-list" id="bce-txlist-${winId}"></div>
            </div>
            <div class="bce-modal-overlay" id="bce-modal-${winId}" style="display:none;">
              <div class="bce-modal" id="bce-modal-body-${winId}"></div>
            </div>
          </div>
        `;

        // Render tx history
        const txList = document.getElementById(`bce-txlist-${winId}`);
        if (txList) {
          txList.innerHTML = state.txHistory.map(tx => `
            <div class="bce-tx-row">
              <div class="bce-tx-icon bce-tx-${tx.type.toLowerCase().replace(' ', '')}">${tx.type === 'Sent' ? '&#8593;' : tx.type === 'Received' ? '&#8595;' : tx.type === 'Swap' ? '&#8646;' : '&#9881;'}</div>
              <div class="bce-tx-info">
                <div class="bce-tx-type">${tx.type}</div>
                <div class="bce-tx-hash bce-mono">${shortHash(tx.hash)}</div>
              </div>
              <div class="bce-tx-right">
                <div class="bce-tx-amount ${tx.type === 'Received' ? 'bce-green' : ''}">${tx.type === 'Received' ? '+' : '-'}${tx.amount} ETH</div>
                <div class="bce-tx-status bce-status-${tx.status.toLowerCase()}">${tx.status}</div>
              </div>
            </div>
          `).join('');
        }

        // Button handlers
        const modal = document.getElementById(`bce-modal-${winId}`);
        const modalBody = document.getElementById(`bce-modal-body-${winId}`);
        const closeModal = () => { if (modal) modal.style.display = 'none'; };
        if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

        const sendBtn = document.getElementById(`bce-send-${winId}`);
        if (sendBtn) sendBtn.addEventListener('click', () => {
          modalBody.innerHTML = `
            <h3>Send ETH</h3>
            <label class="bce-field-label">Recipient Address</label>
            <input class="bce-input" placeholder="0x..." id="bce-send-addr-${winId}" />
            <label class="bce-field-label">Amount (ETH)</label>
            <input class="bce-input" type="number" step="0.0001" placeholder="0.00" id="bce-send-amt-${winId}" />
            <div class="bce-modal-actions">
              <button class="bce-btn bce-btn-send" id="bce-confirm-send-${winId}">Confirm Send</button>
              <button class="bce-btn bce-btn-cancel" id="bce-cancel-send-${winId}">Cancel</button>
            </div>
          `;
          modal.style.display = 'flex';
          document.getElementById(`bce-confirm-send-${winId}`).addEventListener('click', () => {
            const amt = parseFloat(document.getElementById(`bce-send-amt-${winId}`).value) || 0;
            if (amt > 0 && amt <= state.walletBalance) {
              state.walletBalance -= amt;
              state.txHistory.unshift({
                hash: sha256Fake(), type: 'Sent', amount: +amt.toFixed(4),
                to: document.getElementById(`bce-send-addr-${winId}`).value || randomAddr(),
                from: state.walletAddr, timestamp: Date.now(), status: 'Pending',
              });
              closeModal();
              renderWallet();
            }
          });
          document.getElementById(`bce-cancel-send-${winId}`).addEventListener('click', closeModal);
        });

        const recvBtn = document.getElementById(`bce-recv-${winId}`);
        if (recvBtn) recvBtn.addEventListener('click', () => {
          modalBody.innerHTML = `
            <h3>Receive ETH</h3>
            <p style="margin:0.5rem 0;opacity:0.7;">Share your wallet address:</p>
            <div class="bce-recv-addr bce-mono">${state.walletAddr}</div>
            <div class="bce-qr-placeholder">[ QR Code ]</div>
            <div class="bce-modal-actions">
              <button class="bce-btn bce-btn-recv" id="bce-close-recv-${winId}">Done</button>
            </div>
          `;
          modal.style.display = 'flex';
          document.getElementById(`bce-close-recv-${winId}`).addEventListener('click', closeModal);
        });

        const swapBtn = document.getElementById(`bce-swap-${winId}`);
        if (swapBtn) swapBtn.addEventListener('click', () => {
          modalBody.innerHTML = `
            <h3>Token Swap</h3>
            <label class="bce-field-label">From</label>
            <div class="bce-swap-row"><select class="bce-input"><option>ETH</option><option>USDC</option><option>LINK</option></select><input class="bce-input" type="number" placeholder="0.00" style="flex:1" /></div>
            <div style="text-align:center;padding:0.25rem;opacity:0.5;font-size:1.2rem;">&#8595;</div>
            <label class="bce-field-label">To</label>
            <div class="bce-swap-row"><select class="bce-input"><option>USDC</option><option>ETH</option><option>LINK</option></select><input class="bce-input" type="number" placeholder="0.00" style="flex:1" disabled /></div>
            <div class="bce-modal-actions">
              <button class="bce-btn bce-btn-send" id="bce-confirm-swap-${winId}">Swap</button>
              <button class="bce-btn bce-btn-cancel" id="bce-cancel-swap-${winId}">Cancel</button>
            </div>
          `;
          modal.style.display = 'flex';
          document.getElementById(`bce-confirm-swap-${winId}`).addEventListener('click', () => {
            state.txHistory.unshift({
              hash: sha256Fake(), type: 'Swap', amount: +(Math.random() * 0.5).toFixed(4),
              to: 'Uniswap Router', from: state.walletAddr, timestamp: Date.now(), status: 'Confirmed',
            });
            closeModal();
            renderWallet();
          });
          document.getElementById(`bce-cancel-swap-${winId}`).addEventListener('click', closeModal);
        });

        const copyBtn = document.getElementById(`bce-copy-${winId}`);
        if (copyBtn) copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(state.walletAddr).catch(() => {});
          copyBtn.textContent = '\u2713';
          setTimeout(() => { copyBtn.textContent = '\u{1F4CB}'; }, 1200);
        });
      }

      // ──────────── SMART CONTRACTS TAB ───────────────────────
      function renderContracts() {
        const contracts = [
          {
            name: 'ERC-20 Token',
            desc: 'Standard fungible token with minting, burning, and access control.',
            code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract RastaToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000 * 1e18;

    constructor()
        ERC20("RastaToken", "RSTA")
        Ownable(msg.sender)
    {
        _mint(msg.sender, 100_000 * 1e18);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max");
        _mint(to, amount);
    }

    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}`,
          },
          {
            name: 'NFT Marketplace',
            desc: 'Decentralised marketplace with listings, auctions, and royalty support.',
            code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract NFTMarketplace is ReentrancyGuard {
    struct Listing {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 price;
        bool active;
    }

    uint256 public listingCount;
    mapping(uint256 => Listing) public listings;
    uint256 public platformFee = 250; // 2.5%

    event Listed(uint256 indexed id, address nft, uint256 tokenId, uint256 price);
    event Sold(uint256 indexed id, address buyer, uint256 price);

    function list(address nft, uint256 tokenId, uint256 price) external {
        IERC721(nft).transferFrom(msg.sender, address(this), tokenId);
        listings[++listingCount] = Listing(msg.sender, nft, tokenId, price, true);
        emit Listed(listingCount, nft, tokenId, price);
    }

    function buy(uint256 id) external payable nonReentrant {
        Listing storage l = listings[id];
        require(l.active && msg.value >= l.price, "Invalid");
        l.active = false;
        uint256 fee = (l.price * platformFee) / 10000;
        payable(l.seller).transfer(l.price - fee);
        IERC721(l.nftContract).transferFrom(address(this), msg.sender, l.tokenId);
        emit Sold(id, msg.sender, l.price);
    }
}`,
          },
          {
            name: 'Staking Vault',
            desc: 'Time-locked staking with reward distribution and emergency withdraw.',
            code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract StakingVault {
    using SafeERC20 for IERC20;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardToken;
    uint256 public rewardRate = 100; // per second
    uint256 public lastUpdate;
    uint256 public rewardPerTokenStored;
    uint256 public totalStaked;

    mapping(address => uint256) public balances;
    mapping(address => uint256) public rewards;
    mapping(address => uint256) public userRewardPaid;

    constructor(address _staking, address _reward) {
        stakingToken = IERC20(_staking);
        rewardToken  = IERC20(_reward);
    }

    modifier updateReward(address account) {
        rewardPerTokenStored = rewardPerToken();
        lastUpdate = block.timestamp;
        rewards[account] = earned(account);
        userRewardPaid[account] = rewardPerTokenStored;
        _;
    }

    function rewardPerToken() public view returns (uint256) {
        if (totalStaked == 0) return rewardPerTokenStored;
        return rewardPerTokenStored +
            ((block.timestamp - lastUpdate) * rewardRate * 1e18) / totalStaked;
    }

    function earned(address a) public view returns (uint256) {
        return (balances[a] * (rewardPerToken() - userRewardPaid[a])) / 1e18
            + rewards[a];
    }

    function stake(uint256 amount) external updateReward(msg.sender) {
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        balances[msg.sender] += amount;
        totalStaked += amount;
    }

    function withdraw(uint256 amount) external updateReward(msg.sender) {
        balances[msg.sender] -= amount;
        totalStaked -= amount;
        stakingToken.safeTransfer(msg.sender, amount);
    }

    function claim() external updateReward(msg.sender) {
        uint256 r = rewards[msg.sender];
        rewards[msg.sender] = 0;
        rewardToken.safeTransfer(msg.sender, r);
    }
}`,
          },
          {
            name: 'DAO Governance',
            desc: 'On-chain governance with proposal creation, voting, and time-locked execution.',
            code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SimpleDAO {
    struct Proposal {
        string description;
        address target;
        bytes callData;
        uint256 forVotes;
        uint256 againstVotes;
        uint256 deadline;
        bool executed;
        mapping(address => bool) voted;
    }

    mapping(address => uint256) public votingPower;
    mapping(uint256 => Proposal) public proposals;
    uint256 public proposalCount;
    uint256 public quorum = 1000e18;

    event ProposalCreated(uint256 id, string desc);
    event Voted(uint256 id, address voter, bool support);
    event Executed(uint256 id);

    function propose(
        string calldata desc,
        address target,
        bytes calldata data
    ) external returns (uint256) {
        require(votingPower[msg.sender] > 0, "No power");
        uint256 id = ++proposalCount;
        Proposal storage p = proposals[id];
        p.description = desc;
        p.target = target;
        p.callData = data;
        p.deadline = block.timestamp + 3 days;
        emit ProposalCreated(id, desc);
        return id;
    }

    function vote(uint256 id, bool support) external {
        Proposal storage p = proposals[id];
        require(block.timestamp < p.deadline, "Ended");
        require(!p.voted[msg.sender], "Already voted");
        p.voted[msg.sender] = true;
        uint256 w = votingPower[msg.sender];
        if (support) p.forVotes += w;
        else p.againstVotes += w;
        emit Voted(id, msg.sender, support);
    }

    function execute(uint256 id) external {
        Proposal storage p = proposals[id];
        require(block.timestamp >= p.deadline, "Active");
        require(!p.executed, "Done");
        require(p.forVotes > p.againstVotes, "Failed");
        require(p.forVotes >= quorum, "No quorum");
        p.executed = true;
        (bool ok,) = p.target.call(p.callData);
        require(ok, "Exec failed");
        emit Executed(id);
    }
}`,
          },
        ];

        content.innerHTML = `
          <div class="bce-contracts">
            <div class="bce-contracts-sidebar" id="bce-csidebar-${winId}">
              ${contracts.map((c, i) => `<button class="bce-contract-item${i === 0 ? ' active' : ''}" data-cidx="${i}">${c.name}</button>`).join('')}
            </div>
            <div class="bce-contracts-main" id="bce-cmain-${winId}"></div>
          </div>
        `;

        const sidebar = document.getElementById(`bce-csidebar-${winId}`);
        const main = document.getElementById(`bce-cmain-${winId}`);

        function showContract(idx) {
          const c = contracts[idx];
          main.innerHTML = `
            <div class="bce-contract-view">
              <h3 class="bce-contract-name">${c.name}</h3>
              <p class="bce-contract-desc">${c.desc}</p>
              <div class="bce-code-block">${highlightSolidity(c.code)}</div>
            </div>
          `;
        }

        sidebar.querySelectorAll('.bce-contract-item').forEach(btn => {
          btn.addEventListener('click', () => {
            sidebar.querySelectorAll('.bce-contract-item').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            showContract(parseInt(btn.dataset.cidx));
          });
        });

        showContract(0);
      }

      function highlightSolidity(code) {
        const esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return esc
          .replace(/(\/\/.+)/g, '<span class="bce-hl-comment">$1</span>')
          .replace(/\b(pragma|solidity|import|contract|is|function|event|emit|struct|mapping|modifier|constructor|require|return|returns|if|else|for|external|public|internal|private|view|pure|payable|memory|calldata|storage|immutable|constant|indexed|virtual|override|using)\b/g, '<span class="bce-hl-keyword">$1</span>')
          .replace(/\b(uint256|address|bool|string|bytes|uint8|uint128)\b/g, '<span class="bce-hl-type">$1</span>')
          .replace(/\b(true|false|msg\.sender|msg\.value|block\.timestamp|address\(this\))\b/g, '<span class="bce-hl-literal">$1</span>')
          .replace(/"([^"]*)"/g, '<span class="bce-hl-string">"$1"</span>');
      }

      // ──────────── DEFI DASHBOARD TAB ────────────────────────
      function renderDeFi() {
        const pools = [
          { name: 'ETH / USDC', tvl: 824500000, apy: 4.82, vol24: 142000000 },
          { name: 'WBTC / ETH', tvl: 512300000, apy: 3.15, vol24: 89000000 },
          { name: 'LINK / ETH', tvl: 98700000, apy: 7.24, vol24: 31000000 },
          { name: 'UNI / ETH', tvl: 67400000, apy: 5.61, vol24: 18000000 },
          { name: 'AAVE / ETH', tvl: 43200000, apy: 6.03, vol24: 12000000 },
        ];

        content.innerHTML = `
          <div class="bce-defi">
            <div class="bce-defi-stats">
              <div class="bce-stat-card">
                <div class="bce-stat-label">Total Value Locked</div>
                <div class="bce-stat-value" id="bce-tvl-${winId}">$1.54B</div>
                <div class="bce-stat-change bce-green">+3.2%</div>
              </div>
              <div class="bce-stat-card">
                <div class="bce-stat-label">ETH Price</div>
                <div class="bce-stat-value" id="bce-ethprice-${winId}">$2,651.40</div>
                <div class="bce-stat-change bce-green">+1.8%</div>
              </div>
              <div class="bce-stat-card">
                <div class="bce-stat-label">Avg Yield</div>
                <div class="bce-stat-value" id="bce-avgyield-${winId}">5.37%</div>
                <div class="bce-stat-change bce-green">+0.4%</div>
              </div>
              <div class="bce-stat-card">
                <div class="bce-stat-label">24h Volume</div>
                <div class="bce-stat-value">$292M</div>
                <div class="bce-stat-change" style="color:var(--text-secondary);">-1.1%</div>
              </div>
            </div>
            <div class="bce-defi-charts">
              <div class="bce-chart-box">
                <div class="bce-chart-title">TVL (30d)</div>
                <canvas id="bce-tvl-chart-${winId}" width="400" height="160"></canvas>
              </div>
              <div class="bce-chart-box">
                <div class="bce-chart-title">ETH Price (30d)</div>
                <canvas id="bce-price-chart-${winId}" width="400" height="160"></canvas>
              </div>
            </div>
            <div class="bce-defi-pools">
              <h4 class="bce-section-title">Top Liquidity Pools</h4>
              <div class="bce-pool-header">
                <span>Pool</span><span>TVL</span><span>APY</span><span>24h Volume</span>
              </div>
              ${pools.map(p => `
                <div class="bce-pool-row">
                  <span class="bce-pool-name">${p.name}</span>
                  <span>${fmtUsd(p.tvl)}</span>
                  <span class="bce-green">${p.apy}%</span>
                  <span>${fmtUsd(p.vol24)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        drawChart(`bce-tvl-chart-${winId}`, state.defiHistory.tvl, 'rgba(0, 212, 255, 0.9)', 'rgba(0, 212, 255, 0.1)');
        drawChart(`bce-price-chart-${winId}`, state.defiHistory.price, 'rgba(128, 255, 100, 0.9)', 'rgba(128, 255, 100, 0.1)');

        // Live tick
        const tickInterval = setInterval(() => {
          state.defiHistory.tvl.push(state.defiHistory.tvl[state.defiHistory.tvl.length - 1] + (Math.random() - 0.48) * 20);
          state.defiHistory.price.push(state.defiHistory.price[state.defiHistory.price.length - 1] + (Math.random() - 0.48) * 15);
          if (state.defiHistory.tvl.length > 60) { state.defiHistory.tvl.shift(); state.defiHistory.price.shift(); }
          drawChart(`bce-tvl-chart-${winId}`, state.defiHistory.tvl, 'rgba(0, 212, 255, 0.9)', 'rgba(0, 212, 255, 0.1)');
          drawChart(`bce-price-chart-${winId}`, state.defiHistory.price, 'rgba(128, 255, 100, 0.9)', 'rgba(128, 255, 100, 0.1)');

          // Update stat values
          const tvlEl = document.getElementById(`bce-tvl-${winId}`);
          const priceEl = document.getElementById(`bce-ethprice-${winId}`);
          if (tvlEl) tvlEl.textContent = '$' + (state.defiHistory.tvl[state.defiHistory.tvl.length - 1] / 1000 * 850).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
          if (priceEl) priceEl.textContent = fmtUsd(state.defiHistory.price[state.defiHistory.price.length - 1]);
        }, 3000);
        state.intervals.push(tickInterval);
      }

      function drawChart(canvasId, data, strokeColor, fillColor) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const pad = 4;

        ctx.clearRect(0, 0, w, h);

        // Grid
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        for (let y = 0; y <= h; y += h / 4) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        if (data.length < 2) return;
        const min = Math.min(...data) * 0.98;
        const max = Math.max(...data) * 1.02;
        const range = max - min || 1;
        const step = (w - pad * 2) / (data.length - 1);

        ctx.beginPath();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;
        data.forEach((v, i) => {
          const x = pad + i * step;
          const y = h - pad - ((v - min) / range) * (h - pad * 2);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Fill
        ctx.lineTo(pad + (data.length - 1) * step, h);
        ctx.lineTo(pad, h);
        ctx.closePath();
        ctx.fillStyle = fillColor;
        ctx.fill();
      }

      // ──────────── MY PROJECTS TAB ───────────────────────────
      function renderMyProjects() {
        const projects = [
          {
            name: 'DeFi Yield Aggregator',
            desc: 'Auto-compounding vault aggregator that optimises yield farming strategies across multiple protocols. Built with Solidity, Hardhat, and React.',
            tech: ['Solidity', 'Hardhat', 'React', 'Ethers.js', 'The Graph'],
            link: '#',
            github: '#',
          },
          {
            name: 'NFT Marketplace dApp',
            desc: 'Full-stack decentralised marketplace supporting ERC-721 and ERC-1155 tokens with royalties, auctions, and collection-level offers.',
            tech: ['Solidity', 'Next.js', 'IPFS', 'Wagmi', 'RainbowKit'],
            link: '#',
            github: '#',
          },
          {
            name: 'Cross-Chain Bridge',
            desc: 'Trustless bridge implementation using lock-and-mint pattern between EVM-compatible chains with relayer network.',
            tech: ['Solidity', 'Rust', 'Node.js', 'Redis', 'PostgreSQL'],
            link: '#',
            github: '#',
          },
          {
            name: 'DAO Governance Platform',
            desc: 'Token-weighted voting system with proposal lifecycle management, delegation, and on-chain execution via timelocks.',
            tech: ['Solidity', 'OpenZeppelin', 'TypeScript', 'Subgraph'],
            link: '#',
            github: '#',
          },
          {
            name: 'On-Chain Analytics Dashboard',
            desc: 'Real-time blockchain analytics tool visualising DeFi metrics, whale movements, and protocol health indicators.',
            tech: ['Python', 'Web3.py', 'React', 'D3.js', 'ClickHouse'],
            link: '#',
            github: '#',
          },
          {
            name: 'Token Launchpad',
            desc: 'Fair-launch platform with bonding curves, vesting schedules, and anti-bot protections for new token listings.',
            tech: ['Solidity', 'Foundry', 'Vue.js', 'Chainlink VRF'],
            link: '#',
            github: '#',
          },
        ];

        content.innerHTML = `
          <div class="bce-myprojects">
            ${projects.map(p => `
              <div class="bce-project-card">
                <div class="bce-project-header">
                  <h3>${p.name}</h3>
                  <div class="bce-project-links">
                    <a href="${p.link}" class="bce-proj-link" target="_blank" rel="noopener">Live</a>
                    <a href="${p.github}" class="bce-proj-link" target="_blank" rel="noopener">GitHub</a>
                  </div>
                </div>
                <p class="bce-project-desc">${p.desc}</p>
                <div class="bce-project-tech">
                  ${p.tech.map(t => `<span class="bce-tech-tag">${t}</span>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }

      // ── Styles ───────────────────────────────────────────────
      function getStyles() {
        return `
          .bce-app {
            display: flex; flex-direction: column; height: 100%;
            font-family: var(--font-sans, system-ui, sans-serif);
            color: var(--text-primary, #e0e0e0);
            background: var(--bg-primary, #0a0a1a);
            overflow: hidden;
          }
          .bce-tabs {
            display: flex; gap: 0; border-bottom: 1px solid var(--border, #2a2a3a);
            background: var(--bg-secondary, #111125); flex-shrink: 0;
            overflow-x: auto;
          }
          .bce-tab {
            padding: 0.55rem 1rem; border: none; background: none; cursor: pointer;
            color: var(--text-secondary, #888); font-size: 0.8rem;
            border-bottom: 2px solid transparent; transition: all 0.2s;
            white-space: nowrap; font-family: inherit;
          }
          .bce-tab:hover { color: var(--text-primary, #e0e0e0); }
          .bce-tab.active {
            color: var(--accent-primary, #00d4ff);
            border-bottom-color: var(--accent-primary, #00d4ff);
          }
          .bce-content { flex: 1; overflow: auto; }

          /* ── Explorer ─────────────────── */
          .bce-explorer { display: flex; flex-direction: column; height: 100%; }
          .bce-network-bar {
            display: flex; align-items: center; gap: 1rem; padding: 0.6rem 1rem;
            background: var(--bg-secondary, #111125); border-bottom: 1px solid var(--border, #2a2a3a);
            font-size: 0.75rem; flex-shrink: 0; flex-wrap: wrap;
          }
          .bce-pulse {
            width: 8px; height: 8px; border-radius: 50%;
            background: #00ff88; box-shadow: 0 0 6px #00ff88;
            animation: bce-pulse-anim 2s infinite;
          }
          @keyframes bce-pulse-anim {
            0%, 100% { opacity: 1; } 50% { opacity: 0.3; }
          }
          .bce-net-label { font-weight: 600; color: var(--accent-primary, #00d4ff); }
          .bce-net-stat { color: var(--text-secondary, #888); }
          .bce-net-stat strong { color: var(--text-primary, #e0e0e0); }
          .bce-chain-scroll {
            display: flex; align-items: center; padding: 1rem;
            overflow-x: auto; gap: 0; flex-shrink: 0; min-height: 130px;
            scrollbar-width: thin;
          }
          .bce-block-wrapper { display: flex; align-items: center; flex-shrink: 0; }
          .bce-chain-link { flex-shrink: 0; display: flex; align-items: center; }
          .bce-block {
            width: 140px; padding: 0.65rem; border-radius: var(--radius-md, 8px);
            background: linear-gradient(135deg, rgba(0,212,255,0.08), rgba(128,0,255,0.08));
            border: 1px solid var(--border, #2a2a3a); cursor: pointer;
            transition: all 0.25s; flex-shrink: 0;
          }
          .bce-block:hover {
            border-color: var(--accent-primary, #00d4ff);
            box-shadow: 0 0 12px rgba(0,212,255,0.2);
            transform: translateY(-2px);
          }
          .bce-block-idx {
            font-weight: 700; font-size: 0.9rem;
            color: var(--accent-primary, #00d4ff); margin-bottom: 0.25rem;
          }
          .bce-block-hash {
            font-family: var(--font-mono, monospace); font-size: 0.65rem;
            color: var(--text-secondary, #888); word-break: break-all; margin-bottom: 0.2rem;
          }
          .bce-block-txcount { font-size: 0.7rem; color: var(--text-secondary, #888); }
          .bce-block-time { font-size: 0.65rem; color: var(--text-secondary, #666); margin-top: 0.15rem; }
          .bce-block-new { animation: bce-block-pop 0.5s ease-out; }
          @keyframes bce-block-pop {
            0% { transform: scale(0.7); opacity: 0; }
            60% { transform: scale(1.05); }
            100% { transform: scale(1); opacity: 1; }
          }
          .bce-block-detail {
            flex: 1; padding: 1rem; overflow: auto;
            border-top: 1px solid var(--border, #2a2a3a);
          }
          .bce-detail-placeholder {
            text-align: center; padding: 2rem; opacity: 0.4; font-size: 0.85rem;
          }
          .bce-detail-grid { display: flex; flex-direction: column; gap: 0.4rem; }
          .bce-detail-row {
            display: flex; gap: 1rem; padding: 0.35rem 0;
            border-bottom: 1px solid rgba(255,255,255,0.04); font-size: 0.8rem;
          }
          .bce-dlabel { width: 110px; flex-shrink: 0; color: var(--text-secondary, #888); font-weight: 600; }
          .bce-dval { flex: 1; word-break: break-all; }
          .bce-mono { font-family: var(--font-mono, monospace); font-size: 0.75rem; }

          /* ── Wallet ───────────────────── */
          .bce-wallet { padding: 1rem; display: flex; flex-direction: column; gap: 1rem; }
          .bce-wallet-card {
            background: linear-gradient(135deg, rgba(0,212,255,0.1), rgba(128,0,255,0.12));
            border: 1px solid var(--border, #2a2a3a); border-radius: var(--radius-md, 8px);
            padding: 1.2rem;
          }
          .bce-wallet-header { display: flex; align-items: center; gap: 1rem; margin-bottom: 0.8rem; }
          .bce-wallet-icon { font-size: 2rem; color: var(--accent-primary, #00d4ff); }
          .bce-wallet-label { font-size: 0.75rem; color: var(--text-secondary, #888); }
          .bce-wallet-balance { font-size: 1.6rem; font-weight: 700; color: var(--text-primary, #fff); }
          .bce-wallet-usd { font-size: 0.8rem; color: var(--text-secondary, #888); }
          .bce-wallet-addr {
            display: flex; align-items: center; gap: 0.5rem;
            padding: 0.5rem 0.75rem; background: rgba(0,0,0,0.25);
            border-radius: var(--radius-md, 6px); font-size: 0.8rem; margin-bottom: 0.8rem;
          }
          .bce-copy-btn {
            background: none; border: none; cursor: pointer;
            color: var(--text-secondary, #888); font-size: 0.85rem;
          }
          .bce-wallet-actions { display: flex; gap: 0.5rem; }
          .bce-btn {
            padding: 0.45rem 1rem; border: none; border-radius: var(--radius-md, 6px);
            cursor: pointer; font-size: 0.8rem; font-weight: 600;
            transition: all 0.2s; font-family: inherit;
          }
          .bce-btn-send { background: var(--accent-primary, #00d4ff); color: #000; }
          .bce-btn-send:hover { filter: brightness(1.15); }
          .bce-btn-recv { background: rgba(0,255,136,0.2); color: #00ff88; border: 1px solid rgba(0,255,136,0.3); }
          .bce-btn-recv:hover { background: rgba(0,255,136,0.3); }
          .bce-btn-swap { background: rgba(128,0,255,0.2); color: #b080ff; border: 1px solid rgba(128,0,255,0.3); }
          .bce-btn-swap:hover { background: rgba(128,0,255,0.3); }
          .bce-btn-cancel { background: rgba(255,255,255,0.08); color: var(--text-secondary, #888); }
          .bce-btn-cancel:hover { background: rgba(255,255,255,0.15); }

          .bce-wallet-tokens { }
          .bce-section-title {
            font-size: 0.8rem; font-weight: 700; margin-bottom: 0.5rem;
            color: var(--text-secondary, #888); text-transform: uppercase; letter-spacing: 0.5px;
          }
          .bce-token-list { display: flex; flex-direction: column; }
          .bce-token-row {
            display: flex; justify-content: space-between; padding: 0.45rem 0.5rem;
            border-bottom: 1px solid rgba(255,255,255,0.04); font-size: 0.8rem;
          }
          .bce-token-sym { font-weight: 700; min-width: 60px; }
          .bce-token-usd { color: var(--text-secondary, #888); }

          .bce-wallet-history { }
          .bce-tx-list { display: flex; flex-direction: column; gap: 0.3rem; }
          .bce-tx-row {
            display: flex; align-items: center; gap: 0.6rem; padding: 0.45rem 0.5rem;
            border-radius: var(--radius-md, 6px); background: rgba(255,255,255,0.02);
            transition: background 0.15s;
          }
          .bce-tx-row:hover { background: rgba(255,255,255,0.05); }
          .bce-tx-icon {
            width: 28px; height: 28px; border-radius: 50%; display: flex;
            align-items: center; justify-content: center; font-size: 0.85rem; flex-shrink: 0;
          }
          .bce-tx-sent { background: rgba(255,100,100,0.15); color: #ff6464; }
          .bce-tx-received { background: rgba(0,255,136,0.15); color: #00ff88; }
          .bce-tx-swap { background: rgba(128,0,255,0.15); color: #b080ff; }
          .bce-tx-contractcall { background: rgba(255,200,0,0.15); color: #ffc800; }
          .bce-tx-info { flex: 1; min-width: 0; }
          .bce-tx-type { font-size: 0.8rem; font-weight: 600; }
          .bce-tx-hash { font-family: var(--font-mono, monospace); font-size: 0.65rem; color: var(--text-secondary, #888); }
          .bce-tx-right { text-align: right; flex-shrink: 0; }
          .bce-tx-amount { font-size: 0.8rem; font-weight: 600; }
          .bce-tx-status { font-size: 0.65rem; }
          .bce-status-confirmed { color: #00ff88; }
          .bce-status-pending { color: #ffc800; }
          .bce-green { color: #00ff88; }

          /* ── Modal ────────────────────── */
          .bce-modal-overlay {
            position: absolute; inset: 0; background: rgba(0,0,0,0.6);
            display: flex; align-items: center; justify-content: center; z-index: 10;
          }
          .bce-modal {
            background: var(--bg-secondary, #111125); border: 1px solid var(--border, #2a2a3a);
            border-radius: var(--radius-md, 10px); padding: 1.2rem; min-width: 280px; max-width: 360px;
          }
          .bce-modal h3 { margin: 0 0 0.8rem 0; font-size: 1rem; }
          .bce-field-label { display: block; font-size: 0.7rem; color: var(--text-secondary, #888); margin: 0.5rem 0 0.25rem; }
          .bce-input {
            width: 100%; padding: 0.45rem 0.6rem; background: rgba(0,0,0,0.3);
            border: 1px solid var(--border, #2a2a3a); border-radius: var(--radius-md, 6px);
            color: var(--text-primary, #e0e0e0); font-family: var(--font-mono, monospace);
            font-size: 0.8rem; outline: none; box-sizing: border-box;
          }
          .bce-input:focus { border-color: var(--accent-primary, #00d4ff); }
          .bce-modal-actions { display: flex; gap: 0.5rem; margin-top: 1rem; }
          .bce-recv-addr {
            padding: 0.6rem; background: rgba(0,0,0,0.3); border-radius: var(--radius-md, 6px);
            font-size: 0.7rem; word-break: break-all; margin: 0.5rem 0;
          }
          .bce-qr-placeholder {
            width: 120px; height: 120px; margin: 0.8rem auto;
            display: flex; align-items: center; justify-content: center;
            border: 1px dashed var(--border, #2a2a3a); border-radius: var(--radius-md, 6px);
            font-size: 0.75rem; color: var(--text-secondary, #666);
          }
          .bce-swap-row { display: flex; gap: 0.4rem; }
          .bce-swap-row select { width: 90px; }

          /* ── Contracts ────────────────── */
          .bce-contracts { display: flex; height: 100%; }
          .bce-contracts-sidebar {
            width: 180px; flex-shrink: 0; border-right: 1px solid var(--border, #2a2a3a);
            padding: 0.5rem; display: flex; flex-direction: column; gap: 0.25rem;
            background: var(--bg-secondary, #111125); overflow-y: auto;
          }
          .bce-contract-item {
            padding: 0.5rem 0.7rem; background: none; border: none; border-radius: var(--radius-md, 6px);
            color: var(--text-secondary, #888); font-size: 0.8rem; cursor: pointer;
            text-align: left; transition: all 0.15s; font-family: inherit;
          }
          .bce-contract-item:hover { background: rgba(255,255,255,0.05); color: var(--text-primary, #e0e0e0); }
          .bce-contract-item.active {
            background: rgba(0,212,255,0.1); color: var(--accent-primary, #00d4ff); font-weight: 600;
          }
          .bce-contracts-main { flex: 1; overflow: auto; padding: 1rem; }
          .bce-contract-view {}
          .bce-contract-name { margin: 0 0 0.3rem 0; font-size: 1.1rem; color: var(--accent-primary, #00d4ff); }
          .bce-contract-desc { font-size: 0.8rem; color: var(--text-secondary, #888); margin: 0 0 1rem 0; }
          .bce-code-block {
            background: rgba(0,0,0,0.4); border: 1px solid var(--border, #2a2a3a);
            border-radius: var(--radius-md, 8px); padding: 1rem; overflow: auto;
            font-family: var(--font-mono, monospace); font-size: 0.72rem;
            line-height: 1.55; white-space: pre; tab-size: 4; color: #c8d0e0;
          }
          .bce-hl-keyword { color: #ff79c6; font-weight: 600; }
          .bce-hl-type { color: #8be9fd; }
          .bce-hl-string { color: #f1fa8c; }
          .bce-hl-comment { color: #6272a4; font-style: italic; }
          .bce-hl-literal { color: #bd93f9; }

          /* ── DeFi ─────────────────────── */
          .bce-defi { padding: 1rem; display: flex; flex-direction: column; gap: 1rem; }
          .bce-defi-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.6rem; }
          .bce-stat-card {
            padding: 0.8rem; border-radius: var(--radius-md, 8px);
            background: var(--bg-secondary, #111125); border: 1px solid var(--border, #2a2a3a);
          }
          .bce-stat-label { font-size: 0.7rem; color: var(--text-secondary, #888); margin-bottom: 0.25rem; }
          .bce-stat-value { font-size: 1.15rem; font-weight: 700; }
          .bce-stat-change { font-size: 0.7rem; margin-top: 0.15rem; }
          .bce-defi-charts { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; }
          .bce-chart-box {
            background: var(--bg-secondary, #111125); border: 1px solid var(--border, #2a2a3a);
            border-radius: var(--radius-md, 8px); padding: 0.75rem; overflow: hidden;
          }
          .bce-chart-title { font-size: 0.75rem; font-weight: 600; margin-bottom: 0.4rem; color: var(--text-secondary, #888); }
          .bce-chart-box canvas { width: 100%; height: auto; }
          .bce-defi-pools { }
          .bce-pool-header, .bce-pool-row {
            display: grid; grid-template-columns: 1.5fr 1fr 0.7fr 1fr; gap: 0.5rem;
            padding: 0.4rem 0.5rem; font-size: 0.8rem;
          }
          .bce-pool-header {
            font-weight: 700; color: var(--text-secondary, #888); font-size: 0.7rem;
            text-transform: uppercase; letter-spacing: 0.5px;
            border-bottom: 1px solid var(--border, #2a2a3a);
          }
          .bce-pool-row { border-bottom: 1px solid rgba(255,255,255,0.03); }
          .bce-pool-row:hover { background: rgba(255,255,255,0.03); }
          .bce-pool-name { font-weight: 600; }

          /* ── My Projects ──────────────── */
          .bce-myprojects {
            padding: 1rem; display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 0.8rem;
          }
          .bce-project-card {
            background: var(--bg-secondary, #111125); border: 1px solid var(--border, #2a2a3a);
            border-radius: var(--radius-md, 8px); padding: 1rem;
            transition: all 0.2s;
          }
          .bce-project-card:hover {
            border-color: var(--accent-primary, #00d4ff);
            box-shadow: 0 0 16px rgba(0,212,255,0.1);
            transform: translateY(-2px);
          }
          .bce-project-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.4rem; }
          .bce-project-header h3 { margin: 0; font-size: 0.95rem; }
          .bce-project-links { display: flex; gap: 0.4rem; flex-shrink: 0; }
          .bce-proj-link {
            font-size: 0.7rem; padding: 0.2rem 0.5rem;
            border-radius: var(--radius-md, 4px); border: 1px solid var(--border, #2a2a3a);
            color: var(--accent-primary, #00d4ff); text-decoration: none;
            transition: all 0.15s;
          }
          .bce-proj-link:hover { background: rgba(0,212,255,0.1); }
          .bce-project-desc { font-size: 0.78rem; color: var(--text-secondary, #888); line-height: 1.45; margin: 0 0 0.6rem 0; }
          .bce-project-tech { display: flex; flex-wrap: wrap; gap: 0.3rem; }
          .bce-tech-tag {
            font-size: 0.65rem; padding: 0.15rem 0.45rem;
            background: rgba(0,212,255,0.08); color: var(--accent-secondary, #b080ff);
            border-radius: var(--radius-md, 4px); border: 1px solid rgba(128,0,255,0.15);
          }
        `;
      }

      // ── Initial render ───────────────────────────────────────
      renderTab();

      this.instances[winId] = state;
    },

    destroy(winId) {
      const inst = this.instances[winId];
      if (inst) {
        inst.intervals.forEach(id => clearInterval(id));
        if (inst.animFrame) cancelAnimationFrame(inst.animFrame);
        delete this.instances[winId];
      }
    }
  };
})();
