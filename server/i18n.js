const MESSAGES = {
  tr: {
    title_required: 'Başlık zorunlu.',
    number_invalid: 'LeetCode numarası pozitif tam sayı olmalı.',
    url_invalid: 'Geçersiz LeetCode bağlantısı; yalnızca https://leetcode.com/problems/two-sum/ biçimindeki bağlantılar kabul edilir.',
    unsafe_path: 'Ortam klasörü güvenli olmayan bir konuma işaret ediyor; işlem durduruldu.',
    duplicate: '#{number} "{title}" zaten listede.',
    not_found: 'Problem bulunamadı.',
    invalid_status: 'Geçersiz durum.',
    minutes_invalid: 'Süre pozitif tam sayı olmalı.',
    invalid_position: 'Geçersiz sıra.',
    minutes_required: 'Bu sütun için süre (dakika) zorunlu.',
    import_shape: 'JSON bir dizi ya da { problems: [...] } olmalı.',
    import_row: '{row}. kayıt: {message}',
    import_dup: '#{number} birden fazla kez geçiyor.',
    import_ws_open: 'Açık bir çözüm ortamı var; içe aktarmadan önce ortamı kapat.',
    import_backup_failed: 'Yedek alınamadı, içe aktarma iptal: {message}',
    api_not_found: 'Bulunamadı.',
    invalid_json: 'Geçersiz JSON.',
    server_error: 'Sunucu hatası: {message}',
    lang_required: 'Dil seçilmeli.',
    no_workspace: 'Açık ortam yok.',
    close_other_first: 'Önce açık ortamı kapat: {title}.',
    vscode_missing:
      "VS Code bulunamadı: 'code' komutu PATH'te değil. VS Code'da Ctrl/Cmd+Shift+P → \"Shell Command: Install 'code' command in PATH\" ile ekleyebilirsin.",
    ws_other_lang: 'Bu problemin ortamı {lang} ile açık. Dili değiştirmek için önce ortamı kapat.',
    ws_dir_missing: 'Ortam klasörü bulunamadı. Ortamı kapatıp yeniden açmalısın.',
    unknown_lang: 'Bilinmeyen dil.',
    warn_no_link: 'Problemin LeetCode bağlantısı yok; boş şablon açıldı.',
    warn_not_found: "Problem LeetCode'da bulunamadı; boş şablon açıldı.",
    warn_premium: 'Bu problem LeetCode Premium; uygulama hesapsız bağlandığı için açıklama, şablon ve testler alınamadı, boş şablon açıldı.',
    premium_confirm: '"{title}" bir LeetCode Premium problemi; açıklaması, şablonu ve testleri alınamaz. Açmak için onay gerekiyor.',
    warn_unreachable: "LeetCode'a ulaşılamadı ({message}); boş şablon açıldı.",
    warn_code_other_lang: 'Kayıtlı kod {lang} dilinde; ortam kapatılınca yeni dildeki kod onun yerine kaydedilecek.',
    close_dirty_autosave: "VS Code'da hâlâ kaydedilmemiş değişiklik görünüyor. Dosyayı Ctrl+S ile kaydedip tekrar \"Ortamı kapat\"a bas.",
    close_dirty: "VS Code'da kaydedilmemiş değişiklik var (otomatik kaydetme kapalı). Dosyayı Ctrl+S ile kaydedip tekrar \"Ortamı kapat\"a bas.",
    close_timeout: 'VS Code penceresi kapanmadı; VS Code bir soru soruyor olabilir. Pencereye bakıp tekrar "Ortamı kapat"a bas.',
    close_window_error: 'VS Code penceresi otomatik kapatılamadı; pencereyi kendin kapat.',
    close_permission_mac:
      'macOS pencereyi kapatmaya izin vermedi. Sistem Ayarları → Gizlilik ve Güvenlik → Erişilebilirlik bölümünden uygulamayı çalıştırdığın terminale izin ver. Bu sefer pencereyi kendin kapat.',
    close_tool_linux: "VS Code penceresi kapatılamadı: 'wmctrl' bulunamadı ya da oturum X11 değil. Pencereyi kendin kapat.",
    close_file_missing: 'Çözüm dosyası bulunamadı; panodaki kod değiştirilmedi.',
    close_dir_locked: 'Klasör şu an silinemedi çünkü VS Code penceresi hâlâ açık; pencereyi kapattığında otomatik silinecek.',
    install_python: 'Python 3 kurulu değil. https://www.python.org/downloads/ adresinden kur (Windows\'ta "Add python.exe to PATH" seçeneğini işaretle).',
    install_javascript: 'Node.js bulunamadı. https://nodejs.org adresinden LTS sürümünü kur.',
    install_typescript: 'TypeScript testlerini çalıştırmak için Node.js 22.18+ gerekli. https://nodejs.org adresinden güncel sürümü kur.',
    install_java: "Java 11+ JDK bulunamadı. https://adoptium.net adresinden JDK kur ve javac komutunun PATH'te olduğundan emin ol.",
    install_csharp: '.NET SDK bulunamadı. https://dotnet.microsoft.com/download adresinden .NET SDK kur.',
    install_cpp: "C++ derleyicisi (g++ veya clang++) bulunamadı. Windows'ta https://www.msys2.org ile MinGW-w64 GCC, Mac'te \"xcode-select --install\", Linux'ta paket yöneticisiyle g++ kurmalısın.",
    install_go: 'Go bulunamadı. https://go.dev/dl adresinden Go kur.',
    install_rust: 'Rust bulunamadı. https://rustup.rs adresinden rustup ile kur.',
    extension_missing:
      'VS Code\'da {lang} için otomatik tamamlama eklentisi kurulu değil. "{extension}" eklentisini VS Code\'un Eklentiler (Ctrl+Shift+X) bölümünden senin kurman gerekiyor; uygulama eklenti kurmaz. Kurduktan sonra "Yeniden kontrol et"e bas.',
    autoclose_note_win32: '',
    autoclose_note_darwin:
      'macOS ilk kullanımda Erişilebilirlik izni ister: Sistem Ayarları → Gizlilik ve Güvenlik → Erişilebilirlik bölümünden uygulamayı çalıştırdığın terminale izin vermelisin.',
    autoclose_note_linux: "Linux'ta X11 oturumunda ve 'wmctrl' kuruluyken çalışır.",
    autoclose_unsupported_linux:
      "Bu özellik için 'wmctrl' gerekli ve X11 oturumunda çalışır (Wayland'de çalışmaz). Kurmak senin elinde, örneğin: sudo apt install wmctrl",
    autoclose_unsupported_other: 'Bu sistemde desteklenmiyor.',
    log_backup: 'Yedek alındı ({reason}): {file}',
    log_backup_failed: 'Yedek alınamadı ({reason}): {message}',
    log_running: 'LeetCode Takip çalışıyor: http://localhost:{port}',
    log_shutdown: '{signal} alındı, kapanıyor...',
    reason_open: 'açılış',
    reason_close: 'kapanış',
    reason_import: 'içe aktarma öncesi',
  },
  en: {
    title_required: 'Title is required.',
    number_invalid: 'LeetCode number must be a positive integer.',
    url_invalid: 'Invalid LeetCode link; only links like https://leetcode.com/problems/two-sum/ are accepted.',
    unsafe_path: 'The environment folder points to an unsafe location; the operation was stopped.',
    duplicate: '#{number} "{title}" is already on the board.',
    not_found: 'Problem not found.',
    invalid_status: 'Invalid status.',
    minutes_invalid: 'Duration must be a positive integer.',
    invalid_position: 'Invalid position.',
    minutes_required: 'A duration (minutes) is required for this column.',
    import_shape: 'JSON must be an array or { problems: [...] }.',
    import_row: 'Record {row}: {message}',
    import_dup: '#{number} appears more than once.',
    import_ws_open: 'A solving environment is open; close it before importing.',
    import_backup_failed: 'Backup failed, import cancelled: {message}',
    api_not_found: 'Not found.',
    invalid_json: 'Invalid JSON.',
    server_error: 'Server error: {message}',
    lang_required: 'A language must be selected.',
    no_workspace: 'No environment is open.',
    close_other_first: 'Close the open environment first: {title}.',
    vscode_missing:
      "VS Code not found: the 'code' command is not on PATH. In VS Code press Ctrl/Cmd+Shift+P → \"Shell Command: Install 'code' command in PATH\".",
    ws_other_lang: "This problem's environment is open with {lang}. Close it first to switch languages.",
    ws_dir_missing: 'The environment folder is missing. Close the environment and open it again.',
    unknown_lang: 'Unknown language.',
    warn_no_link: 'The problem has no LeetCode link; an empty template was opened.',
    warn_not_found: 'The problem was not found on LeetCode; an empty template was opened.',
    warn_premium: 'This is a LeetCode Premium problem; the app connects without an account, so the description, template and tests could not be fetched and an empty template was opened.',
    premium_confirm: '"{title}" is a LeetCode Premium problem; its description, template and tests cannot be fetched. Confirmation is required to open it.',
    warn_unreachable: 'LeetCode could not be reached ({message}); an empty template was opened.',
    warn_code_other_lang: 'The saved code is in {lang}; when you close the environment, the code in the new language will replace it.',
    close_dirty_autosave: 'VS Code still shows unsaved changes. Save the file with Ctrl+S and press "Close environment" again.',
    close_dirty: 'VS Code has unsaved changes (auto save is off). Save the file with Ctrl+S and press "Close environment" again.',
    close_timeout: 'The VS Code window did not close; VS Code may be asking a question. Check the window and press "Close environment" again.',
    close_window_error: 'The VS Code window could not be closed automatically; close it yourself.',
    close_permission_mac:
      'macOS did not allow closing the window. Allow the terminal you run the app from in System Settings → Privacy & Security → Accessibility. Close the window yourself this time.',
    close_tool_linux: "The VS Code window could not be closed: 'wmctrl' was not found or the session is not X11. Close the window yourself.",
    close_file_missing: 'The solution file was not found; the saved code was not changed.',
    close_dir_locked: 'The folder could not be deleted yet because the VS Code window is still open; it will be deleted automatically when you close the window.',
    install_python: 'Python 3 is not installed. Install it from https://www.python.org/downloads/ (on Windows tick "Add python.exe to PATH").',
    install_javascript: 'Node.js was not found. Install the LTS version from https://nodejs.org.',
    install_typescript: 'Running the TypeScript tests needs Node.js 22.18+. Install a current version from https://nodejs.org.',
    install_java: 'Java 11+ JDK was not found. Install a JDK from https://adoptium.net and make sure javac is on PATH.',
    install_csharp: '.NET SDK was not found. Install it from https://dotnet.microsoft.com/download.',
    install_cpp:
      'No C++ compiler (g++ or clang++) was found. On Windows install MinGW-w64 GCC via https://www.msys2.org, on Mac run "xcode-select --install", on Linux install g++ with your package manager.',
    install_go: 'Go was not found. Install it from https://go.dev/dl.',
    install_rust: 'Rust was not found. Install it with rustup from https://rustup.rs.',
    extension_missing:
      'No autocomplete extension for {lang} is installed in VS Code. You need to install "{extension}" yourself from the Extensions view (Ctrl+Shift+X); the app does not install extensions. Press "Check again" afterwards.',
    autoclose_note_win32: '',
    autoclose_note_darwin:
      'On first use macOS asks for Accessibility permission: allow the terminal you run the app from in System Settings → Privacy & Security → Accessibility.',
    autoclose_note_linux: "On Linux this works in an X11 session with 'wmctrl' installed.",
    autoclose_unsupported_linux:
      "This feature needs 'wmctrl' and an X11 session (it does not work on Wayland). Installing it is up to you, for example: sudo apt install wmctrl",
    autoclose_unsupported_other: 'Not supported on this system.',
    log_backup: 'Backup created ({reason}): {file}',
    log_backup_failed: 'Backup failed ({reason}): {message}',
    log_running: 'LeetCode Tracker is running: http://localhost:{port}',
    log_shutdown: '{signal} received, shutting down...',
    reason_open: 'startup',
    reason_close: 'shutdown',
    reason_import: 'before import',
  },
};

function normalizeLang(lang) {
  return lang === 'en' ? 'en' : 'tr';
}

function t(lang, key, params = {}) {
  const table = MESSAGES[normalizeLang(lang)];
  const text = table[key] ?? MESSAGES.tr[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : ''));
}

function requestLang(req) {
  return normalizeLang(req.get('X-UI-Lang'));
}

function fail(status, key, params) {
  return Object.assign(new Error(key), { status, key, params });
}

function translateItem(lang, item) {
  return typeof item === 'string' ? item : t(lang, item.key, item.params);
}

module.exports = { t, requestLang, normalizeLang, fail, translateItem };
