let accountsState = [];
let activeIdState = '';

function genId() {
    return 'acc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
}

function migrateFromLegacy(items) {
    if (Array.isArray(items.nutc_accounts) && items.nutc_accounts.length > 0) {
        return {
            accounts: items.nutc_accounts,
            activeId: items.nutc_active_account_id || items.nutc_accounts[0].id
        };
    }
    if (items.nutc_username && items.nutc_password) {
        const id = genId();
        return {
            accounts: [{
                id: id,
                label: '帳號 1',
                username: items.nutc_username,
                password: items.nutc_password
            }],
            activeId: id
        };
    }
    return { accounts: [], activeId: '' };
}

function loadSettings() {
    chrome.storage.local.get({
        nutc_accounts: [],
        nutc_active_account_id: '',
        nutc_auto_login_enabled: false,
        nutc_auto_click_student_system: false,
        nutc_username: '',
        nutc_password: '',
        nutc_ocr_server: ''
    }, function (items) {
        const migrated = migrateFromLegacy(items);
        accountsState = migrated.accounts;
        activeIdState = migrated.activeId;
        if (!activeIdState && accountsState.length) {
            activeIdState = accountsState[0].id;
        }

        document.getElementById('toggleAutoLogin').checked = items.nutc_auto_login_enabled === true;
        document.getElementById('toggleStudentLink').checked = items.nutc_auto_click_student_system === true;
        document.getElementById('ocrServerUrl').value = items.nutc_ocr_server || '';

        // 綁定即時自動存檔監聽器 (防重複綁定)
        document.getElementById('toggleAutoLogin').removeEventListener('change', saveSettingsQuietly);
        document.getElementById('toggleAutoLogin').addEventListener('change', saveSettingsQuietly);
        
        document.getElementById('toggleStudentLink').removeEventListener('change', saveSettingsQuietly);
        document.getElementById('toggleStudentLink').addEventListener('change', saveSettingsQuietly);
        
        document.getElementById('ocrServerUrl').removeEventListener('input', saveSettingsQuietly);
        document.getElementById('ocrServerUrl').addEventListener('input', saveSettingsQuietly);

        renderAccountList();
    });
}

function renderAccountList() {
    const list = document.getElementById('accountList');
    list.innerHTML = '';

    if (!accountsState.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = '尚未新增帳號，請按上方「新增帳號」按鈕開始';
        list.appendChild(empty);
        return;
    }

    accountsState.forEach(function (acc, index) {
        const isActive = acc.id === activeIdState;
        const card = document.createElement('div');
        
        if (isActive) {
            // 展開的帳號卡片
            card.className = 'account-card account-card--active';
            card.dataset.id = acc.id;

            const head = document.createElement('div');
            head.className = 'account-card-head';
            
            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = 'activeAccount';
            radio.checked = true;
            
            const titleWrap = document.createElement('div');
            titleWrap.className = 'account-title';
            const nameEl = document.createElement('span');
            nameEl.className = 'name';
            nameEl.textContent = (acc.label || '').trim() ? (acc.label || '').trim() : '帳號 ' + (index + 1);
            titleWrap.appendChild(nameEl);
            
            const badge = document.createElement('span');
            badge.className = 'badge badge--active';
            badge.textContent = '使用中';
            titleWrap.appendChild(badge);
            
            head.appendChild(radio);
            head.appendChild(titleWrap);
            card.appendChild(head);

            function addField(labelText, inputType, value, key, placeholder) {
                const wrap = document.createElement('div');
                wrap.className = 'field';
                const lab = document.createElement('label');
                lab.className = 'field-label';
                lab.textContent = labelText;
                const inp = document.createElement('input');
                inp.className = 'field-input';
                inp.type = inputType;
                inp.placeholder = placeholder || '';
                inp.value = value || '';
                inp.addEventListener('input', function () {
                    const i = accountsState.findIndex(function (a) { return a.id === acc.id; });
                    if (i >= 0) {
                        accountsState[i][key] = inp.value;
                        if (key === 'label') {
                            nameEl.textContent = inp.value.trim() ? inp.value.trim() : '帳號 ' + (index + 1);
                        }
                        saveSettingsQuietly();
                    }
                });
                wrap.appendChild(lab);
                wrap.appendChild(inp);
                card.appendChild(wrap);
            }

            addField('備註（可選）', 'text', acc.label, 'label', '例如：個人帳號、公用帳號');
            addField('學號', 'text', acc.username, 'username', '請輸入學號');
            addField('密碼', 'password', acc.password, 'password', '請輸入密碼');

            const actions = document.createElement('div');
            actions.className = 'account-actions';
            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'btn-del';
            del.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>刪除此帳號`;
            del.addEventListener('click', function (e) {
                e.stopPropagation();
                accountsState = accountsState.filter(function (a) { return a.id !== acc.id; });
                if (activeIdState === acc.id) {
                    activeIdState = accountsState.length ? accountsState[0].id : '';
                }
                renderAccountList();
                saveSettingsQuietly();
            });
            actions.appendChild(del);
            card.appendChild(actions);

        } else {
            // 折疊的單行帳號
            card.className = 'account-card account-card--collapsed';
            card.dataset.id = acc.id;

            const head = document.createElement('div');
            head.className = 'account-card-head';
            
            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = 'activeAccount';
            radio.checked = false;
            
            const titleWrap = document.createElement('div');
            titleWrap.className = 'account-title';
            const nameEl = document.createElement('span');
            nameEl.className = 'name';
            nameEl.textContent = (acc.label || '').trim() ? (acc.label || '').trim() : '帳號 ' + (index + 1);
            titleWrap.appendChild(nameEl);
            
            head.appendChild(radio);
            head.appendChild(titleWrap);
            card.appendChild(head);

            if (acc.username) {
                const preview = document.createElement('span');
                preview.className = 'username-preview';
                preview.textContent = acc.username;
                card.appendChild(preview);
            }

            const delMini = document.createElement('button');
            delMini.type = 'button';
            delMini.className = 'btn-del-mini';
            delMini.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;
            delMini.title = '刪除此帳號';
            delMini.addEventListener('click', function (e) {
                e.stopPropagation();
                accountsState = accountsState.filter(function (a) { return a.id !== acc.id; });
                if (activeIdState === acc.id) {
                    activeIdState = accountsState.length ? accountsState[0].id : '';
                }
                renderAccountList();
                saveSettingsQuietly();
            });
            card.appendChild(delMini);

            card.addEventListener('click', function () {
                activeIdState = acc.id;
                renderAccountList();
                saveSettingsQuietly();
            });
            
            radio.addEventListener('click', function (e) {
                e.stopPropagation();
                activeIdState = acc.id;
                renderAccountList();
                saveSettingsQuietly();
            });
        }

        list.appendChild(card);
    });
}

function saveSettingsQuietly() {
    const autoLogin = document.getElementById('toggleAutoLogin').checked;
    const studentLink = document.getElementById('toggleStudentLink').checked;
    const ocrServer = (document.getElementById('ocrServerUrl').value || '').trim();

    const cleaned = accountsState.map(function (a) {
        var id = a.id;
        if (!id) id = genId();
        return {
            id: id,
            label: (a.label || '').trim(),
            username: (a.username || '').trim(),
            password: a.password || ''
        };
    }).filter(function (a) {
        return a.username || a.password;
    });

    let activeId = activeIdState;
    if (!cleaned.some(function (a) { return a.id === activeId; })) {
        activeId = cleaned.length ? cleaned[0].id : '';
    }

    const payload = {
        nutc_accounts: cleaned,
        nutc_active_account_id: activeId,
        nutc_auto_login_enabled: autoLogin,
        nutc_auto_click_student_system: studentLink,
        nutc_ocr_server: ocrServer
    };

    chrome.storage.local.set(payload);
}

function saveSettings() {
    const autoLogin = document.getElementById('toggleAutoLogin').checked;
    const studentLink = document.getElementById('toggleStudentLink').checked;
    const ocrServer = (document.getElementById('ocrServerUrl').value || '').trim();

    const cleaned = accountsState.map(function (a) {
        var id = a.id;
        if (!id) id = genId();
        return {
            id: id,
            label: (a.label || '').trim(),
            username: (a.username || '').trim(),
            password: a.password || ''
        };
    }).filter(function (a) {
        return a.username || a.password;
    });

    let activeId = activeIdState;
    if (!cleaned.some(function (a) { return a.id === activeId; })) {
        activeId = cleaned.length ? cleaned[0].id : '';
    }

    const payload = {
        nutc_accounts: cleaned,
        nutc_active_account_id: activeId,
        nutc_auto_login_enabled: autoLogin,
        nutc_auto_click_student_system: studentLink,
        nutc_ocr_server: ocrServer
    };

    chrome.storage.local.set(payload, function () {
        chrome.storage.local.remove(['nutc_username', 'nutc_password'], function () {
            accountsState = cleaned;
            activeIdState = activeId;
            renderAccountList();
            
            const status = document.getElementById('status');
            status.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;"><polyline points="20 6 9 17 4 12"></polyline></svg>所有設定已儲存`;
            status.classList.add('show');
            setTimeout(function () { 
                status.classList.remove('show'); 
            }, 2500);
        });
    });
}

document.addEventListener('DOMContentLoaded', loadSettings);
document.getElementById('saveBtn').addEventListener('click', saveSettings);
document.getElementById('addAccountBtn').addEventListener('click', function () {
    const id = genId();
    accountsState.push({ id: id, label: '', username: '', password: '' });
    activeIdState = id; // 新增後立刻設為 Active，使其展開
    renderAccountList();
    saveSettingsQuietly();
});
