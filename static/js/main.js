document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const settingsBtn = document.getElementById('settings-btn');
    const tableContainer = document.getElementById('table-container');
    const tableBody = document.getElementById('table-body');
    const hiddenSection = document.getElementById('hidden-section');
    const hiddenTableBody = document.getElementById('hidden-table-body');
    const loading = document.getElementById('loading');
    const errorContainer = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    
    // Stats
    const totalCount = document.getElementById('total-count');
    const syncedCount = document.getElementById('synced-count');
    const delayedCount = document.getElementById('delayed-count');

    // Modal
    const modal = document.getElementById('settings-modal');
    const closeSettings = document.getElementById('close-settings');
    const saveSettings = document.getElementById('save-settings');
    const folderPathInput = document.getElementById('folder-path');

    let currentVisibleData = [];
    let currentHiddenData = [];
    let hiddenFolders = [];
    let assignments = {};
    let sortConfig = { key: 'infoplaza', direction: 'asc' };

    const candidates = ['Edgar', 'Hector', 'Mckenzie', 'Josué'];

    const fetchData = async () => {
        refreshBtn.classList.add('loading');
        loading.classList.remove('hidden');
        tableContainer.classList.add('hidden');
        hiddenSection.classList.add('hidden');
        errorContainer.classList.add('hidden');

        try {
            const settingsRes = await fetch('/api/settings');
            const settings = await settingsRes.json();
            hiddenFolders = settings.hidden || [];
            assignments = settings.assignments || {};
            folderPathInput.value = settings.path;

            const response = await fetch('/api/sync-status');
            const data = await response.json();

            if (!response.ok) throw new Error(data.error || 'Error al obtener datos');

            const processedData = data.map(item => {
                const diffDays = item.timestamp ? Math.floor((new Date() - new Date(item.timestamp * 1000)) / (1000 * 60 * 60 * 24)) : 999;
                return { 
                    ...item, 
                    days_diff: diffDays,
                    enlace: assignments[item.infoplaza] || '' 
                };
            });

            currentVisibleData = processedData.filter(item => !hiddenFolders.includes(item.infoplaza));
            currentHiddenData = processedData.filter(item => hiddenFolders.includes(item.infoplaza));

            sortAndRender();
            updateStats(currentVisibleData);
            
            loading.classList.add('hidden');
            tableContainer.classList.remove('hidden');
            if (currentHiddenData.length > 0) hiddenSection.classList.remove('hidden');
        } catch (err) {
            errorText.textContent = err.message;
            errorContainer.classList.remove('hidden');
            loading.classList.add('hidden');
        } finally {
            refreshBtn.classList.remove('loading');
        }
    };

    const sortAndRender = () => {
        const sorter = (a, b) => {
            let valA = a[sortConfig.key] || '';
            let valB = b[sortConfig.key] || '';
            if (typeof valA === 'string') valA = valA.toLowerCase();
            if (typeof valB === 'string') valB = valB.toLowerCase();
            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        };

        renderVisibleTable([...currentVisibleData].sort(sorter));
        renderHiddenTable([...currentHiddenData].sort(sorter));
    };

    const renderVisibleTable = (data) => {
        tableBody.innerHTML = '';
        if (data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-secondary);">No hay infoplazas activas.</td></tr>';
            return;
        }

        data.forEach(item => {
            const row = document.createElement('tr');
            row.classList.add(`row-${item.status}`);
            
            let statusLabel = 'Al día';
            let daysColor = 'var(--text-secondary)';
            if (item.status === 'warning') { statusLabel = 'Reciente'; daysColor = 'var(--warning)'; }
            else if (item.status === 'danger') { statusLabel = 'Atrasado'; daysColor = 'var(--danger)'; }

            const optionsHtml = candidates.map(c => `<option value="${c}" ${item.enlace === c ? 'selected' : ''}>${c}</option>`).join('');

            row.innerHTML = `
                <td><span class="status-badge status-${item.status}"><span class="status-dot bg-${item.status}"></span>${statusLabel}</span></td>
                <td style="font-weight: 600; color: #fff;">${item.infoplaza}</td>
                <td>
                    <select class="enlace-select" data-name="${item.infoplaza}">
                        <option value="">(Sin asignar)</option>
                        ${optionsHtml}
                    </select>
                </td>
                <td><div style="display:flex; flex-direction:column"><span>${item.last_sync}</span><span style="font-size:0.75rem; color:var(--text-secondary)">${getTimeAgo(item.timestamp)}</span></div></td>
                <td><span style="color:${daysColor}; font-weight:800; font-size: 1.1rem;">${item.days_diff}d</span></td>
                <td><span style="background:rgba(255,255,255,0.08); padding:4px 10px; border-radius:6px; color: #fff;">${item.file_count}</span></td>
                <td><button class="btn-action hide-btn" title="Ocultar" data-name="${item.infoplaza}"><i data-lucide="eye-off"></i></button></td>
            `;
            tableBody.appendChild(row);
        });
        lucide.createIcons();
        
        document.querySelectorAll('.enlace-select').forEach(sel => {
            sel.addEventListener('change', (e) => updateAssignment(sel.dataset.name, e.target.value));
        });
        document.querySelectorAll('.hide-btn').forEach(btn => btn.addEventListener('click', () => toggleHide(btn.dataset.name, true)));
    };

    const renderHiddenTable = (data) => {
        hiddenTableBody.innerHTML = '';
        data.forEach(item => {
            const row = document.createElement('tr');
            row.classList.add(`row-${item.status}`);
            const enlaceTag = item.enlace ? `<span style="font-size:0.75rem; background:rgba(255,255,255,0.05); padding:2px 6px; border-radius:4px; margin-left:8px">${item.enlace}</span>` : '';
            row.innerHTML = `
                <td style="width: 40px"><span class="status-dot bg-${item.status}" style="opacity: 0.5"></span></td>
                <td style="color: var(--text-secondary)">${item.infoplaza} ${enlaceTag}</td>
                <td style="color: var(--text-secondary); font-size: 0.9rem">Última sinc: ${item.last_sync}</td>
                <td style="text-align: right">
                    <button class="btn-action unhide unhide-btn" title="Mostrar" data-name="${item.infoplaza}"><i data-lucide="eye"></i></button>
                </td>
            `;
            hiddenTableBody.appendChild(row);
        });
        lucide.createIcons();
        document.querySelectorAll('.unhide-btn').forEach(btn => btn.addEventListener('click', () => toggleHide(btn.dataset.name, false)));
    };

    const updateAssignment = async (name, value) => {
        assignments[name] = value;
        appPostSettings();
    };

    const toggleHide = async (name, shouldHide) => {
        if (shouldHide) { if (!hiddenFolders.includes(name)) hiddenFolders.push(name); }
        else { hiddenFolders = hiddenFolders.filter(n => n !== name); }
        appPostSettings();
    };

    const appPostSettings = async () => {
        await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                hidden: hiddenFolders, 
                path: folderPathInput.value,
                assignments: assignments 
            })
        });
        fetchData(); 
    };

    const getTimeAgo = (timestamp) => {
        if (!timestamp) return 'Nunca';
        const sec = Math.floor((new Date() - new Date(timestamp*1000)) / 1000);
        if (sec < 60) return 'Ahora';
        const min = Math.floor(sec/60); if (min < 60) return `${min}m`;
        const hr = Math.floor(min/60); if (hr < 24) return `${hr}h`;
        return `${Math.floor(hr/24)}d`;
    };

    const updateStats = (data) => {
        totalCount.textContent = data.length;
        syncedCount.textContent = data.filter(i => i.status === 'success').length;
        delayedCount.textContent = data.filter(i => i.status === 'danger').length;
    };

    // Sorting
    document.querySelectorAll('th[data-sort]').forEach(th => {
        th.addEventListener('click', () => {
            const key = th.getAttribute('data-sort');
            sortConfig.direction = (sortConfig.key === key && sortConfig.direction === 'asc') ? 'desc' : 'asc';
            sortConfig.key = key;
            sortAndRender();
        });
    });

    settingsBtn.addEventListener('click', () => modal.classList.add('active'));
    closeSettings.addEventListener('click', () => modal.classList.remove('active'));
    saveSettings.addEventListener('click', appPostSettings);
    refreshBtn.addEventListener('click', fetchData);
    fetchData();
});
