// Wall silhouettes in the gameplay coordinate space of the current map artwork.
function wall(key, label, depth, points, depthPath) {
  return {id: "cover-wall-" + key, label, depth, points, wallFace: true, ...(depthPath ? {depthPath} : {})};
}

function band(key, label, left, top, right, front) {
  return wall(key, label, front, [[left, top], [right, top], [right, front], [left, front]]);
}

function classroomWalls(firstFloor) {
  const west = firstFloor ? [597, 637] : [592, 635];
  const east = firstFloor ? [775, 815] : [774, 815];
  const sections = firstFloor ? [[59, 265], [334, 450], [527, 636]] : [[58, 273], [334, 458], [524, 637]];
  return [west, east].flatMap(([left, right], side) => sections.map(([top, bottom], index) =>
    band("classroom-corridor-" + side + "-" + index, "Classroom corridor wall", left, top, right, bottom)
  ));
}

// These crowns project beyond the wall faces and need their own pixel outlines.
const crownOutline = [
  [0, 19], [12, 8], [22, 0], [57, 0], [68, 9], [77, 20],
  [77, 50], [68, 59], [57, 66], [23, 66], [9, 60], [0, 51]
];

function pillarCrown(key, label, x, y, width, height) {
  return wall(key, label, y + height, crownOutline.map(([dx, dy]) => [
    x + Math.round(dx * width / 77), y + Math.round(dy * height / 66)
  ]));
}

function wallFace(key, label, left, top, right, bottom, depth) {
  return wall(key, label, depth, [[left, top], [right, top], [right, bottom], [left, bottom]]);
}

const ground = [
  ...classroomWalls(false),
  pillarCrown("lobby-front-pillar-west", "Round lobby west front pillar", 502, 1148, 77, 66),
  pillarCrown("lobby-front-pillar-east", "Round lobby east front pillar", 792, 1148, 77, 66),
  pillarCrown("entrance-east-pillar", "East column beside the main entrance", 345, 1055, 76, 62),
  pillarCrown("east-side-parapet-pillar", "Crown by the east lobby arch", 1085, 925, 54, 52),
  pillarCrown("office-west-pillar", "Ground-floor office wall crown", 1248, 915, 59, 57),
  pillarCrown("lab-northwest-pillar", "Northwest lab corner crown", 1328, 583, 51, 47),
  pillarCrown("wing-front-west-pillar", "East facade west column", 1414, 1162, 64, 51),
  pillarCrown("wing-front-middle-pillar", "East facade middle column", 1902, 1139, 77, 62),
  pillarCrown("wing-front-east-pillar", "East facade outer column", 2577, 1153, 70, 60),
  wallFace("wing-front-stone", "Ground floor east facade", 1099, 1184, 2635, 1338, 1218),
  wall("lobby-front-stone", "Curved stone wall across the lobby front", 1215, [
    [412, 1124], [455, 1153], [501, 1170], [578, 1194], [632, 1201], [747, 1201],
    [792, 1194], [869, 1173], [914, 1154], [962, 1123], [967, 1260], [950, 1307],
    [903, 1338], [855, 1358], [812, 1389], [746, 1392], [644, 1392],
    [554, 1386], [504, 1372], [461, 1358], [414, 1329]
  ], [[412, 1151], [501, 1194], [578, 1217], [632, 1222], [747, 1222],
      [792, 1218], [869, 1195], [914, 1172], [967, 1148]]),
  wall("entrance-west-parapet", "Stone wall above the main entrance", 1224, [
    [200, 992], [222, 978], [246, 1000], [275, 1029], [305, 1044], [326, 1054],
    [350, 1063], [350, 1114], [326, 1110], [309, 1099], [294, 1090], [278, 1086],
    [262, 1086], [242, 1090], [229, 1101], [224, 1116], [200, 1128]
  ], [[200, 1130], [226, 1170], [258, 1198], [302, 1224], [350, 1244]]),
  wallFace("classroom-south-front-west", "West classroom dividing wall", 348, 407, 592, 489, 489),
  wallFace("classroom-south-front-east", "East classroom dividing wall", 815, 407, 1063, 489, 489),
  band("classroom-rear-west", "North classroom rear wall", 347, 74, 591, 193),
  band("classroom-rear-center", "Classroom corridor rear wall", 635, 40, 776, 191),
  band("classroom-rear-east", "North classroom rear wall", 813, 74, 1063, 193),
  wall("classroom-west-exterior", "West classroom exterior wall", 687, [
    [273, 81], [304, 69], [345, 71], [361, 91], [350, 157], [340, 276],
    [327, 392], [321, 518], [314, 638], [299, 678], [270, 687],
    [250, 672], [249, 650], [255, 502], [267, 395], [275, 281], [284, 162]
  ]),
  wall("classroom-east-exterior", "East classroom exterior wall", 788, [
    [1037, 78], [1078, 70], [1105, 84], [1114, 111], [1123, 267], [1138, 416],
    [1148, 564], [1163, 663], [1163, 752], [1141, 783], [1106, 788],
    [1091, 764], [1092, 673], [1082, 528], [1071, 383], [1061, 251], [1049, 148]
  ]),
  wall("lobby-west-rear", "West curved lobby wall", 883, [
    [141, 858], [166, 821], [207, 789], [253, 758], [280, 746], [303, 754],
    [300, 780], [257, 806], [209, 834], [174, 865], [159, 883]
  ], [[141, 883], [175, 868], [211, 836], [257, 807], [303, 782]]),
  wall("lobby-west-round", "West round lobby wall", 877, [
    [278, 708], [294, 685], [319, 668], [349, 660], [386, 662], [418, 675], [441, 695],
    [454, 718], [453, 780], [442, 801], [442, 834], [426, 859], [401, 875],
    [362, 880], [323, 873], [295, 854], [281, 831]
  ], [[278, 823], [308, 860], [364, 880], [413, 873], [453, 809]]),
  wall("lobby-north-west", "West lobby wall beside the staircase", 811, [
    [421, 681], [471, 661], [523, 647], [570, 642], [591, 648], [592, 781],
    [570, 795], [553, 795], [552, 735], [541, 714], [523, 701], [506, 700],
    [481, 711], [467, 733], [464, 792], [445, 808], [432, 809]
  ], [[421, 809], [462, 796], [484, 787], [547, 796], [592, 799]]),
  wall("lobby-north-east", "East rear lobby wall", 860, [
    [827, 642], [876, 652], [924, 668], [945, 687], [946, 856], [920, 853],
    [890, 827], [854, 809], [828, 795]
  ], [[827, 796], [876, 820], [920, 853], [946, 860]]),
  wall("lobby-east-round", "East round lobby wall", 862, [
    [936, 702], [953, 679], [978, 662], [1011, 654], [1041, 657], [1070, 667],
    [1093, 685], [1101, 706], [1100, 774], [1080, 768], [1055, 783], [1035, 802],
    [1025, 826], [1024, 861], [991, 865], [967, 854], [948, 840], [938, 818]
  ], [[936, 816], [967, 855], [1001, 866], [1024, 862], [1101, 804]]),
  wall("lobby-southeast-rim", "East curved lobby parapet", 1126, [
    [1104, 936], [1128, 941], [1131, 965], [1125, 1000], [1115, 1032], [1095, 1056],
    [1070, 1094], [1021, 1126], [1001, 1099], [1037, 1073], [1060, 1045],
    [1081, 1011], [1094, 974]
  ], [[1001, 1126], [1037, 1108], [1070, 1090], [1095, 1062], [1131, 981]]),
  wall("lobby-southeast-tower", "South-east lobby tower", 1281, [
    [965, 1078], [984, 1059], [1014, 1050], [1048, 1051], [1077, 1062], [1102, 1079],
    [1112, 1101], [1112, 1246], [1097, 1268], [1067, 1282], [1017, 1283],
    [991, 1274], [965, 1253]
  ], [[965, 1238], [1017, 1283], [1070, 1281], [1112, 1248]]),
  band("lab-north-back-west", "West computer lab rear wall", 1355, 601, 1853, 728),
  band("lab-north-back-east", "East computer lab rear wall", 1987, 600, 2544, 728),
  band("wing-north-back", "Lobby extension rear wall", 1158, 603, 1329, 758),
  band("lab-west-partition", "West computer lab partition", 1328, 603, 1376, 851),
  band("lab-north-west-post", "West wall of the north alcove", 1843, 601, 1898, 856),
  band("lab-north-east-post", "East wall of the north alcove", 1955, 600, 1998, 856),
  band("lab-south-front-west", "Wall beside the south-west lab opening", 1282, 933, 1625, 1007),
  band("lab-south-front-center-west", "Wall east of the south-west lab opening", 1696, 933, 1877, 1007),
  band("lab-south-front-center-east", "Wall west of the south-east lab opening", 1986, 933, 2208, 1007),
  band("lab-south-front-east", "Wall beside the south-east lab opening", 2280, 933, 2576, 1007),
  band("alcove-west-wall", "West wall of the ground-floor office", 1251, 932, 1300, 1188),
  band("office-lab-divider", "Wall between the office and the lab", 1416, 960, 1467, 1189),
  wall("lab-south-divider-west", "Curved west wall of the lab divider", 1165, [
    [1858, 935], [1865, 925], [1877, 919], [1899, 919], [1912, 929],
    [1917, 938], [1917, 958], [1907, 968], [1911, 1019], [1914, 1056],
    [1923, 1089], [1936, 1105], [1940, 1138], [1922, 1165], [1891, 1166],
    [1877, 1153], [1877, 1099], [1875, 1069], [1872, 1013], [1874, 969], [1858, 960]
  ], [[1858, 969], [1877, 1110], [1891, 1166], [1922, 1165], [1940, 1138]]),
  wall("lab-south-divider-east", "Curved east wall of the lab divider", 1165, [
    [1956, 936], [1966, 925], [1981, 918], [2005, 918], [2019, 927],
    [2025, 937], [2025, 959], [2013, 966], [2009, 1005], [1996, 1059],
    [1985, 1094], [1983, 1147], [1973, 1167], [1947, 1167], [1924, 1158],
    [1925, 1125], [1937, 1104], [1946, 1093], [1955, 1067], [1956, 1028],
    [1960, 968], [1957, 955]
  ], [[1924, 1158], [1947, 1167], [1973, 1167], [1985, 1112], [2013, 971]]),
  wall("wing-east-exterior", "East wing exterior wall", 1207, [
    [2534, 580], [2567, 565], [2596, 573], [2609, 594], [2610, 654], [2621, 749],
    [2639, 874], [2650, 968], [2660, 1070], [2671, 1130], [2666, 1189], [2649, 1207],
    [2609, 1205], [2586, 1187], [2589, 1143], [2572, 1025], [2558, 892],
    [2548, 768], [2538, 655]
  ])
];

const first = [
  ...classroomWalls(true),
  pillarCrown("balcony-front-west-end", "West balcony parapet crown", 304, 1063, 76, 57),
  pillarCrown("balcony-front-west-pillar", "West balcony front column", 502, 1145, 77, 58),
  pillarCrown("balcony-front-east-pillar", "East balcony front column", 794, 1145, 76, 57),
  pillarCrown("balcony-side-arch-pillar", "Crown at the east balcony opening", 1086, 947, 47, 50),
  pillarCrown("wing-corridor-west-crown", "West column at the lab corridor", 1265, 817, 59, 59),
  pillarCrown("wing-south-corner-crown", "West column at the south classroom wall", 1263, 943, 61, 56),
  pillarCrown("wing-front-west-pillar", "First-floor east facade west column", 1269, 1156, 74, 56),
  pillarCrown("wing-front-middle-pillar", "First-floor east facade middle column", 1871, 1155, 77, 56),
  pillarCrown("wing-front-east-pillar", "First-floor east facade outer column", 2567, 1155, 75, 58),
  wallFace("wing-front-stone", "First-floor east facade", 1101, 1179, 2622, 1335, 1210),
  wall("balcony-front-stone", "Curved stone wall across the balcony front", 1210, [
    [309, 1064], [366, 1097], [431, 1136], [502, 1164], [578, 1191], [635, 1201],
    [731, 1202], [794, 1194], [869, 1172], [918, 1152], [960, 1122], [968, 1282],
    [941, 1314], [893, 1341], [841, 1370], [766, 1394], [639, 1393],
    [553, 1384], [483, 1356], [413, 1328], [353, 1304], [311, 1274]
  ], [[309, 1102], [366, 1130], [431, 1174], [502, 1195], [578, 1213],
      [635, 1218], [731, 1219], [794, 1210], [869, 1191], [918, 1173], [968, 1148]]),
  wallFace("classroom-south-front-west", "West classroom dividing wall", 346, 409, 594, 487, 487),
  wallFace("classroom-south-front-east", "East classroom dividing wall", 815, 409, 1061, 487, 487),
  band("classroom-rear-west", "North classroom rear wall", 345, 60, 596, 200),
  band("classroom-rear-center", "Classroom corridor rear wall", 634, 39, 787, 196),
  band("classroom-rear-east", "North classroom rear wall", 810, 60, 1066, 200),
  wall("classroom-west-exterior", "West classroom exterior wall", 688, [
    [282, 72], [307, 55], [341, 54], [373, 67], [371, 91], [356, 124],
    [347, 245], [336, 362], [324, 490], [315, 622], [327, 650], [310, 679],
    [282, 687], [268, 672], [268, 644], [277, 530], [287, 419], [291, 332],
    [297, 214], [299, 110]
  ]),
  wall("classroom-east-exterior", "East classroom exterior wall", 794, [
    [1042, 66], [1074, 54], [1100, 58], [1117, 75], [1113, 113], [1125, 255],
    [1134, 376], [1143, 517], [1156, 647], [1152, 744], [1134, 788], [1100, 791],
    [1086, 761], [1093, 658], [1083, 527], [1075, 394], [1064, 258], [1054, 133]
  ]),
  wall("balcony-west-curve", "Curved wall along the west balcony", 930, [
    [156, 901], [161, 859], [185, 827], [222, 799], [259, 770], [300, 748],
    [317, 757], [319, 783], [283, 803], [242, 828], [204, 855], [180, 883],
    [180, 922], [167, 931]
  ], [[156, 930], [180, 922], [204, 857], [242, 832], [283, 805], [319, 785]]),
  wall("balcony-west-round", "West round balcony wall", 862, [
    [282, 710], [293, 680], [318, 663], [344, 656], [381, 657], [414, 670],
    [445, 686], [462, 713], [463, 782], [453, 812], [429, 838], [399, 855],
    [347, 862], [317, 850], [297, 832], [293, 796]
  ], [[282, 820], [317, 850], [347, 862], [399, 856], [435, 835], [463, 786]]),
  wall("balcony-west-stair-wall", "Wall beside the west staircase", 792, [
    [445, 676], [484, 658], [525, 645], [566, 636], [585, 645], [586, 774],
    [567, 786], [565, 710], [552, 685], [529, 672], [506, 673], [480, 689],
    [466, 716], [465, 789], [452, 792]
  ], [[445, 792], [466, 791], [555, 790], [586, 777]]),
  wall("balcony-east-stair-wall", "Wall beside the east staircase", 843, [
    [824, 646], [858, 646], [895, 657], [936, 674], [963, 696], [960, 842], [933, 812],
    [931, 741], [920, 716], [904, 694], [878, 682], [854, 684], [834, 699], [834, 781], [821, 776]
  ], [[821, 778], [859, 786], [902, 800], [936, 821], [963, 842]]),
  wall("balcony-east-round", "East round balcony wall", 852, [
    [936, 705], [948, 682], [973, 665], [1001, 656], [1034, 656], [1063, 670],
    [1084, 689], [1095, 714], [1094, 790], [1078, 801], [1055, 814], [1035, 838],
    [1031, 854], [998, 852], [972, 839], [949, 819], [937, 790]
  ], [[936, 800], [972, 839], [1009, 854], [1035, 843], [1095, 799]]),
  wall("balcony-west-tower", "Front west balcony tower", 1241, [
    [119, 969], [125, 944], [147, 922], [179, 909], [212, 904], [247, 908],
    [276, 921], [304, 944], [317, 970], [314, 1197], [298, 1221], [265, 1241],
    [226, 1254], [181, 1250], [145, 1238], [119, 1216]
  ]),
  wall("balcony-southeast-rim", "East curved balcony parapet", 1107, [
    [1100, 947], [1122, 948], [1136, 965], [1127, 1005], [1112, 1041],
    [1090, 1074], [1067, 1107], [1039, 1082], [1063, 1049], [1081, 1011], [1093, 978]
  ], [[1039, 1107], [1067, 1088], [1093, 1051], [1136, 987]]),
  wall("balcony-east-tower", "Front east balcony tower", 1347, [
    [952, 1097], [964, 1072], [989, 1053], [1014, 1045], [1047, 1048], [1074, 1058],
    [1093, 1076], [1106, 1093], [1106, 1323], [1092, 1343], [1061, 1360],
    [1017, 1361], [982, 1348], [957, 1324]
  ]),
  wall("atrium-front-rail", "Front atrium railing", 1174, [
    [437, 970], [450, 1006], [481, 1041], [525, 1072], [575, 1093],
    [633, 1111], [700, 1117], [770, 1107], [829, 1088], [879, 1060],
    [928, 1025], [953, 983], [966, 1005], [960, 1043], [939, 1076],
    [909, 1108], [857, 1140], [796, 1165], [709, 1176], [638, 1170],
    [573, 1154], [519, 1130], [478, 1101], [449, 1064], [436, 1021]
  ], [[436, 1021], [478, 1101], [519, 1130], [573, 1154], [638, 1170],
      [709, 1177], [796, 1165], [857, 1140], [909, 1108], [939, 1076], [966, 1005]]),
  band("wing-rear-west", "West end of the wing rear wall", 1141, 629, 1282, 794),
  band("lab-west-rear", "West computer lab rear wall", 1314, 631, 1866, 751),
  band("lab-east-rear", "East computer lab rear wall", 1916, 630, 2514, 750),
  band("lab-west-edge", "West wall of the labs", 1269, 628, 1328, 893),
  band("lab-middle", "Wall between the north labs", 1849, 637, 1926, 872),
  band("south-west-wall-top", "Rear wall of the west classroom", 1288, 956, 1786, 1067),
  band("south-center-wall-top", "Wall between the south doorways", 1885, 951, 1947, 1069),
  band("south-east-wall-top", "Rear wall of the east classroom", 2043, 956, 2522, 1067),
  band("south-west-wall", "West side of the south classrooms", 1265, 946, 1327, 1197),
  wall("south-room-divider", "Divider between the south classrooms", 1192, [
    [1872, 961], [1888, 949], [1925, 949], [1943, 961], [1943, 985],
    [1930, 995], [1930, 1159], [1944, 1168], [1948, 1185], [1946, 1200],
    [1933, 1208], [1889, 1208], [1875, 1199], [1875, 1171], [1888, 1160],
    [1888, 994], [1873, 987]
  ]),
  wall("wing-east-exterior", "East wing exterior wall", 1210, [
    [2491, 633], [2518, 619], [2544, 622], [2566, 636], [2575, 655],
    [2575, 709], [2586, 809], [2598, 917], [2609, 1009], [2630, 1138],
    [2635, 1188], [2611, 1207], [2575, 1209], [2558, 1193], [2559, 1141],
    [2546, 1031], [2534, 938], [2522, 826], [2512, 724]
  ])
];

const second = [
  pillarCrown("balcony-front-west-pillar", "West library balcony front column", 481, 1108, 76, 62),
  pillarCrown("balcony-front-east-pillar", "East library balcony front column", 780, 1108, 75, 62),
  pillarCrown("office-front-corner-pillar", "Column by the librarian office facade", 1327, 1071, 73, 60),
  pillarCrown("wing-front-middle-pillar", "Library hall facade middle column", 1843, 1068, 77, 62),
  pillarCrown("wing-front-east-pillar", "Library hall facade outer column", 2515, 1070, 83, 62),
  wallFace("wing-front-stone", "Library hall east facade", 1353, 1095, 2577, 1285, 1132),
  wallFace("office-front-stone", "Librarian office exterior stone", 1095, 1162, 1347, 1296, 1191),
  wall("balcony-front-stone", "Curved stone wall across the library balcony", 1175, [
    [206, 1004], [244, 1036], [281, 1058], [332, 1076], [403, 1108],
    [479, 1128], [558, 1150], [630, 1159], [725, 1159], [780, 1150], [854, 1128],
    [906, 1115], [956, 1081], [960, 1249], [921, 1284], [862, 1312], [793, 1341],
    [721, 1361], [629, 1366], [552, 1357], [474, 1330], [398, 1310],
    [329, 1283], [269, 1255], [217, 1221]
  ], [[206, 1033], [244, 1061], [281, 1081], [332, 1100], [403, 1131],
      [479, 1156], [558, 1170], [630, 1178], [725, 1178], [780, 1171], [854, 1154],
      [906, 1134], [960, 1107]]),
  band("library-back", "Upper library rear wall", 350, 44, 961, 195),
  wall("library-west-exterior", "Upper library west outer wall", 728, [
    [318, 80], [327, 65], [345, 56], [368, 55], [384, 69], [385, 96],
    [376, 126], [358, 237], [341, 348], [322, 475], [305, 597], [305, 704],
    [290, 728], [254, 728], [230, 714], [228, 682], [233, 622], [253, 528],
    [271, 415], [292, 281], [313, 148]
  ]),
  wall("library-east-exterior", "Upper library east outer wall", 747, [
    [966, 66], [990, 55], [1013, 58], [1026, 74], [1027, 108], [1040, 202],
    [1056, 304], [1076, 428], [1091, 535], [1117, 653], [1125, 720], [1110, 746],
    [1077, 747], [1045, 720], [1035, 642], [1014, 530], [998, 428],
    [980, 311], [966, 205], [956, 107]
  ]),
  wall("balcony-west-curve", "West library balcony wall", 904, [
    [109, 865], [116, 835], [133, 811], [163, 785], [197, 761], [235, 739], [261, 727],
    [283, 742], [283, 769], [251, 782], [211, 803], [172, 829], [147, 856],
    [142, 893], [122, 904]
  ], [[109, 890], [141, 903], [175, 830], [213, 806], [252, 784], [283, 772]]),
  wall("balcony-west-round", "West library round wall", 846, [
    [256, 675], [270, 645], [295, 625], [327, 613], [360, 613], [396, 622],
    [423, 638], [434, 660], [432, 726], [421, 756], [397, 781], [364, 800],
    [337, 809], [312, 828], [284, 844], [264, 842], [255, 817]
  ], [[255, 826], [283, 846], [337, 813], [399, 784], [432, 752]]),
  wall("balcony-east-round", "East library round wall", 851, [
    [919, 671], [935, 643], [962, 625], [992, 614], [1021, 615], [1051, 624],
    [1074, 640], [1086, 667], [1086, 781], [1071, 803], [1052, 806],
    [1041, 829], [1023, 849], [992, 851], [963, 841], [939, 825], [927, 805]
  ], [[919, 804], [942, 827], [992, 852], [1038, 842], [1086, 800]]),
  wall("balcony-west-tower", "Front west library tower", 1238, [
    [73, 956], [79, 926], [101, 906], [128, 893], [158, 886], [185, 890],
    [214, 901], [240, 917], [257, 947], [252, 1189], [235, 1222],
    [197, 1243], [151, 1246], [112, 1234], [82, 1212]
  ]),
  wall("balcony-east-tower", "Front east library tower", 1303, [
    [942, 1040], [962, 1016], [991, 1001], [1021, 999], [1051, 1004],
    [1076, 1017], [1099, 1037], [1115, 1063], [1113, 1283], [1093, 1305],
    [1059, 1320], [1016, 1323], [977, 1311], [946, 1288]
  ]),
  wall("atrium-front-rail", "Front library atrium railing", 1132, [
    [411, 951], [425, 983], [449, 1013], [491, 1046], [539, 1070], [596, 1086],
    [671, 1094], [741, 1087], [806, 1068], [860, 1045], [906, 1007],
    [930, 969], [938, 984], [935, 1014], [902, 1051], [860, 1082],
    [804, 1105], [739, 1123], [670, 1131], [590, 1126], [529, 1110],
    [478, 1082], [443, 1048], [419, 1017], [410, 982]
  ], [[410, 983], [443, 1048], [478, 1082], [529, 1110], [590, 1126], [670, 1131],
      [739, 1123], [804, 1105], [860, 1082], [902, 1051], [938, 984]]),
  band("reading-west-rear", "West reading-room rear wall", 1121, 623, 1796, 758),
  band("reading-east-rear", "East reading-room rear wall", 1905, 623, 2486, 759),
  band("reading-center-column", "Wall at the back of the library aisle", 1805, 607, 1904, 796),
  band("reading-center-west-post", "West library aisle pier", 1792, 804, 1827, 905),
  band("reading-center-east-post", "East library aisle pier", 1883, 804, 1920, 905),
  band("office-north-wall", "Librarian office rear wall", 1113, 942, 1310, 1050),
  band("office-east-wall", "Librarian office east wall", 1315, 930, 1364, 1040),
  wall("library-hall-divider", "Library hall central wall", 1107, [
    [1837, 948], [1841, 940], [1851, 931], [1889, 930], [1899, 939],
    [1906, 949], [1907, 977], [1900, 987], [1900, 1080], [1911, 1086],
    [1918, 1098], [1918, 1122], [1907, 1131], [1859, 1131], [1842, 1120],
    [1840, 1098], [1845, 1082], [1844, 988], [1837, 981]
  ]),
  wall("wing-east-exterior", "East library exterior wall", 1124, [
    [2439, 613], [2468, 603], [2494, 611], [2508, 634], [2508, 674], [2524, 789],
    [2546, 913], [2567, 1024], [2588, 1081], [2589, 1112], [2573, 1126],
    [2535, 1124], [2517, 1105], [2510, 1059], [2494, 964], [2478, 874],
    [2463, 781], [2447, 697]
  ])
];

const campus = [
  wall("west-courtyard-retaining-wall", "Curved courtyard retaining wall", 521, [
    [453, 509], [478, 508], [497, 501], [513, 495], [525, 487], [534, 478],
    [538, 471], [541, 461], [543, 449], [546, 450], [546, 464], [543, 475],
    [539, 484], [530, 494], [520, 502], [501, 512], [484, 518], [464, 521], [453, 521]
  ], [[453, 521], [477, 520], [501, 512], [520, 502], [530, 494], [539, 484], [543, 475], [546, 464]]),
  wall("amphitheater-step-wall", "Amphitheater outer step wall", 507, [
    [309, 470], [323, 451], [334, 442], [344, 458], [347, 477], [332, 488],
    [326, 501], [309, 507], [307, 498]
  ], [[307, 503], [309, 507], [326, 501], [347, 477]]),
  wall("garden-plaza-border-west", "West garden plaza masonry border", 743, [
    [922, 725], [989, 725], [1019, 728], [1019, 740], [981, 741], [923, 743]
  ]),
  wall("garden-plaza-border-east", "East garden plaza masonry border", 743, [
    [1051, 727], [1094, 724], [1141, 725], [1141, 742], [1095, 740], [1051, 740]
  ]),
  wall("southwest-annex", "Southwest campus annex walls", 919, [
    [506, 851], [570, 851], [570, 842], [637, 842], [643, 849], [643, 908],
    [637, 916], [506, 919]
  ]),
  wall("south-central-annex", "South central campus annex walls", 920, [
    [902, 851], [971, 851], [971, 842], [1030, 842], [1032, 851], [1032, 913],
    [1026, 920], [902, 920]
  ]),
  band("south-east-annex-north", "South-east campus annex north walls", 1248, 861, 1336, 914),
  band("south-east-annex-south", "South-east campus annex south walls", 1248, 911, 1336, 975),
  band("south-pool-annex", "Campus pool building walls", 1385, 849, 1457, 915),
  wallFace("south-service-west", "South campus west service building", 507, 951, 565, 1024, 1018),
  wallFace("south-service-middle-west", "South campus central service building", 759, 994, 838, 1024, 1020),
  wallFace("south-service-middle-east", "South campus central service building", 906, 954, 994, 1024, 1022),
  wallFace("south-service-east", "South campus east service building", 1077, 966, 1178, 1024, 1023),
  wall("department-east-front", "Department east facade", 547, [
    [1025, 482], [1168, 482], [1170, 538], [1164, 546], [1026, 546]
  ]),
  band("northwest-main", "Northwest classroom exterior", 603, 91, 799, 201),
  band("northwest-wing", "Northwest classroom wing", 717, 145, 803, 296),
  band("west-central-main", "West central classroom exterior", 602, 418, 804, 540),
  band("west-central-wing", "West central classroom wing", 717, 306, 804, 431),
  band("southwest-main", "Southwest classroom exterior", 615, 564, 814, 701),
  band("southwest-wing", "Southwest classroom wing", 739, 642, 816, 787),
  band("north-central-main", "North central classroom exterior", 925, 91, 1116, 201),
  band("north-central-wing", "North central classroom wing", 925, 145, 1001, 295),
  band("department-north-wing", "Department side wing", 926, 308, 1004, 428),
  band("northeast-main", "Northeast classroom exterior", 1204, 90, 1402, 198),
  band("northeast-wing", "Northeast classroom wing", 1318, 144, 1401, 295),
  band("east-central-main", "East central classroom exterior", 1203, 419, 1404, 539),
  band("east-central-wing", "East central classroom wing", 1316, 306, 1402, 429),
  band("southeast-main", "Southeast classroom exterior", 1201, 562, 1397, 700),
  band("southeast-wing", "Southeast classroom wing", 1328, 641, 1400, 786),
  wall("courtyard-north-room", "Courtyard north building walls", 322, [
    [379, 225], [426, 187], [459, 180], [507, 250], [518, 270], [505, 293],
    [462, 322], [437, 321], [392, 285], [379, 265]
  ], [[379, 266], [424, 311], [460, 323], [518, 281]]),
  wall("courtyard-west-room", "Courtyard west building walls", 397, [
    [276, 284], [312, 277], [352, 292], [391, 309], [420, 336], [418, 360],
    [403, 378], [374, 397], [357, 398], [325, 385], [279, 381], [273, 352]
  ], [[273, 378], [328, 388], [372, 399], [420, 365]]),
  wall("courtyard-south-room", "Courtyard south building walls", 530, [
    [380, 438], [397, 401], [438, 399], [456, 484], [455, 521], [447, 530],
    [393, 528], [385, 520]
  ]),
  wall("amphitheater-wall", "Curved amphitheater outer wall", 478, [
    [225, 396], [251, 395], [281, 401], [308, 413], [330, 435], [346, 457],
    [347, 477], [335, 478], [325, 455], [305, 435], [279, 418], [249, 411], [229, 411]
  ], [[225, 411], [249, 412], [279, 420], [311, 440], [347, 478]]),
  wall("plaza-northwest-room", "Northwest plaza building walls", 581, [
    [106, 498], [176, 446], [227, 486], [244, 511], [241, 547], [221, 570],
    [189, 581], [158, 569], [108, 547]
  ], [[106, 547], [158, 569], [190, 582], [244, 547]]),
  wall("plaza-west-room", "West plaza building walls", 681, [
    [66, 589], [177, 587], [179, 629], [159, 652], [119, 681], [73, 679]
  ], [[66, 678], [118, 681], [159, 657], [179, 640]]),
  wall("plaza-southwest-room", "Southwest plaza building walls", 784, [
    [176, 744], [201, 663], [246, 656], [269, 741], [270, 774], [258, 783],
    [180, 784]
  ]),
  wall("plaza-southeast-room", "Southeast plaza building walls", 785, [
    [335, 667], [393, 637], [414, 632], [464, 693], [476, 733], [468, 752],
    [447, 773], [411, 785], [383, 775], [338, 727]
  ], [[335, 716], [383, 775], [413, 785], [469, 756], [476, 735]])
];

const masksByFloor = [ground, first, second, campus];
const legacyWallIds = [
  new Set(["cover-20", "cover-40", "cover-44", "cover-55", "cover-56", "cover-66", "cover-67",
    "cover-lobby-west-pillar", "cover-lobby-east-pillar"]),
  new Set(["cover-1", "cover-23", "cover-44", "cover-47", "cover-48", "cover-57", "cover-58",
    "cover-balcony-left-pier", "cover-balcony-right-pier"]),
  new Set(["cover-1", "cover-4", "cover-5", "cover-16", "cover-17", "cover-21", "cover-22",
    "cover-34", "cover-library-west-pier", "cover-library-east-pier", "cover-east-library-corner",
    "cover-east-library-balustrade"]),
  new Set(["cover-6", "cover-7", "cover-8"])
];

// The new facade silhouettes follow the painted edges in the current map exports.
const replacedWallIds = [
  new Set(["cover-43", "cover-96"]),
  new Set(["cover-2", "cover-98"]),
  new Set(["cover-2", "cover-30"]),
  new Set()
];

export function addWallOcclusion(data) {
  const walls = masksByFloor[data.floor];
  if (!walls) return;
  const replaced = replacedWallIds[data.floor];
  data.cover = data.cover.filter(mask => !replaced.has(mask.id));
  const ids = new Set(data.cover.map(mask => mask.id));
  const legacy = legacyWallIds[data.floor];
  for (const mask of data.cover) {
    if (legacy.has(mask.id)) mask.wallFace = true;
  }
  data.cover.push(...structuredClone(walls.filter(mask => !ids.has(mask.id))));
}
