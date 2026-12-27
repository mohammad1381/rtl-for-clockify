const showIn = async (language) => {
  const messages = await (await fetch(`_locales/${language}/messages.json`)).json();
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
  for (const el of document.querySelectorAll('[data-msg]')) {
    el.textContent = messages[el.dataset.msg].message;
  }
};

const modes = document.querySelector('fieldset');
const languages = document.querySelector('select');
const jalaliBox = document.querySelector('[name="jalali"]');
chrome.storage.local.get(DEFAULTS).then(({ mode, jalali, language }) => {
  modes.querySelector(`[value="${mode}"]`).checked = true;
  jalaliBox.checked = jalali;
  languages.value = language;
  showIn(language);
});
modes.addEventListener('change', (e) => chrome.storage.local.set({ mode: e.target.value }));
jalaliBox.addEventListener('change', () => chrome.storage.local.set({ jalali: jalaliBox.checked }));
languages.addEventListener('change', () => {
  chrome.storage.local.set({ language: languages.value });
  showIn(languages.value);
});
