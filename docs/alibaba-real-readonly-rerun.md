# Alibaba Real Readonly Rerun

This document fixes the rerun path for the real Alibaba International seller backend product-list readonly audit.

## 1. Profile placement

Default profile id:

- `alibaba-seller`

Default paths:

- profile directory: `D:\3.21agent\storage\browser-profiles\alibaba-seller\`
- storage state: `D:\3.21agent\storage\browser-profiles\alibaba-seller\storage-state.json`
- cookies: `D:\3.21agent\storage\browser-profiles\alibaba-seller\cookies.json`

If you use a different profile id, set:

- `ALIBABA_PROFILE_ID=<your-profile-id>`

## 2. If manual login is required

Run:

```powershell
npm.cmd run alibaba:login:prepare
```

Before rerunning, you can inspect whether the fixed seller profile is actually reusable:

```powershell
npm.cmd run alibaba:real:status
```

This writes a structured readiness report into `D:\3.21agent\reports\alibaba-login-readiness-<timestamp>.json`.

What it does:

- opens a persistent browser with the `alibaba-seller` profile
- navigates to the Alibaba login page
- waits for you to finish manual login
- saves `storage-state.json` and `cookies.json` back into the profile directory when you press Enter

Manual login steps:

1. Sign in with the real Alibaba seller account in the opened browser window.
2. Manually navigate to the real product list page if the site does not redirect there automatically.
3. Confirm the page is the product list / product management page.
4. Return to the terminal and press Enter to save the profile state.

## 3. Fixed rerun entry

Run:

```powershell
npm.cmd run alibaba:real:readonly
```

Optional overrides:

```powershell
$env:ALIBABA_PROFILE_ID='alibaba-seller'
$env:ALIBABA_PRODUCT_LIST_URL='https://hz.my.alibaba.com/product/manage_products.htm'
npm.cmd run alibaba:real:readonly
```

Recommended order:

1. `npm.cmd run alibaba:real:status`
2. If blocked, `npm.cmd run alibaba:login:prepare`
3. After manual login is saved, `npm.cmd run alibaba:real:readonly`

## 3.1 Attach to an existing Chrome window via CDP

If you want the project to attach to a real Chrome profile that you control manually, use:

```powershell
npm.cmd run alibaba:attach:start
```

This starts Chrome with a remote debugging port and the real Windows Chrome profile directory.
This now uses a dedicated attachable user-data directory under:

- `D:\3.21agent\storage\browser-profiles\alibaba-attach-live\`

Then manually complete the seller login in that Chrome window and keep the target backend page open.

To convert the attached live seller session into a stable reusable `alibaba-seller` profile, run:

```powershell
npm.cmd run alibaba:attach:save-login
```

This exports the current attached seller session into:

- `D:\3.21agent\storage\browser-profiles\alibaba-seller\storage-state.json`
- `D:\3.21agent\storage\browser-profiles\alibaba-seller\cookies.json`

After this succeeds, confirm reusability with:

```powershell
npm.cmd run alibaba:real:status
```

The status check now treats both `i.alibaba.com` and `my.alibaba.com` seller workbench sessions as valid reusable backend login state.

Stable reuse sequence:

1. `npm.cmd run alibaba:attach:start`
2. In the dedicated attachable Chrome, manually sign in and open the real seller backend page you want to reuse.
3. `npm.cmd run alibaba:attach:save-login`
4. `npm.cmd run alibaba:real:status`
5. `npm.cmd run alibaba:real:readonly`

## Alibaba Backoffice Multi-page Readonly Audit

When the seller profile is already ready, you can run the multipage readonly audit directly:

```powershell
npm.cmd run alibaba:real:audit
```

This run reuses the same `alibaba-seller` login profile and reads:

1. seller home dashboard
2. product list page
3. seller data dashboard

The run report is written to `D:\3.21agent\reports\alibaba-backoffice-audit-run-*.json`, and the corresponding run JSON / markdown files are written under `D:\3.21agent\reports\`.

Finally run:

```powershell
npm.cmd run alibaba:attach:readonly
```

This attaches to the running Chrome instance via CDP and executes the readonly audit from the already-open seller session.

## 4. What the rerun entry does

The rerun entry will:

1. inspect the configured browser profile for Alibaba login artifacts
2. probe the target product-list URL
3. if blocked, write a structured blocker evidence file
4. if authenticated and the real page is reachable, run the readonly audit
5. write the normal run report json/md

## 5. Output locations

Successful real run:

- report json: `D:\3.21agent\reports\<runId>.json`
- report markdown: `D:\3.21agent\reports\<runId>.md`
- rerun manifest: `D:\3.21agent\reports\alibaba-real-readonly-run-<timestamp>.json`

Blocked run:

- blocker evidence: `D:\3.21agent\reports\alibaba-real-readonly-blocker-<timestamp>.json`
- attach-login sync report: `D:\3.21agent\reports\alibaba-attach-login-sync-<timestamp>.json`

## 6. Panel verification

After a successful real run:

1. start the panel
2. open the panel page
3. load the returned `runId`
4. inspect the `Final Report` section

Expected panel area:

- `最终报告 / final report`

## 7. Failure evidence

If the real page is still not reachable, inspect the blocker evidence file for:

- `targetUrl`
- `finalUrl`
- `pageTitle`
- `matchedLoginSelectors`
- `matchedProductListSelectors`
- `hasAlibabaAuthCookie`
- `hasMyAlibabaSession`
- `blockingLayer`
- `unblockRequirement`
- `timestamp`

If you want to inspect the login profile before probing the target page, inspect the readiness report for:

- `profileExists`
- `storageStateExists`
- `cookieStateExists`
- `hasAlibabaAuthCookie`
- `hasMyAlibabaSession`
- `readiness`
- `recommendedNextStep`
