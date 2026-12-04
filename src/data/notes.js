/* ---------------------------------------------------------------------------
 * Study notes for each syllabus topic (CSIT121, CSIT221, CSIT226), written as
 * tutorial articles: what it is, how it works, code you can run, common
 * mistakes and a quick self-check. Each topic links to a GeeksforGeeks article
 * for further reading (links checked November 2026).
 *
 * The notes follow the course outcomes in collegeContent.js; keep them aligned
 * with the official syllabus when it changes.
 *
 * Block types: p (paragraph), h (sub-heading), code { lang, text },
 * list { items }, table { head, rows }, tip (a highlighted note).
 * ------------------------------------------------------------------------- */

const p = (text) => ({ type: 'p', text });
const code = (lang, text) => ({ type: 'code', lang, text: text.replace(/^\n/, '').replace(/\n\s*$/, '') });
const list = (...items) => ({ type: 'list', items });
const table = (head, ...rows) => ({ type: 'table', head, rows });
const tip = (text) => ({ type: 'tip', text });

export const NOTES = {
  /* ======================== CSIT121 · Fundamentals of Programming ======================== */

  'p-vars': {
    intro:
      'A variable is a named storage location that holds a value your program can read and change. In Java every variable has a type, and the type decides two things: what values it can hold, and how operators behave on it.',
    sections: [
      {
        heading: 'Declaring and assigning variables',
        blocks: [
          p('Declare a variable by writing its type, then its name. You can give it a value at the same time (initialization) or later (assignment).'),
          code('java', `
int age = 19;            // whole numbers
double gwa = 1.75;       // numbers with decimals
boolean enrolled = true; // true or false
char section = 'A';      // a single character
String name = "Juan";    // text (a class, not a primitive)

age = age + 1;           // assignment: age is now 20
`),
          tip('Use a name that says what the value means: totalUnits, not t. Java names are case-sensitive, so total and Total are different variables.'),
        ],
      },
      {
        heading: 'Common data types',
        blocks: [
          table(
            ['Type', 'Holds', 'Example'],
            ['int', 'Whole numbers (about ±2.1 billion)', '42, -7'],
            ['long', 'Larger whole numbers', '3000000000L'],
            ['double', 'Decimal numbers', '3.14, 2.0'],
            ['boolean', 'true or false', 'true'],
            ['char', 'One character', "'x'"],
            ['String', 'Text', '"Hello"'],
          ),
        ],
      },
      {
        heading: 'Operators and evaluation order',
        blocks: [
          p('Java follows precedence rules: *, / and % are evaluated before + and −. Operators with the same precedence run left to right. Parentheses always go first, so use them when you want to be explicit.'),
          code('java', `
int a = 2 + 3 * 4;     // 14, not 20: 3 * 4 runs first
int b = (2 + 3) * 4;   // 20
int c = 10 - 4 - 3;    // 3: left to right, (10 - 4) - 3
int r = 17 % 5;        // 2: the remainder of 17 / 5
`),
        ],
      },
      {
        heading: 'Integer division',
        blocks: [
          p('When both operands are int, / gives an int and drops the remainder. It does not round. If at least one operand is a double, the result is a double.'),
          code('java', `
System.out.println(7 / 2);     // 3
System.out.println(7.0 / 2);   // 3.5
System.out.println(7 / 2.0);   // 3.5
System.out.println((double) 7 / 2); // 3.5: cast before dividing
System.out.println((double) (7 / 2)); // 3.0: too late, already 3
`),
          tip('To get an average of int values, cast first: double avg = (double) sum / count;'),
        ],
      },
      {
        heading: 'Compound assignment and increment',
        blocks: [
          code('java', `
int x = 7;
x += 5;   // x = x + 5  → 12
x *= 2;   // x = x * 2  → 24
x++;      // x = x + 1  → 25
x--;      // x = x - 1  → 24
`),
        ],
      },
    ],
    mistakes: [
      'Expecting 7 / 2 to be 3.5. With two ints it is 3.',
      'Forgetting that * and / run before + and −: 2 + 3 * 4 is 14.',
      "Using a variable before giving it a value: Java won't compile it.",
      'Comparing Strings with == instead of .equals().',
    ],
    check: {
      question: 'What does this print?  int x = 7; x += 5; System.out.println(x / 5);',
      answer: '2. x becomes 12, and 12 / 5 with two ints drops the remainder.',
    },
    furtherReading: [
      { title: 'Variables in Java', url: 'https://www.geeksforgeeks.org/java/variables-in-java/' },
      { title: 'Operators in Java', url: 'https://www.geeksforgeeks.org/java/operators-in-java/' },
    ],
  },

  'p-cond': {
    intro:
      'Conditional statements let a program choose what to do. A condition is a boolean expression, true or false, and the program runs a block of code only when its condition is true.',
    sections: [
      {
        heading: 'Comparison and logical operators',
        blocks: [
          table(
            ['Operator', 'Meaning', 'Example (x = 5)'],
            ['==', 'equal to', 'x == 5 → true'],
            ['!=', 'not equal to', 'x != 5 → false'],
            ['< , <=', 'less than (or equal)', 'x < 5 → false'],
            ['> , >=', 'greater than (or equal)', 'x >= 5 → true'],
            ['&&', 'AND: both must be true', 'x > 0 && x < 10 → true'],
            ['||', 'OR: at least one true', 'x < 0 || x > 3 → true'],
            ['!', 'NOT: flips the value', '!(x == 5) → false'],
          ),
          tip('&& and || short-circuit: if the left side already decides the answer, the right side is not evaluated. That is why x != 0 && 10 / x > 1 is safe.'),
        ],
      },
      {
        heading: 'if, else-if and else',
        blocks: [
          p('An if / else-if / else chain checks its conditions from top to bottom. Only the first branch whose condition is true runs; the rest are skipped, even if they would also be true.'),
          code('java', `
int score = 85;
if (score >= 90) {
    System.out.println("Excellent");
} else if (score >= 75) {
    System.out.println("Passed");      // this runs
} else {
    System.out.println("Needs work");
}
`),
          p('Order matters: if you checked score >= 75 first, a score of 95 would print "Passed" and never reach "Excellent".'),
        ],
      },
      {
        heading: 'switch',
        blocks: [
          p('A switch compares one value against fixed cases. It is cleaner than a long else-if chain when you test the same variable for equality.'),
          code('java', `
int day = 3;
switch (day) {
    case 1:  System.out.println("Monday");    break;
    case 2:  System.out.println("Tuesday");   break;
    case 3:  System.out.println("Wednesday"); break;
    default: System.out.println("Other day");
}
`),
          tip('Without break, execution "falls through" into the next case. Forgetting it is a classic bug.'),
        ],
      },
    ],
    mistakes: [
      'Writing = (assignment) instead of == (comparison) inside a condition.',
      'Putting the widest condition first in an else-if chain, so later branches never run.',
      'Forgetting break in a switch case.',
      'Writing 0 < x < 10 like in math; in Java it must be x > 0 && x < 10.',
    ],
    check: {
      question: 'x = 12. Which line prints?  if (x > 5) A; else if (x > 10) B; else C;',
      answer: 'A. Both x > 5 and x > 10 are true, but only the first true branch runs.',
    },
    furtherReading: [
      { title: 'Decision making in Java (if, else, switch)', url: 'https://www.geeksforgeeks.org/java/decision-making-javaif-else-switch-break-continue-jump/' },
    ],
  },

  'p-loops': {
    intro:
      'A loop repeats a block of code while a condition stays true. To get a loop right, check three things: where it starts, when it stops, and how it moves toward stopping.',
    sections: [
      {
        heading: 'The for loop',
        blocks: [
          p('Use for when you know how many times to repeat. It packs the start, the condition and the update into one line.'),
          code('java', `
// start; condition; update
for (int i = 1; i <= 5; i++) {
    System.out.print(i + " ");   // 1 2 3 4 5
}
`),
          tip('Count the passes: the loop runs once for every value of i that makes the condition true. i = 1 to 5 with <= is 5 passes; with < it would be 4.'),
        ],
      },
      {
        heading: 'The while and do-while loops',
        blocks: [
          p('A while loop checks its condition before every pass, so it can run zero times. A do-while loop checks after the pass, so it always runs at least once.'),
          code('java', `
int n = 10;
while (n > 0) {          // checked first
    System.out.print(n + " ");
    n -= 3;              // 10 7 4 1
}

int tries = 0;
do {
    tries++;             // runs once even if the condition is false
} while (tries < 0);
`),
        ],
      },
      {
        heading: 'break and continue',
        blocks: [
          code('java', `
for (int i = 1; i <= 10; i++) {
    if (i % 2 == 0) continue; // skip even numbers
    if (i > 7) break;         // stop the loop completely
    System.out.print(i + " "); // 1 3 5 7
}
`),
        ],
      },
      {
        heading: 'Tracing a loop by hand',
        blocks: [
          p('When a loop confuses you, write a table with one row per pass and one column per variable. This is the fastest way to find off-by-one errors.'),
          code('java', `
int sum = 0;
for (int i = 1; i <= 4; i++) {
    sum += i;
}
// pass | i | sum
//  1   | 1 | 1
//  2   | 2 | 3
//  3   | 3 | 6
//  4   | 4 | 10   → loop ends when i becomes 5
`),
        ],
      },
    ],
    mistakes: [
      'Off-by-one: using < when you meant <= (or the reverse).',
      'Forgetting the update in a while loop, so it never stops (infinite loop).',
      'Putting a semicolon right after for (...); which makes the body an empty statement.',
      'Changing the loop variable inside the body as well as in the update.',
    ],
    check: {
      question: 'How many times does this run?  for (int i = 0; i < 10; i += 3)',
      answer: '4 times: i = 0, 3, 6, 9. When i becomes 12 the condition is false.',
    },
    furtherReading: [{ title: 'Loops in Java', url: 'https://www.geeksforgeeks.org/java/loops-in-java/' }],
  },

  'p-arrays': {
    intro:
      'An array stores many values of the same type under one name. Each value (element) has an index, and indices start at 0, so an array of length n has indices 0 to n − 1.',
    sections: [
      {
        heading: 'Creating an array',
        blocks: [
          code('java', `
int[] scores = new int[5];           // 5 elements, all start at 0
int[] primes = {2, 3, 5, 7, 11};     // created with values
String[] names = {"Ana", "Ben", "Cris"};

System.out.println(primes.length);   // 5 (a property, no parentheses)
`),
          tip('The length of an array is fixed when it is created. To store a changing number of items, use an ArrayList.'),
        ],
      },
      {
        heading: 'Accessing elements',
        blocks: [
          code('java', `
int first = primes[0];                   // 2
int last  = primes[primes.length - 1];   // 11
primes[1] = 13;                          // replace 3 with 13
`),
          p('Reading or writing an index outside 0 … length − 1 throws ArrayIndexOutOfBoundsException. It never creates a new element.'),
        ],
      },
      {
        heading: 'Traversing an array',
        blocks: [
          p('To visit every element, loop over the indices with i < length (not <=), or use the enhanced for loop when you only need the values.'),
          code('java', `
int total = 0;
for (int i = 0; i < scores.length; i++) {
    total += scores[i];
}

for (String n : names) {      // enhanced for: no index needed
    System.out.println(n);
}
`),
        ],
      },
      {
        heading: 'Example: finding the largest value',
        blocks: [
          code('java', `
int[] a = {4, 9, 2, 7};
int max = a[0];                // start with the first element
for (int i = 1; i < a.length; i++) {
    if (a[i] > max) max = a[i];
}
System.out.println(max);       // 9
`),
          tip('Start max at a[0], not at 0. If every value were negative, starting at 0 would give the wrong answer.'),
        ],
      },
    ],
    mistakes: [
      'Using a[a.length] for the last element; it is a[a.length - 1].',
      'Writing i <= a.length in the loop condition, which goes one past the end.',
      'Writing a.length() with parentheses; for arrays it is a property.',
      'Starting a maximum at 0 instead of the first element.',
    ],
    check: {
      question: 'int[] a = {3, 8, 1}; What is a[a.length - 2]?',
      answer: '8. a.length is 3, so a[1], the second element.',
    },
    furtherReading: [{ title: 'Arrays in Java', url: 'https://www.geeksforgeeks.org/java/arrays-in-java/' }],
  },

  /* ======================== CSIT221 · Data Structures and Algorithms ======================== */

  'd-bigo': {
    intro:
      'Big-O notation describes how the running time (or memory) of an algorithm grows as the input size n grows. It ignores the speed of the computer and focuses on the shape of the growth.',
    sections: [
      {
        heading: 'How to find the Big-O of code',
        blocks: [
          list(
            'Count how many times the innermost statement runs, as a formula in n.',
            'Keep only the fastest-growing term: n² + 3n + 5 becomes n².',
            'Drop constant factors: 4n becomes n.',
          ),
          code('java', `
// O(n): one pass over n items
for (int i = 0; i < n; i++) sum += a[i];

// O(n²): a loop inside a loop, both over n
for (int i = 0; i < n; i++)
    for (int j = 0; j < n; j++)
        count++;

// O(log n): the work is halved every step
for (int i = n; i > 1; i /= 2) steps++;
`),
        ],
      },
      {
        heading: 'Common growth rates',
        blocks: [
          table(
            ['Big-O', 'Name', 'Example'],
            ['O(1)', 'Constant', 'Reading a[i], push/pop on a stack'],
            ['O(log n)', 'Logarithmic', 'Binary search'],
            ['O(n)', 'Linear', 'Linear search, summing an array'],
            ['O(n log n)', 'Linearithmic', 'Merge sort'],
            ['O(n²)', 'Quadratic', 'Bubble sort, nested loops'],
            ['O(2ⁿ)', 'Exponential', 'Naive recursive Fibonacci'],
          ),
          tip('For n = 1,000,000: O(log n) is about 20 steps, O(n) is a million, and O(n²) is a trillion. That gap is why choosing the right algorithm matters more than a faster computer.'),
        ],
      },
      {
        heading: 'Best, average and worst case',
        blocks: [
          p('The same algorithm can take different time on different inputs. Linear search finds the target on the first try in the best case (O(1)) but checks every element in the worst case (O(n)). When people say "the Big-O" without saying which case, they usually mean the worst case.'),
        ],
      },
      {
        heading: 'Sequential vs nested code',
        blocks: [
          p('Two loops one after the other add: O(n) + O(n) = O(n). A loop inside another multiplies: O(n) × O(n) = O(n²).'),
          code('java', `
for (int i = 0; i < n; i++) a();   // O(n)
for (int j = 0; j < n; j++) b();   // + O(n)  → total O(n)

for (int i = 0; i < n; i++)
    for (int j = 0; j < 10; j++)   // inner loop is constant (10)
        c();                       // → O(10n) = O(n)
`),
        ],
      },
    ],
    mistakes: [
      'Calling any nested loop O(n²): if the inner loop runs a constant number of times, it is O(n).',
      'Adding when you should multiply (nested) or multiplying when you should add (sequential).',
      'Keeping constants: O(2n) is just O(n).',
      'Assuming "halving each step" loops are O(n); they are O(log n).',
    ],
    check: {
      question: 'What is the Big-O of:  for (i = 0; i < n; i++) for (j = i; j < n; j++) x++;',
      answer: 'O(n²). The inner loop runs n + (n−1) + … + 1 = n(n+1)/2 times; drop the constant ½ and smaller terms.',
    },
    furtherReading: [{ title: 'Analysis of algorithms: Big-O analysis', url: 'https://www.geeksforgeeks.org/dsa/analysis-algorithms-big-o-analysis/' }],
  },

  'd-stack': {
    intro:
      'Stacks and queues are collections that control the order in which items come out. A stack is Last In, First Out (LIFO); a queue is First In, First Out (FIFO).',
    sections: [
      {
        heading: 'Stack (LIFO)',
        blocks: [
          p('Think of a pile of plates: you add to the top and take from the top. The last item pushed is the first one popped.'),
          table(
            ['Operation', 'What it does', 'Time'],
            ['push(x)', 'Add x on top', 'O(1)'],
            ['pop()', 'Remove and return the top', 'O(1)'],
            ['peek()', 'Look at the top without removing', 'O(1)'],
            ['isEmpty()', 'Check if there is nothing left', 'O(1)'],
          ),
          code('java', `
Deque<Integer> stack = new ArrayDeque<>();
stack.push(1);
stack.push(2);
stack.push(3);
System.out.println(stack.pop());  // 3  (last in, first out)
System.out.println(stack.peek()); // 2
`),
          tip('Stacks power undo/redo, the browser Back button, checking balanced brackets, and the call stack that runs your methods.'),
        ],
      },
      {
        heading: 'Queue (FIFO)',
        blocks: [
          p('Think of a line at the cashier: people join at the rear and are served from the front. The first item enqueued is the first one dequeued.'),
          table(
            ['Operation', 'What it does', 'Time'],
            ['enqueue(x) / offer', 'Add x at the rear', 'O(1)'],
            ['dequeue() / poll', 'Remove and return the front', 'O(1)'],
            ['peek()', 'Look at the front', 'O(1)'],
          ),
          code('java', `
Queue<String> queue = new ArrayDeque<>();
queue.offer("Ana");
queue.offer("Ben");
queue.offer("Cris");
System.out.println(queue.poll()); // Ana  (first in, first out)
System.out.println(queue.peek()); // Ben
`),
          tip('Queues fit printer jobs, CPU scheduling, and breadth-first search (BFS).'),
        ],
      },
      {
        heading: 'Tracing practice',
        blocks: [
          code('text', `
Stack:  push A, push B, pop, push C, pop, pop
        [A] → [A,B] → [A] (B out) → [A,C] → [A] (C out) → [] (A out)
        Output order: B, C, A

Queue:  enqueue A, enqueue B, dequeue, enqueue C, dequeue, dequeue
        Output order: A, B, C
`),
        ],
      },
    ],
    mistakes: [
      'Mixing up the ends: a stack removes from the same end it adds to; a queue removes from the opposite end.',
      'Popping from an empty stack (check isEmpty first).',
      'Using a stack where order of arrival matters (that needs a queue).',
    ],
    check: {
      question: 'Push 1, 2, 3 onto a stack, then pop twice. What is on top now?',
      answer: '1. The pops remove 3, then 2.',
    },
    furtherReading: [
      { title: 'Stack data structure', url: 'https://www.geeksforgeeks.org/dsa/stack-data-structure/' },
      { title: 'Queue data structure', url: 'https://www.geeksforgeeks.org/dsa/queue-data-structure/' },
    ],
  },

  'd-list': {
    intro:
      'A singly linked list is a chain of nodes. Each node holds a value and a reference (next) to the following node. The list is reached through head, and the last node points to null.',
    sections: [
      {
        heading: 'The node',
        blocks: [
          code('java', `
class Node {
    int data;
    Node next;
    Node(int data) { this.data = data; }
}

// head → [10] → [20] → [30] → null
Node head = new Node(10);
head.next = new Node(20);
head.next.next = new Node(30);
`),
        ],
      },
      {
        heading: 'Traversal',
        blocks: [
          p('Start at head and follow next until you reach null. Never move head itself, or you lose the start of the list; use a separate pointer.'),
          code('java', `
Node cur = head;
while (cur != null) {
    System.out.print(cur.data + " ");  // 10 20 30
    cur = cur.next;
}
`),
        ],
      },
      {
        heading: 'Inserting and deleting',
        blocks: [
          p('Insertion and deletion only change references; no elements are shifted. The order of the two steps matters when inserting.'),
          code('java', `
// Insert at the front: O(1)
Node n = new Node(5);
n.next = head;   // 1. point the new node at the old head
head = n;        // 2. move head

// Insert after node prev: O(1) once you have prev
Node m = new Node(15);
m.next = prev.next;  // 1. new node points to prev's old next
prev.next = m;       // 2. prev points to the new node

// Delete the node after prev
prev.next = prev.next.next;
`),
          tip('Swap those two steps when inserting after prev and you lose the rest of the list: prev.next would already point to m.'),
        ],
      },
      {
        heading: 'Linked list vs array',
        blocks: [
          table(
            ['Operation', 'Array', 'Linked list'],
            ['Access the k-th element', 'O(1)', 'O(k): walk k steps'],
            ['Insert/delete at the front', 'O(n): shift everything', 'O(1)'],
            ['Insert/delete in the middle', 'O(n)', 'O(1) once you have the node'],
            ['Size', 'Fixed at creation', 'Grows as needed'],
          ),
        ],
      },
    ],
    mistakes: [
      'Moving head during traversal and losing the list.',
      'Inserting in the wrong order: setting prev.next before saving the old next.',
      'Not checking for null before reading cur.next.',
      'Assuming you can jump to the k-th node in O(1) like an array.',
    ],
    check: {
      question: 'head → 4 → 7 → 9 → null. After  head = head.next;  what does the list print?',
      answer: '7 9. The first node is skipped, which is how you delete the head.',
    },
    furtherReading: [{ title: 'Linked list data structure', url: 'https://www.geeksforgeeks.org/dsa/linked-list-data-structure/' }],
  },

  'd-bst': {
    intro:
      'A binary search tree (BST) is a binary tree with an ordering rule: for every node, all values in its left subtree are smaller and all values in its right subtree are larger. That rule lets you discard half of the tree at each step when searching.',
    sections: [
      {
        heading: 'Searching',
        blocks: [
          p('Start at the root. If the target is smaller, go left; if larger, go right; stop when you find it or reach null.'),
          code('java', `
boolean contains(Node node, int key) {
    if (node == null) return false;
    if (key == node.data) return true;
    return key < node.data
        ? contains(node.left, key)
        : contains(node.right, key);
}
`),
        ],
      },
      {
        heading: 'Inserting',
        blocks: [
          p('Search for the value; the empty spot where the search ends is where the new node goes. Insert 50, 30, 70, 20, 40 in that order and you get:'),
          code('text', `
        50
       /  \\
     30    70
    /  \\
  20    40
`),
          code('java', `
Node insert(Node node, int key) {
    if (node == null) return new Node(key);
    if (key < node.data) node.left = insert(node.left, key);
    else if (key > node.data) node.right = insert(node.right, key);
    return node;
}
`),
        ],
      },
      {
        heading: 'Traversals',
        blocks: [
          table(
            ['Traversal', 'Order', 'Result for the tree above'],
            ['In-order', 'left, node, right', '20 30 40 50 70 (sorted!)'],
            ['Pre-order', 'node, left, right', '50 30 20 40 70'],
            ['Post-order', 'left, right, node', '20 40 30 70 50'],
          ),
          tip('An in-order traversal of a BST always gives the values in sorted order. It is a quick way to check that a tree really is a BST.'),
        ],
      },
      {
        heading: 'Performance',
        blocks: [
          p('In a balanced BST, search, insert and delete take O(log n), because each step halves what is left. If you insert values that are already sorted (10, 20, 30, 40…), every node goes to the right and the tree becomes a chain, so operations become O(n). Self-balancing trees such as AVL and red-black trees prevent this.'),
        ],
      },
    ],
    mistakes: [
      'Checking only a node and its direct children: the rule applies to whole subtrees.',
      'Mixing up pre-, in- and post-order.',
      'Assuming a BST is always O(log n); sorted input makes it O(n).',
    ],
    check: {
      question: 'Insert 8, 3, 10, 1, 6 into an empty BST. What is the in-order traversal?',
      answer: '1 3 6 8 10. In-order traversal of a BST is always sorted.',
    },
    furtherReading: [{ title: 'Binary search tree', url: 'https://www.geeksforgeeks.org/dsa/binary-search-tree-data-structure/' }],
  },

  /* ======================== CSIT226 · Information Management 1 ======================== */

  'i-keys': {
    intro:
      'In the relational model, data is stored in tables (relations). Each row (tuple) is one record and each column (attribute) is one property. Keys are the columns that identify rows and link tables together.',
    sections: [
      {
        heading: 'Types of keys',
        blocks: [
          table(
            ['Key', 'Meaning'],
            ['Super key', 'Any set of columns that uniquely identifies a row (may include extra columns).'],
            ['Candidate key', 'A minimal super key: remove any column and it stops being unique.'],
            ['Primary key', 'The candidate key chosen to identify rows. Unique and never NULL.'],
            ['Alternate key', 'A candidate key that was not chosen as the primary key.'],
            ['Foreign key', 'A column that refers to the primary key of another table.'],
            ['Composite key', 'A key made of two or more columns together.'],
          ),
        ],
      },
      {
        heading: 'Primary and foreign keys in SQL',
        blocks: [
          code('sql', `
CREATE TABLE students (
    student_id  VARCHAR(10) PRIMARY KEY,
    full_name   VARCHAR(80) NOT NULL,
    email       VARCHAR(80) UNIQUE        -- an alternate key
);

CREATE TABLE enrollments (
    student_id  VARCHAR(10),
    course_code VARCHAR(10),
    PRIMARY KEY (student_id, course_code), -- composite key
    FOREIGN KEY (student_id) REFERENCES students(student_id)
);
`),
          p('The foreign key enforces referential integrity: you cannot enroll a student_id that does not exist in students.'),
        ],
      },
      {
        heading: 'Choosing a good primary key',
        blocks: [
          list(
            'It must be unique for every row, now and in the future.',
            'It must never be NULL.',
            'It should not change: a student ID is better than a name or a phone number.',
            'Keep it short; it is copied into every table that refers to it.',
          ),
          tip('If no natural column is reliable, add a surrogate key: an auto-generated number such as id INT AUTO_INCREMENT.'),
        ],
      },
    ],
    mistakes: [
      'Using a column that can repeat (like full_name) as the primary key.',
      'Thinking a foreign key must be unique; many orders can refer to the same customer.',
      'Allowing NULL in a primary key column.',
    ],
    check: {
      question: 'In enrollments(student_id, course_code), one student takes many courses. Why is student_id alone not a good primary key?',
      answer: 'It repeats for every course the student takes. Use the composite key (student_id, course_code).',
    },
    furtherReading: [
      { title: 'Types of keys in the relational model', url: 'https://www.geeksforgeeks.org/dbms/types-of-keys-in-relational-model-candidate-super-primary-alternate-and-foreign/' },
    ],
  },

  'i-select': {
    intro:
      'SELECT is the SQL statement for reading data. You say which columns you want, from which table, which rows to keep and how to sort them. The database figures out how to get them.',
    sections: [
      {
        heading: 'Basic structure',
        blocks: [
          code('sql', `
SELECT full_name, year_level      -- columns to show
FROM students                     -- table to read
WHERE year_level = 2              -- keep only matching rows
ORDER BY full_name ASC;           -- sort the result
`),
          p('SELECT * returns every column. It is handy for exploring, but name the columns in real queries so the result does not change when the table does.'),
        ],
      },
      {
        heading: 'Filtering with WHERE',
        blocks: [
          table(
            ['Condition', 'Example'],
            ['Comparison', "WHERE gwa <= 1.75"],
            ['AND / OR / NOT', "WHERE year_level = 2 AND program = 'BSIT'"],
            ['BETWEEN', 'WHERE units BETWEEN 2 AND 3'],
            ['IN', "WHERE program IN ('BSIT', 'BSCS')"],
            ['LIKE pattern', "WHERE full_name LIKE 'Jo%'  (starts with Jo)"],
            ['NULL check', 'WHERE email IS NULL'],
          ),
          tip("In LIKE, % matches any number of characters and _ matches exactly one. 'J_n' matches Jan and Jon, not John."),
        ],
      },
      {
        heading: 'Counting and grouping',
        blocks: [
          code('sql', `
SELECT COUNT(*) FROM students;                -- how many rows

SELECT program, COUNT(*) AS total
FROM students
GROUP BY program                              -- one row per program
HAVING COUNT(*) > 10                          -- filter the groups
ORDER BY total DESC;                          -- biggest first
`),
          p('WHERE filters rows before grouping; HAVING filters groups after. Other aggregates are SUM, AVG, MIN and MAX.'),
        ],
      },
      {
        heading: 'The order SQL runs it',
        blocks: [
          p('You write SELECT first, but the database evaluates the clauses in this order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY. That is why you cannot use a column alias from SELECT inside WHERE.'),
        ],
      },
    ],
    mistakes: [
      "Writing = NULL instead of IS NULL; NULL is never equal to anything.",
      'Using WHERE to filter an aggregate; use HAVING for COUNT(*) > 10.',
      'Forgetting quotes around text values: WHERE program = BSIT fails.',
      'Expecting a particular order without ORDER BY.',
    ],
    check: {
      question: 'Write a query that lists the names of 3rd-year students whose name starts with "M", sorted A to Z.',
      answer: "SELECT full_name FROM students WHERE year_level = 3 AND full_name LIKE 'M%' ORDER BY full_name;",
    },
    furtherReading: [{ title: 'SQL SELECT query', url: 'https://www.geeksforgeeks.org/sql/sql-select-query/' }],
  },

  'i-joins': {
    intro:
      'A join combines rows from two tables into one result, usually by matching a foreign key in one table to the primary key it refers to. The type of join decides what happens to rows that have no match.',
    sections: [
      {
        heading: 'Example tables',
        blocks: [
          code('text', `
students                      courses
student_id | name | course_id    course_id | title
-----------+------+----------    ----------+-------------------
S1         | Ana  | C1           C1        | Programming
S2         | Ben  | C2           C2        | Data Structures
S3         | Cris | NULL         C3        | Databases
`),
        ],
      },
      {
        heading: 'INNER JOIN',
        blocks: [
          p('Keeps only rows that have a match in both tables.'),
          code('sql', `
SELECT s.name, c.title
FROM students s
INNER JOIN courses c ON s.course_id = c.course_id;
-- Ana  | Programming
-- Ben  | Data Structures      (Cris and Databases have no match)
`),
        ],
      },
      {
        heading: 'LEFT JOIN',
        blocks: [
          p('Keeps every row of the left table. Where the right table has no match, its columns are NULL.'),
          code('sql', `
SELECT s.name, c.title
FROM students s
LEFT JOIN courses c ON s.course_id = c.course_id;
-- Ana  | Programming
-- Ben  | Data Structures
-- Cris | NULL
`),
          tip('LEFT JOIN … WHERE c.course_id IS NULL finds rows with no match, for example students not enrolled in any course.'),
        ],
      },
      {
        heading: 'RIGHT and FULL JOIN',
        blocks: [
          table(
            ['Join', 'Keeps'],
            ['INNER', 'Only matching rows'],
            ['LEFT', 'All rows of the left table + matches'],
            ['RIGHT', 'All rows of the right table + matches'],
            ['FULL OUTER', 'All rows of both tables (MySQL has no FULL JOIN; combine LEFT and RIGHT with UNION)'],
          ),
        ],
      },
    ],
    mistakes: [
      'Forgetting the ON condition, which pairs every row with every row (a cross join).',
      'Using INNER JOIN when you need to keep rows without a match (use LEFT JOIN).',
      'Ambiguous column names: write s.course_id, not just course_id, when both tables have it.',
    ],
    check: {
      question: 'Using the tables above, how many rows does a LEFT JOIN from courses to students return?',
      answer: '3: Programming–Ana, Data Structures–Ben, and Databases with NULL (no student).',
    },
    furtherReading: [{ title: 'SQL joins (inner, left, right, full)', url: 'https://www.geeksforgeeks.org/sql/sql-join-set-1-inner-left-right-and-full-joins/' }],
  },

  'i-norm': {
    intro:
      'Normalization is the process of organizing tables so each fact is stored in exactly one place. It removes redundancy and prevents update, insert and delete anomalies.',
    sections: [
      {
        heading: 'Why it matters: anomalies',
        blocks: [
          code('text', `
enrollments (not normalized)
student_id | student_name | course_code | course_title
-----------+--------------+-------------+-----------------
S1         | Ana          | CSIT121     | Fundamentals of Programming
S1         | Ana          | CSIT226     | Information Management 1
S2         | Ben          | CSIT121     | Fundamentals of Programming
`),
          list(
            'Update anomaly: renaming CSIT121 means changing many rows; miss one and the data disagrees.',
            'Insert anomaly: you cannot add a new course until a student enrolls in it.',
            'Delete anomaly: if Ben drops his only course, you lose that Ben exists.',
          ),
        ],
      },
      {
        heading: 'First Normal Form (1NF)',
        blocks: [
          p('Every column holds one atomic value, and there are no repeating groups. A column like courses = "CSIT121, CSIT226" breaks 1NF; give each course its own row.'),
        ],
      },
      {
        heading: 'Second Normal Form (2NF)',
        blocks: [
          p('The table is in 1NF and no non-key column depends on only part of a composite key. In the table above the key is (student_id, course_code), but student_name depends only on student_id and course_title only on course_code. Split them out:'),
          code('text', `
students(student_id, student_name)
courses(course_code, course_title)
enrollments(student_id, course_code)
`),
        ],
      },
      {
        heading: 'Third Normal Form (3NF)',
        blocks: [
          p('The table is in 2NF and no non-key column depends on another non-key column (no transitive dependency). In students(student_id, program_code, program_name), program_name depends on program_code, not on the student. Move it to programs(program_code, program_name).'),
          tip('A handy summary: every non-key column must depend on the key, the whole key, and nothing but the key.'),
        ],
      },
    ],
    mistakes: [
      'Storing several values in one column (breaks 1NF).',
      'Forgetting partial dependencies when the key has more than one column (2NF).',
      'Keeping a lookup value like a program name next to its code in every student row (3NF).',
    ],
    check: {
      question: 'orders(order_id, customer_id, customer_city). Which normal form does this break, and how do you fix it?',
      answer: '3NF: customer_city depends on customer_id, not on order_id. Move it to customers(customer_id, customer_city).',
    },
    furtherReading: [{ title: 'Introduction to database normalization', url: 'https://www.geeksforgeeks.org/dbms/introduction-of-database-normalization/' }],
  },
};

/**
 * GeeksforGeeks articles for the topics that have no notes yet (the math refreshers). Topics with
 * notes use their notes' furtherReading. Found December 2026.
 */
const GFG_ARTICLES = {
  linear: [{ title: 'Linear Equations in One Variable', url: 'https://www.geeksforgeeks.org/maths/linear-equations-in-one-variable/' }],
  factoring: [{ title: 'Factoring Polynomials', url: 'https://www.geeksforgeeks.org/maths/factoring-polynomials/' }],
  quadratic: [{ title: 'Quadratic Equations', url: 'https://www.geeksforgeeks.org/maths/quadratic-equations/' }],
  roots: [
    { title: 'Nature of Roots of Quadratic Equations', url: 'https://www.geeksforgeeks.org/maths/nature-of-roots/' },
    { title: 'Discriminant Formula in Quadratic Equations', url: 'https://www.geeksforgeeks.org/maths/discriminant-formula-in-quadratic-equations/' },
  ],
  exponents: [
    { title: 'Laws of Exponents', url: 'https://www.geeksforgeeks.org/maths/laws-of-exponents/' },
    { title: 'Negative Exponents', url: 'https://www.geeksforgeeks.org/maths/negative-exponents/' },
  ],
  radicals: [
    { title: 'Simplifying Radical Expressions', url: 'https://www.geeksforgeeks.org/maths/radical-equations/' },
    { title: 'Adding and Subtracting Radicals', url: 'https://www.geeksforgeeks.org/maths/adding-subtracting-radicals/' },
  ],
};

/** The GeeksforGeeks articles a topic's study guide is built from: [{ title, url }]. */
export const gfgArticlesFor = (topicId) => NOTES[topicId]?.furtherReading ?? GFG_ARTICLES[topicId] ?? [];

export const notesFor = (topicId) => NOTES[topicId] ?? null;
export const hasNotes = (topicId) => Boolean(NOTES[topicId]);

/** The anchor id of a note section heading. */
export const noteSlug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** One block of a note as plain text (for the AI's sources). */
function blockText(b) {
  switch (b.type) {
    case 'code':
      return `\`\`\`${b.lang}\n${b.text}\n\`\`\``;
    case 'list':
      return b.items.map((i) => `- ${i}`).join('\n');
    case 'table':
      return [b.head, ...b.rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
    case 'tip':
      return `Tip: ${b.text}`;
    default:
      return b.text ?? '';
  }
}

/**
 * The sources a study guide is built from: the topic's notes as plain text, titled after the
 * GeeksforGeeks article they follow. Empty when the topic has no notes.
 */
export function noteSources(topicId, topicName) {
  const note = NOTES[topicId];
  if (!note) return [];
  const article = note.furtherReading?.map((r) => r.title).join('; ');
  const text = [
    note.intro,
    ...note.sections.map((s) => `## ${s.heading}\n${s.blocks.map(blockText).join('\n\n')}`),
    `## Common mistakes\n${note.mistakes.map((m) => `- ${m}`).join('\n')}`,
  ].join('\n\n');
  return [{ title: `${topicName} notes${article ? ` (GeeksforGeeks: ${article})` : ''}`, text }];
}
