// A form is a reproducible set of numbers, not a stored answer. Keep IDs and option order stable.
export interface Problem {
  prompt: string
  equation?: string
  bars?: number[]
  slices?: number
  options: string[] // the correct entry is 0; the session stores its display permutation
  hint: string
  solution: string
  trap?: string // specific feedback for the first distractor
}
function skill(title: string, lesson: string, make: (form: number) => Problem, target = 72) {
  return { title, lesson, make, target }
}
function numeric(
  prompt: string,
  key: number,
  wrong: number[],
  hint: string,
  solution: string,
  extra: Partial<Pick<Problem, 'trap' | 'equation' | 'bars' | 'slices'>> = {},
): Problem {
  const choices = new Set([key, ...wrong])
  for (let i = 1; choices.size < 5; i++) choices.add(key + i)
  return { prompt, options: [...choices].slice(0, 5).map(String), hint, solution, ...extra }
}
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a
}
function ratio(a: number, b: number) {
  const d = gcd(a, b)
  return a / d + '/' + b / d
}
const swaps = (n: number, a: string, b: string) => (n % 2 ? b : a)

export const bank = {
  border: skill(
    'A border on every side',
    'Sketch the outer rectangle. Each dimension grows by two border widths. Multiply the new dimensions for total area.',
    (n) => {
      const a = 5 + (n % 9),
        b = a + 3,
        w = 1 + (n % 4)
      return numeric(
        `A ${a} by ${b} cm ${swaps(n, 'print', 'tile')} has a ${w} cm border on every side. What is the total area, including the border, in cm²?`,
        (a + 2 * w) * (b + 2 * w),
        [a * b, (a + w) * (b + w), a * b + 4 * w, 2 * (a + b + 4 * w)],
        'Add the border at both ends of each side.',
        `${a + 2 * w} × ${b + 2 * w} = ${(a + 2 * w) * (b + 2 * w)} cm².`,
      )
    },
  ),
  estimate: skill(
    'Estimate a product',
    'Round to nearby friendly numbers. Use the size of the answers to decide how precise you need to be.',
    (n) => {
      const a = 30 + 10 * (n % 13),
        b = 3 + (n % 7),
        p = a * b
      return numeric(
        `Which is closest to ${(a - 0.2).toFixed(1)} × ${(b + 0.01).toFixed(2)}?`,
        p,
        [p * 10, p / 10, p * 2, p / 2],
        `Round to ${a} and ${b}.`,
        `${a} × ${b} = ${p}. The other choices differ by at least a factor of two.`,
      )
    },
    15,
  ),
  linear: skill(
    'Solve, then answer',
    'Underline the expression being requested. Solve for the unknown first, then substitute it into that expression.',
    (n) => {
      const x = 3 + (n % 17),
        k = 2 + (n % 6),
        a = x + 7
      return numeric(
        `If ${a} − x = 7, what is ${k}x?`,
        k * x,
        [x, a, 7 * k, k * (a + 7)],
        'Is the question asking for x alone?',
        `x = ${a} − 7 = ${x}. Multiply by ${k} to get ${k * x}.`,
      )
    },
  ),
  factors: skill(
    'Common factors',
    'Find the largest integer dividing both numbers. A shared factor must divide the difference too.',
    (n) => {
      const a = 3 + (n % 19)
      return numeric(
        `What is the greatest common factor of ${3 * a} and ${4 * a}?`,
        a,
        [1, 2 * a, 3 * a, 12 * a],
        'Subtract the smaller number from the larger.',
        `Both are divisible by ${a}. Their difference is ${a}, so no larger number can divide both.`,
      )
    },
  ),
  rate: skill(
    'Unit rates',
    'Write the units beside each number. To find the number of groups, divide the total by the amount per group.',
    (n) => {
      const a = 4 + (n % 12),
        b = 7 + (n % 11)
      return numeric(
        `A machine makes ${a} ${swaps(n, 'bolts', 'pins')} per minute. How many minutes does it take to make ${a * b}?`,
        b,
        [a, a * b, b + 1, b - 1],
        'How many groups of one minute fit?',
        `${a * b} ÷ ${a} = ${b} minutes.`,
      )
    },
    20,
  ),
  distribute: skill(
    'Distribute a monomial',
    'Multiply every term inside the parentheses. When multiplying powers of x, add their exponents.',
    (n) => {
      const a = 2 + (n % 8),
        b = 3 + (n % 7),
        c = b + 2
      return {
        prompt: `Expand ${a}x(${b}x + ${c}).`,
        options: [
          `${a * b}x² + ${a * c}x`,
          `${a * b}x² + ${c}`,
          `${a * b}x + ${a * c}`,
          `${a * b}x² + ${a * c}`,
          `${a * (b + c)}x²`,
        ],
        hint: 'Draw an arrow from the outside factor to each term.',
        solution: `The first product is ${a * b}x². The second is ${a * c}x. Keep both terms.`,
      }
    },
  ),
  base: skill(
    'Triangle area in reverse',
    'A triangle is half a rectangle: A = bh/2. Double its area, then divide by the known perpendicular length.',
    (n) => {
      const b = 6 + 2 * (n % 10),
        h = 5 + 2 * (n % 6),
        a = (b * h) / 2
      return numeric(
        `A triangular ${swaps(n, 'sail', 'banner')} has area ${a} m² and ${swaps(n, 'height', 'base')} ${h} m. Find its ${swaps(n, 'base', 'height')} in meters.`,
        b,
        [b / 2, h, 2 * b, a],
        'What is the area of the matching rectangle?',
        `Twice the area is ${2 * a}. The missing length is ${2 * a} ÷ ${h} = ${b} m.`,
        { trap: 'Dividing area by the given length leaves out the factor of two.' },
      )
    },
  ),
  expand: skill(
    'Multiply two binomials',
    'Multiply each term in the first pair by both terms in the second. Collect the two middle terms.',
    (n) => {
      const a = 2 + (n % 10),
        b = a + 3
      return numeric(
        `What is the coefficient of x in (x − ${a})(x − ${b})?`,
        -a - b,
        [a + b, a * b, -a * b, b - a],
        'Which products contain exactly one x?',
        `The middle terms are −${a}x and −${b}x. Their sum is −${a + b}x.`,
      )
    },
  ),
  mean: skill(
    'Mean and total',
    'Mean = total ÷ count, so the required total is mean × count. Subtract what you already know.',
    (n) => {
      const a = 11 + (n % 18)
      return numeric(
        `Three scores average ${a}. Two are ${a - 5} and ${a + 2}. What is the third?`,
        a + 3,
        [a, 3 * a, a - 3, 2 * a - 3],
        'Find the total for three scores first.',
        `${3 * a} − ${a - 5} − ${a + 2} = ${a + 3}.`,
      )
    },
  ),
  interval: skill(
    'Open and closed endpoints',
    'Strict inequalities exclude an endpoint; ≤ and ≥ include it. List the first and last possible integers.',
    (n) => {
      const a = 2 + (n % 13),
        w = 4 + (n % 8)
      return numeric(
        `How many integers satisfy ${a} < x < ${a + w}?`,
        w - 1,
        [w, w + 1, w - 2, w + 2],
        'Exclude both endpoints.',
        `Count from ${a + 1} through ${a + w - 1}, inclusive: ${w - 1} integers.`,
      )
    },
  ),
  notation: skill(
    'Unfamiliar symbols',
    'A new symbol is just a recipe. Replace each occurrence of the input letter with the specified number.',
    (n) => {
      const a = 3 + (n % 11),
        b = 4 + (n % 7)
      return numeric(
        `If ${swaps(n, '★', '◆')}(p) means ${b}p − 3, what is ${swaps(n, '★', '◆')}(${a})?`,
        a * b - 3,
        [a * b, a * b + 3, a + b - 3, b * (a - 3)],
        'Substitute the input for p only.',
        `${b} × ${a} − 3 = ${a * b - 3}.`,
      )
    },
  ),
  remainder: skill(
    'Fractions of the whole',
    'Check what each fraction refers to. If both use the original whole, subtract both from 1. Check that your answer is smaller than what remained after the first step.',
    (n) => {
      const a = 3 + (n % 19),
        b = n % 2 ? 4 : 3,
        total = 2 * b * a,
        left = (b - 2) * a
      return numeric(
        `Of ${total} ${swaps(n, 'tickets', 'seats')}, half go to students and 1/${b} of the original total go to teachers. How many remain?`,
        left,
        [total / 2, total - left, 2 * a, total / 2 + 1],
        'How many go to each group separately?',
        `Take both amounts from the original total: ${total} − ${total / 2} − ${2 * a} = ${left}.`,
        { trap: 'Half is left before accounting for the teachers.' },
      )
    },
  ),
  distance: skill(
    'Coordinate distance',
    'Use horizontal and vertical changes as the legs of a right triangle. Square, add and take a square root.',
    (n) => {
      const a = 1 + (n % 9),
        x = n % 6
      return numeric(
        `How far apart are (${x}, −2) and (${x + 3 * a}, ${4 * a - 2})?`,
        5 * a,
        [3 * a, 4 * a, 7 * a, 25 * a * a],
        'Look for a scaled 3–4–5 triangle.',
        `The legs are ${3 * a} and ${4 * a}. The hypotenuse is ${5 * a}.`,
      )
    },
  ),
  fractionEquation: skill(
    'Undo a fractional equation',
    'Undo operations from the outside in. Substitute your answer back into the original equation to check it.',
    (n) => {
      const a = 2 + (n % 5),
        b = 4 + (n % 6),
        c = 4 + (n % 12),
        d = a * (c + 2)
      return numeric(
        `Solve ${a}(x/${b}) + ${2 * a} = ${d} for x.`,
        b * c,
        [b * (c + 2), c, b * (c + 4), a * c],
        'Subtract the constant first.',
        `Subtract ${2 * a}, then divide by ${a}: x/${b} = ${c}. Multiply by ${b}: x = ${b * c}.`,
        { equation: `${a}\\left(\\frac{x}{${b}}\\right)+${2 * a}=${d}` },
      )
    },
  ),
  radius: skill(
    'Circle area',
    'A = πr². Divide by π, then take the positive square root because a length cannot be negative.',
    (n) => {
      const r = 3 + (n % 12)
      return numeric(
        `A circular ${swaps(n, 'pond', 'rug')} has area ${r * r}π square feet. What is its radius in feet?`,
        r,
        [r * r, 2 * r, (r * r) / 2, 4 * r],
        'What is r²?',
        `r² = ${r * r}, so the radius is ${r} feet.`,
      )
    },
  ),
  inequality: skill(
    'Inequality direction',
    'Isolate the variable. Reverse the sign only when multiplying or dividing both sides by a negative.',
    (n) => {
      const a = 2 + (n % 6),
        b = 3 + (n % 11)
      return {
        prompt: `Solve −${a}x > ${a * b}.`,
        options: [`x < −${b}`, `x > −${b}`, `x < ${b}`, `x > ${b}`, `x = −${b}`],
        hint: 'What happens to the sign when you divide by a negative?',
        solution: `Divide by −${a} and reverse > to <: x < −${b}.`,
      }
    },
  ),
  overlap: skill(
    'Two overlapping groups',
    'Draw two circles. Add the two group sizes, subtract the overlap counted twice, then subtract this union from the total to find neither.',
    (n) => {
      const a = 20 + (n % 15),
        b = 17 + (n % 9),
        both = 4 + (n % 7),
        total = a + b + 8
      return numeric(
        `Of ${total} students, ${a} play tennis and ${b} swim. If ${both} do both, how many do neither?`,
        8 + both,
        [8, a + b - both, both, total - both],
        'Find how many do at least one sport.',
        `${a} + ${b} − ${both} = ${a + b - both} play at least one. Subtract from ${total} to get ${8 + both}.`,
      )
    },
  ),
  median: skill(
    'Median',
    'Sort before finding the middle. For an even count, average the middle two numbers.',
    (n) => {
      const a = 5 + (n % 17)
      return numeric(
        `Find the median: ${[a + 7, a - 4, a + 10, a, a - 1].join(', ')}.`,
        a,
        [a + 7, a + 10, a - 1, a - 4],
        'Put all five values in order.',
        `The sorted list is ${[a - 4, a - 1, a, a + 7, a + 10].join(', ')}. The third value is ${a}.`,
      )
    },
  ),
  function: skill(
    'Function values',
    'Replace every x with the input. Evaluate the parentheses and powers before multiplying or subtracting.',
    (n) => {
      const a = 4 + (n % 13),
        b = a + 3
      return numeric(
        `If f(x) = x² − 2(${b} − x), find f(${a}).`,
        a * a - 6,
        [a * a + 6, a * a, a * a - 3, a * a - 2 * b],
        'Replace x in both places.',
        `${a}² − 2(${b} − ${a}) = ${a * a} − 6 = ${a * a - 6}.`,
      )
    },
  ),
  angle: skill(
    'Triangle angles',
    'The three interior angles add to 180°. Translate the relationship into a second angle before subtracting both known angles.',
    (n) => {
      const a = 17 + (n % 15),
        k = 2 + (n % 2),
        b = a * k,
        c = 180 - a - b
      return numeric(
        `One angle of a triangular ${swaps(n, 'window', 'sign')} is ${a}°. A second angle is ${k} times as large. How many degrees are in the third angle?`,
        c,
        [a + b, 180 - b, b, 180 - a],
        `First multiply ${a} by ${k}.`,
        `The second angle is ${b}°. The third is 180° − ${a}° − ${b}° = ${c}°.`,
      )
    },
  ),
  discount: skill(
    'Sale price',
    'A discount removes a part of the original price. Multiply by the fraction you still pay, not the fraction you save.',
    (n) => {
      const p = [25, 20, 10, 40][n % 4],
        cost = 40 + 20 * (n % 13),
        saved = (p * cost) / 100
      return numeric(
        `A ${swaps(n, 'helmet', 'backpack')} costs $${cost} before a ${p}% discount. How many dollars do you pay before tax?`,
        cost - saved,
        [saved, cost + saved, cost - p, cost],
        'What percent is left after the discount?',
        `Pay ${100 - p}% of $${cost}. That is $${cost} − $${saved} = $${cost - saved}.`,
        { trap: 'That is the amount saved, not the final price.' },
      )
    },
  ),
  arrange: skill(
    'Arrangements',
    'Order matters and items are not reused. Draw one slot per item. Three different books give 3 choices, then 2, then 1: 3 × 2 × 1 = 6 orders.',
    (n) => {
      // Avoid the two paper answers. Sometimes the first position is already taken.
      const a = [4, 5, 8][n % 3],
        slots = Array.from({ length: a }, (_, i) => a - i),
        total = slots.reduce((x, y) => x * y)
      return numeric(
        n % 2
          ? `A captain must lead the parade. How many ways can ${a} other players line up behind the captain?`
          : `How many ways can ${a} different posters be hung side by side?`,
        total,
        [total / a, a * a, total * (a + 1), a * (a - 1)],
        n % 2
          ? 'The captain’s place is fixed. Count only the places behind the captain.'
          : 'After choosing the first poster, how many choices remain?',
        `${slots.join(' × ')} = ${total}. This product is called ${a} factorial.`,
      )
    },
  ),
  units: skill(
    'Chain units',
    'Write one conversion per step. Units in the middle must cancel. Check that you have the requested units at the end.',
    (n) => {
      const a = 3 + (n % 6),
        b = 6 + (n % 9),
        c = 9 + (n % 11)
      return numeric(
        `A carton holds ${a} packs of ${b} ${swaps(n, 'markers', 'erasers')} each. Each item weighs ${c} grams. How many grams do the items weigh together?`,
        a * b * c,
        [a * b, b * c, a * c, a + b + c],
        'First count all the items.',
        `${a} × ${b} = ${a * b} items. Multiply by ${c} g to get ${a * b * c} g.`,
      )
    },
  ),
  probability: skill(
    'Probability of either color',
    'Count equally likely outcomes. For two different colors, add both favorable counts and divide by the total, then simplify.',
    (n) => {
      const a = 3 + (n % 7),
        b = a + 1,
        c = a + 3,
        t = a + b + c
      return {
        prompt: `A bag contains ${a} blue, ${b} red and ${c} white ${swaps(n, 'tiles', 'beads')}. What is the probability that one random pick is blue or red?`,
        options: [a + b, a, b, c, t - 1].map((x) => ratio(x, t)),
        hint: 'Which colors count toward the numerator?',
        solution: `${a + b} of the ${t} items are blue or red. The probability is ${ratio(a + b, t)}.`,
      }
    },
  ),
  chart: skill(
    'Read a data table',
    'Check the labels. The mode is the value that appears most often, not the largest number. Range is largest minus smallest.',
    (n) => {
      const a = 4 + (n % 17),
        d = 3 + (n % 6),
        bars = [a, a - 2, a + 1, a + d, a, a - 1, a + d - 1]
      return numeric(
        `The table shows daily ${swaps(n, 'bike rentals', 'visitors')} for one week. How much larger is the ${swaps(n, 'Thursday', 'Sunday')} count than the mode?`,
        n % 2 ? d - 1 : d,
        [d + 2, a + d, a, 1],
        'Find the repeated count before subtracting.',
        `The mode is ${a}. Subtract it from ${n % 2 ? a + d - 1 : a + d} to get ${n % 2 ? d - 1 : d}.`,
        { bars },
      )
    },
  ),
  percentChange: skill(
    'Percent change',
    'Divide the change by the starting amount, not the new amount. Multiply that fraction by 100.',
    (n) => {
      const a = 60 + 20 * (n % 11),
        p = [15, 25, 30, 35][n % 4],
        b = (a * p) / 100
      return numeric(
        `A price drops from $${a} to $${a - b}. By what percent did it fall?`,
        p,
        [100 - p, b, a - b, 100 + p],
        'How many dollars were saved?',
        `The change is $${b}. Divide by $${a} and multiply by 100: ${p}%.`,
      )
    },
  ),
  roots: skill(
    'Both square roots',
    'If x² is a positive number, x has two possible values. The distance between −a and a on a number line is 2a.',
    (n) => {
      const a = 4 + (n % 13),
        b = 2 + (n % 4)
      return numeric(
        `What is the positive difference between the solutions of ${b}x² − ${b * a * a} = 0?`,
        2 * a,
        [a, 0, -a, a * a],
        'List both values of x.',
        `x² = ${a * a}. The roots are ${a} and −${a}. Their difference is ${a} − (−${a}) = ${2 * a}.`,
        { trap: 'That is just the positive root. The question asks for a distance.' },
      )
    },
  ),
  cylinder: skill(
    'Cylinder volume',
    'Think of a stack of circles. Multiply the area of the circular base by the height: V = πr²h.',
    (n) => {
      const r = 2 + (n % 8),
        h = 5 + (n % 12)
      return numeric(
        `A cylinder has radius ${r} cm and volume ${r * r * h}π cm³. Find its height in cm.`,
        h,
        [r * h, r * r, h * 2, r * r * h],
        'Divide the volume by the base area.',
        `The base area is ${r * r}π. Divide ${r * r * h}π by ${r * r}π to get ${h} cm.`,
      )
    },
  ),
  identity: skill(
    'The squared sum',
    'Write (x + y)² as two identical factors. The two cross products give 2xy, so x² + y² = (x + y)² − 2xy.',
    (n) => {
      const a = 3 + (n % 10),
        b = a + 2,
        sum = (a + b) ** 2,
        p = a * b
      return numeric(
        `If (x + y)² = ${sum} and xy = ${p}, find x² + y².`,
        sum - 2 * p,
        [sum - p, sum, sum + 2 * p, 2 * p],
        'Remove both cross products.',
        `${sum} − 2 × ${p} = ${sum - 2 * p}.`,
        { trap: 'There are two copies of xy in the expansion.' },
      )
    },
  ),
  sequence: skill(
    'Repeating cycles',
    'Divide the position by the cycle length. The remainder is the position inside the cycle; zero means the last item.',
    (n) => {
      const a = 2 + (n % 9),
        i = 21 + (n % 22),
        list = [a, a + 2, a + 5, a + 6, a + 9]
      return numeric(
        `The cycle ${list.join(', ')} repeats. What number is at position ${i}, counting from 1?`,
        list[(i - 1) % 5],
        list,
        'Remove complete groups of five.',
        `${i} has remainder ${i % 5} when divided by 5. Take position ${i % 5 || 5} in the cycle.`,
      )
    },
  ),
  perimeter: skill(
    'Parallelogram perimeter',
    'Trace the outside edge only. Opposite sides match, so two adjacent side lengths give P = 2(a + b).',
    (n) => {
      const a = 5 + (n % 13),
        b = a + 4
      return numeric(
        `A parallelogram has adjacent sides ${a} and ${b} cm. Find its perimeter in cm.`,
        2 * (a + b),
        [a + b, a * b, 2 * a, 2 * b],
        'Each given length occurs twice.',
        `Add the four sides: ${a} + ${b} + ${a} + ${b} = ${2 * (a + b)} cm.`,
      )
    },
  ),
  mode: skill(
    'Mean, median or mode?',
    'Mean shares the total equally. Median is the middle after sorting. Mode is most frequent.',
    (n) => {
      const a = 4 + (n % 17)
      return numeric(
        `Find the mode of ${[a - 2, a, a + 6, a + 1, a].join(', ')}.`,
        a,
        [a + 1, a - 2, a + 6, 8],
        'Which value occurs more than once?',
        `${a} occurs twice. All other values occur once.`,
        { trap: 'That is the mean. Mode asks for the most frequent value.' },
      )
    },
    15,
  ),
  algebraArea: skill(
    'Translate a triangle',
    'Translate “k less than twice h” as 2h − k. Substitute both expressions into A = bh/2.',
    (n) => {
      const a = 3 + (n % 13)
      return {
        prompt: `A triangle has height 2x. Its base is ${a} less than twice the height. Which expression gives its area?`,
        options: [`x(4x − ${a})`, `2x(4x − ${a})`, `x(2x − ${a})`, `x(4x + ${a})`, `x(x − ${a})`],
        hint: 'Find the base using twice 2x.',
        solution: `The base is 4x − ${a}. Half the height is x. Multiply to get x(4x − ${a}).`,
      }
    },
  ),
  multiple: skill(
    'Recognize a common factor',
    'A multiple of k stays a multiple after multiplication by an integer. Factor first, or try a pair that satisfies the condition.',
    (n) => {
      const a = 5 + (n % 12)
      return {
        prompt: `If r − s is a multiple of ${a}, which expression must also be a multiple of ${a} for all integers r and s?`,
        options: ['3r − 3s', 'r + s', 'rs + 1', 'r − s + 1', '2r − s'],
        hint: 'Can you factor out r − s?',
        solution: `3r − 3s = 3(r − s), three times a multiple of ${a}.`,
      }
    },
  ),
  slope: skill(
    'Parallel slopes',
    'Slope is rise divided by run. Parallel nonvertical lines have the same slope.',
    (n) => {
      const a = 2 + (n % 11),
        b = a + 1
      return {
        prompt: `Find the slope of a line parallel to the line through (1, 2) and (${1 + b}, ${2 + a}).`,
        options: [ratio(a, b), ratio(b, a), '-' + ratio(a, b), String(a), String(b)],
        hint: 'Subtract y-values and then x-values in the same order.',
        solution: `Rise = ${a}, run = ${b}. The slope is ${ratio(a, b)}.`,
      }
    },
  ),
  triangles: skill(
    'Count composite triangles',
    'Count by size. In a fan of three slices, there are three singles, two adjacent pairs and one whole triangle.',
    (n) => {
      const k = 3 + (n % 6),
        total = (k * (k + 1)) / 2
      return numeric(
        `How many triangles of all sizes are in this ${k}-slice figure?`,
        total,
        [k, total - 1, k + 1, total + 1],
        'Try joining two adjacent slices, then three.',
        `Each triangle uses consecutive slices. ${Array.from({ length: k }, (_, i) => k - i).join(' + ')} = ${total}.`,
        { slices: k, trap: 'Those are the single slices. Count the larger triangles too.' },
      )
    },
  ),
  intersection: skill(
    'Intersection of lines',
    'At an intersection the two y-values agree. Equate the expressions, find x and check both lines.',
    (n) => {
      const a = 3 + (n % 18)
      return numeric(
        `What is the x-coordinate where y = 2x + 1 and y = ${3 * a + 1} − x meet?`,
        a,
        [2 * a + 1, 3 * a, 3 * a + 1, a + 1],
        'Set the two expressions for y equal.',
        `2x + 1 = ${3 * a + 1} − x, so 3x = ${3 * a} and x = ${a}.`,
      )
    },
  ),
  operations: skill(
    'Order of operations',
    'Work from the innermost parentheses out. Evaluate powers before products and sums.',
    (n) => {
      const a = 3 + (n % 9),
        b = (a + 1) ** 2 + 3 + (n % 7)
      return numeric(
        `Evaluate ${b} − ((${a} + 1)² − 2).`,
        b - (a + 1) ** 2 + 2,
        [b - (a + 1) ** 2 - 2, b - a * a + 1, b - 2 * a, (a + 1) ** 2],
        'Evaluate the square before subtracting 2.',
        `The inner square is ${(a + 1) ** 2}. Subtract ${(a + 1) ** 2 - 2} from ${b} to get ${b - (a + 1) ** 2 + 2}.`,
      )
    },
  ),
  logic: skill(
    'Find a counterexample',
    'To disprove “all A are B”, find one A that is not B. An unrelated object proves nothing.',
    (n) => {
      const obj = swaps(n, 'star', 'square'),
        color = ['red', 'blue', 'gold', 'purple', 'green'][n % 5]
      return {
        prompt: `A claim says every ${obj} is ${color}. Which item disproves it?`,
        options: [
          `A black ${obj}`,
          `A ${color} ${obj}`,
          `A ${color} circle`,
          'A black circle',
          'A white triangle',
        ],
        hint: `Look at the ${obj}s only.`,
        solution: `The black ${obj} is a ${obj}, but it is not ${color}. One exception is enough.`,
      }
    },
  ),
  powers: skill(
    'Divide like powers',
    'With the same nonzero base, subtract the denominator’s exponent from the numerator’s exponent.',
    (n) => {
      const a = 2 + (n % 8),
        b = 3 + (n % 7)
      return numeric(
        `For nonzero x, find k if x to the power ${a + b} divided by x to the power ${b} equals x to the power k.`,
        a,
        [a + 2 * b, b, -a, a + b],
        'Cancel matching factors.',
        `Subtract the exponents: ${a + b} − ${b} = ${a}.`,
        { equation: `\\frac{x^{${a + b}}}{x^{${b}}}=x^k` },
      )
    },
    12,
  ),
  equivalent: skill(
    'Equivalent percentages',
    'Percent means per hundred. Reduce the fraction or substitute 100 to test an expression.',
    (n) => {
      const k = [4, 5, 10, 20, 2][n % 5],
        p = 100 / k
      return {
        prompt: `Which expression is ${p}% of m for every positive m?`,
        options: [`m ÷ ${k}`, `m × ${p}`, `m ÷ ${p + 1}`, `m − ${p}`, `m + ${k}`],
        hint: 'Try m = 100.',
        solution: `${p}/100 = 1/${k}, so divide m by ${k}.`,
      }
    },
    15,
  ),
  circumference: skill(
    'Circle perimeter',
    'A complete trip around a circle covers π diameters. Use the diameter, not the radius, in C = πd.',
    (n) => {
      const d = 6 + 2 * (n % 15)
      return {
        prompt: `A circular track has diameter ${d} meters. What is its circumference in meters?`,
        options: [`${d}π`, `${d / 2}π`, `${(d * d) / 4}π`, `${d}`, `${d / 2}`],
        hint: 'How many radii make a diameter?',
        solution: `Multiply the diameter by π: C = ${d}π meters.`,
      }
    },
  ),
  whole: skill(
    'Find the original whole',
    'Add the known fractions. The leftover amount represents the rest of the whole. Divide that amount by its fraction.',
    (n) => {
      const a = 2 + (n % 13)
      return numeric(
        `In a box, 1/3 of the cards are green and 1/4 are yellow. The other ${5 * a} are red. How many cards are there?`,
        12 * a,
        [5 * a, 7 * a, 4 * a, 3 * a],
        'What fraction of the cards are red?',
        `Green and yellow account for 7/12. Each twelfth is ${5 * a} ÷ 5 = ${a} cards, so there are ${12 * a} in all.`,
      )
    },
  ),
  strategy: skill(
    'Choose the method',
    'Before calculating, identify the requested quantity and units. Match each word to an operation.',
    (n) => {
      const a = 3 + (n % 13),
        b = a + 4,
        c = 2 + (n % 5)
      return {
        prompt: `A shop packs ${a} boxes of ${b} pens, then gives away ${c} pens. Which setup finds the number left?`,
        options: [
          `${a} × ${b} − ${c}`,
          `${a} × (${b} − ${c})`,
          `${a} + ${b} − ${c}`,
          `${a} × ${b} + ${c}`,
          `(${a} + ${c}) × ${b}`,
        ],
        hint: 'Were pens taken from every box or from the total?',
        solution: `Multiply to count all pens. Subtract ${c} only once.`,
      }
    },
    20,
  ),
}
export type Skill = keyof typeof bank
export function question(row: { skill: Skill; form: number }) {
  return bank[row.skill].make(row.form)
}
// Paper positions only; no learner answers or scans ship in the app.
export const paperSkills: Skill[] = [
  'border',
  'estimate',
  'linear',
  'factors',
  'rate',
  'distribute',
  'base',
  'expand',
  'mean',
  'interval',
  'notation',
  'remainder',
  'distance',
  'fractionEquation',
  'radius',
  'inequality',
  'overlap',
  'median',
  'function',
  'angle',
  'discount',
  'arrange',
  'units',
  'probability',
  'chart',
  'inequality',
  'percentChange',
  'roots',
  'cylinder',
  'identity',
  'sequence',
  'perimeter',
  'mode',
  'algebraArea',
  'factors',
  'inequality',
  'circumference',
  'multiple',
  'slope',
  'probability',
  'arrange',
  'rate',
  'triangles',
  'intersection',
  'whole',
  'operations',
  'logic',
  'powers',
  'estimate',
  'equivalent',
]
