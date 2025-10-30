
/*
 * Statistics : Homework 2 — Frequency and RSA-like substitution analysis
 * Author: Maxime Deravet
 * 
 * This script:
 *  1. Analyzes a reference text ("Les Misérables")
 *  2. Simulates an RSA-like letter-by-letter substitution on "Montecristo"
 *  3. Performs a frequency attack (mono-letter)
 *  4. Refines using weighted bigram statistics
 *  5. Compares accuracy between both methods
 */

const fs = require('fs');

// ======================
// 🧩 TEXT PREPROCESSING
// ======================

function normalizeTexte(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function compterFrequences(texte) {
  const onlyLetters = texte.replace(/[^a-z]/g, "");
  const freqs = {};
  for (const ch of onlyLetters) freqs[ch] = (freqs[ch] || 0) + 1;
  const total = onlyLetters.length;
  for (const l in freqs) freqs[l] = (freqs[l] / total * 100);
  return freqs;
}

function getSortedLetterList(freqs) {
  return Object.entries(freqs)
    .sort((a, b) => b[1] - a[1])
    .map(([l]) => l);
}

// ======================
// 🧮 BIGRAMS
// ======================

function compterBigrammes(texte) {
  const onlyLetters = texte.replace(/[^a-z]/g, "");
  const bigrams = {};
  for (let i = 0; i < onlyLetters.length - 1; i++) {
    const bg = onlyLetters[i] + onlyLetters[i + 1];
    bigrams[bg] = (bigrams[bg] || 0) + 1;
  }
  const total = Object.values(bigrams).reduce((a, b) => a + b, 0);
  for (const bg in bigrams) bigrams[bg] = (bigrams[bg] / total * 100);
  return bigrams;
}

function getSortedBigramList(freqs) {
  return Object.entries(freqs)
    .sort((a, b) => b[1] - a[1])
    .map(([bg]) => bg);
}

// ======================
// 🔐 ENCODING SIMULATION
// ======================

function createRandomSubstitutionKey() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const shuffled = [...alphabet];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const map = {};
  for (let i = 0; i < alphabet.length; i++) {
    map[alphabet[i]] = shuffled[i];
  }
  return map;
}

function encodeWithMap(text, map) {
  return [...text].map(c => map[c] || c).join('');
}

function decodeWithMap(text, map) {
  return [...text].map(c => map[c] || c).join('');
}

// ======================
// 🧠 FREQUENCY ATTACK
// ======================

function buildSubstitutionMap(plainSorted, encodedSorted) {
  const map = {};
  const limit = Math.min(plainSorted.length, encodedSorted.length);
  for (let i = 0; i < limit; i++) {
    map[encodedSorted[i]] = plainSorted[i];
  }
  return map;
}

function compareAccuracy(trueKey, guessKey) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
  let correctCount = 0;
  for (const plainLetter of alphabet) {
    const trueEncoded = trueKey[plainLetter];
    const guessedPlain = guessKey[trueEncoded];
    if (plainLetter === guessedPlain) correctCount++;
  }
  return correctCount;
}

// ======================
// ⚖️ BIGRAM WEIGHTED IMPROVEMENT
// ======================

function improveWithBigramsWeighted(plainFreqs, encodedFreqs, plainBigramFreqs, encodedBigramFreqs) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const map = {};
  const used = new Set();

  for (const e of alphabet) {
    let bestLetter = null;
    let bestScore = -Infinity;

    for (const p of alphabet) {
      // 1️⃣ Similarity on single-letter frequency
      const fLetter = -Math.abs((encodedFreqs[e] || 0) - (plainFreqs[p] || 0));

      // 2️⃣ Compute average similarity of bigrams involving e/p
      let fBigram = 0, count = 0;
      for (const b in encodedBigramFreqs) {
        if (b[0] === e || b[1] === e) {
          for (const pb in plainBigramFreqs) {
            if ((b[0] === e && pb[0] === p) || (b[1] === e && pb[1] === p)) {
              fBigram += Math.min(encodedBigramFreqs[b], plainBigramFreqs[pb]);
              count++;
            }
          }
        }
      }
      fBigram = count ? fBigram / count : 0;

      // 3️⃣ Weighted score
      const score = 0.7 * fLetter + 0.3 * fBigram;

      if (score > bestScore && !used.has(p)) {
        bestScore = score;
        bestLetter = p;
      }
    }

    if (bestLetter) {
      map[e] = bestLetter;
      used.add(bestLetter);
    }
  }

  return map;
}

// ======================
// 🧾 MAIN PIPELINE
// ======================

// 1. Reference analysis
let refText = normalizeTexte(fs.readFileSync('les_miserables.txt', 'utf8'));
const plainFreqs = compterFrequences(refText);
const plainBigrams = compterBigrammes(refText);

const plainSortedLetters = getSortedLetterList(plainFreqs);
const plainSortedBigrams = getSortedBigramList(plainBigrams);

console.log("Reference top letters:", plainSortedLetters.slice(0, 10).join(', '));
console.log("Reference top bigrams:", plainSortedBigrams.slice(0, 10).join(', '));

// 2. Encode target text
let texte2 = normalizeTexte(fs.readFileSync('montecristo.txt', 'utf8').slice(0, 800000));
const encodingKey = createRandomSubstitutionKey();
const encodedTexte2 = encodeWithMap(texte2, encodingKey);

// 3. Frequency attack
const encodedFreqs = compterFrequences(encodedTexte2);
const encodedBigrams = compterBigrammes(encodedTexte2);

const encodedSortedLetters = getSortedLetterList(encodedFreqs);
const substitutionMap = buildSubstitutionMap(plainSortedLetters, encodedSortedLetters);

const correctMono = compareAccuracy(encodingKey, substitutionMap);
console.log(`\nMono-letter accuracy: ${correctMono}/26`);

// 4. Weighted bigram improvement
const improvedMap = improveWithBigramsWeighted(plainFreqs, encodedFreqs, plainBigrams, encodedBigrams);

const correctBigram = compareAccuracy(encodingKey, improvedMap);
console.log(`Improved accuracy with bigrams: ${correctBigram}/26`);
console.log("Gain:", correctBigram - correctMono, "letters");

// 5. Decode result
const decodedGuess = decodeWithMap(encodedTexte2, improvedMap);
console.log("\nDecoded text (first 400 chars):");
console.log(decodedGuess.slice(0, 400), "...");


// Comparing clear message with decoded message in percentage
let matchCount = 0;
for (let i = 0; i < texte2.length; i++) {
  if (texte2[i] === decodedGuess[i]) matchCount++;
}
const accuracyPercent = (matchCount / texte2.length * 100).toFixed(2);
console.log(`\nOverall decoding accuracy: ${accuracyPercent}%`);



// ======================
// 🧠 LANGUAGE-MODEL SCORING + HILLCLIMB
// ======================

// Probabilités (0..1) à partir de tes fréquences en % (déjà normalisées à 100)
function toProbMap(obj, smooth = 1e-9) {
  const out = {};
  let sum = 0;
  for (const k in obj) sum += obj[k];
  for (const k in obj) out[k] = Math.max(obj[k] / (sum || 1), smooth);
  return out;
}

// Construit un tableau rapide des bigrams -> p, et unigrams -> p
const uniRefProb = (() => {
  // reconstruire unigrams depuis refText pour coller aux lettres a-z uniquement
  const onlyLetters = refText.replace(/[^a-z]/g, "");
  const counts = {};
  for (const ch of onlyLetters) counts[ch] = (counts[ch] || 0) + 1;
  let tot = onlyLetters.length || 1;
  const out = {};
  for (const k in counts) out[k] = counts[k] / tot;
  // lissage minimal pour toutes les lettres a-z
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
  for (const a of alphabet) out[a] = out[a] ?? 1e-9;
  return out;
})();

const biRefProb = toProbMap(plainBigrams, 1e-9);

// Log-sum score : mélange bigrammes/unigrammes (alpha ~ poids bigrammes)
function scoreDecodedTextLM(decodedText, alpha = 0.7, smooth = 1e-9) {
  // sécurité si texte trop court
  if (decodedText.length < 2) return -1e12;
  let s = 0.0;

  // unigramme du premier caractère
  const p0 = (uniRefProb[decodedText[0]] ?? smooth);
  s += Math.log(p0 + smooth);

  for (let i = 0; i < decodedText.length - 1; i++) {
    const a = decodedText[i], b = decodedText[i + 1];
    const pUni = (uniRefProb[b] ?? smooth);
    const pBi = (biRefProb[a + b] ?? 0.0);
    const pMix = alpha * (pBi + smooth) + (1 - alpha) * (pUni + smooth);
    s += Math.log(pMix);
  }
  return s;
}

// Applique une map (cipher->plain) au texte
function decodeWithMappingFast(text, map) {
  let out = '';
  out = [...text].map(c => map[c] || c).join('');
  return out;
}

// Copie profonde d'une map {c->p}
function copyMap(m) {
  const n = {};
  for (const k in m) n[k] = m[k];
  return n;
}

// Construit la liste des symboles chiffrés réellement présents (réduit l'espace)
function cipherAlphabetFromText(text) {
  const S = new Set();
  for (const ch of text) if (/[a-z]/.test(ch)) S.add(ch);
  return Array.from(S);
}

// Échantillonner le texte pour accélérer le scoring
function sampleText(text, maxLen = 200000) {
  if (text.length <= maxLen) return text;
  // on prend un bloc central pour limiter le biais des débuts/fins
  const start = Math.floor((text.length - maxLen) / 2);
  return text.slice(start, start + maxLen);
}

// Score d'une map via le LM
function scoreMap(map, textSample, alpha = 0.7) {
  const dec = decodeWithMappingFast(textSample, map);
  return scoreDecodedTextLM(dec, alpha);
}

// Hillclimb : on tente des swaps qui améliorent le score
function hillclimbOptimize(initialMap, textCipher, {
  maxPasses = 30,
  alpha = 0.7,
  sampleLen = 200000,
  anneal = true,
  startTemp = 0.5,
  endTemp = 0.05
} = {}) {
  const workMap = copyMap(initialMap);
  const symbols = cipherAlphabetFromText(textCipher);
  const sample = sampleText(textCipher, sampleLen);

  let bestScore = scoreMap(workMap, sample, alpha);
  let improvedAny = true;
  let passNum = 0;

  while (improvedAny && passNum < maxPasses) {
    passNum++;
    improvedAny = false;

    // Température pour simulated annealing (linéaire)
    const T = anneal
      ? startTemp + (endTemp - startTemp) * (passNum - 1) / Math.max(1, (maxPasses - 1))
      : 0.0;

    // toutes les paires i<j en ordre aléatoire
    const pairs = [];
    for (let i = 0; i < symbols.length; i++) {
      for (let j = i + 1; j < symbols.length; j++) pairs.push([i, j]);
    }
    for (let k = pairs.length - 1; k > 0; k--) {
      const r = Math.floor(Math.random() * (k + 1));
      [pairs[k], pairs[r]] = [pairs[r], pairs[k]];
    }

    for (const [i, j] of pairs) {
      const a = symbols[i], b = symbols[j];
      if (!workMap[a] || !workMap[b]) continue;

      // swap images
      const savedA = workMap[a], savedB = workMap[b];
      workMap[a] = savedB; workMap[b] = savedA;

      const s = scoreMap(workMap, sample, alpha);
      const delta = s - bestScore;

      let accept = false;
      if (delta > 0) {
        accept = true;
      } else if (anneal && T > 0) {
        // acceptez parfois un move défavorable
        const prob = Math.exp(delta / T);
        if (Math.random() < prob) accept = true;
      }

      if (accept) {
        bestScore = s;
        improvedAny = improvedAny || (delta > 0);
        // garder le swap, continuer
      } else {
        // revert
        workMap[a] = savedA; workMap[b] = savedB;
      }
    }

    // petit log compact
    console.log(`[HC] pass ${passNum}, score=${bestScore.toFixed(2)}, improved=${improvedAny}`);
  }

  // Dernière passe d’affinage sur le texte complet (sans annealing)
  const fullScoreBefore = scoreMap(workMap, textCipher, alpha);
  console.log(`[HC] Full-text score: ${fullScoreBefore.toFixed(2)}`);
  return workMap;
}

// ======================
// 🚀 LANCEMENT OPTIMISATION
// ======================

// Point de départ : essaye d’abord ta carte bigrammes pondérés, sinon la mono-lettre
let startMap = Object.keys(improvedMap).length === 26 ? improvedMap : substitutionMap;

console.log("\n=== Language-Model Hillclimb Optimization ===");
const lmOptimizedMap = hillclimbOptimize(startMap, encodedTexte2, {
  maxPasses: 25,       // monte à 40 si tu veux encore forcer
  alpha: 0.75,         // poids bigrammes (0.6–0.85 est souvent bien)
  sampleLen: 200000,   // échantillon pour vitesse; mets 400k si ta machine suit
  anneal: true,
  startTemp: 0.3,
  endTemp: 0.05
});

// Qualité de la permutation trouvée (par rapport à la clé vraie)
const correctLM = compareAccuracy(encodingKey, lmOptimizedMap);
console.log(`Permutation accuracy after LM-hillclimb: ${correctLM}/26 (gain ${correctLM - Math.max(correctMono, correctBigram)} vs best prior)`);

// Décodage final + précision globale (caractère par caractère)
const decodedLM = decodeWithMap(encodedTexte2, lmOptimizedMap);

// comparer au clair
let matchLM = 0;
for (let i = 0; i < texte2.length; i++) {
  if (texte2[i] === decodedLM[i]) matchLM++;
}
const accLM = (matchLM / texte2.length * 100).toFixed(2);

console.log("\nDecoded (LM-optimized) — first 500 chars:");
console.log(decodedLM.slice(0, 500), "...");
console.log(`\nOverall decoding accuracy (LM-optimized): ${accLM}%`);
