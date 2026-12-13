const r = String.raw;
export default [
{
  id: 'basics', short: 'Basics & print', title: 'Language basics and print()', covers: 'Python Basics · Language Overview (slides 23–34): Hello World, statements, comments, print(), indentation and scope',
  steps: [
    { kind: 'concept', title: 'print() and comments', src: 'slides 25–31',
      say: `<code>print()</code> shows values. Several values are separated by a space; <code>sep=</code> changes the separator and <code>end=</code> changes what is printed at the end (a new line by default). <code>#</code> starts a comment.`,
      syntax: `print(value1, value2, sep=' ', end='\\n')`,
      code: r`print("Hello World")          # one value
print("a", "b", "c")           # a b c
print("a", "b", "c", sep="-")  # a-b-c
print("no newline", end=" | ")
print("same line")
"""A triple-quoted string on its own
is often used as a multi-line comment."""`,
      try: `change <code>sep="-"</code> to <code>sep=""</code> and run again.` },
    { kind: 'concept', title: 'Blocks are made by indentation', src: 'slides 32–34',
      say: `Python has no braces. A line ending in <code>:</code> opens a block, and the block is the lines indented under it (4 spaces). A variable made inside an <code>if</code> still exists after it; one made inside a function does not exist outside.`,
      code: r`x = 7
if x > 5:
    msg = "big"      # inside the if block
    print("inside")
print(msg)           # still works: if does not create a new scope

def f():
    local = 1
f()
print(local)         # NameError: local only lives inside f()`,
      trap: `indent a line by mistake and Python stops before running anything with <code>IndentationError: unexpected indent</code>.` },
    { title: 'Hello, Python', lvl: 'Easy', src: 'slide 25',
      task: `Print exactly <code>Hello, Python!</code>`,
      starter: '', answer: r`print("Hello, Python!")`, check: { kind: 'out' },
      hints: ['Text goes inside quotes: <code>print("...")</code>'] },
    { title: 'Print with a separator', lvl: 'Easy', src: 'slide 30',
      task: `Using <b>one</b> <code>print()</code> call with the values <code>2026</code>, <code>12</code> and <code>16</code>, print <code>2026-12-16</code>.`,
      starter: '', answer: r`print(2026, 12, 16, sep="-")`, check: { kind: 'out' },
      must: [[r`sep\s*=`, 'Uses sep=']], hints: ['Pass the three numbers separated by commas, then add <code>sep="-"</code>.'] },
    { title: 'Two prints, one line', lvl: 'Easy', src: 'slide 30',
      task: `Write two <code>print()</code> calls: the first prints <code>Score:</code>, the second prints <code>95</code>. The output must be one line: <code>Score: 95</code>`,
      starter: r`print("Score:")
print(95)`, answer: r`print("Score:", end=" ")
print(95)`, check: { kind: 'out' }, must: [[r`end\s*=`, 'Uses end=']],
      hints: ['By default print ends with a new line. Change that with <code>end=</code> on the first call.'] },
    { title: 'Fix the indentation', lvl: 'Easy', src: 'slide 33',
      task: `This program crashes before it starts. Fix it so it prints <code>positive</code> and then <code>done</code>.`,
      starter: r`n = 4
if n > 0:
print("positive")
  print("done")`, answer: r`n = 4
if n > 0:
    print("positive")
print("done")`, check: { kind: 'out' },
      hints: ['The line under <code>if ...:</code> must be indented.', '<code>done</code> is printed whatever n is, so it is not part of the if block.'] },
    { title: 'Multi-line output from one print', lvl: 'Medium', src: 'slides 30, 135',
      task: `With <b>one</b> <code>print()</code> call, print these three lines:`,
      example: `Name: Asha\nCity: Pune\nRole: Analyst`,
      starter: '', answer: r`print("Name: Asha\nCity: Pune\nRole: Analyst")`, check: { kind: 'out' },
      mustNot: [[r`print[\s\S]*print`, 'Uses only one print()']],
      hints: ['<code>\\n</code> inside a string starts a new line.'] },
  ],
},
{
  id: 'types', short: 'Types & values', title: 'Types and values', covers: 'Python Basics · Types and Values (slides 36–52): int, float, complex, bool, str, list, tuple, set, dict, type(), id(), isinstance(), conversions',
  steps: [
    { kind: 'concept', title: 'The core types and type()', src: 'slides 37–50',
      say: `Python decides the type from the value (dynamic typing). <code>type(x)</code> tells you the type, <code>isinstance(x, int)</code> checks it. Convert with <code>int()</code>, <code>float()</code>, <code>str()</code>, <code>bool()</code>.`,
      code: r`for v in [10, 3.5, 2+3j, True, "hi", [1, 2], (1, 2), {1, 2}, {"a": 1}, None]:
    print(repr(v), "->", type(v))

print(isinstance(10, int), isinstance(True, int))   # True True: bool is a kind of int
print(int("42") + 1, float("2.5"), str(7) + "7", int(3.99))  # 43 2.5 77 3`,
      trap: `<code>int("3.5")</code> fails with ValueError. Use <code>int(float("3.5"))</code>. <code>int(3.99)</code> cuts to 3, it does not round.` },
    { kind: 'concept', title: 'Number functions', src: 'slide 40',
      say: `<code>round()</code>, <code>abs()</code>, <code>divmod()</code> are built in; <code>math.floor</code>, <code>math.ceil</code>, <code>math.trunc</code> need <code>import math</code>. In Python 3 floor and ceil return ints.`,
      code: r`import math
print(math.floor(3.7), math.ceil(3.2), math.trunc(-3.7))  # 3 4 -3
print(round(3.14159, 2), round(2.5), round(3.5))          # 3.14 2 4  (halves go to the even number)
print(abs(-9), divmod(17, 5))                             # 9 (3, 2)
print(7 / 2, 7 // 2, 7 % 2, 2 ** 10)                      # 3.5 3 1 1024`,
      trap: `<code>round(2.5)</code> is <b>2</b>, not 3: Python rounds exact halves to the even number.` },
    { kind: 'concept', title: 'Reading input', src: 'slides 76–78',
      say: `<code>input()</code> always returns a <b>string</b>. Convert it before doing maths. (Python 2's <code>raw_input()</code> doesn't exist in Python 3.)`,
      code: r`name = input("Name: ")
age = int(input("Age: "))
print(name, "will be", age + 1, "next year")`, stdin: 'Ravi\n24',
      try: `change the Input box values and run again.` },
    { title: 'Add two numbers from input', lvl: 'Easy', src: 'slide 78',
      task: `Read two whole numbers (one per line) and print their sum.`, example: 'Input:\n7\n5\nOutput:\n12',
      starter: r`a = input()
b = input()
print(a + b)`, answer: r`a = int(input())
b = int(input())
print(a + b)`, check: { kind: 'out', stdin: ['7\n5', '-3\n10', '100\n250'] },
      hints: ['The starter prints <code>75</code> because it joins two strings. Convert each one with <code>int()</code>.'] },
    { title: 'Describe the type', lvl: 'Easy', src: 'slides 47–48',
      task: `Write <code>type_name(x)</code> that returns the name of the type of <code>x</code> as a string, e.g. <code>type_name(5)</code> → <code>'int'</code>, <code>type_name([1])</code> → <code>'list'</code>.`,
      starter: r`def type_name(x):
    pass`, answer: r`def type_name(x):
    return type(x).__name__`, check: { kind: 'func', fn: 'type_name', cases: ['5', '2.0', '"hi"', '[1]', '(1,)', '{1}', '{"a": 1}', 'True', 'None', '3+4j'] },
      hints: ['<code>type(x)</code> gives the class; every class has a <code>.__name__</code>.'] },
    { title: 'Is it a whole number?', lvl: 'Medium', src: 'slide 48',
      task: `Write <code>is_whole(x)</code> that returns <code>True</code> if <code>x</code> is an <code>int</code> (but not a bool) or a float with no fractional part (like <code>4.0</code>), else <code>False</code>.`,
      starter: r`def is_whole(x):
    pass`, answer: r`def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    if isinstance(x, float):
        return x == int(x)
    return False`, check: { kind: 'func', fn: 'is_whole', cases: ['4', '4.0', '4.5', '-2.0', 'True', '"4"', '0'] },
      hints: ['Check <code>bool</code> first: <code>isinstance(True, int)</code> is True.', 'A float is whole when <code>x == int(x)</code>.'] },
    { title: 'Rounding report', lvl: 'Medium', src: 'slide 40',
      task: `Read a decimal number and print, on separate lines: floor, ceil, trunc, and the number rounded to 1 decimal place.`, example: 'Input:\n-3.76\nOutput:\n-4\n-3\n-3\n-3.8',
      starter: r`import math
x = float(input())`, answer: r`import math
x = float(input())
print(math.floor(x))
print(math.ceil(x))
print(math.trunc(x))
print(round(x, 1))`, check: { kind: 'out', stdin: ['-3.76', '2.25', '7.0', '9.99'] },
      hints: ['floor goes down, ceil goes up, trunc drops the decimals (towards 0).'] },
    { title: 'Minutes and seconds', lvl: 'Easy', src: 'slide 40 (divmod)',
      task: `Write <code>split_time(seconds)</code> that returns a tuple <code>(minutes, seconds)</code>, e.g. <code>split_time(135)</code> → <code>(2, 15)</code>.`,
      starter: r`def split_time(seconds):
    pass`, answer: r`def split_time(seconds):
    return divmod(seconds, 60)`, check: { kind: 'func', fn: 'split_time', cases: ['135', '60', '59', '0', '3601'] },
      hints: ['<code>divmod(a, b)</code> returns <code>(a // b, a % b)</code>.'] },
  ],
},
{
  id: 'ops', short: 'Operators', title: 'Operators', covers: 'Python Basics · Operators (slides 55–73): arithmetic, assignment, comparison, logical, bitwise, identity, membership, ternary, precedence',
  steps: [
    { kind: 'concept', title: 'Arithmetic and precedence', src: 'slides 56, 66–71',
      say: `<code>/</code> always gives a float, <code>//</code> is floor division, <code>%</code> is the remainder, <code>**</code> is power. Order: brackets → <code>**</code> (right to left) → unary minus → <code>* / // %</code> → <code>+ -</code> → comparisons → <code>not</code> → <code>and</code> → <code>or</code>.`,
      code: r`print(9 / 2, 9 // 2, 9 % 2)     # 4.5 4 1
print(-7 // 2, -7 % 2)           # -4 1   (floor goes down, towards -infinity)
print(2 ** 3 ** 2)               # 512 = 2 ** 9  (right to left)
print(-2 ** 2)                   # -4: ** before the minus
print(2**4 + (5 + 5) ** (1 + 1)) # 116 (slide 72)
print(10 - 4 - 3, 100 / 10 / 5)  # 3 2.0 (left to right)`,
      trap: `<code>-7 // 2</code> is <b>-4</b>, not -3, because <code>//</code> rounds down.` },
    { kind: 'concept', title: 'Logical, identity, membership, ternary', src: 'slides 58–65',
      say: `<code>and</code>/<code>or</code> return one of their operands, not always True/False. <code>is</code> checks same object, <code>==</code> checks same value. <code>in</code> checks membership. Ternary: <code>a if condition else b</code>.`,
      code: r`print(0 or "default", 5 and 7, not 0)   # default 7 True
a = [1, 2]; b = [1, 2]; c = a
print(a == b, a is b, a is c)             # True False True
print(3 in [1, 2, 3], "x" not in "abc", "b" in {"a": 1, "b": 2})  # True True True (dict: checks keys)
n = 7
print("even" if n % 2 == 0 else "odd")
print(6 & 3, 6 | 3, 6 ^ 3, ~6, 1 << 3, 16 >> 2)  # 2 7 5 -7 8 4`,
      trap: `<code>~x</code> is <code>-x - 1</code>, so <code>~6</code> is -7.` },
    { title: 'Even or odd (ternary)', lvl: 'Easy', src: 'slide 65',
      task: `Write <code>parity(n)</code> that returns <code>'even'</code> or <code>'odd'</code>, using a conditional expression (one line, no <code>if:</code> block).`,
      starter: r`def parity(n):
    pass`, answer: r`def parity(n):
    return "even" if n % 2 == 0 else "odd"`, check: { kind: 'func', fn: 'parity', cases: ['4', '7', '0', '-3', '-8'] },
      must: [[r`return\s+.+\s+if\s+.+\s+else\s+`, 'Uses a conditional expression (x if c else y)']],
      hints: ['<code>return "even" if ... else "odd"</code>'] },
    { title: 'Last digit and the rest', lvl: 'Easy', src: 'slide 56',
      task: `Write <code>last_digit(n)</code> that returns a tuple <code>(rest, last)</code> for a positive int, e.g. <code>last_digit(1234)</code> → <code>(123, 4)</code>. Use <code>//</code> and <code>%</code>.`,
      starter: r`def last_digit(n):
    pass`, answer: r`def last_digit(n):
    return (n // 10, n % 10)`, check: { kind: 'func', fn: 'last_digit', cases: ['1234', '7', '10', '905'] },
      mustNot: [[r`\bstr\(`, 'Does not convert to a string']], hints: ['<code>n % 10</code> is the last digit; <code>n // 10</code> drops it.'] },
    { title: 'Sum of digits', lvl: 'Medium', src: 'slides 56, 80',
      task: `Write <code>digit_sum(n)</code> that returns the sum of the digits of a non-negative int using a <code>while</code> loop with <code>%</code> and <code>//</code>. <code>digit_sum(4096)</code> → <code>19</code>.`,
      starter: r`def digit_sum(n):
    total = 0
    `, answer: r`def digit_sum(n):
    total = 0
    while n > 0:
        total += n % 10
        n //= 10
    return total`, check: { kind: 'func', fn: 'digit_sum', cases: ['4096', '0', '9', '99999', '1001'] },
      must: [[r`\bwhile\b`, 'Uses a while loop']], mustNot: [[r`\bstr\(`, 'Does not convert to a string']],
      hints: ['Each pass: add <code>n % 10</code>, then <code>n //= 10</code>.', 'Stop when n becomes 0.'] },
    { title: 'Leap year in one expression', lvl: 'Medium', src: 'slides 58–60',
      task: `Write <code>is_leap(y)</code> returning True if <code>y</code> is a leap year: divisible by 4 and not by 100, or divisible by 400. Use one <code>return</code> with <code>and</code>/<code>or</code>.`,
      starter: r`def is_leap(y):
    pass`, answer: r`def is_leap(y):
    return (y % 4 == 0 and y % 100 != 0) or y % 400 == 0`, check: { kind: 'func', fn: 'is_leap', cases: ['2024', '1900', '2000', '2023', '2100', '2400'] },
      hints: ['1900 is divisible by 100 (not leap), 2000 by 400 (leap).'] },
    { title: 'Precedence puzzle', lvl: 'Tricky', src: 'slides 66–72',
      task: `Print the value of each expression on its own line <b>by running them</b>, then fix the last line by adding brackets so it prints <code>36</code> instead.`,
      starter: r`print(2 + 3 * 4 ** 2 // 8)
print(-3 ** 2)
print(not 1 == 2 and 3 > 2)
print(2 + 4 * 6 // 2 - 2)   # add brackets so this prints 36`,
      answer: r`print(2 + 3 * 4 ** 2 // 8)
print(-3 ** 2)
print(not 1 == 2 and 3 > 2)
print((2 + 4) * 6 // (2 - 1))   # add brackets so this prints 36`,
      check: { kind: 'out' }, hints: ['<code>(2 + 4) * 6</code> is 36. What can you do to <code>// 2 - 2</code> so it doesn\'t change 36?', 'Dividing by 1 changes nothing: <code>// (2 - 1)</code>.'],
      explain: `Line 1: 4**2=16 → 3*16=48 → 48//8=6 → 2+6=8. Line 2: ** before unary minus → -9. Line 3: == first, then not, then and → True.` },
    { title: 'Bitwise check: is it a power of 2?', lvl: 'Tricky', src: 'slide 61',
      task: `Write <code>is_power_of_two(n)</code> returning True when a positive int is a power of 2 (1, 2, 4, 8…). Use the bitwise trick: <code>n & (n - 1)</code> is 0 only for powers of two. Return False for 0 or negatives.`,
      starter: r`def is_power_of_two(n):
    pass`, answer: r`def is_power_of_two(n):
    return n > 0 and n & (n - 1) == 0`, check: { kind: 'func', fn: 'is_power_of_two', cases: ['1', '2', '6', '64', '0', '-8', '1023', '1024'] },
      must: [['&', 'Uses the & operator']], hints: ['<code>&</code> binds tighter than <code>==</code>, so <code>n & (n - 1) == 0</code> means <code>(n & (n - 1)) == 0</code>.', 'Example: 8 is 1000 and 7 is 0111, so 8 & 7 is 0.'] },
  ],
},
{
  id: 'flow', short: 'Flow control', title: 'Flow control', covers: 'Python Basics · Flow Control (slides 74–87): if/elif/else, for, range, while, break, continue, pass, loop else',
  steps: [
    { kind: 'concept', title: 'if / elif / else', src: 'slides 75–77',
      say: `Python checks the conditions top to bottom and runs only the <b>first</b> block whose condition is true. <code>else</code> runs if none were.`,
      code: r`marks = 72
if marks >= 90:
    grade = "A"
elif marks >= 70:
    grade = "B"      # this one runs; later ones are skipped
elif marks >= 50:
    grade = "C"
else:
    grade = "F"
print(grade)`, trap: `the order matters: putting <code>marks >= 50</code> first would give C for 72.` },
    { kind: 'concept', title: 'for, range and while', src: 'slides 78–84',
      say: `<code>range(start, stop, step)</code> stops <b>before</b> stop. <code>break</code> leaves the loop; <code>continue</code> skips to the next pass; <code>pass</code> does nothing. A loop's <code>else</code> runs only if it ended without <code>break</code>.`,
      code: r`print(list(range(5)), list(range(2, 10, 3)), list(range(5, 0, -1)))
for i in range(1, 8):
    if i == 3:
        continue        # skip 3
    if i == 6:
        break           # stop at 6
    print(i, end=" ")
print()
n = 1
while n < 50:
    n *= 3
print("n =", n)
for x in [4, 6, 8]:
    if x % 2:
        break
else:
    print("no odd number found")   # runs: the loop never hit break`,
      trap: `<code>range(1, 10)</code> gives 1…9, not 10.` },
    { title: 'Positive, negative or zero', lvl: 'Easy', src: 'Activity 2 (slide 89)',
      task: `Write <code>sign(n)</code> that returns <code>'positive'</code>, <code>'negative'</code> or <code>'zero'</code>.`,
      starter: r`def sign(n):
    pass`, answer: r`def sign(n):
    if n > 0:
        return "positive"
    elif n < 0:
        return "negative"
    else:
        return "zero"`, check: { kind: 'func', fn: 'sign', cases: ['5', '-2', '0', '0.5', '-0.1'] } },
    { title: 'Grade calculator', lvl: 'Easy', src: 'slide 77',
      task: `Read marks (an int) and print the grade: 90 and above → <code>A</code>, 75–89 → <code>B</code>, 50–74 → <code>C</code>, below 50 → <code>Fail</code>.`,
      starter: r`marks = int(input())`, answer: r`marks = int(input())
if marks >= 90:
    print("A")
elif marks >= 75:
    print("B")
elif marks >= 50:
    print("C")
else:
    print("Fail")`, check: { kind: 'out', stdin: ['95', '90', '89', '75', '60', '50', '49', '0'] } },
    { title: 'Multiplication table', lvl: 'Easy', src: 'slide 80',
      task: `Read <code>n</code> and print its table from 1 to 10 in the form <code>n x i = result</code>.`, example: 'Input:\n3\nOutput:\n3 x 1 = 3\n3 x 2 = 6\n...\n3 x 10 = 30',
      starter: r`n = int(input())`, answer: r`n = int(input())
for i in range(1, 11):
    print(n, "x", i, "=", n * i)`, check: { kind: 'out', stdin: ['3', '12'] }, hints: ['<code>range(1, 11)</code> gives 1 to 10.'] },
    { title: 'Factorial with while', lvl: 'Easy', src: 'slide 81',
      task: `Write <code>factorial(n)</code> using a <code>while</code> loop. <code>factorial(0)</code> is 1.`,
      starter: r`def factorial(n):
    pass`, answer: r`def factorial(n):
    result = 1
    while n > 1:
        result *= n
        n -= 1
    return result`, check: { kind: 'func', fn: 'factorial', cases: ['0', '1', '5', '10', '20'] }, must: [[r`\bwhile\b`, 'Uses a while loop']] },
    { title: 'First number divisible by 7 and 5', lvl: 'Medium', src: 'slide 83 (break)',
      task: `Write <code>first_div(start)</code> that returns the first number ≥ <code>start</code> divisible by both 7 and 5. Use a loop with <code>break</code>.`,
      starter: r`def first_div(start):
    pass`, answer: r`def first_div(start):
    n = start
    while True:
        if n % 7 == 0 and n % 5 == 0:
            break
        n += 1
    return n`, check: { kind: 'func', fn: 'first_div', cases: ['1', '35', '36', '100', '0'] }, must: [[r`\bbreak\b`, 'Uses break']] },
    { title: 'Skip the multiples of 3', lvl: 'Medium', src: 'slide 84 (continue)',
      task: `Read <code>n</code>. Print the numbers 1 to n on one line, separated by spaces, skipping multiples of 3. Use <code>continue</code>.`, example: 'Input:\n10\nOutput:\n1 2 4 5 7 8 10',
      starter: r`n = int(input())`, answer: r`n = int(input())
out = []
for i in range(1, n + 1):
    if i % 3 == 0:
        continue
    out.append(str(i))
print(" ".join(out))`, check: { kind: 'out', stdin: ['10', '1', '3', '20'] }, must: [[r`\bcontinue\b`, 'Uses continue']],
      hints: ['Collect the numbers as strings in a list, then <code>" ".join(...)</code> them.', 'Or print each with <code>end=" "</code>, but then there is a space at the end (the checker ignores trailing spaces).'] },
    { title: 'Number pyramid', lvl: 'Medium', src: 'slide 80 (nested loops)',
      task: `Read <code>n</code> and print a right triangle of numbers: row <code>i</code> has the numbers 1 to i separated by spaces.`, example: 'Input:\n4\nOutput:\n1\n1 2\n1 2 3\n1 2 3 4',
      starter: r`n = int(input())`, answer: r`n = int(input())
for i in range(1, n + 1):
    for j in range(1, i + 1):
        print(j, end=" ")
    print()`, check: { kind: 'out', stdin: ['4', '1', '6'] } },
    { title: 'Prime check with loop-else', lvl: 'Tricky', src: 'slides 82–85',
      task: `Read <code>n</code> (≥ 2). Print <code>prime</code> or <code>not prime</code>. Use a <code>for</code> loop with <code>break</code> and a loop <code>else</code>.`,
      starter: r`n = int(input())`, answer: r`n = int(input())
for d in range(2, int(n ** 0.5) + 1):
    if n % d == 0:
        print("not prime")
        break
else:
    print("prime")`, check: { kind: 'out', stdin: ['2', '9', '17', '25', '97', '100'] }, must: [[r`\belse\s*:`, 'Uses else'], [r`\bbreak\b`, 'Uses break']],
      hints: ['Only divisors up to √n need checking.', 'The <code>else:</code> lines up with <code>for</code>, not with <code>if</code>.'] },
  ],
},
];
