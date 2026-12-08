/**
 * Runs on the EAS build server before anything is installed (package.json "eas-build-pre-install").
 * It stops a build that could never be updated from inside the app, or that would run on demo data.
 * The first APK the agents install decides what later updates can do, so these must all be right.
 */
const fs = require('fs');
const path = require('path');

const profile = process.env.EAS_BUILD_PROFILE || '';
const root = path.join(__dirname, '..');
const expo = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
const problems = [];

if (!expo.extra?.eas?.projectId) problems.push('No EAS project ID. Run: eas init');
if (!expo.updates?.url) problems.push('No OTA update URL. Run: eas update:configure');
if (!fs.existsSync(path.join(root, 'google-services.json')))
  problems.push('google-services.json is missing (Firebase, needed for push notifications). See README.');
if (!expo.android?.permissions?.includes('android.permission.REQUEST_INSTALL_PACKAGES'))
  problems.push('REQUEST_INSTALL_PACKAGES permission was removed from app.json (needed for in-app APK updates).');
if (profile === 'production' && !process.env.EXPO_PUBLIC_API_URL)
  problems.push('EXPO_PUBLIC_API_URL is empty in eas.json (production). Without it the app runs on demo data.');

if (problems.length) {
  console.error(`\nMybet Cash build stopped (${profile}):\n- ${problems.join('\n- ')}\n`);
  process.exit(1);
}
console.log(`Mybet Cash release checks passed (${profile}).`);
