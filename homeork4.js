/*
 * 📊 Statistics Homework — Law of Large Numbers Simulation
 * Author: Maxime Deravet
 *
 * Experiment:
 *  - Throw a fair die 50 times per experiment
 *  - A "success" is when the result is 4, 5, or 6 (probability = 0.5)
 *  - Repeat this experiment 1000 times
 *  - Count how many successes occurred each time (from 0 to 50)
 *  - Display the resulting distribution as a histogram
 */

const TRIALS_PER_EXPERIMENT = 30;
const NUM_EXPERIMENTS = 100000;

function rollDie() {
  return Math.floor(Math.random() * 6) + 1; // 1–6
}

function runSingleExperiment() {
  let successes = 0;
  for (let i = 0; i < TRIALS_PER_EXPERIMENT; i++) {
    const roll = rollDie();
    if (roll >= 4) successes++; // success on 4,5,6
  }
  return successes;
}

// Run 1000 experiments
const results = Array.from({ length: NUM_EXPERIMENTS }, runSingleExperiment);

// Build frequency table
const freq = Array(TRIALS_PER_EXPERIMENT + 1).fill(0);
for (const score of results) freq[score]++;

// Compute mean
const mean =
  results.reduce((sum, val) => sum + val, 0) / results.length;

console.log(`\n=== Law of Large Numbers Simulation ===`);
console.log(`Number of experiments: ${NUM_EXPERIMENTS}`);
console.log(`Throws per experiment: ${TRIALS_PER_EXPERIMENT}`);
console.log(`Expected mean ≈ ${TRIALS_PER_EXPERIMENT / 2}`);
console.log(`Observed mean = ${mean.toFixed(2)}\n`);

// Print ASCII histogram
for (let i = 0; i <= TRIALS_PER_EXPERIMENT; i++) {
  const bar = "#".repeat(Math.round(freq[i] / 5)); // scale down for display
  if (freq[i] > 0)
    console.log(`${i.toString().padStart(2, " ")} | ${bar} (${freq[i]})`);
}
