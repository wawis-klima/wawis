// 15.59: testy, które wczytują moduł jako zwykły skrypt (vm), dostają prawdziwy kod `phone-text.js` w miejscu importu.
const fs = require('node:fs');
const path = require('node:path');

const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'modules', 'phone-text.js'), 'utf8').replace(/export function /g, 'function ');

module.exports = function inlinePhoneText(source) {
  const importLine = /import \{[^}]*\} from '\.\/phone-text\.js';\n/;
  if (!importLine.test(source)) throw new Error('Moduł nie korzysta z phone-text.js — test sprawdzałby nieaktualny kod.');
  return source.replace(importLine, () => `${code}\n`).replace(/export \{ hasClientPhone \};\n/, '');
};
