// Foreground silhouettes measured on the current floor artwork, in map coordinates.
function frame(key, label, depth, points, depthPath) {
  return {id: "cover-door-" + key, label, depth, points, ...(depthPath ? {depthPath} : {})};
}

function copyFrame(mask, key, xOffset, mirror = false) {
  return {
    ...mask,
    id: "cover-door-" + key,
    points: mask.points.map(([x, y]) => [xOffset + (mirror ? -x : x), y])
  };
}

const groundLab = frame("doors-6", "North lab arch", 851, [
  [1565, 852], [1565, 790], [1571, 778], [1582, 767], [1598, 757],
  [1610, 753], [1626, 753], [1643, 759], [1657, 769], [1667, 781],
  [1669, 795], [1669, 852], [1657, 852], [1656, 799], [1652, 791],
  [1641, 784], [1627, 781], [1600, 781], [1589, 787], [1580, 797], [1578, 852]
]);
const groundLabLeft = frame("doors-6-left", "North lab door leaf", 852,
  [[1578, 800], [1585, 789], [1601, 782], [1602, 832], [1578, 851]]);
const groundLabRight = frame("doors-6-right", "North lab door leaf", 852,
  [[1630, 782], [1646, 790], [1655, 800], [1656, 851], [1631, 833]]);
const groundSouthLab = frame("doors-8", "South lab arch", 1015, [
  [1625, 1015], [1625, 934], [1632, 925], [1644, 918], [1656, 914],
  [1667, 914], [1681, 921], [1692, 929], [1696, 938], [1696, 1015],
  [1683, 1015], [1682, 948], [1677, 941], [1667, 938], [1650, 938],
  [1642, 942], [1638, 950], [1638, 1015]
]);
const groundSouthLeft = frame("doors-8-left", "South lab door leaf", 1015,
  [[1640, 949], [1650, 941], [1650, 997], [1640, 1006]]);
const groundSouthRight = frame("doors-8-right", "South lab door leaf", 1015,
  [[1670, 941], [1682, 948], [1683, 1006], [1670, 997]]);

const ground = [
  frame("doors-1", "West north classroom frame", 335,
    [[596, 272], [633, 272], [633, 332], [597, 334]]),
  frame("doors-2", "West south classroom frame", 524,
    [[596, 457], [632, 457], [632, 521], [598, 524]]),
  frame("doors-3", "East north classroom frame", 335,
    [[774, 272], [809, 272], [809, 334], [775, 332]]),
  frame("doors-4", "East south classroom frame", 524,
    [[774, 457], [811, 457], [810, 524], [774, 521]]),

  frame("doors-5", "Main entrance arch", 1245, [
    [222, 1116], [229, 1103], [244, 1091], [266, 1085], [286, 1088],
    [303, 1097], [317, 1108], [326, 1124], [331, 1150], [312, 1150],
    [307, 1134], [298, 1119], [287, 1109], [275, 1105], [261, 1106],
    [249, 1113], [244, 1124]
  ], [[222, 1207], [258, 1198], [302, 1224], [331, 1245]]),
  frame("doors-5-left", "Main entrance west leaf", 1230, [
    [193, 1136], [213, 1125], [228, 1118], [237, 1118], [250, 1123],
    [260, 1115], [260, 1200], [222, 1218], [202, 1230], [198, 1224]
  ], [[193, 1230], [202, 1230], [222, 1218], [260, 1200]]),
  frame("doors-5-right", "Main entrance east leaf", 1254, [
    [308, 1148], [322, 1148], [333, 1159], [333, 1253], [322, 1243], [308, 1228]
  ], [[308, 1228], [322, 1243], [333, 1254]]),

  groundLab, groundLabLeft, groundLabRight,
  copyFrame(groundLab, "doors-7", 653),
  copyFrame(groundLabLeft, "doors-7-left", 653),
  copyFrame(groundLabRight, "doors-7-right", 653),
  groundSouthLab, groundSouthLeft, groundSouthRight,
  copyFrame(groundSouthLab, "doors-9", 584),
  copyFrame(groundSouthLeft, "doors-9-left", 584),
  copyFrame(groundSouthRight, "doors-9-right", 584),

  frame("stairs-1", "Ground stair arch", 809, [
    [466, 806], [466, 745], [468, 733], [473, 721], [483, 710], [498, 701],
    [517, 698], [536, 701], [550, 710], [560, 722], [567, 738], [567, 807],
    [551, 807], [551, 747], [547, 734], [538, 723], [526, 717], [508, 717],
    [495, 721], [486, 732], [483, 746], [483, 807]
  ]),
  frame("north-lobby", "Ground lobby north arch", 792, [
    [621, 789], [621, 696], [627, 682], [640, 671], [656, 663], [676, 655],
    [724, 654], [747, 660], [768, 671], [786, 686], [791, 698], [791, 789],
    [775, 789], [775, 708], [771, 696], [760, 685], [744, 677], [726, 671],
    [677, 671], [661, 677], [646, 687], [638, 701], [638, 789]
  ])
];

const firstNorthLab = frame("doors-5", "First-floor lab arch", 887, [
  [1756, 885], [1756, 781], [1762, 769], [1772, 759], [1784, 752], [1800, 748],
  [1817, 749], [1831, 755], [1841, 763], [1847, 772], [1841, 780],
  [1825, 771], [1812, 767], [1796, 770], [1784, 779], [1777, 793],
  [1777, 885]
]);
const firstNorthLeaf = frame("doors-5-leaf", "First-floor lab door leaf", 881, [
  [1813, 787], [1821, 773], [1843, 763], [1869, 758], [1873, 763],
  [1873, 875], [1868, 880], [1824, 855], [1812, 846]
]);
const firstSouthClass = frame("doors-7", "First-floor south classroom arch", 1073, [
  [1786, 1071], [1786, 972], [1791, 959], [1800, 950], [1815, 942],
  [1829, 938], [1847, 938], [1861, 944], [1874, 952], [1882, 965],
  [1885, 979], [1885, 1071], [1870, 1071], [1870, 986], [1866, 980],
  [1856, 972], [1844, 968], [1829, 968], [1816, 974], [1808, 984], [1803, 1071]
]);
const firstSouthLeaf = frame("doors-7-leaf", "First-floor south classroom door leaf", 1075, [
  [1803, 990], [1813, 976], [1824, 971], [1824, 1055], [1815, 1066], [1803, 1072]
]);

const first = [
  frame("doors-1", "First-floor northwest classroom door", 335, [
    [601, 281], [612, 274], [624, 267], [636, 264], [636, 334], [631, 322], [603, 322]
  ]),
  frame("doors-2", "First-floor southwest classroom door", 527, [
    [597, 471], [607, 459], [619, 453], [631, 449], [631, 526], [627, 518], [598, 520]
  ]),
  frame("doors-3", "First-floor northeast classroom door", 335, [
    [777, 264], [789, 268], [801, 275], [810, 283], [810, 322], [781, 321], [777, 333]
  ]),
  frame("doors-4", "First-floor southeast classroom door", 527, [
    [776, 449], [788, 452], [803, 460], [811, 472], [812, 519], [781, 519], [776, 526]
  ]),
  firstNorthLab, firstNorthLeaf,
  copyFrame(firstNorthLab, "doors-6", 3804, true),
  copyFrame(firstNorthLeaf, "doors-6-leaf", 3804, true),
  firstSouthClass, firstSouthLeaf,
  copyFrame(firstSouthClass, "doors-8", 3831, true),
  copyFrame(firstSouthLeaf, "doors-8-leaf", 3831, true),

  frame("stairs-1", "First-floor west stair arch", 780, [
    [467, 775], [467, 716], [472, 701], [482, 689], [494, 679], [510, 673],
    [525, 672], [541, 678], [553, 689], [563, 703], [567, 717], [567, 779],
    [550, 779], [550, 718], [545, 705], [537, 696], [527, 690], [515, 689],
    [502, 691], [492, 697], [485, 707], [481, 721], [481, 775]
  ]),
  frame("stairs-2", "First-floor east stair arch", 799, [
    [828, 775], [828, 718], [831, 704], [840, 693], [853, 684], [868, 680],
    [885, 682], [901, 690], [912, 701], [923, 720], [931, 741], [932, 799],
    [918, 793], [917, 743], [913, 727], [903, 711], [892, 702], [879, 697],
    [867, 695], [854, 700], [847, 706], [844, 720], [844, 775]
  ], [[828, 777], [860, 779], [893, 787], [932, 799]])
];

const readingRoom = frame("doors-2", "Reading-room arch", 906, [
  [1474, 905], [1474, 840], [1478, 828], [1487, 818], [1500, 807], [1517, 800],
  [1535, 796], [1553, 797], [1570, 802], [1588, 812], [1600, 825], [1607, 833],
  [1614, 833], [1622, 841], [1626, 852], [1626, 897], [1620, 905], [1606, 907],
  [1591, 905], [1590, 848], [1586, 838], [1576, 829], [1562, 823],
  [1550, 820], [1532, 820], [1517, 824], [1504, 830], [1494, 841], [1491, 850], [1491, 905]
]);
const readingLeft = frame("doors-2-left", "Reading-room door leaf", 907,
  [[1491, 840], [1511, 839], [1518, 846], [1518, 890], [1504, 901], [1492, 908]]);
const readingRight = frame("doors-2-right", "Reading-room door leaf", 907,
  [[1568, 847], [1574, 840], [1592, 839], [1593, 908], [1584, 901], [1568, 889]]);

const second = [
  frame("doors-1", "Library double-door arch", 768, [
    [589, 766], [589, 658], [595, 646], [608, 635], [627, 624], [646, 616],
    [662, 612], [663, 609], [699, 609], [700, 612], [720, 616], [740, 623],
    [759, 634], [774, 647], [782, 662], [782, 766], [762, 766],
    [762, 682], [754, 670], [741, 658], [726, 650], [704, 642], [692, 641],
    [666, 641], [646, 647], [628, 654], [616, 666], [606, 682], [606, 766]
  ]),
  frame("doors-1-left", "Library west door leaf", 767, [
    [606, 682], [615, 669], [630, 656], [645, 649], [645, 744],
    [621, 766], [606, 767]
  ]),
  frame("doors-1-right", "Library east door leaf", 767, [
    [720, 650], [738, 657], [752, 668], [761, 681], [760, 767],
    [746, 766], [720, 743]
  ]),
  readingRoom, readingLeft, readingRight,
  copyFrame(readingRoom, "doors-3", 648),
  copyFrame(readingLeft, "doors-3-left", 648),
  copyFrame(readingRight, "doors-3-right", 648),
  frame("doors-4", "Librarian's office door frame", 1083, [
    [1306, 1038], [1314, 1033], [1322, 1035], [1359, 1060], [1362, 1080],
    [1339, 1083], [1339, 1071], [1314, 1054], [1307, 1049]
  ], [[1306, 1053], [1322, 1065], [1343, 1080], [1362, 1083]]),
  frame("doors-4-leaf", "Librarian's office door leaf", 1129, [
    [1307, 1049], [1336, 1070], [1339, 1085], [1328, 1097],
    [1327, 1124], [1318, 1129], [1307, 1123]
  ]),
  frame("stairs-1", "Second-floor stair arch", 792, [
    [829, 762], [829, 722], [835, 705], [843, 694], [853, 687], [863, 684],
    [875, 684], [887, 688], [901, 697], [911, 712], [919, 730], [919, 791],
    [906, 785], [906, 736], [901, 722], [895, 713], [883, 706], [872, 702],
    [860, 702], [849, 709], [842, 720], [842, 763]
  ], [[829, 764], [852, 770], [885, 779], [919, 792]])
];

const campus = [
  frame("campus-gate", "Campus entrance frame", 538, [
    [939, 524], [939, 474], [943, 474], [956, 482], [970, 488], [980, 490],
    [980, 538], [973, 538], [973, 496], [958, 492], [944, 484], [944, 526]
  ], [[939, 526], [952, 530], [969, 535], [980, 539]])
];

const framesByFloor = [ground, first, second, campus];
const previousFrames = [
  ["cover-41", "cover-42", "cover-54", "cover-65", "cover-69", "cover-78",
    "cover-open-lab-leaf-west-0", "cover-open-lab-leaf-east-0", "cover-open-lab-leaf-west-1", "cover-open-lab-leaf-east-1"],
  ["cover-46", "cover-56", "cover-66", "cover-79"],
  ["cover-3", "cover-15", "cover-20"],
  []
];

export function alignDoorFrames(data) {
  const obsolete = new Set(previousFrames[data.floor]);
  const replacements = framesByFloor[data.floor];
  const retained = data.cover.filter(mask => !obsolete.has(mask.id));
  const ids = new Set(retained.map(mask => mask.id));
  data.cover = [...retained, ...structuredClone(replacements.filter(mask => !ids.has(mask.id)))];
}
