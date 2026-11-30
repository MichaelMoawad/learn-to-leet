// The Blind 75 in practice order (generated from the phase 6 manifest). Light metadata only, so the
// home page can count progress without loading any problem. `lesson` names the lesson that already
// teaches the problem: those have no practice file, the practice page builds them from the lesson.
// `py` and `ts` are the entry names check-content enforces (the class name for design and codec problems).
import type { Difficulty, PracticeCategory } from '../schema';

export interface PracticeEntry {
  lc: number;
  title: string;
  slug: string;
  difficulty: Difficulty;
  category: PracticeCategory;
  lesson?: string;
  py: string;
  ts: string;
}

export const manifest: PracticeEntry[] = [
  { lc: 1, title: 'Two Sum', slug: 'two-sum', difficulty: 'easy', category: 'Array', lesson: 'two-sum', py: 'two_sum', ts: 'twoSum' },
  { lc: 121, title: 'Best Time to Buy and Sell Stock', slug: 'best-time-to-buy-and-sell-stock', difficulty: 'easy', category: 'Array', py: 'max_profit', ts: 'maxProfit' },
  { lc: 217, title: 'Contains Duplicate', slug: 'contains-duplicate', difficulty: 'easy', category: 'Array', py: 'contains_duplicate', ts: 'containsDuplicate' },
  { lc: 238, title: 'Product of Array Except Self', slug: 'product-of-array-except-self', difficulty: 'medium', category: 'Array', py: 'product_except_self', ts: 'productExceptSelf' },
  { lc: 53, title: 'Maximum Subarray', slug: 'maximum-subarray', difficulty: 'medium', category: 'Array', py: 'max_sub_array', ts: 'maxSubArray' },
  { lc: 152, title: 'Maximum Product Subarray', slug: 'maximum-product-subarray', difficulty: 'medium', category: 'Array', py: 'max_product', ts: 'maxProduct' },
  { lc: 153, title: 'Find Minimum in Rotated Sorted Array', slug: 'find-minimum-in-rotated-sorted-array', difficulty: 'medium', category: 'Array', py: 'find_min', ts: 'findMin' },
  { lc: 33, title: 'Search in Rotated Sorted Array', slug: 'search-in-rotated-sorted-array', difficulty: 'medium', category: 'Array', py: 'search', ts: 'search' },
  { lc: 15, title: '3Sum', slug: '3sum', difficulty: 'medium', category: 'Array', py: 'three_sum', ts: 'threeSum' },
  { lc: 11, title: 'Container With Most Water', slug: 'container-with-most-water', difficulty: 'medium', category: 'Array', lesson: 'container-with-most-water', py: 'max_area', ts: 'maxArea' },
  { lc: 371, title: 'Sum of Two Integers', slug: 'sum-of-two-integers', difficulty: 'medium', category: 'Binary', py: 'get_sum', ts: 'getSum' },
  { lc: 191, title: 'Number of 1 Bits', slug: 'number-of-1-bits', difficulty: 'easy', category: 'Binary', py: 'hamming_weight', ts: 'hammingWeight' },
  { lc: 338, title: 'Counting Bits', slug: 'counting-bits', difficulty: 'easy', category: 'Binary', py: 'count_bits', ts: 'countBits' },
  { lc: 268, title: 'Missing Number', slug: 'missing-number', difficulty: 'easy', category: 'Binary', py: 'missing_number', ts: 'missingNumber' },
  { lc: 190, title: 'Reverse Bits', slug: 'reverse-bits', difficulty: 'easy', category: 'Binary', py: 'reverse_bits', ts: 'reverseBits' },
  { lc: 70, title: 'Climbing Stairs', slug: 'climbing-stairs', difficulty: 'easy', category: 'Dynamic Programming', lesson: 'climbing-stairs', py: 'climb_stairs', ts: 'climbStairs' },
  { lc: 322, title: 'Coin Change', slug: 'coin-change', difficulty: 'medium', category: 'Dynamic Programming', py: 'coin_change', ts: 'coinChange' },
  { lc: 300, title: 'Longest Increasing Subsequence', slug: 'longest-increasing-subsequence', difficulty: 'medium', category: 'Dynamic Programming', py: 'length_of_lis', ts: 'lengthOfLis' },
  { lc: 1143, title: 'Longest Common Subsequence', slug: 'longest-common-subsequence', difficulty: 'medium', category: 'Dynamic Programming', py: 'longest_common_subsequence', ts: 'longestCommonSubsequence' },
  { lc: 139, title: 'Word Break', slug: 'word-break', difficulty: 'medium', category: 'Dynamic Programming', py: 'word_break', ts: 'wordBreak' },
  { lc: 377, title: 'Combination Sum IV', slug: 'combination-sum-iv', difficulty: 'medium', category: 'Dynamic Programming', py: 'combination_sum4', ts: 'combinationSum4' },
  { lc: 198, title: 'House Robber', slug: 'house-robber', difficulty: 'medium', category: 'Dynamic Programming', py: 'rob', ts: 'rob' },
  { lc: 213, title: 'House Robber II', slug: 'house-robber-ii', difficulty: 'medium', category: 'Dynamic Programming', py: 'rob', ts: 'rob' },
  { lc: 91, title: 'Decode Ways', slug: 'decode-ways', difficulty: 'medium', category: 'Dynamic Programming', py: 'num_decodings', ts: 'numDecodings' },
  { lc: 62, title: 'Unique Paths', slug: 'unique-paths', difficulty: 'medium', category: 'Dynamic Programming', py: 'unique_paths', ts: 'uniquePaths' },
  { lc: 55, title: 'Jump Game', slug: 'jump-game', difficulty: 'medium', category: 'Dynamic Programming', py: 'can_jump', ts: 'canJump' },
  { lc: 133, title: 'Clone Graph', slug: 'clone-graph', difficulty: 'medium', category: 'Graph', py: 'clone_graph', ts: 'cloneGraph' },
  { lc: 207, title: 'Course Schedule', slug: 'course-schedule', difficulty: 'medium', category: 'Graph', lesson: 'course-schedule', py: 'can_finish', ts: 'canFinish' },
  { lc: 417, title: 'Pacific Atlantic Water Flow', slug: 'pacific-atlantic-water-flow', difficulty: 'medium', category: 'Graph', py: 'pacific_atlantic', ts: 'pacificAtlantic' },
  { lc: 200, title: 'Number of Islands', slug: 'number-of-islands', difficulty: 'medium', category: 'Graph', lesson: 'number-of-islands', py: 'num_islands', ts: 'numIslands' },
  { lc: 128, title: 'Longest Consecutive Sequence', slug: 'longest-consecutive-sequence', difficulty: 'medium', category: 'Graph', py: 'longest_consecutive', ts: 'longestConsecutive' },
  { lc: 269, title: 'Alien Dictionary', slug: 'alien-dictionary', difficulty: 'hard', category: 'Graph', py: 'alien_order', ts: 'alienOrder' },
  { lc: 261, title: 'Graph Valid Tree', slug: 'graph-valid-tree', difficulty: 'medium', category: 'Graph', py: 'valid_tree', ts: 'validTree' },
  { lc: 323, title: 'Number of Connected Components in an Undirected Graph', slug: 'number-of-connected-components-in-an-undirected-graph', difficulty: 'medium', category: 'Graph', py: 'count_components', ts: 'countComponents' },
  { lc: 57, title: 'Insert Interval', slug: 'insert-interval', difficulty: 'medium', category: 'Interval', py: 'insert', ts: 'insert' },
  { lc: 56, title: 'Merge Intervals', slug: 'merge-intervals', difficulty: 'medium', category: 'Interval', py: 'merge', ts: 'merge' },
  { lc: 435, title: 'Non-overlapping Intervals', slug: 'nonoverlapping-intervals', difficulty: 'medium', category: 'Interval', py: 'erase_overlap_intervals', ts: 'eraseOverlapIntervals' },
  { lc: 252, title: 'Meeting Rooms', slug: 'meeting-rooms', difficulty: 'easy', category: 'Interval', py: 'can_attend_meetings', ts: 'canAttendMeetings' },
  { lc: 253, title: 'Meeting Rooms II', slug: 'meeting-rooms-ii', difficulty: 'medium', category: 'Interval', py: 'min_meeting_rooms', ts: 'minMeetingRooms' },
  { lc: 206, title: 'Reverse Linked List', slug: 'reverse-linked-list', difficulty: 'easy', category: 'Linked List', lesson: 'reverse-linked-list', py: 'reverse_list', ts: 'reverseList' },
  { lc: 141, title: 'Linked List Cycle', slug: 'linked-list-cycle', difficulty: 'easy', category: 'Linked List', py: 'has_cycle', ts: 'hasCycle' },
  { lc: 21, title: 'Merge Two Sorted Lists', slug: 'merge-two-sorted-lists', difficulty: 'easy', category: 'Linked List', py: 'merge_two_lists', ts: 'mergeTwoLists' },
  { lc: 23, title: 'Merge k Sorted Lists', slug: 'merge-k-sorted-lists', difficulty: 'hard', category: 'Linked List', py: 'merge_k_lists', ts: 'mergeKLists' },
  { lc: 19, title: 'Remove Nth Node From End of List', slug: 'remove-nth-node-from-end-of-list', difficulty: 'medium', category: 'Linked List', py: 'remove_nth_from_end', ts: 'removeNthFromEnd' },
  { lc: 143, title: 'Reorder List', slug: 'reorder-list', difficulty: 'medium', category: 'Linked List', py: 'reorder_list', ts: 'reorderList' },
  { lc: 73, title: 'Set Matrix Zeroes', slug: 'set-matrix-zeroes', difficulty: 'medium', category: 'Matrix', py: 'set_zeroes', ts: 'setZeroes' },
  { lc: 54, title: 'Spiral Matrix', slug: 'spiral-matrix', difficulty: 'medium', category: 'Matrix', py: 'spiral_order', ts: 'spiralOrder' },
  { lc: 48, title: 'Rotate Image', slug: 'rotate-image', difficulty: 'medium', category: 'Matrix', py: 'rotate', ts: 'rotate' },
  { lc: 79, title: 'Word Search', slug: 'word-search', difficulty: 'medium', category: 'Matrix', py: 'exist', ts: 'exist' },
  { lc: 3, title: 'Longest Substring Without Repeating Characters', slug: 'longest-substring-without-repeating-characters', difficulty: 'medium', category: 'String', lesson: 'longest-substring-without-repeating-characters', py: 'length_of_longest_substring', ts: 'lengthOfLongestSubstring' },
  { lc: 424, title: 'Longest Repeating Character Replacement', slug: 'longest-repeating-character-replacement', difficulty: 'medium', category: 'String', py: 'character_replacement', ts: 'characterReplacement' },
  { lc: 76, title: 'Minimum Window Substring', slug: 'minimum-window-substring', difficulty: 'hard', category: 'String', py: 'min_window', ts: 'minWindow' },
  { lc: 242, title: 'Valid Anagram', slug: 'valid-anagram', difficulty: 'easy', category: 'String', py: 'is_anagram', ts: 'isAnagram' },
  { lc: 49, title: 'Group Anagrams', slug: 'group-anagrams', difficulty: 'medium', category: 'String', lesson: 'group-anagrams', py: 'group_anagrams', ts: 'groupAnagrams' },
  { lc: 20, title: 'Valid Parentheses', slug: 'valid-parentheses', difficulty: 'easy', category: 'String', lesson: 'valid-parentheses', py: 'is_valid', ts: 'isValid' },
  { lc: 125, title: 'Valid Palindrome', slug: 'valid-palindrome', difficulty: 'easy', category: 'String', lesson: 'valid-palindrome', py: 'is_palindrome', ts: 'isPalindrome' },
  { lc: 5, title: 'Longest Palindromic Substring', slug: 'longest-palindromic-substring', difficulty: 'medium', category: 'String', py: 'longest_palindrome', ts: 'longestPalindrome' },
  { lc: 647, title: 'Palindromic Substrings', slug: 'palindromic-substrings', difficulty: 'medium', category: 'String', py: 'count_substrings', ts: 'countSubstrings' },
  { lc: 271, title: 'Encode and Decode Strings', slug: 'encode-and-decode-strings', difficulty: 'medium', category: 'String', py: 'Codec', ts: 'Codec' },
  { lc: 104, title: 'Maximum Depth of Binary Tree', slug: 'maximum-depth-of-binary-tree', difficulty: 'easy', category: 'Tree', lesson: 'maximum-depth-of-binary-tree', py: 'max_depth', ts: 'maxDepth' },
  { lc: 100, title: 'Same Tree', slug: 'same-tree', difficulty: 'easy', category: 'Tree', py: 'is_same_tree', ts: 'isSameTree' },
  { lc: 226, title: 'Invert Binary Tree', slug: 'invert-binary-tree', difficulty: 'easy', category: 'Tree', py: 'invert_tree', ts: 'invertTree' },
  { lc: 124, title: 'Binary Tree Maximum Path Sum', slug: 'binary-tree-maximum-path-sum', difficulty: 'hard', category: 'Tree', py: 'max_path_sum', ts: 'maxPathSum' },
  { lc: 102, title: 'Binary Tree Level Order Traversal', slug: 'binary-tree-level-order-traversal', difficulty: 'medium', category: 'Tree', lesson: 'binary-tree-level-order-traversal', py: 'level_order', ts: 'levelOrder' },
  { lc: 297, title: 'Serialize and Deserialize Binary Tree', slug: 'serialize-and-deserialize-binary-tree', difficulty: 'hard', category: 'Tree', py: 'Codec', ts: 'Codec' },
  { lc: 572, title: 'Subtree of Another Tree', slug: 'subtree-of-another-tree', difficulty: 'easy', category: 'Tree', py: 'is_subtree', ts: 'isSubtree' },
  { lc: 105, title: 'Construct Binary Tree from Preorder and Inorder Traversal', slug: 'construct-binary-tree-from-preorder-and-inorder-traversal', difficulty: 'medium', category: 'Tree', py: 'build_tree', ts: 'buildTree' },
  { lc: 98, title: 'Validate Binary Search Tree', slug: 'validate-binary-search-tree', difficulty: 'medium', category: 'Tree', py: 'is_valid_bst', ts: 'isValidBst' },
  { lc: 230, title: 'Kth Smallest Element in a BST', slug: 'kth-smallest-element-in-a-bst', difficulty: 'medium', category: 'Tree', py: 'kth_smallest', ts: 'kthSmallest' },
  { lc: 235, title: 'Lowest Common Ancestor of a Binary Search Tree', slug: 'lowest-common-ancestor-of-a-binary-search-tree', difficulty: 'medium', category: 'Tree', py: 'lowest_common_ancestor', ts: 'lowestCommonAncestor' },
  { lc: 208, title: 'Implement Trie (Prefix Tree)', slug: 'implement-trie-prefix-tree', difficulty: 'medium', category: 'Tree', py: 'Trie', ts: 'Trie' },
  { lc: 211, title: 'Design Add and Search Words Data Structure', slug: 'design-add-and-search-words-data-structure', difficulty: 'medium', category: 'Tree', py: 'WordDictionary', ts: 'WordDictionary' },
  { lc: 212, title: 'Word Search II', slug: 'word-search-ii', difficulty: 'hard', category: 'Tree', py: 'find_words', ts: 'findWords' },
  { lc: 347, title: 'Top K Frequent Elements', slug: 'top-k-frequent-elements', difficulty: 'medium', category: 'Heap', py: 'top_k_frequent', ts: 'topKFrequent' },
  { lc: 295, title: 'Find Median from Data Stream', slug: 'find-median-from-data-stream', difficulty: 'hard', category: 'Heap', py: 'MedianFinder', ts: 'MedianFinder' },
];
