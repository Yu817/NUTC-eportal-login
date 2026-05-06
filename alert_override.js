const originalAlert = window.alert;

// 覆寫原本的 alert 函數
window.alert = function(msg) {
    if (typeof msg === 'string' && msg.includes('驗證碼錯誤')) {
        console.log('[ePortal小幫手] 攔截到「驗證碼錯誤」彈窗，自動重新整理頁面再試一次...');
        
        // 為了避免如果是 POST 請求導致的「確認重新提交表單」警告，改用 href 賦值的方式
        window.location.href = window.location.href; 
        
        return; // 終止執行，不彈出真正的 alert
    }
    // 其他情況正常彈出
    return originalAlert.apply(this, arguments);
};

console.log('[ePortal小幫手] 已成功在 MAIN World 覆寫 window.alert');
