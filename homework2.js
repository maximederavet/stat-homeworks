/*
 * Statistics : Homework 2. Analysis of letter distribution and decode a ceasar cipher
 * Maxime Deravet 2264391
 * I use the famous text "Les Misérables" by Victor Hugo as basis 
 * And I take the first 8000 characters of "The Count of Monte Cristo" by Alexandre Dumas to encode and decode
 */
function compterFrequences(texte) {
  // we keep only a-z leeters
  const onlyLetters = texte.replace(/[^a-z]/g, "");
  const freqs = {};

  for (const ch of onlyLetters) {
    freqs[ch] = (freqs[ch] || 0) + 1;
  }

  const total = onlyLetters.length;

  // Transform counts into frequencies
  for (const l in freqs) {
    freqs[l] = (freqs[l] / total * 100).toFixed(2);
  }

  return freqs;
}


function normalizeTexte(str) {
  return str
    .toLowerCase()                             // 
    .normalize("NFD")                          // Replace accented characters by their base character + accent
    .replace(/[\u0300-\u036f]/g, "");          // Delete accents
}

function caesar(str, shift) {
  let result = "";
  for (let c of str) {
    if (c >= 'a' && c <= 'z') { // Only letters a-z
      let pos = c.charCodeAt(0) - 97;   // 97 = 'a'
      let newPos = (pos + shift) % 26;
      result += String.fromCharCode(97 + newPos);
    } else {
      result += c; // We keep every character that is not a letter
    }
  }
  return result;
}

const fs = require('fs');

// --- Analysis of reference text (Les Misérables) ---
let texte = fs.readFileSync('les_miserables.txt', 'utf8');
console.log("Original text:\n======================\n", texte.slice(0, 100), "...\n");
texte = normalizeTexte(texte);
console.log("Normalized text:\n======================\n", texte.slice(0, 100), "...\n");
const freqs = compterFrequences(texte);

// Sort and show
console.log("Letters frequencies :");
Object.entries(freqs)
  .sort((a, b) => b[1] - a[1])
  .forEach(([lettre, freq]) => console.log(`${lettre}: ${freq}%`));



// Get the first 8000 characters of the Montecristo text
let texte2 = fs.readFileSync('montecristo.txt', 'utf8');
texte2 = texte2.slice(0, 8000);

console.log("\nOriginal text:\n======================\n", texte2.slice(0, 300), "...\n");


// Normalize the second text
texte2 = normalizeTexte(texte2);

console.log("Normalized text:\n======================\n", texte2.slice(0, 300), "...\n");

// Encode the text with a Caesar cipher with a random shift

const shift = Math.floor(Math.random() * 25) + 1; // Random shift between 1 and 25

const encodedTexte2 = caesar(texte2, shift);
console.log(`\nEncoded text (shift=${shift}):\n======================\n${encodedTexte2.slice(0, 300)} ...\n`);

const freqs2 = compterFrequences(encodedTexte2);
console.log("\nDistribution of encoded text:");
Object.entries(freqs2)
  .sort((a, b) => b[1] - a[1])
  .forEach(([lettre, freq]) => console.log(`${lettre}: ${freq}%`));


  // --- Estimate Caesar shift using letter frequency analysis ---

function mostFrequentLetter(freqs) {
  return Object.entries(freqs).sort((a, b) => b[1] - a[1])[0][0];
}

function letterPos(c) {
  return c.charCodeAt(0) - 'a'.charCodeAt(0);
}

// Find most frequent letters in both texts
const topPlain = mostFrequentLetter(freqs);     // from Les Misérables
const topEncoded = mostFrequentLetter(freqs2);  // from encoded Montecristo

// Estimate Caesar shift based on letter positions
const estimatedShift = (letterPos(topEncoded) - letterPos(topPlain) + 26) % 26;

console.log("\n======================");
console.log("Most frequent letter in plain text:", topPlain);
console.log("Most frequent letter in encoded text:", topEncoded);
console.log("Estimated Caesar shift:", estimatedShift);

// Decode the text using the estimated shift
const decodedGuess = caesar(encodedTexte2, 26 - estimatedShift);

console.log("\nDecoded text (first 400 chars):\n======================");
console.log(decodedGuess.slice(0, 400), "...");


