import Sanscript from "@indic-transliteration/sanscript";

function detectScript(char) {
  const code = char.charCodeAt(0);
  if (code >= 0x0900 && code <= 0x097F) return "devanagari";
  if (code >= 0x0B80 && code <= 0x0BFF) return "tamil";
  if (code >= 0x0C00 && code <= 0x0C7F) return "telugu";
  if (code >= 0x0C80 && code <= 0x0CFF) return "kannada";
  if (code >= 0x0D00 && code <= 0x0D7F) return "malayalam";
  return "latin";
}

const TARGET = {
  devanagari: "itrans",
  tamil: "itrans_dravidian",
  telugu: "itrans_dravidian",
  kannada: "itrans_dravidian",
  malayalam: "itrans_dravidian",
};

export function convertToPhonetic(text) {
  let result = "";
  let currentScript = null;
  let currentText = "";

  for (const char of text) {
    const script = detectScript(char);
    if (script === currentScript) {
      currentText += char;
    } else {
      if (currentText && currentScript !== "latin") {
        result += Sanscript.t(currentText, currentScript, TARGET[currentScript]);
      } else {
        result += currentText;
      }
      currentScript = script;
      currentText = char;
    }
  }

  if (currentText && currentScript !== "latin") {
    result += Sanscript.t(currentText, currentScript, TARGET[currentScript]);
  } else {
    result += currentText;
  }

  return result;
}
