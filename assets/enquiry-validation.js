// The native pattern also enforces the name requirement without this script.
(() => {
  const name = document.querySelector('form input[name="full_name"]');
  if (!name) return;

  function updateNameError() {
    name.setCustomValidity(name.validity.patternMismatch ? name.title : '');
  }

  name.addEventListener('input', updateNameError);
  name.addEventListener('change', updateNameError);
  name.addEventListener('invalid', updateNameError);
})();
