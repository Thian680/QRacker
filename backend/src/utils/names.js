// New accounts store the surname and given names separately.
// Older accounts only have full_name, so we guess that the last word is the surname.
export function nameParts(user) {
  if (user.last_name) return { last: user.last_name, first: user.first_name || "" };

  const words = user.full_name.trim().split(/\s+/);
  if (words.length === 1) return { last: words[0], first: "" };
  return { last: words.pop(), first: words.join(" ") };
}

const collator = new Intl.Collator("en", { sensitivity: "base" });

// Sort by year level, then surname (A to Z), then given names.
export function compareStudents(a, b) {
  const nameA = nameParts(a);
  const nameB = nameParts(b);
  return (
    a.year_level - b.year_level ||
    collator.compare(nameA.last, nameB.last) ||
    collator.compare(nameA.first, nameB.first)
  );
}
