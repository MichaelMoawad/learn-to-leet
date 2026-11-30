// Practice problem. The statement and examples are in our own words with our own example values:
// never paste LeetCode's text or its example inputs. Mode: codec (decode(encode(value)) round trip).
import type { PracticeProblem } from '../schema';

const problem: PracticeProblem = {
  slug: 'encode-and-decode-strings',
  source: { leetcode: 271, title: 'Encode and Decode Strings' },
  title: 'Encode and Decode Strings',
  difficulty: 'medium',
  category: 'String',
  pattern: 'Length prefix',
  problem: {
    statement: [
      'You need to send a list of strings down a wire that only carries one string at a time.',
      'Write a `Codec` class with `encode(strs)`, which packs the list into a single string, and `decode(s)`, which unpacks that string back into the exact original list. The strings may contain any character, including whatever separator you might pick.',
      'Each test encodes `strs`, decodes the result and expects `strs` back.',
    ],
    examples: [
      { input: 'strs = ["sun", "rise"]', output: '["sun", "rise"]' },
      { input: 'strs = ["a,b", "", "#"]', output: '["a,b", "", "#"]', note: 'Empty strings and separator characters must survive the trip.' },
    ],
    constraints: ['0 <= strs.length <= 200', '0 <= strs[i].length <= 200', 'Strings may hold any printable ASCII character'],
  },
  challenge: {
    entry: { python: 'Codec', typescript: 'Codec' },
    params: [{ name: 'strs', type: 'json' }],
    returns: 'json',
    codec: { className: 'Codec', encode: 'encode', decode: 'decode', valueType: 'json' },
    starter: {
      python: `class Codec:
    def encode(self, strs: list[str]) -> str:
        # Pack the list into one string.
        return ""

    def decode(self, s: str) -> list[str]:
        # Unpack the string into the original list.
        return []
`,
      typescript: `class Codec {
  encode(strs: string[]): string {
    // Pack the list into one string.
    return '';
  }

  decode(s: string): string[] {
    // Unpack the string into the original list.
    return [];
  }
}
`,
    },
    solution: {
      python: `class Codec:
    def encode(self, strs: list[str]) -> str:
        # Each string becomes "<length>#<string>", so no character needs escaping.
        return "".join(f"{len(s)}#{s}" for s in strs)

    def decode(self, s: str) -> list[str]:
        out = []
        i = 0
        while i < len(s):
            j = s.index("#", i)
            n = int(s[i:j])
            out.append(s[j + 1 : j + 1 + n])
            i = j + 1 + n
        return out
`,
      typescript: `class Codec {
  encode(strs: string[]): string {
    // Each string becomes "<length>#<string>", so no character needs escaping.
    return strs.map((s) => s.length + '#' + s).join('');
  }

  decode(s: string): string[] {
    const out: string[] = [];
    let i = 0;
    while (i < s.length) {
      const j = s.indexOf('#', i);
      const n = Number(s.slice(i, j));
      out.push(s.slice(j + 1, j + 1 + n));
      i = j + 1 + n;
    }
    return out;
  }
}
`,
    },
    tests: [
      { name: 'worked example', args: [['sun', 'rise']], expected: ['sun', 'rise'] },
      { name: 'separators and an empty string', args: [['a,b', '', '#']], expected: ['a,b', '', '#'] },
      { name: 'no strings at all', args: [[]], expected: [] },
      { name: 'one empty string', args: [['']], expected: [''] },
      { name: 'two empty strings', args: [['', '']], expected: ['', ''] },
      { name: 'looks like a length prefix', args: [['3#ab', '12#', '#4']], expected: ['3#ab', '12#', '#4'] },
      { name: 'spaces, quotes and slashes', args: [['say "hi"', ' ', 'a\\b/c']], expected: ['say "hi"', ' ', 'a\\b/c'] },
    ],
    hints: [
      'Joining with a separator breaks as soon as a string contains that separator. What else could mark where each string ends?',
      'Write each string\'s length first, then a marker such as `#`, then the string. When decoding, read the number, skip the marker and take exactly that many characters.',
    ],
  },
};

export default problem;
