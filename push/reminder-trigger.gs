/* Pulse: starts the 9 am reminder on time.
   1. Project Settings > Script properties: GH_TOKEN = a fine-grained GitHub
      token for this one repository, with "Actions: Read and write" only.
   2. Run setUpReminder once. It replaces only its own trigger. */
var REMINDER_URL = 'https://api.github.com/repos/krsf-work/partnerngo/actions/workflows/daily-reminders.yml/dispatches';

function setUpReminder() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'startReminder') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('startReminder').timeBased().inTimezone('Asia/Kolkata').everyDays(1).atHour(9).nearMinute(0).create();
}

function startReminder() { callReminder_(false); }
/* counts only, sends nothing */
function testReminder() { callReminder_(true); }

function callReminder_(dry) {
  var token = PropertiesService.getScriptProperties().getProperty('GH_TOKEN');
  if (!token) throw new Error('Add GH_TOKEN in Project Settings > Script properties.');
  var res = UrlFetchApp.fetch(REMINDER_URL, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'main', inputs: { dry_run: String(!!dry) } })
  });
  if (res.getResponseCode() >= 300) throw new Error('GitHub answered ' + res.getResponseCode());
}
