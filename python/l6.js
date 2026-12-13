const r = String.raw;
const EMP = 'FirstName,LastName,YearOfBirth,Salary,Bonus\nJohn,Doe,1990,50000,5000\nJane,Smith,1985,60000,4000\nAlice,Johnson,1992,55000,3000\n';
export default [
{
  id: 'act1', short: 'Hands-on: Basics', title: 'Hands-on activities: Python Basics', covers: 'Python Basics deck · Activity 1 (slide 54), Activity 2 (slide 89), Activity 3 (slides 127–128), Activity 4 (slide 140)',
  steps: [
    { title: 'Age from date of birth', lvl: 'Medium', src: 'Activity 1 · slide 54',
      task: `Write <code>get_age(dob, today)</code>: both are strings <code>'YYYY-MM-DD'</code>. Return the age in full years (the birthday must have happened by <code>today</code>). Use the <code>datetime</code> module.`, example: `get_age("2000-12-17", "2026-12-16") → 25\nget_age("2000-12-16", "2026-12-16") → 26`,
      starter: r`from datetime import date


def get_age(dob, today):
    pass`, answer: r`from datetime import date


def get_age(dob, today):
    b = date.fromisoformat(dob)
    t = date.fromisoformat(today)
    age = t.year - b.year
    if (t.month, t.day) < (b.month, b.day):
        age -= 1
    return age`, check: { kind: 'func', fn: 'get_age', cases: ['"2000-12-17", "2026-12-16"', '"2000-12-16", "2026-12-16"', '"1990-01-01", "2026-12-16"', '"2004-02-29", "2026-02-28"', '"2026-01-01", "2026-12-16"'] },
      hints: ['<code>date.fromisoformat("2000-12-17")</code> gives a date.', 'Subtract the years, then take 1 off if this year\'s birthday is still to come: compare <code>(month, day)</code> tuples.'] },
    { title: 'Primes below 100 (for loop)', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Print all prime numbers less than 100 on one line, separated by spaces, using <code>for</code> loops.`,
      starter: '', answer: r`primes = []
for n in range(2, 100):
    for d in range(2, n):
        if n % d == 0:
            break
    else:
        primes.append(n)
print(*primes)`, check: { kind: 'out' }, must: [[r`\bfor\b`, 'Uses a for loop']],
      hints: ['<code>print(*primes)</code> prints the list items separated by spaces.'] },
    { title: 'Primes below 100 (while loop)', lvl: 'Medium', src: 'Activity 2 · slide 89',
      task: `Same output as the last task, but use only <code>while</code> loops (no <code>for</code>).`,
      starter: '', answer: r`primes = []
n = 2
while n < 100:
    d = 2
    is_prime = True
    while d * d <= n:
        if n % d == 0:
            is_prime = False
            break
        d += 1
    if is_prime:
        primes.append(n)
    n += 1
print(*primes)`, check: { kind: 'out' }, must: [[r`\bwhile\b`, 'Uses a while loop']], mustNot: [[r`\bfor\b`, 'Does not use for']] },
    { title: 'Positive, negative or zero', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Read a number (it may have decimals) and print <code>Positive</code>, <code>Negative</code> or <code>Zero</code>.`,
      starter: '', answer: r`n = float(input())
if n > 0:
    print("Positive")
elif n < 0:
    print("Negative")
else:
    print("Zero")`, check: { kind: 'out', stdin: ['5', '-2.5', '0', '0.001'] } },
    { title: 'Count the words', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Read a sentence and print the number of words. Words are separated by one or more spaces.`,
      starter: '', answer: r`sentence = input()
print(len(sentence.split()))`, check: { kind: 'out', stdin: ['Python is fun to learn', '  extra   spaces here ', 'one', '   '] } },
    { title: 'First 10 even numbers', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Using a loop, print the first 10 even numbers starting from 2, one per line.`,
      starter: '', answer: r`for i in range(1, 11):
    print(i * 2)`, check: { kind: 'out' }, must: [[r`\b(for|while)\b`, 'Uses a loop']] },
    { title: 'Swap two variables', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Read <code>a</code> and <code>b</code> (two lines, as text), swap them, then print <code>a = …, b = …</code>.`, example: 'Input:\n5\n9\nOutput:\na = 9, b = 5',
      starter: r`a = input()
b = input()
# swap here
print(f"a = {a}, b = {b}")`, answer: r`a = input()
b = input()
a, b = b, a
print(f"a = {a}, b = {b}")`, check: { kind: 'out', stdin: ['5\n9', 'x\ny'] }, hints: ['Python can swap in one line: <code>a, b = b, a</code>.'] },
    { title: 'Celsius to Fahrenheit', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Read a temperature in Celsius and print it in Fahrenheit with 1 decimal place: <code>F = C × 9/5 + 32</code>.`, example: 'Input:\n37\nOutput:\n98.6',
      starter: '', answer: r`c = float(input())
f = c * 9 / 5 + 32
print(f"{f:.1f}")`, check: { kind: 'out', stdin: ['37', '0', '-40', '100', '25.5'] } },
    { title: 'Minutes to hours and minutes', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Read a number of minutes and print <code>H hours M minutes</code>.`, example: 'Input:\n135\nOutput:\n2 hours 15 minutes',
      starter: '', answer: r`m = int(input())
print(m // 60, "hours", m % 60, "minutes")`, check: { kind: 'out', stdin: ['135', '59', '60', '0', '1441'] } },
    { title: 'Biggest of 3 integers', lvl: 'Easy', src: 'Activity 2 · slide 89',
      task: `Read 3 integers (one per line) and print the biggest. Compare them with <code>if</code>/<code>elif</code>; don't use <code>max()</code>.`,
      starter: '', answer: r`a = int(input())
b = int(input())
c = int(input())
if a >= b and a >= c:
    print(a)
elif b >= c:
    print(b)
else:
    print(c)`, check: { kind: 'out', stdin: ['3\n9\n4', '10\n2\n5', '1\n2\n8', '7\n7\n7', '-5\n-2\n-9'] }, mustNot: [[r`\bmax\(`, 'Does not use max()']] },
    { title: 'List to a list of dictionaries', lvl: 'Medium', src: 'Activity 3 · slide 127',
      task: `Write <code>to_dicts(values, keys)</code>. <code>values</code> alternates phase and id; make one dict per pair using <code>keys</code>, and return them sorted on <code>id</code>.`, example: `to_dicts(["morning", 1, "evening", 3, "afternoon", 2], ["phase", "id"])\n→ [{'phase': 'morning', 'id': 1}, {'phase': 'afternoon', 'id': 2}, {'phase': 'evening', 'id': 3}]`,
      starter: r`def to_dicts(values, keys):
    pass`, answer: r`def to_dicts(values, keys):
    result = []
    for i in range(0, len(values), 2):
        result.append(dict(zip(keys, values[i:i + 2])))
    return sorted(result, key=lambda d: d["id"])`, check: { kind: 'func', fn: 'to_dicts', cases: ['["morning", 1, "evening", 3, "afternoon", 2], ["phase", "id"]', '[], ["phase", "id"]', '["night", 9, "dawn", 0], ["phase", "id"]'] },
      hints: ['Step through the list 2 at a time: <code>range(0, len(values), 2)</code>.', '<code>dict(zip(keys, values[i:i+2]))</code> builds one dict.'] },
    { title: 'Common elements of two lists', lvl: 'Easy', src: 'Activity 3 · slide 127',
      task: `Write <code>common(a, b)</code> returning a new list of the elements in both lists, in the order they appear in <code>a</code>, without repeats. <code>common([1,2,3,4,5], [1,5,6,7,8])</code> → <code>[1, 5]</code>.`,
      starter: r`def common(a, b):
    pass`, answer: r`def common(a, b):
    result = []
    for x in a:
        if x in b and x not in result:
            result.append(x)
    return result`, check: { kind: 'func', fn: 'common', cases: ['[1, 2, 3, 4, 5], [1, 5, 6, 7, 8]', '[1, 1, 2], [1]', '[], [1]', '[3, 2, 1], [1, 2, 3]'] } },
    { title: 'Is the list sorted?', lvl: 'Easy', src: 'Activity 3 · slide 127',
      task: `Write <code>check_sorted(lst)</code> returning <code>'Yes List is Sorted in Ascending Order'</code> or <code>'No List is not Sorted in Ascending Order'</code>. Equal neighbours count as sorted.`,
      starter: r`def check_sorted(lst):
    pass`, answer: r`def check_sorted(lst):
    for i in range(len(lst) - 1):
        if lst[i] > lst[i + 1]:
            return "No List is not Sorted in Ascending Order"
    return "Yes List is Sorted in Ascending Order"`, check: { kind: 'func', fn: 'check_sorted', cases: ['[-10, 2, 5, 6, 8, 90]', '[1, 3, 2]', '[]', '[4, 4, 5]', '[9, 1]'] } },
    { title: 'Count each element', lvl: 'Easy', src: 'Activity 3 · slide 127',
      task: `For the list <code>[1, 3, 4, 1, 1, 1, 3]</code> print <code>Count of x is n</code> for each distinct value, in the order first seen.`, example: 'Count of 1 is 4\nCount of 3 is 2\nCount of 4 is 1',
      starter: r`nums = [1, 3, 4, 1, 1, 1, 3]`, answer: r`nums = [1, 3, 4, 1, 1, 1, 3]
counts = {}
for n in nums:
    counts[n] = counts.get(n, 0) + 1
for n, c in counts.items():
    print(f"Count of {n} is {c}")`, check: { kind: 'out' } },
    { title: 'Concatenate, largest and smallest', lvl: 'Easy', src: 'Activity 3 · slide 128',
      task: `Write <code>join_and_range(a, b)</code> that returns a tuple: the two lists joined into one, its largest element and its smallest element.`, example: `join_and_range([1, 2, 3], [5, 6, 7]) → ([1, 2, 3, 5, 6, 7], 7, 1)`,
      starter: r`def join_and_range(a, b):
    pass`, answer: r`def join_and_range(a, b):
    c = a + b
    return c, max(c), min(c)`, check: { kind: 'func', fn: 'join_and_range', cases: ['[1, 2, 3], [5, 6, 7]', '[9], [-4, 2]', '[], [0]'] } },
    { title: 'Do two sets share anything?', lvl: 'Easy', src: 'Activity 3 · slide 128',
      task: `Write <code>share(a, b)</code> returning True if the two sets have at least one element in common.`,
      starter: r`def share(a, b):
    pass`, answer: r`def share(a, b):
    return len(a & b) > 0`, check: { kind: 'func', fn: 'share', cases: ['{1, 2, 3}, {3, 4}', '{1, 2}, {5}', 'set(), {1}', '{"a"}, {"a"}'] }, hints: ['<code>a & b</code> is the intersection. Or <code>not a.isdisjoint(b)</code>.'] },
    { title: 'Character counts in a dictionary', lvl: 'Easy', src: 'Activity 3 · slide 128',
      task: `Write <code>char_counts(s)</code> returning a dict of each character and its count, in first-seen order (spaces count too).`,
      starter: r`def char_counts(s):
    pass`, answer: r`def char_counts(s):
    d = {}
    for ch in s:
        d[ch] = d.get(ch, 0) + 1
    return d`, check: { kind: 'func', fn: 'char_counts', cases: ['"google.com"', '""', '"a a"'] } },
    { title: 'Union, intersection, difference', lvl: 'Easy', src: 'Activity 3 · slide 128',
      task: `Write <code>set_ops(a, b)</code> returning a tuple of three <b>sets</b>: union, intersection, and a − b.`,
      starter: r`def set_ops(a, b):
    pass`, answer: r`def set_ops(a, b):
    return a | b, a & b, a - b`, check: { kind: 'func', fn: 'set_ops', cases: ['{1, 2, 3}, {2, 3, 4}', '{"Mon", "Tue", "Wed"}, {"Wed", "Thu"}', 'set(), {1}'] } },
    { title: 'Remove a key from a dictionary', lvl: 'Easy', src: 'Activity 3 · slide 128',
      task: `Write <code>remove_key(d, key)</code> that removes <code>key</code> from <code>d</code> if it is there and returns <code>d</code>. A missing key must not raise an error.`,
      starter: r`def remove_key(d, key):
    pass`, answer: r`def remove_key(d, key):
    d.pop(key, None)
    return d`, check: { kind: 'func', fn: 'remove_key', cases: ['{"a": 1, "b": 2}, "a"', '{"a": 1}, "z"', '{}, "x"'] }, hints: ['<code>d.pop(key, None)</code> doesn\'t fail when the key is missing; <code>del d[key]</code> does.'] },
    { title: 'Dictionary of counts from two lists', lvl: 'Medium', src: 'Activity 3 · slide 128',
      task: `Write <code>count_from(keys, values)</code>: for each item in <code>keys</code>, count how many times it occurs in <code>values</code>.`, example: `count_from([4, 6, 8, 9], [4, 6, 6, 5, 8, 10, 4, 9, 8, 10, 1])\n→ {4: 2, 6: 2, 8: 2, 9: 1}`,
      starter: r`def count_from(keys, values):
    pass`, answer: r`def count_from(keys, values):
    return {k: values.count(k) for k in keys}`, check: { kind: 'func', fn: 'count_from', cases: ['[4, 6, 8, 9], [4, 6, 6, 5, 8, 10, 4, 9, 8, 10, 1]', '[1, 2], []', '["a"], ["a", "b", "a"]'] } },
    { title: 'Split into words', lvl: 'Easy', src: 'Activity 4 · slide 140',
      task: `Write <code>to_words(s)</code>: <code>to_words("Solar System, Earth, India")</code> → <code>['Solar', 'System', 'Earth', 'India']</code>.`,
      starter: r`def to_words(s):
    pass`, answer: r`def to_words(s):
    return s.replace(",", " ").split()`, check: { kind: 'func', fn: 'to_words', cases: ['"Solar System, Earth, India"', '"a,b"', '"one"'] }, hints: ['Turn commas into spaces, then <code>split()</code>.'] },
    { title: 'Reverse the word order', lvl: 'Easy', src: 'Activity 4 · slide 140',
      task: `Write <code>reverse_order(s)</code>: <code>reverse_order("Solar System Earth India")</code> → <code>'India Earth System Solar'</code>.`,
      starter: r`def reverse_order(s):
    pass`, answer: r`def reverse_order(s):
    return " ".join(s.split()[::-1])`, check: { kind: 'func', fn: 'reverse_order', cases: ['"Solar System Earth India"', '"one"', '"a b"'] } },
    { title: 'Reverse each word', lvl: 'Easy', src: 'Activity 4 · slide 140',
      task: `Write <code>reverse_each(s)</code>: <code>reverse_each("Solar System Earth India")</code> → <code>'raloS metsyS htraE aidnI'</code>.`,
      starter: r`def reverse_each(s):
    pass`, answer: r`def reverse_each(s):
    return " ".join(w[::-1] for w in s.split())`, check: { kind: 'func', fn: 'reverse_each', cases: ['"Solar System Earth India"', '"abc"', '"Hi there"'] } },
    { title: 'Expand a4b3c2', lvl: 'Medium', src: 'Activity 4 · slide 140',
      task: `Write <code>expand(s)</code>: <code>expand("a4b3c2")</code> → <code>'aaaabbbcc'</code>. A count can have more than one digit (<code>"x12"</code>).`,
      starter: r`def expand(s):
    pass`, answer: r`def expand(s):
    out = ""
    i = 0
    while i < len(s):
        ch = s[i]
        i += 1
        num = ""
        while i < len(s) and s[i].isdigit():
            num += s[i]
            i += 1
        out += ch * int(num)
    return out`, check: { kind: 'func', fn: 'expand', cases: ['"a4b3c2"', '"x12"', '"z1"', '""', '"a2b10"'] },
      hints: ['Take one letter, then collect all digits after it.', '<code>"a" * 4</code> is <code>"aaaa"</code>.'] },
    { title: 'Count each character as A-3,B-4…', lvl: 'Medium', src: 'Activity 4 · slide 140',
      task: `Write <code>char_report(s)</code>: <code>char_report("ABCABCABBCDE")</code> → <code>'A-3,B-4,C-3,D-1,E-1'</code> (first-seen order).`,
      starter: r`def char_report(s):
    pass`, answer: r`def char_report(s):
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1
    return ",".join(f"{ch}-{n}" for ch, n in counts.items())`, check: { kind: 'func', fn: 'char_report', cases: ['"ABCABCABBCDE"', '"zzz"', '""', '"ba"'] } },
  ],
},
{
  id: 'act2', short: 'Hands-on: Programming', title: 'Hands-on activities: Programming Basics and CSV', covers: 'Programming Basics deck · Activities 1–8 (slides 22, 78, 95–100) · CSV & Parquet deck · Activity 1 (slides 13–14)',
  steps: [
    { title: 'Largest prime below n', lvl: 'Medium', src: 'Activity 1 · slide 22',
      task: `Write <code>largest_prime_below(n)</code> returning the largest prime number less than <code>n</code>, or <code>None</code> if there is none (n ≤ 2). Then read <code>n</code> from the user and print the result.`,
      starter: r`def largest_prime_below(n):
    pass


n = int(input())
print(largest_prime_below(n))`, answer: r`def is_prime(k):
    if k < 2:
        return False
    for d in range(2, int(k ** 0.5) + 1):
        if k % d == 0:
            return False
    return True


def largest_prime_below(n):
    for k in range(n - 1, 1, -1):
        if is_prime(k):
            return k
    return None


n = int(input())
print(largest_prime_below(n))`, check: { kind: 'func', fn: 'largest_prime_below', stdin: ['50'], cases: ['50', '10', '3', '2', '100', '1000'] },
      hints: ['Count down from n − 1 and return the first prime.'] },
    { title: 'findcommon()', lvl: 'Easy', src: 'Activity 1 · slide 22',
      task: `Write <code>findcommon(a, b)</code> returning the intersection of two lists as a <b>sorted</b> list. Use a set and a for loop (as the slide's hint says).`,
      starter: r`def findcommon(a, b):
    pass`, answer: r`def findcommon(a, b):
    sb = set(b)
    result = set()
    for x in a:
        if x in sb:
            result.add(x)
    return sorted(result)`, check: { kind: 'func', fn: 'findcommon', cases: ['[1, 2, 3, 4], [2, 4, 6]', '[5, 5, 1], [5]', '[], [1]', '[9, 8, 7], [7, 8, 9]'] }, must: [[r`\bfor\b`, 'Uses a for loop'], [r`\bset\(`, 'Uses a set']] },
    { title: 'Leap year function', lvl: 'Easy', src: 'Activity 1 · slide 22',
      task: `Write <code>leap_year(y)</code> returning True or False. (Divisible by 4 and not by 100, or divisible by 400.)`,
      starter: r`def leap_year(y):
    pass`, answer: r`def leap_year(y):
    if y % 400 == 0:
        return True
    if y % 100 == 0:
        return False
    return y % 4 == 0`, check: { kind: 'func', fn: 'leap_year', cases: ['2024', '2023', '1900', '2000', '2100'] } },
    { title: 'positivesum()', lvl: 'Easy', src: 'Activity 1 · slide 22',
      task: `Write <code>positivesum(lst)</code> returning the sum of the positive numbers. <code>positivesum([1, 500, -5, 6, -7, 9, -100])</code> → <code>516</code>.`,
      starter: r`def positivesum(lst):
    pass`, answer: r`def positivesum(lst):
    return sum(x for x in lst if x > 0)`, check: { kind: 'func', fn: 'positivesum', cases: ['[1, 500, -5, 6, -7, 9, -100]', '[-1, -2]', '[]', '[0, 3]'] } },
    { title: 'listsquare()', lvl: 'Easy', src: 'Activity 1 · slide 22',
      task: `Write <code>listsquare(lst)</code>: <code>listsquare([1, 3, 4, 5, 10])</code> → <code>[1, 9, 16, 25, 100]</code>.`,
      starter: r`def listsquare(lst):
    pass`, answer: r`def listsquare(lst):
    return [x ** 2 for x in lst]`, check: { kind: 'func', fn: 'listsquare', cases: ['[1, 3, 4, 5, 10]', '[]', '[-2, 0.5]'] } },
    { title: 'cal_area() and a lambda', lvl: 'Easy', src: 'Activity 1 · slide 22',
      task: `Write <code>cal_area(length, width)</code> with <code>def</code>, and also make <code>area_lambda</code>, a <code>lambda</code> that does the same. Both are tested.`,
      starter: r`def cal_area(length, width):
    pass


area_lambda = None`, answer: r`def cal_area(length, width):
    return length * width


area_lambda = lambda length, width: length * width`, check: { kind: 'func', fn: 'cal_area', cases: ['3, 4', '2.5, 2', '0, 9'], extra: [['area_lambda is a lambda', "callable(area_lambda) and area_lambda.__name__ == '<lambda>'"], ['area_lambda(3, 4) returns 12', 'area_lambda(3, 4) == 12'], ['area_lambda(2.5, 2) returns 5.0', 'area_lambda(2.5, 2) == 5.0']] }, must: [[r`\blambda\b`, 'Uses lambda']] },
    { title: 'Integer part of x / y', lvl: 'Medium', src: 'Activity 2 · slide 78',
      task: `Read <code>x</code> and <code>y</code> (two lines, may have decimals). Print only the integer part of <code>x / y</code> (cut off the decimals, e.g. −7 / 2 → <code>-3</code>). If y is 0, raise <code>ZeroDivisionError("y must not be zero")</code> so the program stops.`, example: 'Input:\n17\n5\nOutput:\n3',
      starter: '', answer: r`x = float(input())
y = float(input())
if y == 0:
    raise ZeroDivisionError("y must not be zero")
print(int(x / y))`, check: { kind: 'out', allow_error: true, stdin: ['17\n5', '-7\n2', '9.9\n3', '5\n0', '0\n4'] },
      hints: ['<code>int()</code> cuts towards zero; <code>//</code> rounds down (−7 // 2 is −4).', '<code>raise ZeroDivisionError("...")</code> stops the program.'] },
    { title: 'Articles in test.txt → result.txt', lvl: 'Tricky', src: 'Activity 3 · slide 95',
      task: `Create <code>test.txt</code> with the 5 lines below. Then count the articles (the words a, an, the, in any case) and write <code>result.txt</code>: the count on line 1, then only the lines that contain the word "the" (any case).`, example: `A girl is playing\nShe is in a playground\nThe sky above is pink\nA balloon is in the sky\nThe balloon is blue`,
      starter: r`lines = ["A girl is playing", "She is in a playground", "The sky above is pink",
         "A balloon is in the sky", "The balloon is blue"]`, answer: r`lines = ["A girl is playing", "She is in a playground", "The sky above is pink",
         "A balloon is in the sky", "The balloon is blue"]
with open("test.txt", "w") as f:
    for line in lines:
        f.write(line + "\n")

count = 0
the_lines = []
with open("test.txt") as f:
    for line in f:
        words = line.lower().split()
        count += sum(1 for w in words if w in ("a", "an", "the"))
        if "the" in words:
            the_lines.append(line)

with open("result.txt", "w") as f:
    f.write(str(count) + "\n")
    f.writelines(the_lines)`, check: { kind: 'file', outfiles: ['test.txt', 'result.txt'] },
      hints: ['Compare whole words, not substrings: "playground" contains "a", and "there" contains "the".', 'Split each line into lower-case words, then count the ones in <code>("a", "an", "the")</code>.'] },
    { title: 'Product or sum', lvl: 'Easy', src: 'Activity 4 · slide 96',
      task: `Write <code>product_or_sum(a, b)</code>: return the product if it is ≤ 1000, otherwise the sum. (10, 20 → 200; 40, 50 → 90)`,
      starter: r`def product_or_sum(a, b):
    pass`, answer: r`def product_or_sum(a, b):
    p = a * b
    return p if p <= 1000 else a + b`, check: { kind: 'func', fn: 'product_or_sum', cases: ['10, 20', '40, 50', '20, 50', '1, 1001', '-50, 30'] } },
    { title: 'operate_numbers()', lvl: 'Easy', src: 'Activity 5 · slide 97',
      task: `Write <code>operate_numbers(num1, num2, op)</code> for <code>op</code> in <code>'+' '-' '*' '/' '%' '//' '**'</code>. For any other op, raise <code>ValueError</code>.`,
      starter: r`def operate_numbers(num1, num2, op):
    pass`, answer: r`def operate_numbers(num1, num2, op):
    if op == "+":
        return num1 + num2
    elif op == "-":
        return num1 - num2
    elif op == "*":
        return num1 * num2
    elif op == "/":
        return num1 / num2
    elif op == "%":
        return num1 % num2
    elif op == "//":
        return num1 // num2
    elif op == "**":
        return num1 ** num2
    else:
        raise ValueError("unknown operator " + op)`, check: { kind: 'func', fn: 'operate_numbers', cases: ['5, 3, "+"', '10, 2, "-"', '4, 6, "*"', '7, 2, "/"', '7, 2, "%"', '7, 2, "//"', '2, 10, "**"', '1, 2, "^"'] } },
    { title: 'calculate_tax() with slabs', lvl: 'Tricky', src: 'Activity 6 · slide 98',
      task: `Write <code>calculate_tax(salary)</code> using slab rates, where each rate applies only to the part of the salary inside its slab: up to 3,00,000 nil; 3–6 lakh 5%; 6–9 lakh 10%; 9–12 lakh 15%; 12–15 lakh 20%; above 15 lakh 30%.`, example: 'calculate_tax(700000) → 25000.0   (5% of 3,00,000 + 10% of 1,00,000)\ncalculate_tax(250000) → 0',
      starter: r`def calculate_tax(salary):
    pass`, answer: r`def calculate_tax(salary):
    slabs = [(300000, 0), (600000, 5), (900000, 10), (1200000, 15), (1500000, 20)]
    tax = 0
    lower = 0
    for upper, rate in slabs:
        if salary > lower:
            tax += (min(salary, upper) - lower) * rate / 100
        lower = upper
    if salary > 1500000:
        tax += (salary - 1500000) * 30 / 100
    return tax`, check: { kind: 'func', fn: 'calculate_tax', cases: ['250000', '300000', '700000', '900000', '1250000', '1500000', '2000000'] },
      hints: ['Loop over the slabs with their upper limits; tax the part of the salary between the previous limit and this one.', '15 lakh → 15000 + 30000 + 45000 + 60000 = 150000.'] },
    { title: 'cipher_sentance()', lvl: 'Tricky', src: 'Activity 7 · slide 99',
      task: `Write <code>cipher_sentance(msg)</code>. Count word positions from 1. Words at odd positions are reversed. Words at even positions are rearranged so all consonants come before the vowels, each group keeping its order.`, example: `"the sun rises in the east" → 'eht snu sesir ni eht stea'\n"how are you doing ?"       → 'woh rae uoy dngoi ?'`,
      starter: r`def cipher_sentance(msg):
    pass`, answer: r`def cipher_sentance(msg):
    out = []
    for pos, word in enumerate(msg.split(), start=1):
        if pos % 2 == 1:
            out.append(word[::-1])
        else:
            cons = "".join(c for c in word if c.lower() not in "aeiou")
            vows = "".join(c for c in word if c.lower() in "aeiou")
            out.append(cons + vows)
    return " ".join(out)`, check: { kind: 'func', fn: 'cipher_sentance', cases: ['"the sun rises in the east"', '"how are you doing ?"', '"hello"', '"ab ea"'] },
      hints: ['<code>enumerate(words, start=1)</code> gives positions from 1.', 'Even position: collect non-vowels, then vowels, and join them.'] },
    { title: 'price_dictionary()', lvl: 'Easy', src: 'Activity 8 · slide 100',
      task: `Write <code>price_dictionary(prices)</code> returning a new dict with only the items priced above 200.`, example: `{'APPLE': 55.30, 'MANGO': 815.70, 'ORANGE': 250.50, 'BANANA': 97.30, 'WATERMELON': 100.25}\n→ {'MANGO': 815.7, 'ORANGE': 250.5}`,
      starter: r`def price_dictionary(prices):
    pass`, answer: r`def price_dictionary(prices):
    return {k: v for k, v in prices.items() if v > 200}`, check: { kind: 'func', fn: 'price_dictionary', cases: ['{"APPLE": 55.30, "MANGO": 815.70, "ORANGE": 250.50, "BANANA": 97.30, "WATERMELON": 100.25}', '{}', '{"A": 200, "B": 200.01}'] } },
    { title: 'Employee data processing (csv module)', lvl: 'Medium', src: 'CSV & Parquet Activity 1 · slides 13–14',
      task: `Read <code>employee_data.csv</code> and write <code>updated_employee_data.csv</code> with the columns <code>FullName, Age, UpdatedSalary</code>: FullName = FirstName + space + LastName, Age = 2026 − YearOfBirth, UpdatedSalary = Salary + Bonus. Use the <code>csv</code> module.`,
      starter: r`import csv`, answer: r`import csv
with open("employee_data.csv") as src, open("updated_employee_data.csv", "w", newline="") as dst:
    reader = csv.DictReader(src)
    writer = csv.writer(dst)
    writer.writerow(["FullName", "Age", "UpdatedSalary"])
    for row in reader:
        full = row["FirstName"] + " " + row["LastName"]
        age = 2026 - int(row["YearOfBirth"])
        updated = int(row["Salary"]) + int(row["Bonus"])
        writer.writerow([full, age, updated])`, check: { kind: 'file', outfiles: ['updated_employee_data.csv'], files: { 'employee_data.csv': EMP } }, must: [[r`\bcsv\.`, 'Uses the csv module']] },
    { title: 'Employee data processing (pandas)', lvl: 'Medium', src: 'CSV & Parquet Activity 1 · slides 13–14',
      task: `Do the same task with pandas: read <code>employee_data.csv</code>, add the three new columns, and save only <code>FullName, Age, UpdatedSalary</code> to <code>updated_employee_data.csv</code> without the index.`,
      starter: r`import pandas as pd`, answer: r`import pandas as pd
df = pd.read_csv("employee_data.csv")
df["FullName"] = df["FirstName"] + " " + df["LastName"]
df["Age"] = 2026 - df["YearOfBirth"]
df["UpdatedSalary"] = df["Salary"] + df["Bonus"]
df[["FullName", "Age", "UpdatedSalary"]].to_csv("updated_employee_data.csv", index=False)`, check: { kind: 'file', outfiles: ['updated_employee_data.csv'], files: { 'employee_data.csv': EMP } }, must: [[r`to_csv\(`, 'Uses to_csv()']],
      hints: ['<code>to_csv(..., index=False)</code> leaves out the row numbers.'] },
  ],
},
];
