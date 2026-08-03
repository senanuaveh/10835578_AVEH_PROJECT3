/* ---------------------------------------------------------------------------
   Joyabo French Online Classes — admission form settings

   This is the ONLY file you need to edit. Change the values below, save,
   and the form picks them up. See README.md for the full walkthrough.
   --------------------------------------------------------------------------- */

window.JOYABO_CONFIG = {

  /* 1. REQUIRED — the Google Apps Script web app URL that writes to your
        Google Sheet. It ends in "/exec". Until you paste it here, the form
        will not be able to save anything.
        README.md → "Step 2: Connect the Google Sheet" shows how to get it. */
  endpoint: "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE",

  /* 2. Shown to the applicant after they submit, so they can reach you. */
  whatsapp: "",                 // e.g. "233201234567" — digits only, with country code. Leave "" to hide the button.
  email: "",                    // e.g. "joyabofrench@gmail.com". Leave "" to hide.

  /* 3. Programme details shown on the page. */
  tuition: "GHS 1,500 per month",
  platform: "Zoom / Google Meet",
  days: "Monday, Wednesday & Friday",
};
