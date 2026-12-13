const r = String.raw;
export default [
{
  id: 'funcs', short: 'Functions', title: 'Functions', covers: 'Programming Basics · Functions (slides 4–20): def, calling, required/keyword/default/variable-length arguments, return, pass by reference, lambda, decorators',
  steps: [
    { kind: 'concept', title: 'def, return and the 4 kinds of arguments', src: 'slides 6–15',
      say: `A function runs only when called. Arguments can be <b>required</b>, <b>keyword</b> (<code>name=value</code>, any order), <b>default</b> (<code>b=5</code> in the def), or <b>variable-length</b>: <code>*args</code> arrives as a tuple, <code>**kwargs</code> as a dict. No <code>return</code> means the function returns <code>None</code>.`,
      code: r`def func(a, b=5, c=10):
    """Docstring: describes the function."""
    print('a is', a, 'and b is', b, 'and c is', c)

func(3, 7)             # positional
func(25, c=24)         # b keeps its default
func(c=50, a=100)      # keywords in any order

def total(*args, **kwargs):
    print(type(args), args, type(kwargs), kwargs)
    return sum(args)

print(total(1, 2, 3, unit="kg"))
print(func(1))         # prints the line, then None (no return)`,
      trap: `positional arguments must come before keyword ones in a call; defaults must come after non-defaults in the def.` },
    { kind: 'concept', title: 'Pass by reference, lambda, decorators', src: 'slides 16–19',
      say: `Python passes a reference to the object: changing a list inside the function shows outside, but assigning a new object to the parameter doesn't. A <code>lambda</code> is a one-expression function. A decorator wraps a function to add behaviour.`,
      code: r`def change(mylist):
    mylist.append(4)       # changes the caller's list
    mylist = [0]           # only rebinds the local name
nums = [1, 2, 3]
change(nums)
print(nums)                # [1, 2, 3, 4]

area = lambda l, w: l * w
print(area(3, 4))

def shout(fn):
    def wrapper(*args):
        return fn(*args).upper() + "!"
    return wrapper

@shout
def greet(name):
    return "hello " + name
print(greet("asha"))       # HELLO ASHA!`,
    },
    { title: 'Simple interest with a default rate', lvl: 'Easy', src: 'slide 12',
      task: `Write <code>interest(principal, years, rate=8)</code> returning <code>principal * years * rate / 100</code>.`,
      starter: r`def interest():
    pass`, answer: r`def interest(principal, years, rate=8):
    return principal * years * rate / 100`, check: { kind: 'func', fn: 'interest', cases: ['10000, 2', '10000, 2, 5', '5000, 3, rate=10', 'principal=100, years=1'] } },
    { title: 'Sum any number of values', lvl: 'Easy', src: 'slide 14 (*args)',
      task: `Write <code>add_all(*nums)</code> returning the sum of all arguments (0 if none). Don't use the built-in <code>sum()</code>.`,
      starter: r`def add_all():
    pass`, answer: r`def add_all(*nums):
    total = 0
    for n in nums:
        total += n
    return total`, check: { kind: 'func', fn: 'add_all', cases: ['1, 2, 3', '', '10', '-1, 1, 2.5'] }, mustNot: [[r`\bsum\(`, 'Does not use sum()']] },
    { title: 'Build a profile with **kwargs', lvl: 'Medium', src: 'slide 14 (**kwargs)',
      task: `Write <code>profile(name, **details)</code> that returns a string: the name, then each detail as <code>key=value</code>, in the order given, joined by <code>, </code>.`, example: `profile("Asha", age=21, city="Pune") → 'Asha, age=21, city=Pune'`,
      starter: r`def profile(name, **details):
    pass`, answer: r`def profile(name, **details):
    parts = [name] + [f"{k}={v}" for k, v in details.items()]
    return ", ".join(parts)`, check: { kind: 'func', fn: 'profile', cases: ['"Asha", age=21, city="Pune"', '"Ravi"', '"X", a=1'] } },
    { title: 'Return several values', lvl: 'Easy', src: 'slide 15',
      task: `Write <code>min_max_avg(nums)</code> that returns three values: min, max and the average (not rounded).`,
      starter: r`def min_max_avg(nums):
    pass`, answer: r`def min_max_avg(nums):
    return min(nums), max(nums), sum(nums) / len(nums)`, check: { kind: 'func', fn: 'min_max_avg', cases: ['[2, 4, 9]', '[5]', '[-1, 1]'] },
      hints: ['<code>return a, b, c</code> returns a tuple.'] },
    { title: 'Lambda sort key', lvl: 'Medium', src: 'slide 17',
      task: `Write <code>sort_by_marks(students)</code> for a list of <code>(name, marks)</code> tuples. Return them sorted by marks, highest first; ties by name A→Z. Use <code>sorted()</code> with a <code>lambda</code>.`,
      starter: r`def sort_by_marks(students):
    pass`, answer: r`def sort_by_marks(students):
    return sorted(students, key=lambda s: (-s[1], s[0]))`, check: { kind: 'func', fn: 'sort_by_marks', cases: ['[("Ravi", 70), ("Asha", 90), ("Meena", 70)]', '[]', '[("b", 1), ("a", 1)]'] },
      must: [[r`\blambda\b`, 'Uses a lambda']], hints: ['A key can be a tuple: <code>(-marks, name)</code> sorts marks high→low then names A→Z.'] },
    { title: 'Recursive Fibonacci', lvl: 'Medium', src: 'slide 5',
      task: `Write <code>fib(n)</code> recursively: <code>fib(0)</code> = 0, <code>fib(1)</code> = 1, <code>fib(n)</code> = <code>fib(n-1) + fib(n-2)</code>.`,
      starter: r`def fib(n):
    pass`, answer: r`def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)`, check: { kind: 'func', fn: 'fib', cases: ['0', '1', '2', '10', '20'] },
      must: [[r`def fib[\s\S]*\bfib\(`, 'Calls itself']], hints: ['Base case first: if n is 0 or 1, return n.'] },
    { title: 'Counting decorator', lvl: 'Tricky', src: 'slide 19',
      task: `Write a decorator <code>count_calls</code> that wraps a function, returns the same result, and stores how many times it has been called in <code>wrapper.calls</code>. Then <code>use_it()</code> (given) must return <code>(9, 3)</code>.`,
      starter: r`def count_calls(fn):
    pass


@count_calls
def square(x):
    return x * x


def use_it():
    square(1); square(2)
    return square(3), square.calls`, answer: r`def count_calls(fn):
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return fn(*args, **kwargs)
    wrapper.calls = 0
    return wrapper


@count_calls
def square(x):
    return x * x


def use_it():
    square(1); square(2)
    return square(3), square.calls`, check: { kind: 'func', fn: 'use_it', cases: [''] },
      hints: ['Inside <code>count_calls</code>, define <code>wrapper(*args)</code> that adds 1 to <code>wrapper.calls</code> and returns <code>fn(*args)</code>.', 'Set <code>wrapper.calls = 0</code> before returning wrapper.'] },
    { title: 'Don\'t change the caller\'s list', lvl: 'Tricky', src: 'slide 16 (pass by reference)',
      task: `This function is meant to return a new list with 0 added at the end, but it also changes the list passed in. Fix it so the original list is unchanged. <code>check_it()</code> must return <code>([1, 2], [1, 2, 0])</code>.`,
      starter: r`def with_zero(items):
    items.append(0)
    return items


def check_it():
    original = [1, 2]
    new = with_zero(original)
    return original, new`, answer: r`def with_zero(items):
    return items + [0]


def check_it():
    original = [1, 2]
    new = with_zero(original)
    return original, new`, check: { kind: 'func', fn: 'check_it', cases: [''] },
      hints: ['<code>append</code> changes the list itself. <code>items + [0]</code> builds a new one.'] },
  ],
},
{
  id: 'builtins', short: 'Built-ins', title: 'Built-in functions', covers: 'Programming Basics · Built-in Functions (slides 23–54): abs, round, pow, bin, join, split, string methods, all, any, enumerate, filter, map, reversed, sorted, zip',
  steps: [
    { kind: 'concept', title: 'map, filter, zip, enumerate, reversed, sorted', src: 'slides 44–51',
      say: `<code>map</code>, <code>filter</code>, <code>zip</code>, <code>enumerate</code> and <code>reversed</code> return <b>iterator objects</b>, not lists: wrap them in <code>list()</code> to see the values. <code>sorted()</code> returns a new list.`,
      code: r`nums = [1, 2, 3, 4]
print(map(str, nums))                          # <map object at ...>
print(list(map(lambda x: x * 10, nums)))
print(list(filter(lambda x: x % 2 == 0, nums)))
print(list(zip(["a", "b", "c"], nums)))        # stops at the shorter one
print(list(enumerate(["x", "y"], start=1)))
print(list(reversed(nums)), sorted("banana"), sorted(nums, reverse=True))
print(dict(zip(["k1", "k2"], [10, 20])))`,
    },
    { kind: 'concept', title: 'Number, string and test functions', src: 'slides 25–43',
      say: `<code>abs</code>, <code>round</code>, <code>pow</code>, <code>bin</code>, <code>max</code>/<code>min</code> with <code>key=</code>. <code>all()</code> is True if every item is truthy (and for an empty list); <code>any()</code> if at least one is.`,
      code: r`print(abs(-3.5), round(2.675, 2), pow(2, 5), pow(2, 5, 3), bin(10), int("1010", 2))
print(max(["kiwi", "banana", "fig"], key=len), min([3, -7, 2], key=abs))
print(all([1, 2, 3]), all([1, 0]), all([]), any([0, "", None]), any([0, 5]))
print(all(["False"]))                          # True: a non-empty string is truthy
print("a,b,,c".split(","), "a b  c".split(), "k=v=w".split("=", 1))
print("line1\nline2".splitlines(), " | ".join(["x", "y"]), ord("A"), chr(97))`,
      trap: `<code>round(2.675, 2)</code> gives 2.67 because 2.675 can't be stored exactly as a float.` },
    { title: 'Convert to ints with map', lvl: 'Easy', src: 'slide 50',
      task: `Write <code>to_ints(text)</code>: <code>to_ints("4 8 15 16")</code> → <code>[4, 8, 15, 16]</code>. Use <code>map</code>.`,
      starter: r`def to_ints(text):
    pass`, answer: r`def to_ints(text):
    return list(map(int, text.split()))`, check: { kind: 'func', fn: 'to_ints', cases: ['"4 8 15 16"', '""', '"-1 0 1"'] }, must: [[r`\bmap\(`, 'Uses map()']] },
    { title: 'Keep the long words with filter', lvl: 'Easy', src: 'slide 51',
      task: `Write <code>long_words(words, n)</code> returning the words longer than <code>n</code> characters, using <code>filter</code> and a <code>lambda</code>.`,
      starter: r`def long_words(words, n):
    pass`, answer: r`def long_words(words, n):
    return list(filter(lambda w: len(w) > n, words))`, check: { kind: 'func', fn: 'long_words', cases: ['["sky", "planet", "sun", "galaxy"], 3', '[], 2', '["ab", "abc"], 2'] },
      must: [[r`\bfilter\(`, 'Uses filter()'], [r`\blambda\b`, 'Uses a lambda']] },
    { title: 'Pair names with marks using zip', lvl: 'Easy', src: 'slide 49',
      task: `Write <code>report(names, marks)</code> that returns a list of strings like <code>'1. Asha: 90'</code>, numbering from 1. Use <code>zip</code> and <code>enumerate</code>.`,
      starter: r`def report(names, marks):
    pass`, answer: r`def report(names, marks):
    return [f"{i}. {n}: {m}" for i, (n, m) in enumerate(zip(names, marks), start=1)]`, check: { kind: 'func', fn: 'report', cases: ['["Asha", "Ravi"], [90, 75]', '[], []', '["X"], [1]'] },
      must: [[r`\bzip\(`, 'Uses zip()'], [r`\benumerate\(`, 'Uses enumerate()']], hints: ['<code>for i, (n, m) in enumerate(zip(names, marks), start=1)</code>'] },
    { title: 'All passed? Any distinction?', lvl: 'Easy', src: 'slides 44–45',
      task: `Write <code>result(marks)</code> returning a tuple <code>(all_passed, any_distinction)</code>: all marks ≥ 40, and any mark ≥ 75. Use <code>all()</code> and <code>any()</code>.`,
      starter: r`def result(marks):
    pass`, answer: r`def result(marks):
    return all(m >= 40 for m in marks), any(m >= 75 for m in marks)`, check: { kind: 'func', fn: 'result', cases: ['[45, 80, 60]', '[30, 90]', '[40, 74]', '[]'] }, must: [[r`\ball\(`, 'Uses all()'], [r`\bany\(`, 'Uses any()']] },
    { title: 'Sort words by length', lvl: 'Easy', src: 'slide 48',
      task: `Write <code>by_length(words)</code> returning the words sorted shortest first; equal lengths keep their original order.`,
      starter: r`def by_length(words):
    pass`, answer: r`def by_length(words):
    return sorted(words, key=len)`, check: { kind: 'func', fn: 'by_length', cases: ['["banana", "fig", "apple", "kiwi"]', '["bb", "aa", "c"]', '[]'] },
      hints: ['<code>sorted()</code> is stable: ties keep their order.'] },
    { title: 'Decimal to binary and back', lvl: 'Medium', src: 'slide 31 (bin)',
      task: `Write <code>to_binary(n)</code> returning the binary digits of a non-negative int <b>without</b> the <code>0b</code> prefix, e.g. 10 → <code>'1010'</code>. Then write <code>from_binary(s)</code> that does the reverse.`,
      starter: r`def to_binary(n):
    pass


def from_binary(s):
    pass


def both(n):
    return to_binary(n), from_binary(to_binary(n))`, answer: r`def to_binary(n):
    return bin(n)[2:]


def from_binary(s):
    return int(s, 2)


def both(n):
    return to_binary(n), from_binary(to_binary(n))`, check: { kind: 'func', fn: 'both', cases: ['10', '0', '1', '255', '1024'] },
      hints: ['<code>bin(10)</code> is <code>\'0b1010\'</code>; slice off the first 2 characters.', '<code>int(s, 2)</code> reads a binary string.'] },
    { title: 'Title-case names, reversed order', lvl: 'Medium', src: 'slides 35–39, 47',
      task: `Write <code>tidy(names)</code>: strip spaces, title-case each name, skip empty strings, and return them in <b>reverse</b> order using <code>reversed()</code>.`, example: `tidy(["  asha rao", "", "RAVI k "]) → ['Ravi K', 'Asha Rao']`,
      starter: r`def tidy(names):
    pass`, answer: r`def tidy(names):
    clean = [n.strip().title() for n in names if n.strip()]
    return list(reversed(clean))`, check: { kind: 'func', fn: 'tidy', cases: ['["  asha rao", "", "RAVI k "]', '[]', '["   "]', '["a"]'] }, must: [[r`\breversed\(`, 'Uses reversed()']] },
  ],
},
];
