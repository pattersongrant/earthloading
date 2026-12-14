// Text screening reduces unsuitable discoveries; it does not inspect image pixels.
const inappropriateContent = /\b(?:nsfw|porn(?:ography|ographic)?|sex(?:ual|ually)?|sexuality|erotic(?:a)?|nude|nudes|nudity|naked|topless|genitals?|genitalia|penis|penile|vagina|vaginal|vulva|testicles?|scrotum|nipples?|masturbat\w*|intercourse|fetish\w*|bondage|rape|raped|raping|gore|gory|blood(?:y|ied|shed|stains?|stained)?|bleeding|wounds?|injur(?:y|ies|ed)|corpses?|cadavers?|carcass(?:es)?|dead|death|dying|decapitat\w*|behead\w*|dismember\w*|mutilat\w*|amputat\w*|autops(?:y|ies)|dissect\w*|executions?|tortur\w*|suicide|self harm|slaughter\w*|butcher\w*|roadkill|massacres?|casualt(?:y|ies)|killed|hunting)\b/i;

function hasInappropriateContent(...values) {
  return values.some((value) => {
    let text = String(value ?? '');
    // Wikimedia filenames commonly use URL escapes, underscores and CamelCase.
    try { text = decodeURIComponent(text); } catch { /* Screen malformed escapes as-is. */ }
    text = text.normalize('NFKC').replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[_\W]+/g, ' ');
    return inappropriateContent.test(text);
  });
}
