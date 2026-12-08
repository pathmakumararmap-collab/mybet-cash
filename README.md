# Mybet Cash (Agent app)

Mybet master agents ලා සහ sub agents ලා players ලට deposit සහ pay out කරන්න පාවිච්චි කරන mobile app එක.
React Native + Expo (SDK 58) + Expo Router + TypeScript වලින් හදලා තියෙන්නේ.

Fonts: English text වලට **Inter**, සිංහල text වලට **Noto Sans Sinhala**. ඉලක්කම් දෙකේම Inter (tabular digits) වලින් පෙන්නන නිසා columns හරියට පෙළ ගැහෙනවා. "mybet" logo එක විතරක් Barlow Bold Italic. Font sizes සහ weights `src/theme/colors.ts` සහ screens වල තියෙනවා.

දැනට app එක **mock data** වලින් වැඩ කරනවා. Balance, අද එකතුව, transactions ඇත්ත විදියටම වෙනස් වෙනවා. App එක reload කළාම ඒ දත්ත මුල් තත්ත්වයට යනවා.

## Demo login

| Account | Username | Password | PIN |
|---|---|---|---|
| Master agent | `demo` (හෝ `2004517`) | `mybet123` | `1234` |
| Sub agent | `sub` (හෝ `2004588`) | `mybet123` | `1234` |

Sub agent (`2004588`) ඉන්නේ master `2004517` යටතේ. Sub agent login වුණාම:
- Home එකේ "Send to Web Management" පේන්නේ නෑ. Link එකෙන් ගියත් Home එකට හරවලා යවනවා.
- Top-ups පේන්නේ "Master agent ගෙන්" කියලා. Commission notifications එන්නේ නෑ, මොකද commission යන්නේ master ගේ Web Management එකට.
- Profile එකේ SUB AGENT badge එක, master ගේ EPOS ID එක සහ sub agent ගේම withdrawal address එක (Desk 02).
- Pay out test කරන්න code: `S5D1` (2,500). Master ගේ code එකක් (`K7Q2`) ගැහුවොත් "ලොකු withdrawals ගෙවන්නේ ඔබගේ master agent" කියලා පෙන්නනවා.
- PIN / password අමතක වුණොත් "ඔබගේ master agent ට කියන්න" කියලා පෙන්නනවා.

Log out වෙලා අනිත් account එකෙන් login වුණාම ඒ account එකට අලුත් demo data පටන් ගන්නවා.

Pay out test කරන්න withdrawal codes: `K7Q2` (3,500) සහ `M3X9` (12,000)
Deposit test කරන්න Game IDs: `2193356610`, `2207413958`, `2215570031`. `1111111111` කියන්නේ block කරපු player කෙනෙක්.

Deposit cancel test කරන්න:
- Login වුණාම Recent transactions වල K. Perera ට තත්පර 40කට කලින් දාපු deposit එකක timer bubble එක පේනවා. ඒක touch කරලා cancel කරන්න පුළුවන්.
- R. Kumar (`2215570031`) deposit එකක් ලැබිලා තත්පර 10කින් bet කරනවා. ඊට පස්සේ ඒ deposit එක cancel කරන්න බෑ.

Net එක කැඩුණොත් වෙන දේ test කරන්න:
- A. Fernando (`2188002417`) ට deposit කරන්න. Deposit එක server එකට යනවා, හැබැයි උත්තරය නැති වෙනවා. "Check වෙනවා…" screen එක පෙන්නලා, ටික වෙලාවකින් receipt එක පෙන්නනවා.
- S. Jayasinghe (`2176648120`) ට deposit කරන්න. Request එක server එකට යන්නේම නෑ. "ඒක ගියේ නෑ" කියලා පෙන්නනවා. "ආයෙත් කරන්න" එබුවම ඒක සාර්ථක වෙනවා.
- Check වෙද්දී "Home එකට" එබුවොත් Home එකේ කහ banner එකක් පේනවා. ප්‍රතිඵලය එනකම් Deposit / Withdraw / Send to WM එබුවම යන්නේ check කරන screen එකට.

## Windows PC එකේ run කරන හැටි

1. **Node.js 22 LTS** install කරන්න: https://nodejs.org
2. Phone එකට Play Store එකෙන් **Expo Go** app එක දාගන්න.
3. Zip file එක extract කරලා, ඒ folder එකේ PowerShell එකක් open කරන්න.
4. Packages install කරන්න:
   ```powershell
   npm install
   ```
5. App එක start කරන්න:
   ```powershell
   npx expo start
   ```
6. Terminal එකේ පේන QR code එක Expo Go app එකෙන් scan කරන්න. PC එකයි phone එකයි එකම Wi-Fi එකට connect කරලා තියෙන්න ඕන.

Browser එකේ බලන්න ඕන නම් `npx expo start` run කරලා `w` ඔබන්න.

## Folder structure

```
src/
  app/                 Screens (Expo Router: file එකක් = screen එකක්)
    login.tsx
    (app)/             Login වෙලා ඉන්නකොට විතරක් පේන screens
      home.tsx
      notifications.tsx      දැනුම්දීම් (New / Read, දින අනුව)
      deposit/index.tsx      Game ID keypad (step 1)
      deposit/amount.tsx     මුදල, quick amounts, bank reference (step 2)
      pin.tsx                PIN confirm (pay out, send to WM, PIN on නම් deposit)
      success.tsx            Receipt + share
      checking.tsx           Net එක කැඩුණොත්: ගනුදෙනුව ගියාද කියලා server එකෙන් අහනවා
      payout/index.tsx       Withdrawal code + address එකට ආපු requests
      payout/confirm.tsx
      transactions.tsx       Totals, search, filters, period, XLSX/CSV export
      topups.tsx             Top-up history
      send-to-wm.tsx         Master ට විතරයි: EPOS → Web Management
      profile/index.tsx      Profile + settings
      profile/security.tsx   PIN වෙනස් කිරීම, fingerprint
      profile/quick-amounts.tsx
  api/
    types.ts           Data shapes සහ API interface එක
    mock.ts            Mock backend එක (දැනට පාවිච්චි වෙන්නේ මේක)
    live.ts            ඇත්ත Laravel API client එක
  components/          Buttons, keypad, sheets, calendar, transaction rows,
                       UpdateGate (app updates), PushRouter (push notification touch කළාම)
  i18n/strings.ts      English සහ සිංහල text ඔක්කොම
  store/               Session, settings, pending (check වෙන ගනුදෙනුව), appUpdate
  theme/colors.ts      Day / Night colors, fonts
  lib/                 Formatting, secure storage, XLSX/CSV export, dialogs, nav (double tap guard),
                       push.ts (push notifications), appUpdate.ts (OTA + APK updates)
scripts/check-release.js   EAS build එකට කලින් check කරනවා (පහළ බලන්න)
```

## Features

- Login (remember me), demo hint එක mock mode එකේ විතරයි පේන්නේ
- Home: EPOS balance, අද deposit සහ pay out එකතුව, අලුත්ම ගනුදෙනු 5, pull to refresh, bell එකේ නොකියවපු ගාණ
- Deposit: Game ID keypad එක (clipboard paste එක්ක). Game ID එකේ ඉලක්කමක් උඩ touch කළාම cursor එක එතනට එනවා, ඊට පස්සේ keypad එකෙන් එතන මකන්න / දාන්න පුළුවන් → player ගේ නම → quick amounts → balance/limit check → deposit
- **Deposit cancel:** වැරදි deposit එකක් විනාඩි 3ක් ඇතුළත cancel කරන්න පුළුවන්. Player ඒ මුදලින් bet එකක් දාලා නම් විනාඩි 3 ඉවර වෙලා නැති වුණත් බෑ. Cancel කළාම MBC ආපහු agent ගේ EPOS එකට එනවා.
- Cancel කරන්න පුළුවන් deposit වල row එකේ ⏱ countdown bubble එකක් තියෙනවා. Home එක ඒ වෙලාවේ තත්පර 15න් 15ට check කරනවා. ඒ නිසා player play කළාම bubble එක ඉක්මනට නැති වෙනවා.
- **දවසේ සීමාවක් නෑ:** Deposit සහ pay out වලට daily limit එකක් නෑ. Home එකේ අද කරපු deposit සහ pay out එකතුව පෙන්නනවා. Server එකෙන් කවදා හරි එක agent කෙනෙකුට limit එකක් (`dailyLimit`) එව්වොත්, app එක ආයෙත් limit bar එක පෙන්නනවා.
- Deposit වලට PIN එක **optional**. Settings → "Deposit වලට PIN" on කළොත් විතරක් ඉල්ලනවා (default off).
- Pay out: withdrawal code → valid/expiry → player ට ගෙවන මුදල → transfer reference → PIN
- Pay out සහ Send to WM වලට PIN එක හැමවෙලේම ඕන. Fingerprint on කළොත් PIN එක phone එකේ secure storage එකේ තියාගන්නවා.
- ගනුදෙනුවක් touch කළාම "Transaction details" sheet එක: අංකය (copy කරන්න පුළුවන්), දිනය / වේලාව, status, වර්ගය, Game ID, reference, cashier, EPOS ID, මුදල
- Notifications: New / Read tabs, දින අනුව group කරලා, calendar එකෙන් කාලය තෝරන්න, "ඔක්කොම කියෙව්වා". Withdrawal request එකක් touch කළාම Pay out screen එකට, top-up එකක් touch කළාම Top-up history එකට යනවා.
- Double tap guard: button එකක් ඉක්මනට දෙපාරක් එබුවත් screen එක open වෙන්නේ එක පාරයි
- Idempotency key: button එක දෙපාරක් එබුවත් සල්ලි දෙපාරක් යන්නේ නෑ
- **Net එක කැඩුණොත්:** Deposit, pay out, Send to WM එකක් යවද්දී උත්තරයක් නාවොත් (තත්පර 20), app එක "Check වෙනවා…" screen එකට යනවා. ඒ ගනුදෙනුවේ Idempotency-Key එකෙන් server එකෙන් අහනවා ඒක ගියාද කියලා. ගියා නම් receipt එක, නැත්නම් "ගියේ නෑ, ආයෙත් කරන්න" කියලා පෙන්නනවා. ප්‍රතිඵලය එනකම් අලුත් money action එකක් කරන්න දෙන්නේ නෑ. App එක වහලා ආයෙත් ඇරියත් මේක මතක තියාගෙන check කරනවා.
- **Push notifications:** Withdrawal request, top-up, commission, Mybet පණිවිඩ phone එකට එනවා. Touch කළාම අදාළ screen එක open වෙනවා. Settings එකේ on / off තත්ත්වය පේනවා.
- **App updates:** App එක ඇතුළෙන්ම update වෙනවා (පහළ "Updates" කොටස බලන්න)
- Password / PIN අමතක වුණොත්: master agent ලාට "Mybet අමතන්න" කියලා, sub agent ලාට "master agent ට කියන්න" කියලා පෙන්නනවා. App එකේ Zyncochat ගැන කිසිම දෙයක් නෑ.
- Receipt එක WhatsApp වගේ apps වලට share කරන්න පුළුවන්
- Transactions: Today / 7 days / 30 days / calendar, filters, Game ID search, **Excel (XLSX)** සහ **CSV** download
- Top-up history, Send to WM (master ට විතරයි)
- Settings: English / සිංහල, Day / Night / phone එකේ theme එක, deposit වලට PIN, PIN වෙනස් කිරීම, quick amounts, notifications, updates, log out

## Laravel backend එකට connect කරන හැටි

1. `.env.example` file එක `.env` නමින් copy කරලා `EXPO_PUBLIC_API_URL` එකට API address එක දාන්න.
2. App එක restart කරන්න. එතකොට `src/api/live.ts` එක පාවිච්චි වෙනවා.

Laravel එකේ හදන්න ඕන endpoints (Bearer token auth, JSON):

| Method | Path | Body / query | Response |
|---|---|---|---|
| POST | `/agent/login` | `username, password` | `{ token, agent }` |
| GET | `/agent/me` | | `Agent` |
| POST | `/agent/logout` | | 204 |
| GET | `/agent/wallet` | | `Wallet` (`dailyLimit: null` = සීමාවක් නෑ) |
| GET | `/agent/transactions` | `from, to, type?, search?, limit?` | `Transaction[]` (`status`, `reference?`, `cancelSecondsLeft?` එක්ක) |
| GET | `/agent/players/{gameId}` | | `Player` |
| POST | `/agent/deposits` | `gameId, amount, bankRef?, pin?` + `Idempotency-Key` header | `Receipt` |
| POST | `/agent/deposits/{id}/cancel` | `Idempotency-Key` header | `{ transaction, balanceAfter }` |
| GET | `/agent/withdrawals/pending` | | `PendingWithdrawal[]` (codes නැතුව) |
| GET | `/agent/withdrawals/by-code/{code}` | | `Withdrawal` |
| POST | `/agent/payouts` | `code, transferRef?, pin` + `Idempotency-Key` | `Receipt` |
| POST | `/agent/wm-transfers` | `amount, pin` + `Idempotency-Key` | `Receipt` |
| GET | `/agent/notifications` | `from, to` | `AppNotification[]` |
| GET | `/agent/notifications/unread-count` | | `{ count }` |
| POST | `/agent/notifications/read` | `ids` හෝ `all: true` | 204 |
| GET | `/agent/operations/{key}` | | `{ status: "done", receipt }` / `{ status: "processing" }` / `{ status: "not_found" }` |
| POST | `/agent/push-tokens` | `token, platform, deviceName?` | 204 |
| DELETE | `/agent/push-tokens/{token}` | | 204 |
| GET | `/app/android/latest` (login නැතුව) | | `AppRelease` (පහළ බලන්න) |
| POST | `/agent/pin/verify` | `pin` | 204 |
| POST | `/agent/pin` | `current, next` | 204 |

Data shapes ඔක්කොම `src/api/types.ts` එකේ තියෙනවා.
Error එකක් ආවොත් `{ "code": "WRONG_PIN", "message": "..." }` වගේ JSON එකක් return කරන්න. Codes: `INVALID_CREDENTIALS`, `UNAUTHENTICATED`, `PLAYER_NOT_FOUND`, `PLAYER_BLOCKED`, `INSUFFICIENT_BALANCE`, `DAILY_LIMIT`, `WRONG_PIN`, `CODE_INVALID`, `NOT_MASTER`, `PLAYER_PLAYED`, `CANCEL_EXPIRED`, `NOT_CANCELLABLE`.

**Server එකේ අනිවාර්යයෙන්ම check කරන්න ඕන දේවල්:** PIN (pay out, WM transfer වලට හැමවෙලේම; deposit එකේ `pin` ආවොත් විතරක්), balance, daily limit (agent කෙනෙකුට දාලා තියෙනවා නම්), withdrawal code එක ඒ agent ගේ address එකටද කියන එක, idempotency key එක. App එකේ checks තියෙන්නේ agent ට පහසු වෙන්න විතරයි.

Deposit එකේ PIN එක agent ට off කරන්න දීලා තියෙන නිසා, phone එක නැති වුණොත් හෝ login වෙලා තියෙද්දී වෙන කෙනෙක් අතට ගියොත් PIN නැතුව deposit කරන්න පුළුවන්. දැන් daily limit එකකුත් නැති නිසා, ඒ කෙනාට EPOS balance එක ඉවර වෙනකම් deposit කරන්න පුළුවන්. ඒ නිසා Web Management එකෙන් agent ගේ sessions log out කරන්න සහ EPOS එක freeze කරන්න පුළුවන් වෙන්න ඕන. ඒ වගේම එක agent කෙනෙකුට සාමාන්‍ය ගාණට වඩා ගොඩක් ලොකු deposit / pay out ආවොත් admin ට alert එකක් යන්න හදන්න.

**Deposit cancel එකට server එකේ නීති:**
1. Deposit එක දාලා තත්පර 180 ඇතුළත විතරයි. වෙලාව ගණන් කරන්නේ server එකේ clock එකෙන්. App එකට `cancelSecondsLeft` (තව තත්පර කීයක් තියෙනවද) එවන්න. එතකොට phone එකේ වෙලාව වැරදි වුණත් countdown එක හරියට පෙන්නනවා.
2. Deposit එකෙන් පස්සේ player bet එකක්, casino game එකක් හෝ withdrawal request එකක් කරලා නම්, නැත්නම් player ගේ balance එක deposit මුදලට වඩා අඩු නම් `PLAYER_PLAYED` error එක එවන්න.
3. Check කිරීම සහ refund එක එකම database transaction එකක කරන්න. Player ගේ wallet row එක lock කරන්න (`SELECT ... FOR UPDATE`). නැත්නම් cancel කරන තත්පරේම bet එකක් ගියොත් දෙකම සිද්ධ වෙන්න පුළුවන්.
4. Cancel කරපු deposit එකට 7% commission එක ගණන් කරන්න එපා.
5. Player ට notification එකක් යවන්න ("Agent ඔබගේ deposit එක cancel කළා"). ඒ වගේම agent ලා කීයක් cancel කරනවද කියලා admin report එකක තියාගන්න. වැඩිපුර cancel කරන agent ලා බලාගන්න පුළුවන්.
6. Errors: `PLAYER_PLAYED`, `CANCEL_EXPIRED` (විනාඩි 3 ඉවරයි), `NOT_CANCELLABLE` (deposit එකක් නෙවෙයි / දැනටමත් cancel කරලා).

Notification වල `kind` එක `topup`, `withdrawal_request`, `commission`, `notice` වලින් එකක්. App එක title / text එක app භාෂාවෙන් හදනවා. `notice` එකට විතරක් `title`, `body` server එකෙන් එවන්න.

**`/agent/operations/{key}` (net එක කැඩුණොත්):**
1. Money call එකක (`deposits`, `payouts`, `wm-transfers`) `Idempotency-Key` එක, agent id එක, තත්ත්වය සහ receipt එක table එකක save කරන්න. සල්ලි වෙනස් කරන database transaction එකේම මේකත් කරන්න.
2. Request එක වැඩ කරමින් තියෙද්දී `processing`, ඉවර නම් `done` + receipt එක, ඒ key එක කවදාවත් ආවේ නැත්නම් `not_found`.
3. වෙන agent කෙනෙක්ගේ key එකක් ඇහුවොත් `not_found` එවන්න.

**Push notifications (server):**
1. `push_tokens` table එකක් (agent_id, token, platform, device_name). Logout කළාම app එක token එක delete කරනවා.
2. Bell එකට notification එකක් හදන හැම වෙලාවකම, ඒ agent ගේ tokens වලට Expo Push API එකෙන් (`https://exp.host/--/api/v2/push/send`) යවන්න. Laravel වලට `expo-server-sdk-php` වගේ package එකක් පාවිච්චි කරන්න පුළුවන්.
3. Message එකට `channelId: "money"`, `priority: "high"`, `data: { kind, notificationId }` දාන්න. App එක `kind` එකෙන් open කරන්න ඕන screen එක තෝරනවා.

**`/app/android/latest` (in-app APK update):**
```json
{
  "versionCode": 7,
  "versionName": "1.2.0",
  "apkUrl": "https://your-domain/downloads/mybet-cash-7.apk",
  "sha256": "APK file එකේ SHA-256 hash එක",
  "sizeBytes": 38211584,
  "minVersionCode": 5,
  "notes": "අලුත් දේවල්..."
}
```
`minVersionCode` එකට වඩා පරණ app එකක් open කළාම, update කරනකම් පාවිච්චි කරන්න දෙන්නේ නෑ (security fix වගේ දේකට). APK එකේ hash එක Windows වල ගන්න: `certutil -hashfile mybet-cash-7.apk SHA256`. Hash එක ගැළපෙන්නේ නැත්නම් app එක ඒ APK එක install කරන්නේ නෑ.

## පළමු APK එක build කරන්න කලින් (ගොඩක් වැදගත්)

Agent ලා install කරන පළමු APK එකේ තියෙන දේවල් තමයි පස්සේ app එක ඇතුළෙන් update වෙන්න පුළුවන්ද කියලා තීරණය කරන්නේ. ඒ නිසා මේ පියවර ඔක්කොම පළමු build එකට කලින්ම කරන්න. `scripts/check-release.js` එක EAS build එක පටන් ගන්න කලින් මේවා check කරනවා. මොකක් හරි අඩු නම් build එක නවත්වලා, අඩු දේ මොකක්ද කියලා පෙන්නනවා.

1. **EAS CLI install කරලා login වෙන්න:**
   ```powershell
   npm install -g eas-cli
   eas login
   ```
2. **Expo project එක හදන්න:** `eas init`. මේකෙන් `app.json` එකට `extra.eas.projectId` එක එකතු වෙනවා.
3. **OTA updates on කරන්න:** `eas update:configure`. මේකෙන් `app.json` එකට `updates.url` එක එකතු වෙනවා.
4. **Firebase (push notifications වලට):**
   1. https://console.firebase.google.com එකේ project එකක් හදන්න.
   2. Android app එකක් add කරන්න. Package name එක හරියටම `lk.mybet.cash` වෙන්න ඕන.
   3. `google-services.json` file එක download කරලා project folder එකේ root එකට (app.json තියෙන තැනට) දාන්න.
   4. Firebase එකේ Project settings → Service accounts → "Generate new private key" ඔබලා JSON file එක ගන්න.
   5. `eas credentials` run කරලා Android → production → Google Service Account → "Push Notifications (FCM V1)" එකට ඒ JSON file එක upload කරන්න.
5. **API address එක:** `eas.json` එකේ `production` → `env` → `EXPO_PUBLIC_API_URL` එකට ඔයාගේ Laravel API address එක දාන්න. මේක හිස් නම් production build එක නවතිනවා. නැත්නම් app එක demo data වලින් වැඩ කරයි.
6. **Build කරන්න:**
   ```powershell
   eas build -p android --profile production
   ```
   පළමු build එකේදී EAS ඔයාට signing key එකක් (keystore) හදනවා. ඒ key එක **කවදාවත් නැති කරගන්න එපා**. `eas credentials` → Android → Keystore → Download වලින් backup එකක් ගන්න. Key එක නැති වුණොත් හෝ package name එක (`lk.mybet.cash`) වෙනස් කළොත්, අලුත් APK එක පරණ app එක උඩින් install වෙන්නේ නෑ. එතකොට හැම agent කෙනෙක්ටම app එක uninstall කරලා ආයෙත් දාන්න වෙනවා.
7. APK එක ඔයාගේ HTTPS site එකට upload කරලා agent ලාට link එක දෙන්න.

Test කරන්න `--profile preview` එකෙන් build කරන්නත් පුළුවන්. ඒකට API address එක අනිවාර්ය නෑ (demo data). හැබැයි agent ලාට දෙන්න එපා. Preview APK එකට එන්නේ `preview` channel එකේ updates විතරයි.

Push notifications සහ updates **Expo Go එකේ වැඩ කරන්නේ නෑ.** ඒවා test කරන්න APK එකක් ඕන.

## Updates (APK එකක් අතින් install නොකර)

**1. OTA update (බොහෝ වෙනස්කම් වලට):** Screens, text, logic, colors, අලුත් features (native library එකක් නැත්නම්):
```powershell
eas update --channel production --message "Deposit screen එකේ fix එක"
```
Agent කෙනෙක් app එක open කරනකොට update එක background එකේ download වෙනවා. ඊට පස්සේ Home එකේ "Update එක ready" banner එකක් පේනවා. ඒක touch කළාම app එක restart වෙලා update වෙනවා. Restart වෙන්නේ agent එබුවම විතරයි. ඒ නිසා deposit එකක් කරද්දී හදිස්සියේ restart වෙන්නේ නෑ. ඒක නොඑබුවත්, ඊළඟ පාර app එක open කරද්දී update එක apply වෙනවා. Settings → Update → "Updates බලන්න" එකෙනුත් check කරන්න පුළුවන්.

**2. Native update (අලුත් APK එකක්):** Native library එකක් add කළොත්, Expo SDK එක upgrade කළොත්, හෝ app.json එකේ android / plugins settings වෙනස් කළොත් මේක ඕන.
1. `eas build -p android --profile production`
2. APK එක site එකට upload කරලා SHA-256 hash එක ගන්න.
3. Server එකේ `/app/android/latest` එක update කරන්න. `versionCode` එක EAS build page එකේ තියෙනවා.
4. Agent ලා app එක open කරනකොට "අලුත් version එකක් තියෙනවා" sheet එක එනවා → "දැන් update කරන්න" → app එක ඇතුළෙම download වෙනවා → hash එක check කරනවා → Android installer එක open වෙනවා → "Update". Uninstall කරන්න ඕන නෑ, data සහ login එක එහෙමම තියෙනවා.
5. Android නීතියක් නිසා agent ට "Update" කියලා එක පාරක් tap කරන්න වෙනවා. පළමු වතාවට "Allow from this source" (Mybet Cash එකෙන් install කරන්න ඉඩ දෙන්න) එකත් on කරන්න වෙනවා. Play Store නැති app වලට මේක මගහරින්න බෑ.

App එක `runtimeVersion: fingerprint` පාවිච්චි කරන නිසා, native කොටස වෙනස් වුණ OTA update එකක් පරණ APK වලට යන්නේ නෑ. ඒ නිසා app එක crash වෙන්නේ නෑ. `eas update` එකක් කළාට කාටවත් update එක ආවේ නැත්නම්, ඒ කියන්නේ native කොටසක් වෙනස් වෙලා. එතකොට අලුත් APK එකක් build කරන්න.

## තවම නැති දේවල්

- ඇත්ත Laravel backend එක (දැනට mock)
- App icon එක app එක ඇතුළෙන් වෙනස් කිරීම (ඊළඟ native build එකේ)
- App lock (background එකෙන් ආපහු එනකොට PIN / fingerprint). පස්සේ update එකකින් දෙනවා.

## Checks

```powershell
npx tsc --noEmit
npx expo lint
```
#   m y b e t - c a s h  
 