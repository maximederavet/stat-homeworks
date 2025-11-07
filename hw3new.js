/*
 * RSA letter-by-letter with frequency-first attacker
 * - top-3 ciphertext symbols -> top-3 french letters mapping
 * - brute-force p,q (small primes) and e candidates
 * - only candidates that satisfy the mapping are fully decrypted and printed
 *
 * Author: adapted for Maxime Deravet homework
 */

const fs = require('fs');

// --- Utility functions ---
function normalizeTexte(str) {
  if (!str) return '';
  let s = String(str).toLowerCase().normalize('NFD');
  s = s.replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/[^a-z\s]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function compterFrequences(texte) {
  const freqs = {};
  for (const ch of texte) {
    freqs[ch] = (freqs[ch] || 0) + 1;
  }
  const total = texte.length || 1;
  for (const l in freqs) {
    freqs[l] = (freqs[l] / total * 100).toFixed(2);
  }
  return freqs;
}

// --- RSA core functions ---
function modPow(base, exp, mod) {
  let result = 1n;
  let b = BigInt(base);
  let e = BigInt(exp);
  let m = BigInt(mod);
  while (e > 0n) {
    if ((e & 1n) === 1n) result = (result * b) % m;
    b = (b * b) % m;
    e = e >> 1n;
  }
  return result;
}

// Alphabet mapping (a..z -> 0..25, space -> 26)
function charToCode(letter) {
  if (letter === ' ') return 26n;
  return BigInt(letter.charCodeAt(0) - 97);
}
function codeToChar(codeBigInt) {
  const n = Number(codeBigInt);
  if (n === 26) return ' ';
  if (n < 0 || n > 26) return '?';
  return String.fromCharCode(n + 97);
}

// --- Modular inverse for BigInt (extended Euclidean) ---
function modInverseBig(a, m) {
  a = BigInt(a);
  m = BigInt(m);
  if (m === 1n) return 0n;
  let m0 = m;
  let x0 = 0n, x1 = 1n;
  let aa = a;
  let mm = m;
  while (aa > 1n) {
    const q = aa / mm;
    [aa, mm] = [mm, aa % mm];
    [x0, x1] = [x1 - q * x0, x0];
  }
  if (x1 < 0n) x1 += m0;
  return x1;
}

// --- Small helpers ---
function isPrime(n) {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  const r = Math.floor(Math.sqrt(n));
  for (let i = 3; i <= r; i += 2) if (n % i === 0) return false;
  return true;
}
function generatePrimes(limit) {
  const primes = [];
  for (let i = 2; i <= limit; i++) if (isPrime(i)) primes.push(i);
  return primes;
}

// --- Sender key (for creating ciphertext) ---
// NOTE: in a real attack-simulation you would not expose these here.
// Keep them for generating the ciphertext to test the attacker.
const p_sender = 61n;
const q_sender = 53n;
const n_sender = p_sender * q_sender;
const phi_sender = (p_sender - 1n) * (q_sender - 1n);
const e_used = 17n;
const d_sender = modInverseBig(e_used, phi_sender);

console.log(`(sender) p=${p_sender} q=${q_sender} n=${n_sender} e=${e_used} d=${d_sender}`);

// --- Load texts ---
let refText = fs.readFileSync('les_miserables.txt', 'utf8');
refText = normalizeTexte(refText);
const refFreqs = compterFrequences(refText);

// pick top-3 letters from reference (most frequent)
const topLetters = Object.entries(refFreqs)
  .sort((a,b) => b[1] - a[1])
  .slice(0, 3)
  .map(x => x[0]); // e.g. ['e','a','i']
console.log('Top 3 reference letters:', topLetters);

// plaintext (short example or longer)
let plainText = fs.readFileSync('montecristo.txt', 'utf8');
plainText = normalizeTexte(plainText.slice(0, 8000));
console.log(`Plaintext (first 200 chars):\n${plainText.slice(0,200)}\n`);

// --- Encrypt letter-by-letter (sender) ---
const ciphertext = [];
for (const ch of plainText) {
  const code = charToCode(ch);
  // if unknown char, skip (shouldn't happen after normalize)
  if (code === null) continue;
  ciphertext.push(modPow(code, e_used, n_sender));
}
console.log('Ciphertext length:', ciphertext.length);

// --- Frequency analysis on ciphertext values (treat each BigInt value as symbol) ---
function cipherFreqsFromArray(arr) {
  const counts = new Map(); // key: string(cBigInt), value: {count, val:BigInt}
  for (const v of arr) {
    const key = v.toString();
    const prev = counts.get(key);
    if (prev) prev.count++;
    else counts.set(key, { count: 1, val: v });
  }
  const entries = Array.from(counts.values());
  entries.sort((a,b) => b.count - a.count);
  return entries; // sorted descending by count
}

const cipherEntries = cipherFreqsFromArray(ciphertext);
const K = 3;
const topCipherSymbols = cipherEntries.slice(0, K).map(x => x.val);
console.log('Top ciphertext symbols (by freq):', topCipherSymbols.map(x=>x.toString()));

// --- Helper: permutations of array ---
function permutations(arr) {
  if (arr.length === 0) return [[]];
  const res = [];
  for (let i=0; i<arr.length; i++) {
    const cur = arr[i];
    const rest = arr.slice(0,i).concat(arr.slice(i+1));
    for (const perm of permutations(rest)) res.push([cur].concat(perm));
  }
  return res;
}

// --- Attacker: use frequency mapping first, then brute force p,q ---
// Get top letters codes:
const topLetterCodes = topLetters.map(ch => Number(charToCode(ch))); // numbers 0..26
console.log('Top letter codes:', topLetterCodes);

// Candidate loop: primes up to limit
function attackerUsingFreqThenFactor(cipherArr, eCandidates, primeLimit = 200) {
  const primes = generatePrimes(primeLimit);
  const results = [];

  // generate permutations of mapping topCipherSymbols -> topLetters
  const letterPerms = permutations(topLetterCodes); // array of arrays of codes
  console.log(`Trying ${letterPerms.length} permutations of top-${K} mapping.`);

  // Iterate prime pairs
  for (let i=0; i < primes.length; i++) {
    for (let j=i+1; j < primes.length; j++) {
      const p = BigInt(primes[i]);
      const q = BigInt(primes[j]);
      const nCand = p * q;

      // ciphertext numbers must be < nCand (quick filter)
      let tooSmall = false;
      for (const c of cipherArr) { if (c >= nCand) { tooSmall = true; break; } }
      if (tooSmall) continue;

      const phi = (p - 1n) * (q - 1n);

      // try each candidate e
      for (const eCand of eCandidates) {
        if (gcdBig(eCand, phi) !== 1n) continue;
        const dCand = modInverseBig(eCand, phi);
        if (dCand === null) continue;

        // For performance: try mapping constraints before decrypting full message.
        // For each permutation of topLetters, check if decrypt(topCipherSymbol) == mapped code
        for (const perm of letterPerms) {
          let mappingHolds = true;
          for (let k = 0; k < topCipherSymbols.length; k++) {
            const sym = topCipherSymbols[k]; // BigInt cipher symbol
            const expectedCode = BigInt(perm[k]); // BigInt target code
            const dec = modPow(sym, dCand, nCand);
            if (dec !== expectedCode) { mappingHolds = false; break; }
          }
          if (!mappingHolds) continue;

          // If mapping holds for all top-K symbols, decrypt whole message and accept candidate.
          let plaintextGuess = '';
          let ok = true;
          for (const c of cipherArr) {
            const dec = modPow(c, dCand, nCand);
            const ch = codeToChar(dec);
            if (ch === '?') { ok = false; break; }
            plaintextGuess += ch;
          }
          if (!ok) continue;

          // Deterministic re-encrypt check (safety): re-encrypt plaintext codes and compare ciphertext
          let reok = true;
          for (let idx=0; idx < cipherArr.length; idx++) {
            const code = charToCode(plaintextGuess[idx]);
            const cRe = modPow(code, eCand, nCand);
            if (cRe !== cipherArr[idx]) { reok = false; break; }
          }
          if (!reok) continue;

          // Candidate validated: push result
          results.push({
            p: primes[i],
            q: primes[j],
            n: nCand.toString(),
            e: eCand.toString(),
            d: dCand.toString(),
            mapping: perm.slice(), // numeric codes mapped to topCipherSymbols
            plaintext: plaintextGuess
          });

          // You may want to stop early if you want only the first candidate:
          // return results;
        } // end permutations
      } // end eCandidates
    } // end j
  } // end i

  return results;
}

// gcd for BigInt
function gcdBig(a, b) {
  a = BigInt(a); b = BigInt(b);
  while (b) { [a, b] = [b, a % b]; }
  return a;
}

// --- Run attacker ---
const eCandidates = [3n, 5n, 17n];
const attackResults = attackerUsingFreqThenFactor(ciphertext, eCandidates, 200);

if (attackResults.length === 0) {
  console.log('\nNo candidate found with the top-3 frequency constraints.');
} else {
  console.log(`\nFound ${attackResults.length} candidate(s):`);
  attackResults.forEach((r, idx) => {
    console.log(`\n--- Candidate #${idx+1} ---`);
    console.log(`p=${r.p}, q=${r.q}, n=${r.n}, e=${r.e}, d=${r.d}`);
    console.log('mapping topCipher -> topLetters (codes):', r.mapping);
    console.log('plaintext (first 300 chars):\n', r.plaintext.slice(0,300));
  });
}

console.log('\nDone.');
