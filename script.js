/**
 * script.js – AVL Tree Visualizer
 *
 * Primary mode  : POST requests to the Java servlet at /avl
 * Fallback mode : Pure JS AVL implementation used when the
 *                 servlet is unreachable (e.g. opening index.html
 *                 directly from the file system).
 *
 * The frontend always talks through the `api` object, which
 * automatically selects the right mode.
 */

/* ═══════════════════════════════════════════════════════════════════
   PART 1 – Pure-JS AVL Tree (fallback / standalone mode)
═══════════════════════════════════════════════════════════════════ */

class AVLNodeJS {
    constructor(value) {
        this.value = value;
        this.height = 1;
        this.left = null;
        this.right = null;
    }
}

class AVLTreeJS {
    constructor() { this.root = null; this.lastRotation = 'None'; this.lastOperation = ''; }

    /* ── helpers ── */
    _h(n) { return n ? n.height : 0; }
    _upd(n) { if (n) n.height = 1 + Math.max(this._h(n.left), this._h(n.right)); }
    _bf(n) { return n ? this._h(n.left) - this._h(n.right) : 0; }

    /* ── rotations ── */
    _rotR(y) {
        const x = y.left, T2 = x.right;
        x.right = y; y.left = T2;
        this._upd(y); this._upd(x);
        this.lastRotation = 'LL (Right Rotation)';
        return x;
    }
    _rotL(x) {
        const y = x.right, T2 = y.left;
        y.left = x; x.right = T2;
        this._upd(x); this._upd(y);
        this.lastRotation = 'RR (Left Rotation)';
        return y;
    }
    _rotLR(n) { n.left = this._rotL(n.left); this.lastRotation = 'LR (Left-Right Rotation)'; return this._rotR(n); }
    _rotRL(n) { n.right = this._rotR(n.right); this.lastRotation = 'RL (Right-Left Rotation)'; return this._rotL(n); }

    _balance(n) {
        if (!n) return null;
        this._upd(n);
        const bf = this._bf(n);
        if (bf > 1 && this._bf(n.left) >= 0) return this._rotR(n);
        if (bf > 1 && this._bf(n.left) < 0) return this._rotLR(n);
        if (bf < -1 && this._bf(n.right) <= 0) return this._rotL(n);
        if (bf < -1 && this._bf(n.right) > 0) return this._rotRL(n);
        return n;
    }

    /* ── insert ── */
    insert(v) {
        this.lastRotation = 'None';
        this.lastOperation = 'Insert ' + v;
        this.root = this._ins(this.root, v);
    }
    _ins(n, v) {
        if (!n) return new AVLNodeJS(v);
        if (v < n.value) n.left = this._ins(n.left, v);
        else if (v > n.value) n.right = this._ins(n.right, v);
        else return n; // duplicate
        return this._balance(n);
    }

    /* ── delete ── */
    delete(v) {
        if (!this.search(v)) return false;
        this.lastRotation = 'None';
        this.lastOperation = 'Delete ' + v;
        this.root = this._del(this.root, v);
        return true;
    }
    _del(n, v) {
        if (!n) return null;
        if (v < n.value) n.left = this._del(n.left, v);
        else if (v > n.value) n.right = this._del(n.right, v);
        else {
            if (!n.left) return n.right;
            if (!n.right) return n.left;
            let s = n.right;
            while (s.left) s = s.left;
            n.value = s.value;
            n.right = this._del(n.right, s.value);
        }
        return this._balance(n);
    }

    /* ── search ── */
    search(v) {
        this.lastOperation = 'Search ' + v;
        return this._srch(this.root, v);
    }
    _srch(n, v) {
        if (!n) return false;
        if (n.value === v) return true;
        return v < n.value ? this._srch(n.left, v) : this._srch(n.right, v);
    }

    /* ── stats ── */
    getHeight() { return this._h(this.root); }
    getBF() { return this._bf(this.root); }
    countNodes() { return this._cnt(this.root); }
    _cnt(n) { return n ? 1 + this._cnt(n.left) + this._cnt(n.right) : 0; }
    countLeaf() { return this._leaf(this.root); }
    _leaf(n) { if (!n) return 0; if (!n.left && !n.right) return 1; return this._leaf(n.left) + this._leaf(n.right); }
    sum() { return this._sum(this.root); }
    _sum(n) { return n ? n.value + this._sum(n.left) + this._sum(n.right) : 0; }

    /* ── traversals ── */
    inorder() { const a = []; this._ino(this.root, a); return a.join(' '); }
    _ino(n, a) { if (!n) return; this._ino(n.left, a); a.push(n.value); this._ino(n.right, a); }
    preorder() { const a = []; this._pre(this.root, a); return a.join(' '); }
    _pre(n, a) { if (!n) return; a.push(n.value); this._pre(n.left, a); this._pre(n.right, a); }
    postorder() { const a = []; this._post(this.root, a); return a.join(' '); }
    _post(n, a) { if (!n) return; this._post(n.left, a); this._post(n.right, a); a.push(n.value); }

    /* ── reset ── */
    reset() { this.root = null; this.lastRotation = 'None'; this.lastOperation = 'Reset'; }

    /* ── serialise to the same JSON shape the servlet returns ── */
    toJSON() {
        return {
            success: true,
            tree: this._nodeJSON(this.root),
            height: this.getHeight(),
            balanceFactor: this.getBF(),
            totalNodes: this.countNodes(),
            leafNodes: this.countLeaf(),
            sum: this.sum(),
            inorder: this.inorder(),
            preorder: this.preorder(),
            postorder: this.postorder(),
            lastRotation: this.lastRotation,
            lastOperation: this.lastOperation
        };
    }
    _nodeJSON(n) {
        if (!n) return null;
        return {
            value: n.value,
            height: n.height,
            bf: this._bf(n),
            left: this._nodeJSON(n.left),
            right: this._nodeJSON(n.right)
        };
    }
}

/* ═══════════════════════════════════════════════════════════════════
   PART 2 – API layer (servlet or JS fallback)
═══════════════════════════════════════════════════════════════════ */

const SERVLET_URL = 'avl'; // relative URL → works when deployed to Tomcat
let useServlet = false;      // detected at first request
let servletChecked = false;

// Shared JS-tree instance (used in fallback mode)
const jsTree = new AVLTreeJS();

const api = {
    async call(action, value) {
        // First call: probe the servlet
        if (!servletChecked) {
            servletChecked = true;
            try {
                const probe = await fetch(SERVLET_URL, { method: 'GET' });
                useServlet = probe.ok;
            } catch (_) {
                useServlet = false;
            }
        }

        if (useServlet) return api._servlet(action, value);
        return api._local(action, value);
    },

    /* ── Servlet path ── */
    async _servlet(action, value) {
        const body = new URLSearchParams({ action });
        if (value !== undefined && value !== null) body.append('value', value);
        const resp = await fetch(SERVLET_URL, { method: 'POST', body });
        if (!resp.ok) throw new Error('Server error ' + resp.status);
        return resp.json();
    },

    /* ── JS fallback path ── */
    _local(action, value) {
        let success = true, message = 'OK', found;

        switch (action) {
            case 'insert':
                jsTree.insert(value);
                message = 'Inserted ' + value;
                break;
            case 'delete':
                success = jsTree.delete(value);
                message = success ? 'Deleted ' + value : 'Value ' + value + ' not found in the tree.';
                break;
            case 'search':
                found = jsTree.search(value);
                message = found
                    ? 'Value ' + value + ' found in the tree! ✓'
                    : 'Value ' + value + ' not found in the tree.';
                break;
            case 'reset':
                jsTree.reset();
                message = 'Tree has been reset.';
                break;
            default:
                success = false; message = 'Unknown action';
        }

        const data = jsTree.toJSON();
        return { ...data, success, message, found };
    }
};

/* ═══════════════════════════════════════════════════════════════════
   PART 3 – SVG Renderer
═══════════════════════════════════════════════════════════════════ */

const NODE_R = 24;   // circle radius
const H_GAP = 58;   // horizontal gap between sibling subtrees
const V_GAP = 72;   // vertical gap between levels

let highlightValue = null;  // value to glow after search
let highlightType = null;  // 'found' | 'notfound'
let newestValue = null;  // value just inserted (gets 'new' style)

/* ── Layout engine: compute (x,y) for every node recursively ── */
function layoutTree(node, depth, counter) {
    if (!node) return null;
    const left = layoutTree(node.left, depth + 1, counter);
    const cx = counter.x;
    counter.x += H_GAP;
    const right = layoutTree(node.right, depth + 1, counter);
    return {
        ...node,
        cx,
        cy: 48 + depth * V_GAP,
        left,
        right
    };
}

/* ── Draw ── */
function renderTree(treeData, searchVal, searchFound) {
    const g = document.getElementById('treeGroup');
    const emptyState = document.getElementById('emptyState');
    g.innerHTML = '';

    if (!treeData) {
        emptyState.classList.remove('hidden');
        return;
    }
    emptyState.classList.add('hidden');

    const layout = layoutTree(treeData, 0, { x: 0 });

    // Collect all nodes for bounding-box calculation
    const nodes = [];
    (function collect(n) {
        if (!n) return;
        nodes.push(n);
        collect(n.left);
        collect(n.right);
    })(layout);

    if (!nodes.length) { emptyState.classList.remove('hidden'); return; }

    // Centre the tree horizontally in the SVG wrapper
    const wrapper = document.getElementById('svgWrapper');
    const svgW = wrapper.clientWidth || 800;
    const svgH = wrapper.clientHeight || 600;
    const minX = Math.min(...nodes.map(n => n.cx));
    const maxX = Math.max(...nodes.map(n => n.cx));
    const treeW = maxX - minX;
    const offsetX = (svgW - treeW) / 2 - minX;

    // Draw edges first (appear behind nodes)
    (function drawEdges(n) {
        if (!n) return;
        if (n.left) drawEdge(g, n.cx + offsetX, n.cy, n.left.cx + offsetX, n.left.cy);
        if (n.right) drawEdge(g, n.cx + offsetX, n.cy, n.right.cx + offsetX, n.right.cy);
        drawEdges(n.left);
        drawEdges(n.right);
    })(layout);

    // Draw nodes
    (function drawNodes(n) {
        if (!n) return;
        drawNode(g, n, offsetX, searchVal, searchFound);
        drawNodes(n.left);
        drawNodes(n.right);
    })(layout);
}

function drawEdge(g, x1, y1, x2, y2) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1); line.setAttribute('y1', y1);
    line.setAttribute('x2', x2); line.setAttribute('y2', y2);
    line.setAttribute('class', 'tree-edge');
    g.appendChild(line);
}

function drawNode(g, node, offsetX, searchVal, searchFound) {
    const cx = node.cx + offsetX;
    const cy = node.cy;
    const bf = node.bf;

    // Group for easy animation
    const grp = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    grp.setAttribute('transform', `translate(${cx},${cy})`);

    let circleClass = 'node-circle';
    if (node.value === newestValue) circleClass += ' node-new node-enter';
    if (searchVal !== null && node.value === searchVal) {
        circleClass += searchFound ? ' node-found' : ' node-search';
    }

    // Circle
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('r', NODE_R);
    circle.setAttribute('class', circleClass);
    grp.appendChild(circle);

    // Value label
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('class', 'node-label');
    label.textContent = node.value;
    grp.appendChild(label);

    // Balance factor badge (above-right)
    const bfClass = bf === 0
        ? 'node-bf bf-color-ok'
        : Math.abs(bf) === 1
            ? 'node-bf bf-color-warn'
            : 'node-bf bf-color-bad';

    const bfText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    bfText.setAttribute('class', bfClass);
    bfText.setAttribute('x', NODE_R + 2);
    bfText.setAttribute('y', -NODE_R + 2);
    bfText.textContent = (bf > 0 ? '+' : '') + bf;
    grp.appendChild(bfText);

    g.appendChild(grp);
}

/* ═══════════════════════════════════════════════════════════════════
   PART 4 – Pan & Zoom
═══════════════════════════════════════════════════════════════════ */

let panX = 0, panY = 0, scale = 1;
let dragging = false, lastMX = 0, lastMY = 0;

function applyTransform() {
    document.getElementById('treeGroup')
        .setAttribute('transform', `translate(${panX},${panY}) scale(${scale})`);
}

function zoom(factor) {
    const wrapper = document.getElementById('svgWrapper');
    const cx = wrapper.clientWidth / 2;
    const cy = wrapper.clientHeight / 2;
    panX = cx + (panX - cx) * factor;
    panY = cy + (panY - cy) * factor;
    scale *= factor;
    applyTransform();
}

function fitTree() {
    panX = 0; panY = 0; scale = 1;
    applyTransform();
    // Re-render to recompute centred layout
    renderTree(lastTreeData, lastSearchVal, lastSearchFound);
}

// Drag-to-pan
const svg = document.getElementById('treeSvg');
svg.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    dragging = true; lastMX = e.clientX; lastMY = e.clientY;
});
window.addEventListener('mousemove', e => {
    if (!dragging) return;
    panX += e.clientX - lastMX;
    panY += e.clientY - lastMY;
    lastMX = e.clientX; lastMY = e.clientY;
    applyTransform();
});
window.addEventListener('mouseup', () => dragging = false);

// Scroll-to-zoom
svg.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.1 : 0.91);
}, { passive: false });

/* ═══════════════════════════════════════════════════════════════════
   PART 5 – UI updates
═══════════════════════════════════════════════════════════════════ */

let lastTreeData = null;
let lastSearchVal = null;
let lastSearchFound = null;

function updateUI(data, action, inputVal) {
    lastTreeData = data.tree || null;
    lastSearchVal = action === 'search' ? inputVal : null;
    lastSearchFound = data.found;

    // Stats
    document.getElementById('statHeight').textContent = data.height ?? '—';
    document.getElementById('statBF').textContent = data.balanceFactor ?? '—';
    document.getElementById('statTotal').textContent = data.totalNodes ?? 0;
    document.getElementById('statLeaf').textContent = data.leafNodes ?? 0;
    document.getElementById('statSum').textContent = data.sum ?? 0;
    document.getElementById('statOp').textContent = data.lastOperation || '—';

    // Traversals
    document.getElementById('travInorder').textContent = data.inorder || '(empty)';
    document.getElementById('travPreorder').textContent = data.preorder || '(empty)';
    document.getElementById('travPostorder').textContent = data.postorder || '(empty)';

    // Rotation badge
    const badge = document.getElementById('rotationBadge');
    badge.textContent = data.lastRotation || 'No Rotation';
    badge.classList.toggle('active', data.lastRotation !== 'None');

    // Status banner
    setStatus(data.success, data.message, action, data.found);

    // Re-render SVG
    renderTree(lastTreeData, lastSearchVal, lastSearchFound);
}

function setStatus(success, message, action, found) {
    const banner = document.getElementById('statusBanner');
    const icon = document.getElementById('statusIcon');
    const text = document.getElementById('statusText');

    banner.className = 'status-banner';
    if (!success) {
        banner.classList.add('error');
        icon.textContent = '❌';
    } else if (action === 'search') {
        banner.classList.add(found ? 'found' : 'notfound');
        icon.textContent = found ? '✅' : '🔍';
    } else {
        banner.classList.add('success');
        icon.textContent = action === 'reset' ? '↺' : '✅';
    }
    text.textContent = message;
}

/* ═══════════════════════════════════════════════════════════════════
   PART 6 – Action handler (called from HTML buttons)
═══════════════════════════════════════════════════════════════════ */

async function handleAction(action) {
    const inputEl = document.getElementById('nodeValue');
    const raw = inputEl.value.trim();

    // Validate input (not needed for reset)
    if (action !== 'reset') {
        if (raw === '') {
            flashInput(inputEl);
            setStatus(false, 'Please enter a number first.', action, false);
            return;
        }
        const num = parseInt(raw, 10);
        if (isNaN(num) || String(num) !== raw) {
            flashInput(inputEl);
            setStatus(false, 'Please enter a valid integer.', action, false);
            return;
        }
    }

    const value = action !== 'reset' ? parseInt(raw, 10) : undefined;

    // Track newest inserted node for visual highlight
    newestValue = action === 'insert' ? value : null;

    // Show loader
    const overlay = document.getElementById('loaderOverlay');
    overlay.classList.add('active');
    setButtons(true);

    try {
        const data = await api.call(action, value);
        updateUI(data, action, value);
        if (action !== 'search') inputEl.value = '';
    } catch (err) {
        setStatus(false, '⚠️ Request failed: ' + err.message, action, false);
    } finally {
        overlay.classList.remove('active');
        setButtons(false);
        if (action !== 'search') inputEl.focus();
    }
}

function setButtons(disabled) {
    ['btnInsert', 'btnDelete', 'btnSearch', 'btnReset'].forEach(id => {
        document.getElementById(id).disabled = disabled;
    });
}

function flashInput(el) {
    el.style.borderColor = 'var(--danger)';
    el.style.boxShadow = '0 0 0 3px rgba(248,113,113,0.2)';
    setTimeout(() => { el.style.borderColor = ''; el.style.boxShadow = ''; }, 1000);
    el.focus();
}

/* ── Keyboard shortcut: Enter → Insert ── */
document.getElementById('nodeValue').addEventListener('keydown', e => {
    if (e.key === 'Enter') handleAction('insert');
    if (e.key === 'Delete') handleAction('delete');
});
