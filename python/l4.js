const r = String.raw;
export default [
{
  id: 'exc', short: 'Exceptions', title: 'Exception handling', covers: 'Programming Basics · Exception Handling (slides 55–76): syntax errors vs exceptions, try/except, specific excepts, else, finally, as e, raise, user-defined exceptions',
  steps: [
    { kind: 'concept', title: 'try / except / else / finally', src: 'slides 58–64',
      say: `Code in <code>try</code> runs; if it raises, the <b>first</b> matching <code>except</code> runs. <code>else</code> runs only if nothing was raised. <code>finally</code> always runs. Several types go in one except as a tuple.`,
      code: r`def divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        print("can't divide by zero")
    except (TypeError, ValueError) as e:     # a tuple of types; e is the exception object
        print("bad input:", e)
    else:
        print("result is", result)           # only when no exception
    finally:
        print("done")                        # always

divide(10, 4)
divide(1, 0)
divide("a", 2)`,
      trap: `a SyntaxError is not an exception you can catch inside the same file: Python stops before running anything.` },
    { kind: 'concept', title: 'raise and your own exceptions', src: 'slides 65–70',
      say: `<code>raise ValueError("message")</code> raises an error yourself. Make your own type by subclassing an exception class. A bare <code>raise</code> inside except re-raises the same error.`,
      code: r`class InsufficientFunds(RuntimeError):
    pass

def withdraw(balance, amount):
    if amount <= 0:
        raise ValueError("amount must be positive")
    if amount > balance:
        raise InsufficientFunds(f"only {balance} available")
    return balance - amount

for amt in [50, -5, 500]:
    try:
        print(withdraw(100, amt))
    except InsufficientFunds as e:
        print("InsufficientFunds:", e)
    except ValueError as e:
        print("ValueError:", e, e.args)`,
    },
    { title: 'Safe integer conversion', lvl: 'Easy', src: 'slide 60',
      task: `Write <code>to_int(text, default=0)</code> that returns <code>int(text)</code>, or <code>default</code> if it raises ValueError.`,
      starter: r`def to_int(text, default=0):
    pass`, answer: r`def to_int(text, default=0):
    try:
        return int(text)
    except ValueError:
        return default`, check: { kind: 'func', fn: 'to_int', cases: ['"42"', '"4.2"', '"abc", -1', '" 7 "', '""'] }, must: [[r`\btry\s*:`, 'Uses try'], [r`except\s+ValueError`, 'Catches ValueError specifically']] },
    { title: 'Safe list access', lvl: 'Easy', src: 'slides 58–61',
      task: `Write <code>get_item(items, i)</code> returning <code>items[i]</code>, or the string <code>'out of range'</code> on IndexError, or <code>'bad index'</code> on TypeError (e.g. i is a string).`,
      starter: r`def get_item(items, i):
    pass`, answer: r`def get_item(items, i):
    try:
        return items[i]
    except IndexError:
        return "out of range"
    except TypeError:
        return "bad index"`, check: { kind: 'func', fn: 'get_item', cases: ['[1, 2, 3], 1', '[1, 2, 3], 5', '[1, 2, 3], -1', '[1, 2], "0"', '[], 0'] } },
    { title: 'Validate an age', lvl: 'Medium', src: 'slide 68 (raise)',
      task: `Write <code>check_age(age)</code> that raises <code>TypeError</code> if age is not an int, <code>ValueError</code> if it is negative or over 130, and otherwise returns age.`,
      starter: r`def check_age(age):
    pass`, answer: r`def check_age(age):
    if not isinstance(age, int):
        raise TypeError("age must be an int")
    if age < 0 or age > 130:
        raise ValueError("age out of range")
    return age`, check: { kind: 'func', fn: 'check_age', cases: ['25', '0', '130', '-1', '131', '"20"', '20.5'] }, must: [[r`\braise\b`, 'Uses raise']] },
    { title: 'else and finally order', lvl: 'Medium', src: 'slides 62–64',
      task: `Write <code>trace(a, b)</code> that returns a list of the steps taken while computing <code>a / b</code>: always start with <code>'try'</code>; add <code>'except'</code> on ZeroDivisionError, or <code>'else'</code> when it worked; always end with <code>'finally'</code>. Use all four blocks.`, example: `trace(6, 3) → ['try', 'else', 'finally']\ntrace(6, 0) → ['try', 'except', 'finally']`,
      starter: r`def trace(a, b):
    steps = []
    return steps`, answer: r`def trace(a, b):
    steps = []
    try:
        steps.append("try")
        a / b
    except ZeroDivisionError:
        steps.append("except")
    else:
        steps.append("else")
    finally:
        steps.append("finally")
    return steps`, check: { kind: 'func', fn: 'trace', cases: ['6, 3', '6, 0', '0, 5'] },
      must: [[r`\belse\s*:`, 'Uses else'], [r`\bfinally\s*:`, 'Uses finally']] },
    { title: 'Your own exception class', lvl: 'Medium', src: 'slide 66 (user-defined)',
      task: `Create <code>class NegativeNumberError(Exception)</code>. Write <code>square_root(x)</code> that raises it when x &lt; 0, otherwise returns <code>x ** 0.5</code>. Write <code>safe_root(x)</code> that returns the root, or the string <code>'negative: ' + str(x)</code> when your error is raised.`,
      starter: r`def square_root(x):
    pass


def safe_root(x):
    pass`, answer: r`class NegativeNumberError(Exception):
    pass


def square_root(x):
    if x < 0:
        raise NegativeNumberError(x)
    return x ** 0.5


def safe_root(x):
    try:
        return square_root(x)
    except NegativeNumberError:
        return "negative: " + str(x)`, check: { kind: 'func', fn: 'safe_root', cases: ['16', '2', '0', '-9'], extra: [['NegativeNumberError is a subclass of Exception', "isinstance(NegativeNumberError, type) and issubclass(NegativeNumberError, Exception)"]] },
      hints: ['<code>class NegativeNumberError(Exception):</code> with <code>pass</code> inside is enough.'] },
    { title: 'Keep asking until valid', lvl: 'Tricky', src: 'slide 76',
      task: `Read lines with <code>input()</code> until one is a valid int. For each bad line print <code>Invalid: &lt;line&gt;</code>. Then print <code>Got &lt;number&gt;</code>.`, example: 'Input:\nabc\n4.5\n12\nOutput:\nInvalid: abc\nInvalid: 4.5\nGot 12',
      starter: '', answer: r`while True:
    line = input()
    try:
        n = int(line)
        break
    except ValueError:
        print("Invalid:", line)
print("Got", n)`, check: { kind: 'out', stdin: ['abc\n4.5\n12', '7', 'x\ny\nz\n-3'] },
      hints: ['<code>while True:</code> with <code>break</code> after the int() that worked.'] },
  ],
},
{
  id: 'files', short: 'Files', title: 'File handling', covers: 'Programming Basics · File Handling (slides 79–93): modes r, w, a, r+, w+, a+, read/readline/readlines, write, with, split(), binary files',
  steps: [
    { kind: 'concept', title: 'Modes, write, append, read', src: 'slides 80–90',
      say: `<code>'r'</code> read (default; error if missing), <code>'w'</code> write (creates or <b>empties</b>), <code>'a'</code> append (creates, writes at the end); add <code>+</code> for read and write, <code>b</code> for binary. <code>with</code> closes the file for you, even after an error.`,
      code: r`with open("notes.txt", "w") as f:
    f.write("line one\n")
    f.write("line two\n")
with open("notes.txt", "a") as f:
    f.write("line three\n")
with open("notes.txt") as f:
    print(f.read(5))         # first 5 characters
    print(f.readline())      # rest of the current line
    print(f.readlines())     # remaining lines as a list
with open("notes.txt") as f:
    for line in f:            # loop line by line
        print(line.strip().split())`,
      trap: `<code>write()</code> does not add a new line; put <code>\n</code> yourself. Opening with <code>'w'</code> erases the old contents.` },
    { kind: 'concept', title: 'Binary files and errors', src: 'slides 76, 93',
      say: `Binary mode reads and writes <code>bytes</code>. Opening a missing file for reading raises <code>FileNotFoundError</code>.`,
      code: r`with open("data.bin", "wb") as f:
    f.write(bytes([65, 66, 67, 10]))
with open("data.bin", "rb") as f:
    b = f.read()
print(b, list(b), b.decode())
try:
    open("missing.txt")
except FileNotFoundError as e:
    print("Error:", e)`,
    },
    { title: 'Count the lines, words and characters', lvl: 'Easy', src: 'slides 85, 91',
      task: `Read <code>story.txt</code> and print three lines: <code>Lines: n</code>, <code>Words: n</code>, <code>Chars: n</code> (characters including the new-line characters).`,
      starter: '', answer: r`with open("story.txt") as f:
    text = f.read()
print("Lines:", len(text.splitlines()))
print("Words:", len(text.split()))
print("Chars:", len(text))`, check: { kind: 'out', files: { 'story.txt': 'Once upon a time\nthere was a coder\nwho loved Python.\n' } },
      hints: ['Read the whole file with <code>f.read()</code>, then use <code>splitlines()</code>, <code>split()</code> and <code>len()</code>.'] },
    { title: 'Write a list to a file', lvl: 'Easy', src: 'slide 87',
      task: `Write each fruit from the list to <code>fruits.txt</code>, one per line, numbered like <code>1. apple</code>.`,
      starter: r`fruits = ["apple", "mango", "kiwi"]`, answer: r`fruits = ["apple", "mango", "kiwi"]
with open("fruits.txt", "w") as f:
    for i, fruit in enumerate(fruits, start=1):
        f.write(f"{i}. {fruit}\n")`, check: { kind: 'file', outfiles: ['fruits.txt'] }, must: [[r`\bwith\s+open`, 'Uses with open(...)']] },
    { title: 'Append a log entry', lvl: 'Easy', src: 'slide 88',
      task: `<code>log.txt</code> already has two lines. Add the line <code>3 logout</code> at the end without losing the old lines.`,
      starter: '', answer: r`with open("log.txt", "a") as f:
    f.write("3 logout\n")`, check: { kind: 'file', outfiles: ['log.txt'], files: { 'log.txt': '1 login\n2 view\n' } },
      hints: ['Mode <code>"w"</code> would erase the file. Which mode adds at the end?'] },
    { title: 'Total from a file of numbers', lvl: 'Medium', src: 'slide 91 (split)',
      task: `<code>marks.txt</code> has lines like <code>Asha 78</code>. Print each name with <code>PASS</code> (≥ 40) or <code>FAIL</code>, then <code>Average: x</code> rounded to 1 decimal. Skip blank lines.`,
      starter: '', answer: r`total = 0
count = 0
with open("marks.txt") as f:
    for line in f:
        if not line.strip():
            continue
        name, mark = line.split()
        mark = int(mark)
        print(name, "PASS" if mark >= 40 else "FAIL")
        total += mark
        count += 1
print("Average:", round(total / count, 1))`, check: { kind: 'out', files: { 'marks.txt': 'Asha 78\nRavi 35\n\nMeena 91\nJohn 40\n' } },
      hints: ['<code>name, mark = line.split()</code>, then <code>int(mark)</code>.'] },
    { title: 'Copy only the long lines', lvl: 'Medium', src: 'slides 85–90',
      task: `Copy every line from <code>input.txt</code> that has more than 3 words into <code>output.txt</code> (keep them exactly as they were), then print how many lines were copied.`,
      starter: '', answer: r`count = 0
with open("input.txt") as src, open("output.txt", "w") as dst:
    for line in src:
        if len(line.split()) > 3:
            dst.write(line)
            count += 1
print(count)`, check: { kind: 'file', compare_out: true, outfiles: ['output.txt'], files: { 'input.txt': 'Python is great\nFiles are easy to use\nHi\nThe with statement closes files\nOne two three\n' } } },
    { title: 'Read a file safely', lvl: 'Medium', src: 'slide 76',
      task: `Write <code>read_or_empty(name)</code> that returns the file's text, or <code>''</code> if the file doesn't exist. <code>a.txt</code> exists for the tests.`,
      starter: r`def read_or_empty(name):
    pass`, answer: r`def read_or_empty(name):
    try:
        with open(name) as f:
            return f.read()
    except FileNotFoundError:
        return ""`, check: { kind: 'func', fn: 'read_or_empty', cases: ['"a.txt"', '"nope.txt"'], files: { 'a.txt': 'hello\nworld\n' } } },
    { title: 'Longest word in a file', lvl: 'Tricky', src: 'slides 85, 91',
      task: `Print the longest word in <code>words.txt</code> (ignore punctuation <code>.,!?</code> at the ends of words) and its length as <code>word length</code>. If two words tie, print the first one.`,
      starter: '', answer: r`best = ""
with open("words.txt") as f:
    for line in f:
        for w in line.split():
            w = w.strip(".,!?")
            if len(w) > len(best):
                best = w
print(best, len(best))`, check: { kind: 'out', files: { 'words.txt': 'Data engineers love clean pipelines.\nTransformation, extraction!\nLoad it.\n' } },
      hints: ['<code>w.strip(".,!?")</code> removes those characters from both ends.', 'Use <code>&gt;</code>, not <code>&gt;=</code>, so the first longest word stays.'] },
  ],
},
];
