const r = String.raw;
export default [
{
  id: 'lists', short: 'Lists & tuples', title: 'Lists, tuples and comprehensions', covers: 'Python Basics · Structured Data (slides 90–105): lists, indexing, slicing, methods, del/remove/pop, comprehension, tuples',
  steps: [
    { kind: 'concept', title: 'Lists: index, slice, change', src: 'slides 92–99',
      say: `A list is ordered and changeable. Index from 0 (or -1 from the end). Slice <code>a[start:stop:step]</code> stops <b>before</b> stop and never raises IndexError.`,
      code: r`a = [10, 20, 30, 40, 50]
print(a[0], a[-1], a[1:3], a[:2], a[::2], a[::-1])
a.append(60); a.insert(0, 5); a[1] = 11
print(a)
a.remove(30)          # by value (first match)
x = a.pop()           # last item, returned
del a[0]              # by index
print(a, x, len(a))
print(a + [1, 2], [0] * 3, 40 in a)
b = a.sort()          # sorts in place and returns None!
print(a, b, sorted([3, 1, 2], reverse=True))`,
      trap: `<code>a = a.sort()</code> makes <code>a</code> None. Use <code>a.sort()</code> on its own, or <code>a = sorted(a)</code>.` },
    { kind: 'concept', title: 'List comprehension', src: 'slide 100',
      say: `<code>[expression for item in iterable if condition]</code> builds a new list in one line.`,
      code: r`nums = [1, 2, 3, 4, 5, 6]
print([n * n for n in nums])                 # squares
print([n for n in nums if n % 2 == 0])       # filter
print(["even" if n % 2 == 0 else "odd" for n in nums])  # if-else goes BEFORE for
print([(x, y) for x in range(2) for y in "ab"])`,
      trap: `a filter <code>if</code> goes at the end; an <code>if … else</code> choice goes at the front.` },
    { kind: 'concept', title: 'Tuples', src: 'slides 101–105',
      say: `A tuple is like a list but can't be changed (immutable). A one-item tuple needs a comma. You "update" one by building a new tuple. Unpacking: <code>a, b = (1, 2)</code>.`,
      code: r`t = (1, 2, 3)
one = ("Hi!",)        # without the comma it's just a string
print(type(one), t[1], t[-1], t + (4,), t * 2, len(t))
a, b, c = t
print(a, b, c)
t = t[:1] + (99,) + t[2:]   # build a new tuple
print(t, t.count(99), t.index(3))
t[0] = 5                    # TypeError: 'tuple' object does not support item assignment`,
    },
    { title: 'Second largest', lvl: 'Easy', src: 'slide 96',
      task: `Write <code>second_largest(nums)</code> that returns the second largest <b>distinct</b> value. <code>second_largest([4, 9, 2, 9, 7])</code> → <code>7</code>.`,
      starter: r`def second_largest(nums):
    pass`, answer: r`def second_largest(nums):
    return sorted(set(nums))[-2]`, check: { kind: 'func', fn: 'second_largest', cases: ['[4, 9, 2, 9, 7]', '[1, 2]', '[5, 5, 4]', '[-1, -5, -3]'] },
      hints: ['Remove duplicates with <code>set()</code>, then sort.'] },
    { title: 'Slice practice', lvl: 'Easy', src: 'slide 95',
      task: `Write <code>slices(a)</code> returning a tuple of four lists: the first 3 items, the last 2 items, every second item starting at index 0, and the list reversed.`,
      starter: r`def slices(a):
    pass`, answer: r`def slices(a):
    return (a[:3], a[-2:], a[::2], a[::-1])`, check: { kind: 'func', fn: 'slices', cases: ['[1, 2, 3, 4, 5, 6, 7]', '[1, 2]', '["a", "b", "c"]'] },
      hints: ['<code>a[-2:]</code> is the last two.'] },
    { title: 'Remove all occurrences', lvl: 'Medium', src: 'slide 98',
      task: `Write <code>remove_all(items, value)</code> that returns a <b>new</b> list without any <code>value</code>. <code>remove_all([1, 2, 1, 3, 1], 1)</code> → <code>[2, 3]</code>.`,
      starter: r`def remove_all(items, value):
    pass`, answer: r`def remove_all(items, value):
    return [x for x in items if x != value]`, check: { kind: 'func', fn: 'remove_all', cases: ['[1, 2, 1, 3, 1], 1', '[1, 1], 1', '[4, 5], 9', '[], 3'] },
      hints: ['<code>list.remove()</code> only removes the first match. A comprehension with <code>if x != value</code> keeps the rest.'] },
    { title: 'Squares of the odd numbers', lvl: 'Easy', src: 'slide 100',
      task: `Write <code>odd_squares(n)</code> that returns, using a list comprehension, the squares of the odd numbers from 1 to n. <code>odd_squares(7)</code> → <code>[1, 9, 25, 49]</code>.`,
      starter: r`def odd_squares(n):
    pass`, answer: r`def odd_squares(n):
    return [i * i for i in range(1, n + 1) if i % 2 == 1]`, check: { kind: 'func', fn: 'odd_squares', cases: ['7', '1', '10', '0'] },
      must: [[r`\[[^\]]*\bfor\b[^\]]*\]`, 'Uses a list comprehension']] },
    { title: 'Flatten a list of lists', lvl: 'Medium', src: 'slide 100',
      task: `Write <code>flatten(rows)</code>: <code>flatten([[1, 2], [3], [], [4, 5]])</code> → <code>[1, 2, 3, 4, 5]</code>.`,
      starter: r`def flatten(rows):
    pass`, answer: r`def flatten(rows):
    return [x for row in rows for x in row]`, check: { kind: 'func', fn: 'flatten', cases: ['[[1, 2], [3], [], [4, 5]]', '[]', '[["a"], ["b", "c"]]'] },
      hints: ['Two <code>for</code>s in a comprehension: outer loop first.'] },
    { title: 'Swap pairs with tuple unpacking', lvl: 'Easy', src: 'slides 101–103',
      task: `Write <code>swap_pairs(pairs)</code> that takes a list of 2-tuples and returns a list with each tuple swapped. <code>[(1, 'a'), (2, 'b')]</code> → <code>[('a', 1), ('b', 2)]</code>.`,
      starter: r`def swap_pairs(pairs):
    pass`, answer: r`def swap_pairs(pairs):
    return [(b, a) for a, b in pairs]`, check: { kind: 'func', fn: 'swap_pairs', cases: ['[(1, "a"), (2, "b")]', '[]', '[(0, 0)]'] } },
    { title: 'Rotate a list', lvl: 'Medium', src: 'slide 95',
      task: `Write <code>rotate(a, k)</code> that moves the last <code>k</code> items to the front. <code>rotate([1, 2, 3, 4, 5], 2)</code> → <code>[4, 5, 1, 2, 3]</code>. k may be bigger than the length; the list may be empty.`,
      starter: r`def rotate(a, k):
    pass`, answer: r`def rotate(a, k):
    if not a:
        return []
    k = k % len(a)
    return a[-k:] + a[:-k] if k else a[:]`, check: { kind: 'func', fn: 'rotate', cases: ['[1, 2, 3, 4, 5], 2', '[1, 2, 3], 0', '[1, 2, 3], 3', '[1, 2, 3], 7', '[], 4'] },
      hints: ['<code>k % len(a)</code> handles big k.', 'Careful: <code>a[-0:]</code> is the whole list, so handle k == 0 on its own.'] },
    { title: 'Tuple of stats', lvl: 'Easy', src: 'slide 96',
      task: `Write <code>stats(nums)</code> that returns <code>(min, max, average)</code> where average is rounded to 2 decimals.`,
      starter: r`def stats(nums):
    pass`, answer: r`def stats(nums):
    return (min(nums), max(nums), round(sum(nums) / len(nums), 2))`, check: { kind: 'func', fn: 'stats', cases: ['[3, 1, 4, 1, 5]', '[10]', '[-2, 2, 7]'] } },
  ],
},
{
  id: 'dicts', short: 'Dicts & sets', title: 'Dictionaries and sets', covers: 'Python Basics · Structured Data (slides 106–123): dict create/access/update/delete, key rules, methods; set add/discard, union, intersection, difference, subset',
  steps: [
    { kind: 'concept', title: 'Dictionaries', src: 'slides 106–115',
      say: `A dict maps unique, immutable keys to values. <code>d[k]</code> raises KeyError if k is missing; <code>d.get(k, default)</code> doesn't. Since Python 3.7 dicts keep insertion order. A duplicate key keeps the last value.`,
      code: r`student = {"name": "Asha", "age": 21, "age": 22}   # duplicate key: last wins
print(student, len(student))
student["city"] = "Pune"          # add
student["age"] += 1               # update
print(student.get("marks", 0), "name" in student)
for k, v in student.items():
    print(k, "=", v)
print(list(student.keys()), list(student.values()))
student.update({"marks": 88, "city": "Delhi"})
print(student.pop("age"), student)
del student["city"]
print(student)`,
      trap: `<code>dict.has_key()</code> is Python 2 only. In Python 3 use <code>key in d</code>.` },
    { kind: 'concept', title: 'Counting with a dict', src: 'Activity 3 (slide 128)',
      say: `The usual pattern: start empty, then <code>d[x] = d.get(x, 0) + 1</code> for each item.`,
      code: r`text = "banana"
counts = {}
for ch in text:
    counts[ch] = counts.get(ch, 0) + 1
print(counts)                     # {'b': 1, 'a': 3, 'n': 2}
squares = {n: n * n for n in range(1, 5)}   # dict comprehension
print(squares)`,
    },
    { kind: 'concept', title: 'Sets', src: 'slides 116–123',
      say: `A set has no duplicates and no order, so no indexing. Elements must be immutable. Operators: <code>|</code> union, <code>&</code> intersection, <code>-</code> difference, <code>^</code> symmetric difference.`,
      code: r`a = {1, 2, 3, 4}; b = {3, 4, 5}
print(a | b, a & b, a - b, a ^ b)
print(a.union(b), a.intersection(b), a.difference(b))
a.add(9); a.discard(100)          # discard: no error if missing
print(a, {1, 2} <= a, a.issuperset({1, 2}), a.isdisjoint({7, 8}))
empty = set()                     # {} would be an empty DICT
print(type(empty), type({}), set("hello"))`,
      trap: `<code>{}</code> is an empty dict. An empty set is <code>set()</code>. <code>remove()</code> raises KeyError if missing; <code>discard()</code> doesn't.` },
    { title: 'Word frequency', lvl: 'Easy', src: 'Activity 3 (slide 128)',
      task: `Write <code>word_count(sentence)</code> that returns a dict of each word (lower-cased) and how many times it appears, in first-seen order.`, example: `word_count("The cat and the hat") → {'the': 2, 'cat': 1, 'and': 1, 'hat': 1}`,
      starter: r`def word_count(sentence):
    pass`, answer: r`def word_count(sentence):
    counts = {}
    for w in sentence.lower().split():
        counts[w] = counts.get(w, 0) + 1
    return counts`, check: { kind: 'func', fn: 'word_count', cases: ['"The cat and the hat"', '""', '"a a a"', '"Hi hi HI there"'] } },
    { title: 'Invert a dictionary', lvl: 'Easy', src: 'slide 112',
      task: `Write <code>invert(d)</code> that swaps keys and values. <code>invert({'a': 1, 'b': 2})</code> → <code>{1: 'a', 2: 'b'}</code>. Use a dict comprehension.`,
      starter: r`def invert(d):
    pass`, answer: r`def invert(d):
    return {v: k for k, v in d.items()}`, check: { kind: 'func', fn: 'invert', cases: ['{"a": 1, "b": 2}', '{}', '{1: "x", 2: "y", 3: "z"}'] },
      must: [[r`\{[^}]*:[^}]*\bfor\b`, 'Uses a dict comprehension']] },
    { title: 'Group by first letter', lvl: 'Medium', src: 'slides 106–112',
      task: `Write <code>group_by_letter(words)</code> that returns a dict mapping each first letter to the list of words starting with it, in order.`, example: `group_by_letter(["apple", "bat", "avocado", "cat", "ball"])\n→ {'a': ['apple', 'avocado'], 'b': ['bat', 'ball'], 'c': ['cat']}`,
      starter: r`def group_by_letter(words):
    pass`, answer: r`def group_by_letter(words):
    groups = {}
    for w in words:
        groups.setdefault(w[0], []).append(w)
    return groups`, check: { kind: 'func', fn: 'group_by_letter', cases: ['["apple", "bat", "avocado", "cat", "ball"]', '[]', '["x"]'] },
      hints: ['If the letter is not a key yet, start it with an empty list.', '<code>d.setdefault(key, [])</code> returns the list, creating it if needed.'] },
    { title: 'Merge two price lists', lvl: 'Medium', src: 'slide 125 (update)',
      task: `Write <code>merge_prices(a, b)</code> that returns a new dict with all items from both. When an item is in both, keep the <b>lower</b> price. Don't change <code>a</code> or <code>b</code>.`,
      starter: r`def merge_prices(a, b):
    pass`, answer: r`def merge_prices(a, b):
    result = dict(a)
    for item, price in b.items():
        if item not in result or price < result[item]:
            result[item] = price
    return result`, check: { kind: 'func', fn: 'merge_prices', cases: ['{"pen": 10, "ink": 50}, {"ink": 45, "pad": 30}', '{}, {"a": 1}', '{"a": 1}, {"a": 5}'] },
      hints: ['<code>dict(a)</code> makes a copy.'] },
    { title: 'Common and unique items', lvl: 'Easy', src: 'slides 119–122',
      task: `Write <code>compare(a, b)</code> for two lists. Return a tuple of three <b>sorted lists</b>: items in both, items only in a, items in exactly one of them.`,
      starter: r`def compare(a, b):
    pass`, answer: r`def compare(a, b):
    sa, sb = set(a), set(b)
    return (sorted(sa & sb), sorted(sa - sb), sorted(sa ^ sb))`, check: { kind: 'func', fn: 'compare', cases: ['[1, 2, 3, 4], [3, 4, 5]', '[1, 1, 2], [2, 2]', '[], [1]'] } },
    { title: 'Has duplicates?', lvl: 'Easy', src: 'slide 116',
      task: `Write <code>has_duplicates(items)</code> returning True if any value appears more than once. Use a set.`,
      starter: r`def has_duplicates(items):
    pass`, answer: r`def has_duplicates(items):
    return len(set(items)) != len(items)`, check: { kind: 'func', fn: 'has_duplicates', cases: ['[1, 2, 3]', '[1, 2, 1]', '[]', '["a", "A"]'] } },
    { title: 'Top scorer', lvl: 'Medium', src: 'slides 109–112',
      task: `Write <code>top_scorer(scores)</code> for a dict like <code>{'Asha': 82, 'Ravi': 95, 'Meena': 95}</code>. Return the name with the highest score; if tied, the name that comes first alphabetically.`,
      starter: r`def top_scorer(scores):
    pass`, answer: r`def top_scorer(scores):
    best = max(scores.values())
    return min(name for name, s in scores.items() if s == best)`, check: { kind: 'func', fn: 'top_scorer', cases: ['{"Asha": 82, "Ravi": 95, "Meena": 95}', '{"Z": 1}', '{"b": 3, "a": 3, "c": 2}'] },
      hints: ['Find the best score first, then the smallest name with that score.'] },
  ],
},
{
  id: 'strings', short: 'Strings', title: 'Strings', covers: 'Python Basics · Strings (slides 130–138): quotes, slicing, escape sequences, format(), alignment; plus common string methods',
  steps: [
    { kind: 'concept', title: 'Slicing and immutability', src: 'slides 130–133',
      say: `A string is a sequence of characters (there is no separate char type). Index and slice like a list. Strings can't be changed in place; methods return new strings.`,
      code: r`s = "Python Basics"
print(s[0], s[-1], s[0:6], s[7:], s[::-1], len(s))
print(s.upper(), s.lower(), s.title(), s.swapcase())
print(s.replace("Basics", "Labs"), s.find("B"), s.find("z"), s.count("s"))
print(s.startswith("Py"), "Bas" in s, s.split(), "-".join(["a", "b"]))
print("  pad  ".strip() + "|", "abc".isalpha(), "123".isdigit(), "a1".isalnum())
s[0] = "J"   # TypeError: 'str' object does not support item assignment`,
    },
    { kind: 'concept', title: 'Escapes, raw strings, format and alignment', src: 'slides 134–138',
      say: `<code>\\n</code> new line, <code>\\t</code> tab, <code>\\\\</code> backslash, <code>\\'</code> quote. A raw string <code>r"..."</code> keeps backslashes as they are. Format with <code>"{}".format()</code> or f-strings; align with <code>&lt;</code>, <code>^</code>, <code>&gt;</code>.`,
      code: r`print("a\tb\nc\\d", 'It\'s')
print(r"\nHello\nWorld")                       # raw: prints the backslashes
print("{} is {} years".format("Ravi", 24))     # default order
print("{1} {0}".format("world", "hello"))      # positional
print("{name} scored {pts}".format(name="Asha", pts=91))  # keyword
print("{:b} {:e} {:.2f}".format(10, 12345.678, 3.14159)) # binary, exponent, rounding
print("|{:<8}|{:^8}|{:>8}|".format("L", "C", "R"))
x = 7.5
print(f"x = {x:.1f}, doubled = {x * 2}, padded = {42:05d}")`,
      trap: `<code>print(r"\\nHello")</code> prints <code>\\nHello</code> literally.` },
    { title: 'Palindrome', lvl: 'Easy', src: 'slide 133',
      task: `Write <code>is_palindrome(s)</code> that ignores case and spaces. <code>is_palindrome("Never odd or even")</code> → True.`,
      starter: r`def is_palindrome(s):
    pass`, answer: r`def is_palindrome(s):
    t = s.replace(" ", "").lower()
    return t == t[::-1]`, check: { kind: 'func', fn: 'is_palindrome', cases: ['"Never odd or even"', '"racecar"', '"Python"', '""', '"Ab ba"'] } },
    { title: 'Count vowels', lvl: 'Easy', src: 'slide 131',
      task: `Write <code>count_vowels(s)</code> returning the number of vowels (a, e, i, o, u, either case).`,
      starter: r`def count_vowels(s):
    pass`, answer: r`def count_vowels(s):
    return sum(1 for ch in s.lower() if ch in "aeiou")`, check: { kind: 'func', fn: 'count_vowels', cases: ['"Education"', '"rhythm"', '"AEIOU aeiou"', '""'] } },
    { title: 'Initials', lvl: 'Easy', src: 'slide 131',
      task: `Write <code>initials(name)</code>: <code>initials("ravi kumar sharma")</code> → <code>'R.K.S.'</code>. Extra spaces between words may appear.`,
      starter: r`def initials(name):
    pass`, answer: r`def initials(name):
    return "".join(w[0].upper() + "." for w in name.split())`, check: { kind: 'func', fn: 'initials', cases: ['"ravi kumar sharma"', '"asha"', '"  meena   iyer "'] },
      hints: ['<code>split()</code> with no argument handles any number of spaces.'] },
    { title: 'Mask a card number', lvl: 'Easy', src: 'slide 132',
      task: `Write <code>mask(card)</code> that replaces all but the last 4 characters with <code>*</code>. <code>mask("1234567812345678")</code> → <code>'************5678'</code>.`,
      starter: r`def mask(card):
    pass`, answer: r`def mask(card):
    return "*" * (len(card) - 4) + card[-4:]`, check: { kind: 'func', fn: 'mask', cases: ['"1234567812345678"', '"98765"', '"1234"'] } },
    { title: 'Aligned bill', lvl: 'Medium', src: 'slide 138',
      task: `Print this bill exactly. Item names are left-aligned in 10 characters, prices right-aligned in 8 characters with 2 decimals. Use <code>format()</code> or an f-string.`,
      example: `Pen          10.50\nNotebook     45.00\nBag         799.99\nTotal       855.49`,
      starter: r`items = [("Pen", 10.5), ("Notebook", 45), ("Bag", 799.99)]`, answer: r`items = [("Pen", 10.5), ("Notebook", 45), ("Bag", 799.99)]
for name, price in items:
    print(f"{name:<10}{price:>8.2f}")
print(f"{'Total':<10}{sum(p for _, p in items):>8.2f}")`, check: { kind: 'out' },
      hints: ['<code>{name:&lt;10}</code> pads to 10 on the right; <code>{price:&gt;8.2f}</code> right-aligns in 8 with 2 decimals.'] },
    { title: 'Capitalise every other word', lvl: 'Medium', src: 'slide 131',
      task: `Write <code>alt_caps(s)</code> that upper-cases words at even positions (0, 2, 4…) and lower-cases the others, joined by single spaces.`, example: `alt_caps("one two three four") → 'ONE two THREE four'`,
      starter: r`def alt_caps(s):
    pass`, answer: r`def alt_caps(s):
    words = s.split()
    return " ".join(w.upper() if i % 2 == 0 else w.lower() for i, w in enumerate(words))`, check: { kind: 'func', fn: 'alt_caps', cases: ['"one two three four"', '"Hello"', '"A B C"', '""'] } },
    { title: 'Compress repeated letters', lvl: 'Tricky', src: 'Activity 4 (reverse of a4b3c2)',
      task: `Write <code>compress(s)</code>: <code>compress("aaaabbbcc")</code> → <code>'a4b3c2'</code>. Each run of the same letter becomes the letter plus the run length.`,
      starter: r`def compress(s):
    pass`, answer: r`def compress(s):
    if not s:
        return ""
    out = []
    count = 1
    for i in range(1, len(s)):
        if s[i] == s[i - 1]:
            count += 1
        else:
            out.append(s[i - 1] + str(count))
            count = 1
    out.append(s[-1] + str(count))
    return "".join(out)`, check: { kind: 'func', fn: 'compress', cases: ['"aaaabbbcc"', '"abc"', '"zzzzzzzzzzzz"', '""', '"aabaa"'] },
      hints: ['Compare each character with the one before it.', 'Don\'t forget to add the last run after the loop.'] },
    { title: 'Escape sequences', lvl: 'Easy', src: 'slides 134–137',
      task: `Print exactly the two lines below (the gap is a tab character) with one <code>print()</code>.`, example: `Path:\tC:\\new\\test\nShe said "it's fine"`,
      starter: '', answer: r`print("Path:\tC:\\new\\test\nShe said \"it's fine\"")`, check: { kind: 'out' },
      hints: ['<code>\\\\</code> prints one backslash. <code>\\n</code> in <code>C:\\new</code> would be a new line!', '<code>\\"</code> prints a double quote inside a double-quoted string.'] },
  ],
},
];
