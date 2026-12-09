# LeetCode Tracker

[English](#english) · [Türkçe](#türkçe)

## English

A small local app for tracking the LeetCode problems you work on and solving them on your own computer in VS Code.

- Search for problems by number or name and add them to your board; LeetCode Premium problems are marked with a lock.
- Drag cards into the "Solved", "Solved with hints" and "Couldn't solve" columns and record how long each problem took.
- When you open a problem in VS Code, LeetCode's code template and the example tests are ready, and you run the tests with a single shortcut.
- Your data is stored in a SQLite file on your computer, so you pick up where you left off after restarting the app.
- The interface is available in English and Turkish.

### Requirements

- **Node.js 20.12 or later** (https://nodejs.org)
- **VS Code** with the `code` command available in your terminal. The Windows installer usually sets this up. On macOS and Linux, open VS Code, press Ctrl/Cmd+Shift+P and run "Shell Command: Install 'code' command in PATH".
- The tools for the language you want to solve problems in:

| Language | Needs | Automatic tests |
|---|---|---|
| Python | Python 3 | Yes |
| JavaScript | Node.js | Yes |
| TypeScript | Node.js 22.18+ | Yes |
| Java | JDK 11+ | Yes |
| C# | .NET SDK | Yes |
| C++ | g++ or clang++ | No, the examples are added as comments |
| Go | Go | No, the examples are added as comments |
| Rust | Rust (rustup) | No, the examples are added as comments |

The app never installs languages, compilers or VS Code extensions. Languages that are not installed on your computer are greyed out in the language picker, together with what you need to install. For autocomplete, install the matching VS Code extension yourself (Python, Extension Pack for Java, C# Dev Kit, etc.); missing extensions are pointed out in the language picker.

### Installation

```
git clone <repository-url>
cd leetcode-tracker
npm run setup
```

`npm run setup` does the following:
- Installs the server and interface dependencies.
- Creates `.env` from `.env.example` if it does not exist yet.
- Downloads a local problem list that is used when LeetCode cannot be reached.

### Running

| System | Command |
|---|---|
| Windows | Double-click `start.bat` |
| macOS / Linux | `./start.sh` (run `chmod +x start.sh` first if needed, or use `bash start.sh`) |
| Any | `npm start`, then open http://localhost:3000 in your browser |

The start scripts run the installation if needed and start the server. Once the server is ready, the app opens in your **default browser** (the system default browser on Windows, `open` on macOS, `xdg-open` on Linux). The port is read from `PORT` in `.env`. `start.sh` has not been tested on real macOS/Linux systems; see [Test status](#test-status).

To stop the app, press **Ctrl+C** in the window where the server is running. A database backup is taken on shutdown.

For development, use `npm run dev`. It serves the interface on port 5173 with live reload.

### Adding problems

- Type a number or a name in the box at the top; LeetCode is searched shortly after you stop typing. If LeetCode cannot be reached, the local problem list is searched instead.
- Results show the number, title and difficulty. Problems that are already on your board are marked "added", and the same problem number cannot be added twice.
- **Premium problems** are marked with 🔒. When you pick one, a warning appears: **Add anyway** adds it, **Cancel** does not. The local problem list has no Premium information, so the lock is not shown when LeetCode cannot be reached.
- **"Add manually:"** at the bottom of the results lets you add a title that is not on LeetCode.
- Only LeetCode problem links in the form `https://leetcode.com/problems/two-sum/` are accepted, including in imported files.

This app connects to LeetCode **without an account**. Because of that, it cannot fetch the description, code template or example tests of Premium problems, even if you have a Premium subscription.

### Board and time tracking

- When you drop a card on a column, you are asked "How many minutes did it take?". If you cancel, the card goes back to where it was.
- If a card is moved to another column, the time is asked again with the previous value filled in. Dragging a card back to Backlog clears its time; reordering cards within a column does not ask for a time.
- Click the time on a card to edit it. Durations of 60 minutes or more are shown in hours: 72 minutes → `1h 12m`.
- Column headers show the number of problems and their total time; the bar at the top shows the total, the count per column and the average time.
- Every change is saved immediately; there is no "Save" button.

### Language

- The **TR / EN** switch in the top bar changes the interface language. On first launch, it follows your browser's language.
- "Language of VS Code files" in **⚙ Settings** is separate from the interface language. It sets the language of these texts in the generated files:
  - `PROBLEM.md` headings
  - Labels in the test output
  - Notes explaining why a problem has no tests
- LeetCode problem descriptions are never translated; they stay as they are on LeetCode (English).

### Solving in VS Code

1. Press ⌨ (**Solve in VS Code**) on a card and pick a language.
2. The app creates a temporary folder and opens it in VS Code. The folder contains:
   - The solution file (`solution.py`, `Solution.java`, etc.): only LeetCode's template; you write your solution here.
   - The example tests, in a separate file (`tests.py`, `tests.ts`, `Main.java`, `Program.cs`, …).
   - Helper classes such as `ListNode`/`TreeNode`, in a separate file, only when the problem uses them.
   - The problem description (`PROBLEM.md`).
3. Run the tests with **Ctrl+Shift+B**. In Python, JavaScript and TypeScript you can also use F5 to run them in the debugger; you can put breakpoints directly in the solution file.
4. When you are done, press **Close environment** on the card. **Only the solution file** is saved to your board, and the temporary folder is deleted. You can view the saved code with the `{ }` (**Show code**) button on the card; it is ready to paste into LeetCode.

When you open the same problem again in the same language, your solution comes back, and the tests are generated again in the current file language.

Only one environment can be open at a time. The time is tracked from the moment you open the environment; when you drag the card into a column, the elapsed time is filled in for you.

When you open a **Premium problem**, a warning appears before the environment is created: since its content cannot be fetched, the environment opens with an empty solution file and no tests. **Open anyway** opens it, **Cancel** creates nothing.

In **⚙ Settings** you can turn these on or off:
- Closing the VS Code window when the environment is closed
- Auto save in the environment folder (only for that folder; your global VS Code settings do not change)
- Showing a warning before the environment is closed

#### Closing the VS Code window automatically

Only that environment's window is closed; other VS Code windows are not touched. If the window has unsaved changes, it is not closed and you are asked to save first.

| System | Notes |
|---|---|
| Windows | Works out of the box. Windows does not allow the environment folder to be deleted while its VS Code window is open; if the window stays open, the folder is deleted automatically once you close it. |
| macOS | Needs Accessibility permission on first use: allow the terminal you run the app from in System Settings → Privacy & Security → Accessibility. |
| Linux | Works in an X11 session with `wmctrl` installed (e.g. `sudo apt install wmctrl`). It does not work on Wayland; close the window yourself there. |

The macOS and Linux rows have not been tested on real systems; see [Test status](#test-status).

#### Limits of the automatic tests

- The tests only use the examples shown in the problem. Seeing "OK" does not mean your solution will pass LeetCode's hidden tests.
- For problems where the order of the answer does not matter, or where the result is random, a correct solution may show as "DIFFERENT".
- Some problems get no automatic tests. In that case, the reason is written in the test file and in `PROBLEM.md`:
  - Premium problems
  - SQL problems
  - Problems that use a custom judge on LeetCode
  - Problems that use LeetCode-specific types (e.g. `NestedInteger`)
  - The JavaScript-only "30 Days of JavaScript" series
- If you run the Python tests before writing your solution, you get an `IndentationError`, because LeetCode's template comes with an empty function body.

### Data and backups

- Database: `data/app.db`
- Backups: the `backups/` folder. The server takes a backup every time it starts and stops, and keeps the 20 most recent ones.
- **Export (JSON)** / **Import (JSON)** in the top bar let you move your whole list, including saved solutions, as JSON. Importing replaces your current list; you are asked to confirm first, and a backup is taken automatically.

Neither folder is committed to git, so everyone starts with their own empty board.

### Settings (`.env`)

Settings are read from the `.env` file in the project root. `npm run setup` creates it from `.env.example`; to create it by hand:

```
cp .env.example .env        # macOS / Linux
copy .env.example .env      # Windows
```

`.env` is not committed to git; `.env.example` is. Empty values fall back to the defaults. Relative folder paths are resolved from the project root.

**You do not have to create `.env` yourself.** If it is missing:

| How you start the app | What happens |
|---|---|
| `start.bat` / `start.sh` | `.env` is created from `.env.example` automatically and the message `.env created from .env.example.` is printed. |
| `npm start` or `node server/server.js` | The app runs with the default values in the table below. No `.env` is created and no message is shown. |
| `.env.example` is missing too | The message `.env.example not found, skipped.` is printed and the app runs with the default values. |

The default values are the same as the ones in `.env.example`, so the app works the same way with or without `.env`. You only need it if you want to change a setting.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port. The start scripts and `npm run dev` use it too. |
| `HOST` | `127.0.0.1` | The address the server listens on. By default, the app can only be reached from your own computer. |
| `LT_DATA_DIR` | `data` | Database folder |
| `LT_BACKUP_DIR` | `backups` | Backup folder |
| `LT_WORKSPACE_DIR` | the system temp folder | Where VS Code environments are created. The app only deletes folders it created itself (marked with `.lc-workspace`). |

### Security

- By default, the server can only be reached from your own computer (`127.0.0.1`). If you change `HOST`, you expose the app to everyone on your network, and the app has no user accounts.
- Problem links and environment folder names are validated; an imported file cannot delete files outside the environment folder or run commands.

### Test status

The app was tested end to end only on **Windows 11, Node.js 24, Python 3.15, JDK 21, .NET 10 and VS Code 1.150.**

The following were **not tested** on real systems, or were only partly tested:

| Area | Status |
|---|---|
| macOS and Linux | The app was never run on these systems. |
| `start.sh` | Only its syntax was checked; its port reading and browser selection logic were tested with fake commands. It was not run on a real macOS/Linux system. |
| Closing the VS Code window automatically (macOS, Linux) | The macOS AppleScript was never run. For macOS and Linux (`wmctrl`), only the logic was tested, using fake command output. |
| C++, Go, Rust | The compilers for these languages were not available on the test computer, so the generated files were never compiled or run. These languages have no automatic tests anyway. |
| Minimum versions | Minimum versions such as Node.js 20.12, Node.js 22.18 for TypeScript and JDK 11 are based on documentation; only the versions above were tested. |
| Automatic test generation | Checked by running and compiling the tests for about 620 LeetCode problems, not all of them. It may break if LeetCode changes its data format. |
| Touch screens | The phone layout was checked; touch drag and drop was not tested. |

### Project structure

```
server/    Express API, SQLite, backups, LeetCode search, VS Code environments
client/    React + Vite interface
start.bat  Start script for Windows
start.sh   Start script for macOS / Linux
```

### Contributing

Contributions are welcome. Feel free to fork the repository, make your changes and open a pull request.

- Help is especially welcome in the areas listed under [Test status](#test-status), such as macOS, Linux, C++, Go and Rust.
- Please keep pull requests focused on a single change and describe what you changed and how you tested it.
- Any new interface text must be added in both English and Turkish, in `client/src/i18n.js` and `server/i18n.js`.

### License

This project is licensed under the [MIT License](LICENSE).

---

## Türkçe

Çözdüğün LeetCode problemlerini bir panoda takip etmek ve problemleri kendi bilgisayarında, VS Code'da çözmek için küçük bir yerel uygulama.

- Problemleri numara ya da isimle arayıp ekleyebilirsin; LeetCode Premium problemler kilitle işaretlenir.
- Kartları "Çözdüm", "İpucuyla çözdüm" ve "Çözemedim" sütunlarına sürükleyip ne kadar sürdüğünü kaydedebilirsin.
- Bir problemi VS Code'da açtığında LeetCode'un şablonu ve örnek testleri hazır gelir. Testleri tek tuşla çalıştırırsın.
- Veriler bilgisayarındaki bir SQLite dosyasında tutulur. Uygulama kapatılıp açıldığında kaldığın yerden devam eder.
- Arayüz Türkçe ve İngilizcedir.

### Gereksinimler

- **Node.js 20.12 veya üstü** (https://nodejs.org)
- **VS Code** ve terminalden `code` komutu. Windows kurulumunda genelde hazır gelir. Mac ve Linux'ta VS Code içinde Ctrl/Cmd+Shift+P → "Shell Command: Install 'code' command in PATH" ile eklenir.
- Problemleri hangi dilde çözeceksen o dilin araçları:

| Dil | Gerekli | Otomatik test |
|---|---|---|
| Python | Python 3 | Var |
| JavaScript | Node.js | Var |
| TypeScript | Node.js 22.18+ | Var |
| Java | JDK 11+ | Var |
| C# | .NET SDK | Var |
| C++ | g++ veya clang++ | Yok, örnekler yorum olarak eklenir |
| Go | Go | Yok, örnekler yorum olarak eklenir |
| Rust | Rust (rustup) | Yok, örnekler yorum olarak eklenir |

Uygulama hiçbir dil, derleyici ya da VS Code eklentisi kurmaz. Bilgisayarında kurulu olmayan diller listede soluk görünür ve ne kurman gerektiği yazar. Otomatik tamamlama için VS Code'da ilgili dil eklentisini (Python, Extension Pack for Java, C# Dev Kit vb.) kendin kurmalısın; eksik olanlar dil seçme penceresinde belirtilir.

### Kurulum

```
git clone <repo-adresi>
cd leetcode-tracker
npm run setup
```

`npm run setup` şunları yapar:
- Sunucu ve arayüz bağımlılıklarını kurar.
- `.env` yoksa `.env.example`'dan oluşturur.
- İnternet yokken kullanılacak yerel problem listesini indirir.

### Çalıştırma

| Sistem | Komut |
|---|---|
| Windows | `start.bat` dosyasına çift tıkla |
| Mac / Linux | `./start.sh` (gerekirse önce `chmod +x start.sh`, ya da `bash start.sh`) |
| Hepsi | `npm start`, sonra tarayıcıda http://localhost:3000 |

Başlatma dosyaları gerekirse kurulumu yapar ve sunucuyu başlatır. Sunucu hazır olunca uygulama **varsayılan tarayıcında** açılır (Windows'ta sistemin varsayılan tarayıcısı, Mac'te `open`, Linux'ta `xdg-open`). Port `.env`'deki `PORT` değerinden okunur. `start.sh` gerçek macOS/Linux'ta test edilmedi; bkz. [Test durumu](#test-durumu).

Kapatmak için sunucunun çalıştığı pencerede **Ctrl+C**'ye bas. Kapanırken veritabanının yedeği alınır.

Geliştirme için `npm run dev` komutunu kullan. Arayüzü 5173 portunda anlık yenilemeyle açar.

### Problem ekleme

- Üstteki kutuya numara ya da isim yaz; yazmayı bıraktıktan kısa süre sonra LeetCode'da aranır. LeetCode'a ulaşılamazsa yerel listede aranır.
- Sonuçlarda numara, başlık ve zorluk görünür. Panoda zaten olan problemler "eklendi" olarak işaretlidir; aynı numaralı problem ikinci kez eklenmez.
- **Premium problemler** 🔒 ile işaretlenir. Seçtiğinde bir uyarı çıkar; **Yine de ekle** dersen eklenir, **İptal** dersen eklenmez. Yerel listede Premium bilgisi olmadığı için LeetCode'a ulaşılamadığında kilit görünmez.
- Listenin en altındaki **"Elle ekle"** ile LeetCode'da olmayan bir başlığı da ekleyebilirsin.
- Bağlantı olarak yalnızca `https://leetcode.com/problems/two-sum/` biçimindeki LeetCode problem bağlantıları kabul edilir; içe aktarılan dosyalar için de aynı kural geçerlidir.

Bu uygulama LeetCode'a **hesapsız** bağlanır. Bu yüzden Premium aboneliğin olsa bile Premium problemlerin açıklamasını, kod şablonunu ve örnek testlerini alamaz.

### Pano ve süre

- Kartı bir sütuna sürükleyince "Kaç dakikada çözdün?" sorulur. İptal edersen kart eski yerine döner.
- Kart başka bir sütuna taşınırsa süre yeniden sorulur ve eski değer hazır gelir. Bekleyenler'e geri sürüklenirse süre silinir; aynı sütun içinde sıra değiştirmek süre sormaz.
- Karttaki süreye tıklayarak düzenleyebilirsin. 60 dakika ve üstü saat olarak gösterilir: 72 dakika → `1sa 12dk`.
- Sütun başlıklarında problem sayısı ve toplam süre, üstteki şeritte toplam, sütun başına adet ve ortalama süre görünür.
- Her değişiklik anında kaydedilir; ayrıca bir "Kaydet" butonu yoktur.

### Dil

- Üst çubuktaki **TR / EN** düğmesi arayüz dilini değiştirir. İlk açılışta tarayıcının diline göre seçilir.
- **⚙ Ayarlar** penceresindeki "VS Code dosyalarının dili", arayüz dilinden ayrı bir ayardır. Üretilen dosyalarda şu metinlerin dilini belirler:
  - `PROBLEM.md` başlıkları
  - Test çıktısındaki etiketler
  - Testsizlik notları
- LeetCode'un problem açıklamaları çevrilmez, LeetCode'da nasılsa öyle (İngilizce) kalır.

### VS Code'da çözme

1. Karttaki ⌨ butonuna bas ve dili seç.
2. Uygulama geçici bir klasör oluşturur ve VS Code'u açar. Klasörde şunlar olur:
   - Çözüm dosyası (`solution.py`, `Solution.java` vb.): sadece LeetCode'un şablonu; çözümünü buraya yazarsın.
   - Örnek testler ayrı bir dosyada (`tests.py`, `tests.ts`, `Main.java`, `Program.cs`…).
   - `ListNode`/`TreeNode` gibi yardımcı sınıflar: sadece problem bunları kullanıyorsa, ayrı bir dosyada.
   - Problem açıklaması (`PROBLEM.md`).
3. Testleri **Ctrl+Shift+B** ile çalıştır. Python, JavaScript ve TypeScript'te F5 ile hata ayıklayıcı da çalışır; durma noktalarını doğrudan çözüm dosyasına koyabilirsin.
4. Bitirince kartta **"Ortamı kapat"**a bas. **Sadece çözüm dosyası** panoya kaydedilir ve geçici klasör silinir. Kaydedilen koda karttaki `{ }` butonundan bakabilirsin; LeetCode'a doğrudan yapıştırılabilir.

Aynı problemi aynı dille tekrar açtığında çözümün geri gelir, testler ise her seferinde güncel dosya diliyle yeniden üretilir.

Aynı anda tek bir ortam açık olabilir. Ortamı açtığın andan itibaren süre tutulur; kartı bir sütuna sürüklediğinde geçen süre hazır gelir.

**Premium bir problemi** açmak istediğinde, ortam oluşturulmadan önce uyarı çıkar: içerik alınamadığı için ortam boş bir çözüm dosyasıyla ve testsiz açılır. **Yine de aç** dersen açılır, **İptal** dersen hiçbir şey oluşturulmaz.

**⚙ Ayarlar** penceresinden şunları açıp kapatabilirsin:
- Ortam kapanınca VS Code penceresinin de otomatik kapanması
- Ortam klasöründe otomatik kaydetme (yalnızca o klasör için; genel VS Code ayarların değişmez)
- Kapatmadan önce uyarı gösterilmesi

#### VS Code penceresini otomatik kapatma

Sadece o ortamın penceresi kapatılır, diğer VS Code pencerelerine dokunulmaz. Kaydedilmemiş değişiklik varsa pencere kapatılmaz, önce kaydetmen istenir.

| Sistem | Durum |
|---|---|
| Windows | Ek bir şey gerekmez. Windows, VS Code penceresi açıkken ortam klasörünün silinmesine izin vermez. Pencere açık kalırsa klasör, pencereyi kapattığında otomatik silinir. |
| macOS | İlk kullanımda Erişilebilirlik izni gerekir: Sistem Ayarları → Gizlilik ve Güvenlik → Erişilebilirlik bölümünden uygulamayı çalıştırdığın terminale izin ver. |
| Linux | X11 oturumunda ve `wmctrl` kuruluyken çalışır (ör. `sudo apt install wmctrl`). Wayland'de çalışmaz; pencereyi kendin kapatırsın. |

macOS ve Linux satırları gerçek sistemlerde test edilmedi; bkz. [Test durumu](#test-durumu).

#### Otomatik testlerin sınırları

- Testler yalnızca problemdeki görünen örneklerle çalışır. "OK" görmek, LeetCode'un gizli testlerinden de geçeceğin anlamına gelmez.
- Cevabın sırasının önemsiz olduğu ya da rastgele sonuç üreten problemlerde doğru çözüm "FARKLI" görünebilir.
- Bazı problemlerde otomatik test üretilmez. Bu durumda test dosyasında ve `PROBLEM.md`'de nedeni yazar:
  - Premium problemler
  - SQL soruları
  - LeetCode'un özel değerlendirici kullandığı problemler
  - LeetCode'a özel tipler kullanan problemler (ör. `NestedInteger`)
  - Sadece JavaScript'e özel "30 Days of JavaScript" serisi
- Python'da çözümü yazmadan testleri çalıştırırsan `IndentationError` görürsün; LeetCode'un şablonunda fonksiyon gövdesi boş gelir.

### Veriler ve yedekler

- Veritabanı: `data/app.db`
- Yedekler: `backups/` klasörü. Sunucu her açılış ve kapanışta yedek alır, en yeni 20 yedek tutulur.
- Üst menüdeki **Dışa aktar / İçe aktar** ile tüm listeyi (kayıtlı çözümler dahil) JSON olarak taşıyabilirsin. İçe aktarma mevcut listeyi değiştirir; öncesinde onay istenir ve otomatik yedek alınır.

İki klasör de git'e eklenmez. Herkes kendi boş panosuyla başlar.

### Ayarlar (`.env`)

Ayarlar proje kökündeki `.env` dosyasından okunur. `npm run setup` bu dosyayı `.env.example`'dan kendisi oluşturur; elle oluşturmak istersen:

```
cp .env.example .env        # Mac / Linux
copy .env.example .env      # Windows
```

`.env` git'e eklenmez, `.env.example` eklenir. Boş bırakılan bir değer için varsayılan kullanılır. Klasör yolları göreli yazılırsa proje köküne göre çözülür.

**`.env`'yi kendin oluşturmak zorunda değilsin.** Dosya yoksa:

| Uygulamayı nasıl başlattığın | Ne olur |
|---|---|
| `start.bat` / `start.sh` | `.env`, `.env.example`'dan otomatik oluşturulur ve ekrana `.env created from .env.example.` yazılır. |
| `npm start` ya da `node server/server.js` | Uygulama aşağıdaki tablodaki varsayılan değerlerle çalışır. `.env` oluşturulmaz, mesaj gösterilmez. |
| `.env.example` da yoksa | Ekrana `.env.example not found, skipped.` yazılır ve uygulama varsayılan değerlerle çalışır. |

Varsayılan değerler `.env.example`'dakilerle aynı olduğu için uygulama `.env` olsa da olmasa da aynı şekilde çalışır. `.env` yalnızca bir ayarı değiştirmek istersen gerekir.

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `PORT` | `3000` | Sunucu portu. Başlatma dosyaları ve `npm run dev` de bu portu kullanır. |
| `HOST` | `127.0.0.1` | Sunucunun dinlediği adres. Varsayılan olarak sadece kendi bilgisayarından erişilir. |
| `LT_DATA_DIR` | `data` | Veritabanı klasörü |
| `LT_BACKUP_DIR` | `backups` | Yedek klasörü |
| `LT_WORKSPACE_DIR` | sistemin geçici klasörü | VS Code ortamlarının açıldığı klasör. Uygulama burada yalnızca kendi oluşturduğu (`.lc-workspace` işaretli) klasörleri siler. |

### Güvenlik

- Sunucu varsayılan olarak yalnızca kendi bilgisayarından erişilebilir (`127.0.0.1`). `HOST`'u değiştirirsen uygulamayı ağdaki herkese açmış olursun; uygulamada kullanıcı hesabı yoktur.
- Problem bağlantıları ve ortam klasörü adları doğrulanır; içe aktarılan bir dosya, ortam klasörü dışında dosya silemez ya da komut çalıştıramaz.

### Test durumu

Uygulama uçtan uca yalnızca şu ortamda test edildi: **Windows 11, Node.js 24, Python 3.15, JDK 21, .NET 10, VS Code 1.150.**

Aşağıdakiler gerçek ortamda **test edilmedi** ya da yalnızca kısmen test edildi:

| Alan | Durum |
|---|---|
| macOS ve Linux | Uygulama bu sistemlerde hiç çalıştırılmadı. |
| `start.sh` | Yalnızca sözdizimi denetlendi; port okuma ve tarayıcı seçme mantığı sahte komutlarla denendi. Gerçek macOS/Linux'ta çalıştırılmadı. |
| VS Code penceresini otomatik kapatma (macOS, Linux) | macOS'taki AppleScript hiç çalıştırılmadı. macOS ve Linux (`wmctrl`) için yalnızca mantık, sahte komut çıktılarıyla test edildi. |
| C++, Go, Rust | Test bilgisayarında bu dillerin derleyicileri yoktu; üretilen dosyalar hiç derlenmedi ya da çalıştırılmadı. Bu dillerde otomatik test zaten yok. |
| En düşük sürümler | Node.js 20.12, TypeScript için Node.js 22.18, JDK 11 gibi en düşük sürümler belgelere dayanıyor; yalnızca yukarıdaki sürümlerle denendi. |
| Otomatik test üretimi | LeetCode'daki problemlerin yaklaşık 620'sinde çalıştırılarak ve derlenerek denendi, hepsinde değil. LeetCode veri biçimini değiştirirse bozulabilir. |
| Dokunmatik ekran | Telefon görünümünde düzen kontrol edildi; dokunmatik sürükle-bırak denenmedi. |

### Proje yapısı

```
server/    Express API, SQLite, yedekleme, LeetCode araması, VS Code ortamları
client/    React + Vite arayüzü
start.bat  Windows için başlatma
start.sh   Mac / Linux için başlatma
```

### Katkıda bulunma

Projeye katkılarınızı bekliyorum. Depoyu fork edip değişikliklerinizi yapabilir ve pull request açabilirsiniz.

- Özellikle [Test durumu](#test-durumu) bölümünde sayılan alanlarda (macOS, Linux, C++, Go, Rust gibi) yardıma açığım.
- Pull request'leri tek bir değişikliğe odaklı tutmanızı ve neyi değiştirip nasıl test ettiğinizi yazmanızı rica ederim.
- Arayüze eklenen her yeni metin hem İngilizce hem Türkçe olarak `client/src/i18n.js` ve `server/i18n.js` dosyalarına eklenmelidir.

### Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.
