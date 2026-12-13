const r = String.raw;
export default [
{
  id: 'traps', short: 'Exam traps', title: 'Exam traps: find and fix', covers: 'Code that looks right but isn\'t: the mistakes the exam likes to test. Run it first, see what goes wrong, then fix it.',
  steps: [
    { title: 'sort() returns None', lvl: 'Tricky', src: 'Python Basics · lists',
      task: `This should return the list sorted in descending order, but it returns <code>None</code>. Fix it.`,
      starter: r`def desc(nums):
    nums = nums.sort(reverse=True)
    return nums`, answer: r`def desc(nums):
    return sorted(nums, reverse=True)`, check: { kind: 'func', fn: 'desc', cases: ['[3, 1, 2]', '[]', '[5, 5, 1]'] },
      hints: ['<code>list.sort()</code> sorts in place and returns None.'] },
    { title: 'Text + number', lvl: 'Easy', src: 'Python Basics · types',
      task: `Fix the crash. For input <code>Asha</code> and <code>21</code> it must print <code>Asha will be 22 next year</code>.`,
      starter: r`name = input()
age = input()
print(name + " will be " + age + 1 + " next year")`, answer: r`name = input()
age = int(input())
print(name + " will be " + str(age + 1) + " next year")`, check: { kind: 'out', stdin: ['Asha\n21', 'Ravi\n0'] },
      hints: ['<code>input()</code> gives text: convert the age with <code>int()</code>.', 'To join a number into text, use <code>str()</code> (or an f-string).'] },
    { title: 'One-item tuple', lvl: 'Easy', src: 'Python Basics · tuples',
      task: `<code>make_single(x)</code> should return a tuple holding just <code>x</code>, but it returns <code>x</code> itself. Fix it.`,
      starter: r`def make_single(x):
    return (x)`, answer: r`def make_single(x):
    return (x,)`, check: { kind: 'func', fn: 'make_single', cases: ['5', '"Hi!"', '[1, 2]'] }, hints: ['A one-item tuple needs a trailing comma.'] },
    { title: 'Changing a list while looping over it', lvl: 'Tricky', src: 'Python Basics · lists',
      task: `This is meant to remove every even number, but for <code>[2, 4, 6, 7]</code> it returns <code>[4, 7]</code>. Fix it so it returns a list of only the odd numbers.`,
      starter: r`def drop_evens(nums):
    for n in nums:
        if n % 2 == 0:
            nums.remove(n)
    return nums`, answer: r`def drop_evens(nums):
    return [n for n in nums if n % 2 != 0]`, check: { kind: 'func', fn: 'drop_evens', cases: ['[2, 4, 6, 7]', '[1, 2, 3, 4]', '[]', '[8, 8, 8]'] },
      hints: ['Removing items shifts the rest left, so the loop skips the next item.', 'Build a new list instead.'] },
    { title: 'Default list shared between calls', lvl: 'Tricky', src: 'Programming Basics · default arguments',
      task: `Each call should start with a fresh empty list. Right now the second call still has the first call's item. <code>demo()</code> must return <code>(['a'], ['b'])</code>.`,
      starter: r`def add_item(item, bag=[]):
    bag.append(item)
    return bag


def demo():
    return add_item("a"), add_item("b")`, answer: r`def add_item(item, bag=None):
    if bag is None:
        bag = []
    bag.append(item)
    return bag


def demo():
    return add_item("a"), add_item("b")`, check: { kind: 'func', fn: 'demo', cases: [''] },
      hints: ['A default value is created once, when <code>def</code> runs, and then shared by every call.', 'Use <code>bag=None</code> and make the list inside the function.'] },
    { title: 'Floor division with negatives', lvl: 'Tricky', src: 'Python Basics · operators',
      task: `<code>average_drop(changes)</code> should return the whole-number average of the changes, <b>cut towards zero</b>. For <code>[-3, -4]</code> it must return <code>-3</code>, but <code>//</code> gives -4. Fix it.`,
      starter: r`def average_drop(changes):
    return sum(changes) // len(changes)`, answer: r`def average_drop(changes):
    return int(sum(changes) / len(changes))`, check: { kind: 'func', fn: 'average_drop', cases: ['[-3, -4]', '[3, 4]', '[-1, -1, -2]', '[10]'] },
      hints: ['<code>//</code> rounds down (towards −∞). <code>int()</code> cuts towards zero.'] },
    { title: 'Copying a list of lists', lvl: 'Tricky', src: 'Programming Basics · pass by reference',
      task: `<code>try_copy()</code> changes the copy, but the original changes too. Fix it so it returns <code>([[1, 2], [3]], [[99, 2], [3]])</code>.`,
      starter: r`def try_copy():
    original = [[1, 2], [3]]
    copy_ = original[:]
    copy_[0][0] = 99
    return original, copy_`, answer: r`import copy


def try_copy():
    original = [[1, 2], [3]]
    copy_ = copy.deepcopy(original)
    copy_[0][0] = 99
    return original, copy_`, check: { kind: 'func', fn: 'try_copy', cases: [''] },
      hints: ['<code>[:]</code> copies the outer list only; the inner lists are still shared.', '<code>copy.deepcopy()</code> copies the inner lists too.'] },
    { title: 'An except that never runs', lvl: 'Medium', src: 'Programming Basics · exceptions',
      task: `For <code>"abc"</code> this should return <code>'not a number'</code> and for <code>"0"</code> it should return <code>'zero'</code>, but both return the same thing. Fix the order of the except blocks.`,
      starter: r`def inverse(text):
    try:
        return 1 / int(text)
    except Exception:
        return "error"
    except ValueError:
        return "not a number"
    except ZeroDivisionError:
        return "zero"`, answer: r`def inverse(text):
    try:
        return 1 / int(text)
    except ValueError:
        return "not a number"
    except ZeroDivisionError:
        return "zero"
    except Exception:
        return "error"`, check: { kind: 'func', fn: 'inverse', cases: ['"abc"', '"0"', '"4"', 'None'] },
      hints: ['Only the first matching except runs, and <code>Exception</code> matches almost everything.', 'Put the specific ones first and the general one last.'] },
    { title: 'Mode "w" wipes the file', lvl: 'Medium', src: 'Programming Basics · file modes',
      task: `The program should add <code>Meena</code> to <code>names.txt</code>, keeping the names already there, then print how many names the file has.`,
      starter: r`with open("names.txt", "w") as f:
    f.write("Meena\n")
with open("names.txt") as f:
    print(len(f.readlines()))`, answer: r`with open("names.txt", "a") as f:
    f.write("Meena\n")
with open("names.txt") as f:
    print(len(f.readlines()))`, check: { kind: 'file', compare_out: true, outfiles: ['names.txt'], files: { 'names.txt': 'Asha\nRavi\n' } } },
    { title: 'is vs ==', lvl: 'Medium', src: 'Python Basics · identity operators',
      task: `<code>same_list(a, b)</code> should return True when the two lists have the same values, but it returns False for <code>[1, 2]</code> and <code>[1, 2]</code>. Fix it.`,
      starter: r`def same_list(a, b):
    return a is b`, answer: r`def same_list(a, b):
    return a == b`, check: { kind: 'func', fn: 'same_list', cases: ['[1, 2], [1, 2]', '[1], [2]', '[], []'] },
      hints: ['<code>is</code> checks for the same object in memory; <code>==</code> compares the values.'] },
  ],
},
];
