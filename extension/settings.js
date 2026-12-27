// Many people who need this extension run Chrome in English, so English is
// not taken as their language.
const browserLanguage = chrome.i18n.getUILanguage().split('-')[0];

const DEFAULTS = {
  mode: 'always',
  jalali: true,
  language: ['ar', 'he'].includes(browserLanguage) ? browserLanguage : 'fa', // popup only
};
