import matplotlib.pyplot as plt

# Data
letters = [
    "e", "a", "i", "t", "s", "n", "u", "r", "l", "o", "d", "c", "m", "p", "v",
    "q", "f", "h", "b", "g", "j", "x", "y", "z", "w", "k"
]
frequencies = [
    17.18, 8.74, 7.69, 7.62, 7.28, 6.77, 6.29, 6.24, 5.82, 5.23,
    3.46, 3.12, 2.98, 2.60, 1.94, 1.26, 1.18, 1.05, 0.99, 0.93,
    0.56, 0.40, 0.39, 0.18, 0.05, 0.03
]

# Plot
plt.figure(figsize=(10, 6))
plt.bar(letters, frequencies)
plt.title("Computed letter frequency distribution in Les Misérables")
plt.xlabel("Letters")
plt.ylabel("Frequency (%)")
plt.grid(axis='y', linestyle='--', alpha=0.6)
# save the plot as a PNG file
plt.savefig("letter_frequency_distribution_miserable.png")


# Data
letters = [
    "e", "a", "i", "s", "n", "r", "t", "o", "l", "u",
    "d", "c", "m", "p", "é", "g", "b", "v", "h", "f",
    "q", "y", "x", "j", "è", "à", "k", "w", "z", "ê",
    "ç", "ô", "â", "î", "û", "ù", "ï", "á", "ü", "ë", "ö", "í"
]

frequencies = [
    12.10, 7.11, 6.59, 6.51, 6.39, 6.07, 5.92, 5.02, 4.96, 4.49,
    3.67, 3.18, 2.62, 2.49, 1.94, 1.23, 1.14, 1.11, 1.11, 1.11,
    0.65, 0.46, 0.38, 0.34, 0.31, 0.31, 0.29, 0.17, 0.15, 0.08,
    0.06, 0.04, 0.03, 0.03, 0.02, 0.02, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01
]

# Plot
plt.figure(figsize=(14, 6))
plt.bar(letters, frequencies)
plt.title("French letter frequency distribution on whole Wikipedia")
plt.xlabel("Letters")
plt.ylabel("Frequency (%)")
plt.grid(axis='y', linestyle='--', alpha=0.6)
plt.savefig("letter_frequency_distribution_wikipedia.png")


letters = [
    "g", "c", "v", "p", "k", "t", "w", "u", "q", "n",
    "f", "o", "e", "r", "x", "s", "j", "d", "i", "h",
    "l", "z", "a", "b"
]

frequencies = [
    16.31, 9.35, 7.62, 7.45, 7.27, 6.91, 6.66, 6.32, 5.56, 5.35,
    3.71, 3.56, 3.17, 2.30, 2.22, 1.22, 1.05, 1.00, 0.98, 0.71,
    0.50, 0.45, 0.18, 0.15
]
plt.figure(figsize=(14, 6))
plt.bar(letters, frequencies)
plt.title("Frequency distribution of encoded text (The Count of Monte Cristo)")
plt.xlabel("Letters")
plt.ylabel("Frequency (%)")
plt.grid(axis='y', linestyle='--', alpha=0.6)
plt.savefig("letter_frequency_distribution_encoded.png")