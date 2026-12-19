// 12 curated progressive Sokoban levels — every level verified solvable by BFS (4 -> 34 shortest moves)
// Legend: # wall, . goal, $ box, @ player, * box-on-goal, + player-on-goal
export const SOKOBAN_LEVELS: readonly string[][] = [
  // 1. Warmup (2 boxes, 4 moves)
  [
    '#######',
    '#  .  #',
    '#  $  #',
    '#. $@ #',
    '#     #',
    '#######',
  ],
  // 2. Four Corners (4 boxes, 7 moves)
  [
    ' ####### ',
    '##  .  ##',
    '#  #$#  #',
    '# .$@$. #',
    '#  #$#  #',
    '##  .  ##',
    ' ####### ',
  ],
  // 3. Twin Alcoves (3 boxes, 8 moves)
  [
    '#######',
    '#  .  #',
    '# #$# #',
    '#  @  #',
    '# $#$ #',
    '# . . #',
    '#######',
  ],
  // 4. Compact Room (3 boxes, 16 moves)
  [
    '######',
    '#    #',
    '# #@ #',
    '# $* #',
    '# .* #',
    '#    #',
    '######',
  ],
  // 5. Alleyway (2 boxes, 17 moves)
  [
    '  #### ',
    '###  # ',
    '#  $ ##',
    '# #$. #',
    '# @ . #',
    '#######',
  ],
  // 6. Switchback (3 boxes, 21 moves)
  [
    '  ####  ',
    '###  ###',
    '#   $  #',
    '# #  # #',
    '# .*.$ #',
    '###  @##',
    '  #  ## ',
    '  ####  ',
  ],
  // 7. Sliding Chain (3 boxes, 23 moves)
  [
    '########',
    '#      #',
    '# .**$@#',
    '#      #',
    '#####  #',
    '    ####',
  ],
  // 8. Courtyard (4 boxes, 27 moves)
  [
    '#######',
    '#  .  #',
    '# #.# #',
    '# $.$.#',
    '# $ $ #',
    '#  @  #',
    '#######',
  ],
  // 9. Microban Twist (3 boxes, 29 moves)
  [
    '  #####',
    '###   #',
    '#  $# #',
    '# # . #',
    '#  *. #',
    '## $@##',
    ' #   # ',
    ' ##### ',
  ],
  // 10. Cross Hall (4 boxes, 31 moves)
  [
    '  #####  ',
    '  #   #  ',
    '### # ###',
    '#  .$.  #',
    '#  $@$  #',
    '###.$.###',
    '  #   #  ',
    '  #####  ',
  ],
  // 11. Microban Pillar (2 boxes, 33 moves)
  [
    '####  ',
    '# .#  ',
    '#  ###',
    '#*@  #',
    '#  $ #',
    '#  ###',
    '####  ',
  ],
  // 12. Classic Warehouse Finale (7 boxes, 34 moves)
  [
    '  ##### ',
    '###   # ',
    '#.@$  # ',
    '### $.# ',
    '#.##$ # ',
    '# # . ##',
    '#$ *$$.#',
    '#   .  #',
    '########',
  ],
];
