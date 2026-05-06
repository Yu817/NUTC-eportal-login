// 預設為空字串，將由 storage 動態讀取
let MY_USERNAME = '';
let MY_PASSWORD = '';
let AUTO_CLICK_STUDENT_SYSTEM = false;
let AUTO_LOGIN_ENABLED = false;
let MY_DDDDOCR_SERVER = '';
// ==========================================

function pickActiveCredentials(result) {
    const accounts = Array.isArray(result.nutc_accounts) ? result.nutc_accounts : [];
    if (accounts.length > 0) {
        const activeId = result.nutc_active_account_id;
        let acc = accounts.find(function (a) { return a.id === activeId; });
        if (!acc) acc = accounts[0];
        return { username: (acc && acc.username) || '', password: (acc && acc.password) || '' };
    }
    if (result.nutc_username && result.nutc_password) {
        return { username: result.nutc_username, password: result.nutc_password };
    }
    return { username: '', password: '' };
}

// 等待 DOM 載好後再執行填表、跳轉等操作
document.addEventListener('DOMContentLoaded', function () {
    chrome.storage.local.get({
        nutc_accounts: [],
        nutc_active_account_id: '',
        nutc_auto_login_enabled: false,
        nutc_auto_click_student_system: false,
        nutc_username: '',
        nutc_password: '',
        nutc_ocr_server: ''
    }, function (result) {
        const creds = pickActiveCredentials(result);
        MY_USERNAME = creds.username;
        MY_PASSWORD = creds.password;
        AUTO_CLICK_STUDENT_SYSTEM = result.nutc_auto_click_student_system === true;
        AUTO_LOGIN_ENABLED = result.nutc_auto_login_enabled === true;
        MY_DDDDOCR_SERVER = result.nutc_ocr_server || '';

        executeMainLogic();
    });
});

function executeMainLogic() {
    if (!AUTO_LOGIN_ENABLED) {
        return;
    }

    if (document.body) document.body.setAttribute('data-eportal-inited', 'true'); // 防止 onload 備胎重複執行

    const currentUrl = window.location.href.toLowerCase();
    console.log("[ePortal小幫手] 擴充功能啟動，當前網址: ", currentUrl);

    if (!MY_USERNAME || !MY_PASSWORD) {
        console.warn("[ePortal小幫手] 尚未設定帳號密碼，請點擊擴充功能圖示設定！");
        if (currentUrl.includes("sso.nutc.edu.tw/eportal")) {
            const captchaInput = document.getElementById('ContentPlaceHolder1_ValidationCode') || document.querySelector('input[name*="ValidationCode"]');
            if (captchaInput) captchaInput.placeholder = '請點擊擴充圖示新增帳號';
        }
        return;
    }

    // === 區塊 1：偵測到登入表單就自動填入帳密+驗證碼 ===
    if (currentUrl.includes("sso.nutc.edu.tw/eportal")) {
        const accountInput = document.getElementById('ContentPlaceHolder1_Account') || document.querySelector('input[name*="Account"]');
        const passwordInput = document.getElementById('ContentPlaceHolder1_Password') || document.querySelector('input[type="password"]');
        const captchaInput = document.getElementById('ContentPlaceHolder1_ValidationCode') || document.querySelector('input[name*="ValidationCode"]');
        const captchaImg = document.querySelector('img[src*="Validation_Code.aspx"]') || document.querySelector('img[alt="驗證碼"]');

        if (accountInput && passwordInput && captchaInput && captchaImg) {
            console.log("[ePortal小幫手] 偵測到登入表單，開始填寫...");
            if (accountInput.value === '') { accountInput.value = MY_USERNAME; }
            if (passwordInput.value === '') { passwordInput.value = MY_PASSWORD; }

            captchaInput.style.backgroundColor = '#FFF3CD';
            captchaInput.placeholder = '稍等，等驗證碼圖片載好...';

            setTimeout(() => {
                if (captchaImg.complete && captchaImg.naturalWidth > 0) {
                    processCaptcha(captchaImg, captchaInput);
                } else {
                    captchaImg.onload = () => processCaptcha(captchaImg, captchaInput);
                }
            }, 500);
        }
    }

    // === 區塊 2：選項開啟時，在 SSO 掃描「學生管理系統」連結並點擊 ===
    if (AUTO_CLICK_STUDENT_SYSTEM && currentUrl.includes("sso.nutc.edu.tw")) {
        let attempts = 0;
        const maxAttempts = 25; // 最多 25 × 200ms = 5 秒

        const timer = setInterval(() => {
            attempts++;
            const allLinks = document.querySelectorAll('a');
            for (let el of allLinks) {
                if ((el.textContent || "").trim() === "學生管理系統") {
                    clearInterval(timer);
                    console.log("[ePortal小幫手] 找到學生管理系統連結，點擊！");
                    el.click();
                    return;
                }
            }
            if (attempts >= maxAttempts) {
                clearInterval(timer);
                console.log("[ePortal小幫手] 5秒內未找到學生管理系統連結，停止掃描。");
            }
        }, 200);
    }

    // === 區塊 3：ais.nutc.edu.tw 學生系統頁面 ===
    if (currentUrl.includes("ais.nutc.edu.tw")) {
        if (window.self !== window.top) return;
        const inputs = document.querySelectorAll('input');
        let textFound = false;
        let pswFound = false;
        for (let intput of inputs) {
            if (intput.type === 'text' && !textFound && !intput.value) {
                intput.value = MY_USERNAME; textFound = true;
            }
            if (intput.type === 'password' && !pswFound && !intput.value) {
                intput.value = MY_PASSWORD; pswFound = true;
            }
        }
    }
}

// 將圖片處理並送往第三方 API 的函數
function processCaptcha(captchaImg, captchaInput) {
    const canvas = document.createElement('canvas');
    canvas.width = captchaImg.width || captchaImg.naturalWidth || 100;
    canvas.height = captchaImg.height || captchaImg.naturalHeight || 40;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(captchaImg, 0, 0, canvas.width, canvas.height);

    const base64FullString = canvas.toDataURL("image/jpeg");
    const base64Data = base64FullString.split(',')[1];

    if (!MY_DDDDOCR_SERVER) {
        console.warn("[ePortal小幫手] 未設定 OCR 伺服器網址，無法辨識驗證碼。");
        captchaInput.placeholder = '請先設定 OCR 伺服器網址';
        return;
    }

    captchaInput.placeholder = '呼叫終極 ddddocr 中...';

    chrome.runtime.sendMessage({
        action: "fetchOCR",
        url: MY_DDDDOCR_SERVER,
        data: base64Data
    }, function(response) {
        if (chrome.runtime.lastError) {
            console.error("與背景腳本通訊失敗:", chrome.runtime.lastError);
            captchaInput.placeholder = '無法連線至擴充功能背景';
            return;
        }

        if (response && response.success) {
            const res = response.data;
            console.log("[ePortal小幫手] 本地 ddddocr 伺服器回傳：", res);

            if (res.error) {
                console.error("伺服器有錯：", res.error);
                captchaInput.placeholder = '伺服器內部錯誤';
                return;
            }

            let rawText = res.result || "";
            const cleanText = rawText.replace(/[^a-zA-Z0-9]/g, '');
            let finalOutput = cleanText.substring(0, 5);

            if (!finalOutput) {
                captchaInput.placeholder = '辨識失敗，請手動輸入';
                return;
            }

            captchaInput.value = finalOutput;
            captchaInput.style.backgroundColor = '#D4EDDA';

            console.log("[ePortal小幫手] 辨識完成：" + finalOutput + "，準備點擊登入...");
            setTimeout(() => {
                const btn = document.getElementById('ContentPlaceHolder1_Login') || document.querySelector('input[type="image"][src*="login"]');
                if (btn) { btn.click(); }
            }, 150);

        } else {
            console.error("網路請求失敗:", response ? response.error : 'Unknown error');
            captchaInput.placeholder = '無法連線到 OCR 伺服器，請手動輸入';
        }
    });
}

window.addEventListener('load', function () {
    chrome.storage.local.get({
        nutc_accounts: [],
        nutc_active_account_id: '',
        nutc_auto_login_enabled: false,
        nutc_auto_click_student_system: false,
        nutc_username: '',
        nutc_password: ''
    }, function (result) {
        if (result.nutc_auto_login_enabled !== true) return;
        if (result.nutc_auto_click_student_system !== true) return;

        const creds = pickActiveCredentials(result);
        if (!creds.username || !creds.password) return;

        const currentUrl = window.location.href.toLowerCase();
        if (currentUrl.includes("sso.nutc.edu.tw") && !document.querySelector('body[data-eportal-inited]')) {
            console.log("[ePortal小幫手] 依靠 window.onload 啟動掃描...");
            let attempts = 0;
            const timer = setInterval(() => {
                attempts++;
                const allLinks = document.querySelectorAll('a');
                for (let el of allLinks) {
                    if ((el.textContent || "").trim() === "學生管理系統") {
                        clearInterval(timer);
                        console.log("[ePortal小幫手] [onload] 找到學生管理系統連結，點擊！");
                        el.click();
                        return;
                    }
                }
                if (attempts >= 15) clearInterval(timer);
            }, 500);
        }
    });
});
