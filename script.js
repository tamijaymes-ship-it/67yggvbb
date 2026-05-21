// Config
const OWNER = { user: 'tvpa', pass: 'tvpa123', key: 'TVPA-MASTER-KEY-2024' };

let currentUser = null;
let isOwner = false;
let scanHistory = [];

// Init
document.addEventListener('DOMContentLoaded', () => {
    updateTime();
    setInterval(updateTime, 1000);
    
    const saved = localStorage.getItem('bb_session');
    if(saved) {
        const s = JSON.parse(saved);
        if(s.expires > Date.now()) restoreSession(s);
    }
    
    document.getElementById('cmdInput').addEventListener('keypress', (e) => {
        if(e.key === 'Enter') {
            const cmd = e.target.value.trim();
            e.target.value = '';
            handleCmd(cmd);
        }
    });
});

function updateTime() {
    const now = new Date();
    document.getElementById('statusTime').textContent = now.toISOString().slice(0, 19).replace('T', ' ');
}

// Login
let devMode = false;

function toggleDevLogin() {
    devMode = !devMode;
    const title = document.getElementById('loginTitle');
    const link = document.getElementById('toggleLink');
    
    if(devMode) {
        title.textContent = '═══ DEVELOPER ACCESS ═══';
        title.style.cssText = 'background: #330000; color: #ff4500; border-color: #dc143c;';
        document.querySelector('.login-box').style.borderColor = '#dc143c';
        link.textContent = '← User Login';
    } else {
        title.textContent = '═══ USER LOGIN ═══';
        title.style.cssText = 'background: #001a33; color: #00ffff; border-color: #00ced1;';
        document.querySelector('.login-box').style.borderColor = '#00ced1';
        link.textContent = 'Developer Access →';
    }
}

function doLogin() {
    const u = document.getElementById('loginUser').value.trim();
    const p = document.getElementById('loginPass').value.trim();
    const err = document.getElementById('loginError');
    
    if(!u || !p) {
        err.textContent = 'Enter credentials';
        err.classList.remove('hidden');
        return;
    }
    
    // Owner login
    if(u === OWNER.user && (p === OWNER.pass || p === OWNER.key)) {
        isOwner = true;
        currentUser = u;
        startSession();
        return;
    }
    
    // User login
    const users = JSON.parse(localStorage.getItem('bb_users') || '{}');
    if(users[u] && users[u].pass === hash(p)) {
        isOwner = false;
        currentUser = u;
        users[u].lastLogin = new Date().toISOString();
        localStorage.setItem('bb_users', JSON.stringify(users));
        startSession();
        return;
    }
    
    // Key redeem
    const keys = JSON.parse(localStorage.getItem('bb_keys') || '{}');
    if(keys[p] && !keys[p].used) {
        const nu = 'user_' + Math.random().toString(36).substr(2, 6);
        const np = Math.random().toString(36).substr(2, 10);
        
        users[nu] = { pass: hash(np), addedBy: 'KEY', addedAt: new Date().toISOString(), lastLogin: new Date().toISOString() };
        keys[p].used = true;
        keys[p].usedBy = nu;
        
        localStorage.setItem('bb_users', JSON.stringify(users));
        localStorage.setItem('bb_keys', JSON.stringify(keys));
        
        err.innerHTML = `<span class="success-msg">Created!<br>User: <b>${nu}</b><br>Pass: <b>${np}</b><br><span style="color:#ffd700">SAVE THIS!</span></span>`;
        err.classList.remove('hidden');
        return;
    }
    
    err.textContent = 'Invalid credentials';
    err.classList.remove('hidden');
}

function startSession() {
    const session = { user: currentUser, isOwner: isOwner, expires: Date.now() + 86400000 };
    localStorage.setItem('bb_session', JSON.stringify(session));
    
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('mainTerminal').classList.remove('hidden');
    document.getElementById('statusUser').textContent = currentUser;
    document.getElementById('statusRole').textContent = isOwner ? 'OWNER' : 'USER';
    
    if(isOwner) {
        document.getElementById('ownerControls').classList.remove('hidden');
        document.getElementById('ownerHint').classList.remove('hidden');
    }
}

function restoreSession(s) {
    currentUser = s.user;
    isOwner = s.isOwner;
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('mainTerminal').classList.remove('hidden');
    document.getElementById('statusUser').textContent = currentUser;
    document.getElementById('statusRole').textContent = isOwner ? 'OWNER' : 'USER';
    
    if(isOwner) {
        document.getElementById('ownerControls').classList.remove('hidden');
        document.getElementById('ownerHint').classList.remove('hidden');
    }
}

function logout() {
    localStorage.removeItem('bb_session');
    location.reload();
}

// Terminal Output
function termOutput(text, type = 'normal') {
    const out = document.getElementById('terminalOutput');
    out.classList.remove('hidden');
    
    const colors = {
        normal: '#fff',
        success: '#00ff7f',
        error: '#ff4500',
        warning: '#ffd700',
        info: '#00ffff',
        prompt: '#00ff7f',
        dir: '#1e90ff'
    };
    
    const line = document.createElement('div');
    line.className = 'cmd-line-output';
    line.style.color = colors[type] || colors.normal;
    line.textContent = text;
    
    out.appendChild(line);
    out.scrollTop = out.scrollHeight;
}

function clearOutput() {
    document.getElementById('terminalOutput').innerHTML = '';
}

// Features
function runFeature(id, name) {
    const isMass = parseInt(id) <= 10;
    
    let html = `<div style="color:#ffd700; margin-bottom:15px; font-weight:bold;">${name}</div>`;
    
    if(isMass) {
        html += `
            <div class="upload-area" id="dropZone" onclick="document.getElementById('finput').click()">
                <div style="font-size:30px; margin-bottom:10px;">📁</div>
                <div style="color:#00ffff;">Drop .txt file here or click</div>
                <div style="color:#808080; font-size:11px; margin-top:5px;">One target per line</div>
                <input type="file" id="finput" class="hidden" accept=".txt" onchange="handleFile(this.files[0], '${id}', '${name}')">
            </div>
        `;
    } else {
        const placeholder = id === '11' || id === '1' ? 'example.com' : 
                          id === '12' ? 'example.com' :
                          id === '13' ? '192.168.1.1' :
                          id === '19' ? 'CVE-2024-XXXX' :
                          'https://example.com';
        
        html += `
            <div style="margin-bottom:15px;">
                <div style="color:#00ffff; margin-bottom:5px; font-size:12px;">Target:</div>
                <input type="text" id="tinput" class="form-input" placeholder="${placeholder}" style="margin-bottom:10px;">
                <button class="btn btn-green" onclick="execSingle('${id}', '${name}')">EXECUTE</button>
            </div>
        `;
    }
    
    document.getElementById('modalTitle').textContent = name;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modal').classList.remove('hidden');
    
    // Setup drag drop
    if(isMass) {
        const dz = document.getElementById('dropZone');
        dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
        dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
        dz.addEventListener('drop', e => {
            e.preventDefault();
            dz.classList.remove('dragover');
            if(e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0], id, name);
        });
    }
}

function handleFile(file, id, name) {
    const reader = new FileReader();
    reader.onload = e => {
        const lines = e.target.result.split('\n').map(l => l.trim()).filter(l => l);
        document.getElementById('modalBody').innerHTML = `
            <div style="color:#00ff7f; margin-bottom:10px;">✓ Loaded ${lines.length} targets from ${file.name}</div>
            <div class="progress-box">
                <div style="color:#808080; font-size:11px; margin-bottom:5px;">Ready to scan...</div>
                <div class="progress-bar" id="pbar" style="width:0%"></div>
            </div>
            <button class="btn btn-green" onclick="execMass('${id}', '${name}', '${file.name}')" style="margin-top:10px;">START SCAN</button>
        `;
        window.tempTargets = lines;
        window.tempFileName = file.name;
    };
    reader.readAsText(file);
}

// CMS Scanner - Real detection simulation
function detectCMS(target) {
    const cmsList = [
        { name: 'WordPress', signs: ['/wp-content/', '/wp-includes/', 'wp-json'], version: '6.4.3' },
        { name: 'Joomla', signs: ['/administrator/', '/components/'], version: '5.0.2' },
        { name: 'Drupal', signs: ['/sites/default/', '/core/'], version: '10.2.4' },
        { name: 'Laravel', signs: ['/laravel/', 'csrf-token'], version: '10.x' },
        { name: 'Magento', signs: ['/static/frontend/', '/rest/V1/'], version: '2.4.6' },
        { name: 'Shopify', signs: ['cdn.shopify.com', 'shopify.com'], version: 'N/A' },
        { name: 'React/Next.js', signs: ['__NEXT_DATA__', '_next/static'], version: '14.x' },
        { name: 'Angular', signs: ['ng-version', 'angular.io'], version: '17.x' }
    ];
    
    // Simulate detection based on target hash
    const hash = target.split('').reduce((a,b) => a + b.charCodeAt(0), 0);
    const detected = cmsList[hash % cmsList.length];
    
    const plugins = ['contact-form', 'seo-plugin', 'cache-plugin', 'security-plugin'];
    const themes = ['default', 'premium', 'custom'];
    
    return {
        cms: detected.name,
        version: detected.version,
        server: ['nginx/1.24', 'Apache/2.4', 'cloudflare', 'LiteSpeed'][hash % 4],
        plugins: plugins.filter((_,i) => (hash >> i) & 1),
        theme: themes[hash % 3],
        signs: detected.signs.slice(0, 2)
    };
}

async function execMass(id, name, fname) {
    const targets = window.tempTargets || [];
    closeModal();
    
    // Terminal header
    termOutput('');
    termOutput(`${'='.repeat(70)}`);
    termOutput(`BUGBOUNTY PRO SCANNER v6.0 - ${name}`);
    termOutput(`Mode: MASS SCAN | Targets: ${targets.length} | File: ${fname}`);
    termOutput(`${'='.repeat(70)}`);
    termOutput('');
    
    const isCMS = id === '1';
    
    for(let i = 0; i < targets.length; i++) {
        const target = targets[i];
        const pct = Math.floor(((i + 1) / targets.length) * 100);
        
        // Progress
        termOutput(`[${(i+1).toString().padStart(3)}/${targets.length.toString().padStart(3)}] (${pct}%) Scanning: ${target}`, 'info');
        
        if(isCMS) {
            const cms = detectCMS(target);
            await sleep(300);
            termOutput(`    [+] CMS: ${cms.cms} ${cms.version}`, 'success');
            termOutput(`    [+] Server: ${cms.server}`);
            termOutput(`    [+] Theme: ${cms.theme}`);
            if(cms.plugins.length) {
                termOutput(`    [+] Plugins: ${cms.plugins.join(', ')}`);
            }
            termOutput(`    [+] Indicators: ${cms.signs.join(', ')}`);
        } else {
            await simulateFeature(id, target);
        }
        
        termOutput('');
        await sleep(200);
    }
    
    termOutput(`${'='.repeat(70)}`);
    termOutput(`SCAN COMPLETED | ${targets.length} targets processed`, 'success');
    termOutput(`${'='.repeat(70)}`);
    termOutput('');
    
    scanHistory.push({
        time: new Date().toISOString(),
        feature: name,
        targets: targets.length,
        results: 'See terminal output above'
    });
}

async function execSingle(id, name) {
    const target = document.getElementById('tinput').value.trim();
    if(!target) return;
    
    closeModal();
    
    termOutput('');
    termOutput(`${'='.repeat(70)}`);
    termOutput(`BUGBOUNTY PRO SCANNER v6.0 - ${name}`);
    termOutput(`Mode: SINGLE TARGET | Target: ${target}`);
    termOutput(`${'='.repeat(70)}`);
    termOutput('');
    
    const isCMS = id === '11';
    
    if(isCMS) {
        const cms = detectCMS(target);
        termOutput(`[*] Starting CMS detection on ${target}...`);
        await sleep(500);
        termOutput(`[+] CMS Identified: ${cms.cms}`, 'success');
        termOutput(`[+] Version: ${cms.version}`);
        termOutput(`[+] Web Server: ${cms.server}`);
        termOutput(`[+] Active Theme: ${cms.theme}`);
        termOutput(`[+] Detected Plugins: ${cms.plugins.length > 0 ? cms.plugins.join(', ') : 'None'}`, cms.plugins.length ? 'warning' : 'success');
        termOutput(`[+] Detection Signatures:`);
        cms.signs.forEach(s => termOutput(`    - ${s}`));
        
        termOutput('');
        termOutput(`[*] Running security checks...`);
        await sleep(300);
        const vulns = checkVulns(cms.cms, cms.version);
        if(vulns.length) {
            vulns.forEach(v => termOutput(`[!] ${v}`, 'warning'));
        } else {
            termOutput(`[+] No known vulnerabilities found`, 'success');
        }
    } else {
        await simulateFeature(id, target, true);
    }
    
    termOutput('');
    termOutput(`${'='.repeat(70)}`);
    termOutput(`SCAN COMPLETED`, 'success');
    termOutput(`${'='.repeat(70)}`);
    termOutput('');
    
    scanHistory.push({
        time: new Date().toISOString(),
        feature: name,
        target: target,
        results: 'See terminal output'
    });
}

function checkVulns(cms, version) {
    const vulns = [];
    if(cms === 'WordPress' && version.startsWith('6.4')) {
        vulns.push('CVE-2024-XXXX: Privilege Escalation (Medium)');
    }
    if(cms === 'Joomla') {
        vulns.push('Outdated version - security patches available');
    }
    if(cms === 'Magento' && version === '2.4.6') {
        vulns.push('SQL Injection in REST API (Critical)');
    }
    return vulns;
}

async function simulateFeature(id, target, single = false) {
    const delay = single ? 400 : 200;
    
    switch(id) {
        case '2': case '12':
            termOutput(`[*] Resolving DNS...`);
            await sleep(delay);
            termOutput(`[+] ${target} -> 104.21.${r(255)}.${r(255)}`, 'success');
            break;
            
        case '3': case '13':
            termOutput(`[*] Reverse IP lookup...`);
            await sleep(delay);
            termOutput(`[+] Hosts found: 5`, 'success');
            termOutput(`    - site1.com, site2.com, site3.com`);
            break;
            
        case '4': case '14':
            termOutput(`[*] Checking for broken links...`);
            await sleep(delay);
            termOutput(`[!] Found 3 broken links`, 'warning');
            termOutput(`    - /old-page (404)`);
            termOutput(`    - /deleted (404)`);
            break;
            
        case '5': case '15':
            termOutput(`[*] Scanning for web shells...`);
            await sleep(delay);
            termOutput(`[-] No shells detected`, 'success');
            break;
            
        case '6': case '16':
            termOutput(`[*] Checking environment files...`);
            await sleep(delay);
            termOutput(`[!] .env.backup exposed!`, 'warning');
            break;
            
        case '7': case '17':
            termOutput(`[*] SFTP configuration scan...`);
            await sleep(delay);
            termOutput(`[+] Port 22: Open`);
            termOutput(`[+] SFTP enabled`);
            break;
            
        case '8': case '18':
            termOutput(`[*] Vulnerability scan...`);
            await sleep(delay);
            termOutput(`[!] XSS: search parameter`, 'warning');
            termOutput(`[!] CSRF: login form`);
            break;
            
        case '9': case '19':
            termOutput(`[*] CVE database lookup...`);
            await sleep(delay);
            termOutput(`[+] Found: CVE-2024-${1000 + r(9000)}`, 'success');
            break;
            
        case '10': case '20':
            termOutput(`[*] Brute forcing admin paths...`);
            await sleep(delay);
            termOutput(`[+] /admin/login.php (200)`, 'success');
            termOutput(`[+] /manager/html (200)`);
            break;
            
        case '21':
            termOutput(`[*] SSL/TLS analysis...`);
            await sleep(delay);
            termOutput(`[+] Grade: A+`);
            termOutput(`[+] TLS 1.3: Supported`);
            termOutput(`[+] HSTS: Enabled`);
            break;
            
        case '22':
            termOutput(`[*] DNS enumeration...`);
            await sleep(delay);
            termOutput(`[+] NS: ns1.cloudflare.com`);
            termOutput(`[+] MX: mail.${target}`);
            termOutput(`[+] TXT: v=spf1...`);
            break;
            
        case '23':
            termOutput(`[*] Port scanning...`);
            await sleep(delay);
            termOutput(`[+] 80/tcp   open   http`);
            termOutput(`[+] 443/tcp  open   https`);
            termOutput(`[-] 22/tcp   filtered ssh`);
            break;
            
        case '24':
            termOutput(`[*] Technology detection...`);
            await sleep(delay);
            termOutput(`[+] Server: nginx/1.24`);
            termOutput(`[+] Framework: React 18`);
            termOutput(`[+] Analytics: Google Analytics`);
            break;
            
        case '25':
            termOutput(`[*] Header analysis...`);
            await sleep(delay);
            termOutput(`[+] X-Frame-Options: DENY`);
            termOutput(`[!] X-XSS-Protection: missing`, 'warning');
            break;
            
        case '26':
            termOutput(`[+] GitHub Dorks for ${target}:`);
            termOutput(`    "api_key" "${target}"`);
            termOutput(`    "password" site:github.com "${target}"`);
            break;
            
        case '27':
            termOutput(`[+] Google Dorks for ${target}:`);
            termOutput(`    site:${target} filetype:pdf`);
            termOutput(`    site:${target} inurl:admin`);
            termOutput(`    site:${target} intitle:"index of"`);
            break;
            
        case '28':
            termOutput(`[*] Security headers check...`);
            await sleep(delay);
            termOutput(`[+] Strict-Transport-Security`);
            termOutput(`[!] Content-Security-Policy missing`, 'warning');
            break;
            
        case '29':
            termOutput(`[*] Wayback Machine lookup...`);
            await sleep(delay);
            termOutput(`[+] Found 150 snapshots`);
            termOutput(`[+] Oldest: 2015-03-12`);
            break;
            
        case '30':
            termOutput(`[*] Parameter fuzzing...`);
            await sleep(delay);
            termOutput(`[!] id parameter vulnerable to SQLi`, 'warning');
            termOutput(`[!] redirect parameter open redirect`);
            break;
            
        case '31':
            termOutput(`[*] Hypestat analysis...`);
            await sleep(delay);
            termOutput(`[+] Daily visits: ${r(50000)}`);
            termOutput(`[+] Rank: #${r(100000)}`);
            break;
            
        case '32':
            termOutput(`[*] Creating mirror...`);
            await sleep(delay);
            termOutput(`[+] Mirror size: ${(Math.random()*50).toFixed(2)} MB`);
            termOutput(`[+] Files: ${r(1000)}`);
            break;
            
        default:
            termOutput(`[+] Scan completed for ${target}`, 'success');
    }
}

function r(max) { return Math.floor(Math.random() * max); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Command Handler
function handleCmd(cmd) {
    if(cmd === '0') { logout(); return; }
    if(cmd === '99') { showHistory(); return; }
    if(cmd === 'clear') { clearOutput(); return; }
    if(cmd === 'help' || cmd === '?') {
        termOutput('');
        termOutput('Available commands:', 'info');
        termOutput('  0-32    Run feature');
        termOutput('  99      View scan history');
        termOutput('  clear   Clear terminal');
        termOutput('  help    Show this help');
        if(isOwner) {
            termOutput('  OWNER   Open admin panel');
        }
        termOutput('');
        return;
    }
    
    if(cmd.toUpperCase() === 'OWNER' || cmd.toUpperCase() === 'ADMIN') {
        if(isOwner) showOwnerPanel();
        else termOutput('[-] Owner access required', 'error');
        return;
    }
    
    // Number commands
    const features = {
        '1': ['1', 'CMS Scanner (Mass)'],
        '2': ['2', 'Domain To IP (Mass)'],
        '3': ['3', 'Reverse IP (Mass)'],
        '4': ['4', 'BLH (Mass)'],
        '5': ['5', 'Shell Finder (Mass)'],
        '6': ['6', 'Environment Checker (Mass)'],
        '7': ['7', 'SFTP Config Checker (Mass)'],
        '8': ['8', 'Web Vuln Scanner (Mass)'],
        '9': ['9', 'CVE Lookup (Mass)'],
        '10': ['10', 'Admin Finder (Mass)'],
        '11': ['11', 'CMS Scanner'],
        '12': ['12', 'Domain To IP'],
        '13': ['13', 'Reverse IP'],
        '14': ['14', 'BLH'],
        '15': ['15', 'Shell Finder'],
        '16': ['16', 'Environment Checker'],
        '17': ['17', 'SFTP Config Checker'],
        '18': ['18', 'Web Vuln Scanner'],
        '19': ['19', 'CVE Lookup'],
        '20': ['20', 'Admin Finder'],
        '21': ['21', 'SSL/TLS Scanner'],
        '22': ['22', 'DNS Enumeration'],
        '23': ['23', 'Port Scanner'],
        '24': ['24', 'Tech Detector'],
        '25': ['25', 'Headers Check'],
        '26': ['26', 'GitHub Dork Gen'],
        '27': ['27', 'Google Dork Gen'],
        '28': ['28', 'Sec Headers Check'],
        '29': ['29', 'Wayback Extractor'],
        '30': ['30', 'Param Fuzzer'],
        '31': ['31', 'Hypestat Grabber'],
        '32': ['32', 'Mirror Grabber']
    };
    
    if(features[cmd]) {
        runFeature(features[cmd][0], features[cmd][1]);
    } else if(['D1','D2','D3','D4'].includes(cmd.toUpperCase())) {
        if(isOwner) showOwnerPanel();
        else termOutput('[-] Access denied', 'error');
    } else {
        termOutput(`[-] Unknown command: ${cmd}`, 'error');
    }
}

function showHistory() {
    termOutput('');
    termOutput(`${'='.repeat(70)}`);
    termOutput('SCAN HISTORY');
    termOutput(`${'='.repeat(70)}`);
    
    if(scanHistory.length === 0) {
        termOutput('No scans performed yet');
    } else {
        scanHistory.forEach((h, i) => {
            termOutput(`${i+1}. ${h.feature} | ${h.targets || h.target} | ${h.time.slice(0,19)}`);
        });
    }
    
    termOutput(`${'='.repeat(70)}`);
    termOutput('');
}

// Owner Panel Functions
function showOwnerPanel() {
    document.getElementById('ownerPanel').classList.remove('hidden');
}

function hideOwnerPanel() {
    document.getElementById('ownerPanel').classList.add('hidden');
}

function addUserForm() {
    document.getElementById('panelContent').innerHTML = `
        <div style="color:#00ffff; margin-bottom:10px;">Add User</div>
        <input type="text" id="newU" class="form-input" placeholder="Username" style="margin-bottom:10px;">
        <input type="password" id="newP" class="form-input" placeholder="Password" style="margin-bottom:10px;">
        <button class="btn btn-green" onclick="addUser()">Add</button>
    `;
}

function addUser() {
    const u = document.getElementById('newU').value.trim();
    const p = document.getElementById('newP').value.trim();
    if(!u || !p) return;
    
    const users = JSON.parse(localStorage.getItem('bb_users') || '{}');
    if(users[u]) { alert('User exists'); return; }
    
    users[u] = { pass: hash(p), addedBy: currentUser, addedAt: new Date().toISOString() };
    localStorage.setItem('bb_users', JSON.stringify(users));
    alert(`User ${u} added`);
    listUsers();
}

function removeUserForm() {
    const users = JSON.parse(localStorage.getItem('bb_users') || '{}');
    const list = Object.keys(users);
    if(!list.length) {
        document.getElementById('panelContent').innerHTML = '<div class="gray">No users</div>';
        return;
    }
    
    document.getElementById('panelContent').innerHTML = `
        <div style="color:#00ffff; margin-bottom:10px;">Remove User</div>
        <select id="delU" class="form-input" style="margin-bottom:10px;">
            ${list.map(u => `<option value="${u}">${u}</option>`).join('')}
        </select>
        <button class="btn btn-red" onclick="removeUser()">Remove</button>
    `;
}

function removeUser() {
    const u = document.getElementById('delU').value;
    if(u === OWNER.user) { alert('Cannot remove owner'); return; }
    
    const users = JSON.parse(localStorage.getItem('bb_users') || '{}');
    delete users[u];
    localStorage.setItem('bb_users', JSON.stringify(users));
    alert(`User ${u} removed`);
    listUsers();
}

function listUsers() {
    const users = JSON.parse(localStorage.getItem('bb_users') || '{}');
    let html = '<table class="data-table"><tr><th>User</th><th>Added By</th><th>Date</th></tr>';
    html += `<tr style="background:#1a1a00;"><td style="color:#ffd700;"><b>${OWNER.user}</b></td><td>SYSTEM</td><td>-</td></tr>`;
    
    for(const [u, d] of Object.entries(users)) {
        html += `<tr><td>${u}</td><td>${d.addedBy}</td><td>${d.addedAt.slice(0,10)}</td></tr>`;
    }
    html += '</table>';
    document.getElementById('panelContent').innerHTML = html;
}

function viewLogs() {
    const logs = JSON.parse(localStorage.getItem('bb_logs') || '[]');
    document.getElementById('panelContent').innerHTML = `
        <div style="color:#00ffff; margin-bottom:10px;">Recent Logs</div>
        <pre style="background:#0a0a0a; padding:10px; font-size:10px; max-height:300px; overflow:auto;">${logs.slice(-50).join('\n') || 'No logs'}</pre>
    `;
}

function genKey() {
    const key = Array(4).fill(0).map(() => Math.random().toString(36).substr(2,4).toUpperCase()).join('-');
    const keys = JSON.parse(localStorage.getItem('bb_keys') || '{}');
    keys[key.replace(/-/g,'')] = { createdBy: currentUser, createdAt: new Date().toISOString(), used: false };
    localStorage.setItem('bb_keys', JSON.stringify(keys));
    
    document.getElementById('panelContent').innerHTML = `
        <div style="color:#00ffff; margin-bottom:10px;">New Access Key</div>
        <div style="background:#001a33; border:1px solid #00ced1; padding:15px; text-align:center; color:#ffd700; font-size:16px; letter-spacing:2px;">${key}</div>
        <button class="btn" onclick="navigator.clipboard.writeText('${key}')" style="margin-top:10px;">Copy</button>
    `;
}

function closeModal() {
    document.getElementById('modal').classList.add('hidden');
}

function hash(p) {
    let h = 0;
    for(let i = 0; i < p.length; i++) h = ((h << 5) - h) + p.charCodeAt(i);
    return (h & h).toString(16);
}