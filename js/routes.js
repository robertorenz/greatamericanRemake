/* ============================================================
   REAL ROUTES — actual US interstate geometry, baked from
   OpenStreetMap (via OSRM) + Copernicus DEM elevations.
   GENERATED FILE — edit tools/bake-routes.mjs and re-run:
     node tools/bake-routes.mjs
   curves[m] = signed degrees of heading change in mile m (+ = right)
   elevFt[m] = elevation in feet at milepost m
   geo       = [lon, lat] polyline for drawing the route map
   ============================================================ */

'use strict';

const REAL_ROUTES = [
 {
  "id": "i5-pdx-sea",
  "name": "The Rain Run",
  "highway": "I-5 NORTH",
  "shield": "5",
  "from": "portland",
  "to": "seattle",
  "region": "coast",
  "startHour": 8,
  "blurb": "The real Interstate 5 — every bend of the Columbia crossing, the Nisqually flats and the Tacoma curves, at 5× real time.",
  "miles": 173,
  "par": 1.8,
  "towns": [
   {
    "mi": 9,
    "name": "Vancouver WA"
   },
   {
    "mi": 48,
    "name": "Kelso"
   },
   {
    "mi": 57,
    "name": "Castle Rock"
   },
   {
    "mi": 85,
    "name": "Chehalis"
   },
   {
    "mi": 89,
    "name": "Centralia"
   },
   {
    "mi": 113,
    "name": "Olympia"
   },
   {
    "mi": 141,
    "name": "Tacoma"
   },
   {
    "mi": 151,
    "name": "Federal Way"
   }
  ],
  "exits": [
   {
    "mi": 2.5,
    "ref": "302B",
    "name": ""
   },
   {
    "mi": 4.5,
    "ref": "305B",
    "name": ""
   },
   {
    "mi": 6.5,
    "ref": "307",
    "name": ""
   },
   {
    "mi": 8.75,
    "ref": "1C",
    "name": ""
   },
   {
    "mi": 11.25,
    "ref": "4",
    "name": ""
   },
   {
    "mi": 13.25,
    "ref": "5",
    "name": ""
   },
   {
    "mi": 18.25,
    "ref": "11",
    "name": ""
   },
   {
    "mi": 21.25,
    "ref": "14",
    "name": ""
   },
   {
    "mi": 24.5,
    "ref": "16",
    "name": ""
   },
   {
    "mi": 28.25,
    "ref": "21",
    "name": ""
   },
   {
    "mi": 34.75,
    "ref": "27",
    "name": ""
   },
   {
    "mi": 37,
    "ref": "30",
    "name": ""
   },
   {
    "mi": 44.75,
    "ref": "36A-B",
    "name": ""
   },
   {
    "mi": 47,
    "ref": "39",
    "name": ""
   },
   {
    "mi": 49.75,
    "ref": "42",
    "name": ""
   },
   {
    "mi": 53.25,
    "ref": "46",
    "name": ""
   },
   {
    "mi": 55.75,
    "ref": "48",
    "name": ""
   },
   {
    "mi": 59.75,
    "ref": "52",
    "name": ""
   },
   {
    "mi": 66.75,
    "ref": "59",
    "name": ""
   },
   {
    "mi": 70.5,
    "ref": "63",
    "name": ""
   },
   {
    "mi": 75.5,
    "ref": "68",
    "name": ""
   },
   {
    "mi": 80,
    "ref": "72",
    "name": ""
   },
   {
    "mi": 82.5,
    "ref": "74",
    "name": ""
   },
   {
    "mi": 85,
    "ref": "77",
    "name": ""
   },
   {
    "mi": 88.25,
    "ref": "81",
    "name": ""
   },
   {
    "mi": 90.5,
    "ref": "82",
    "name": ""
   },
   {
    "mi": 95.5,
    "ref": "88",
    "name": ""
   },
   {
    "mi": 102.25,
    "ref": "95",
    "name": ""
   },
   {
    "mi": 106.25,
    "ref": "99",
    "name": ""
   },
   {
    "mi": 108.25,
    "ref": "101",
    "name": ""
   },
   {
    "mi": 110.5,
    "ref": "102",
    "name": ""
   },
   {
    "mi": 113.25,
    "ref": "105B",
    "name": ""
   },
   {
    "mi": 115.25,
    "ref": "108",
    "name": ""
   },
   {
    "mi": 118.75,
    "ref": "111",
    "name": ""
   },
   {
    "mi": 121.25,
    "ref": "114",
    "name": ""
   },
   {
    "mi": 123.75,
    "ref": "116",
    "name": ""
   },
   {
    "mi": 125.75,
    "ref": "118",
    "name": ""
   },
   {
    "mi": 127.75,
    "ref": "120A-B",
    "name": ""
   },
   {
    "mi": 129.75,
    "ref": "122A",
    "name": ""
   },
   {
    "mi": 132.25,
    "ref": "124",
    "name": ""
   },
   {
    "mi": 135.25,
    "ref": "127",
    "name": ""
   },
   {
    "mi": 138.5,
    "ref": "130",
    "name": ""
   },
   {
    "mi": 141.5,
    "ref": "133",
    "name": ""
   },
   {
    "mi": 143.75,
    "ref": "136",
    "name": ""
   },
   {
    "mi": 149,
    "ref": "142A",
    "name": ""
   },
   {
    "mi": 153.75,
    "ref": "147",
    "name": ""
   },
   {
    "mi": 156,
    "ref": "149",
    "name": ""
   },
   {
    "mi": 158.75,
    "ref": "151",
    "name": ""
   }
  ],
  "rivers": [
   {
    "mi": 6.55,
    "name": "North Portland Harbor",
    "len": 0.16
   },
   {
    "mi": 7.34,
    "name": "Columbia River",
    "len": 0.5
   },
   {
    "mi": 13.72,
    "name": "Salmon Creek",
    "len": 0.16
   },
   {
    "mi": 25.7,
    "name": "East Fork Lewis River",
    "len": 0.16
   },
   {
    "mi": 27.33,
    "name": "Lewis River",
    "len": 0.16
   },
   {
    "mi": 39.21,
    "name": "Kalama River",
    "len": 0.16
   },
   {
    "mi": 46.73,
    "name": "Coweeman River",
    "len": 0.16
   },
   {
    "mi": 59.14,
    "name": "Toutle River",
    "len": 0.16
   },
   {
    "mi": 66.57,
    "name": "Cowlitz River",
    "len": 0.5
   },
   {
    "mi": 79.66,
    "name": "Newaukum River",
    "len": 0.16
   },
   {
    "mi": 89.71,
    "name": "Skookumchuck River",
    "len": 0.16
   },
   {
    "mi": 111.92,
    "name": "Deschutes River",
    "len": 0.16
   },
   {
    "mi": 122.26,
    "name": "Nisqually River",
    "len": 0.16
   },
   {
    "mi": 142.66,
    "name": "Puyallup River",
    "len": 0.16
   }
  ],
  "overpasses": [
   {
    "mi": 2,
    "name": ""
   },
   {
    "mi": 3.14,
    "name": "North Alberta Street"
   },
   {
    "mi": 4.4,
    "name": "North Lombard Street"
   },
   {
    "mi": 8.19,
    "name": "East Evergreen Boulevard"
   },
   {
    "mi": 9.37,
    "name": "East 33rd Street"
   },
   {
    "mi": 10.99,
    "name": "Northeast 63rd Street"
   },
   {
    "mi": 14.33,
    "name": "Northeast 129th Street"
   },
   {
    "mi": 17.89,
    "name": "Northeast 199th Street"
   },
   {
    "mi": 19,
    "name": ""
   },
   {
    "mi": 21.52,
    "name": "Pioneer Street"
   },
   {
    "mi": 24.14,
    "name": "Northwest 319th Street"
   },
   {
    "mi": 37.99,
    "name": "Oak Street"
   },
   {
    "mi": 47.78,
    "name": "Mount Brynion Street"
   },
   {
    "mi": 50.06,
    "name": "Lexington Bridge Drive"
   },
   {
    "mi": 53.54,
    "name": "Headquarters Road"
   },
   {
    "mi": 56.57,
    "name": "Powell Road"
   },
   {
    "mi": 60.06,
    "name": "Barnes Drive"
   },
   {
    "mi": 64.74,
    "name": "Rogers Road"
   },
   {
    "mi": 68.32,
    "name": "Toledo-Vader Road"
   },
   {
    "mi": 70.82,
    "name": ""
   },
   {
    "mi": 73.78,
    "name": "Park Road"
   },
   {
    "mi": 75.82,
    "name": ""
   },
   {
    "mi": 78.45,
    "name": "Main Avenue"
   },
   {
    "mi": 82.11,
    "name": "Labree Road"
   },
   {
    "mi": 83.96,
    "name": "Southwest Parkland Drive"
   },
   {
    "mi": 85.37,
    "name": "West Main Street"
   },
   {
    "mi": 86.48,
    "name": "Northwest Chamber of Commerce "
   },
   {
    "mi": 88.73,
    "name": "Airport Road Overpass"
   },
   {
    "mi": 93.73,
    "name": "216th Avenue Southwest"
   },
   {
    "mi": 95.74,
    "name": ""
   },
   {
    "mi": 97.21,
    "name": "183rd Avenue Southwest"
   },
   {
    "mi": 104.59,
    "name": "113th Avenue Southwest"
   },
   {
    "mi": 106.65,
    "name": "93rd Avenue Southwest"
   },
   {
    "mi": 108.67,
    "name": "Tumwater Boulevard"
   },
   {
    "mi": 110.16,
    "name": "Trosper Road Southwest"
   },
   {
    "mi": 111.36,
    "name": "Custer Way Southwest"
   },
   {
    "mi": 113.05,
    "name": "Eastside Street Southeast"
   },
   {
    "mi": 115.75,
    "name": "Sleater Kinney Road Southeast"
   },
   {
    "mi": 117.76,
    "name": "Carpenter Road Northeast"
   },
   {
    "mi": 119.29,
    "name": "Marvin Road Northeast"
   },
   {
    "mi": 120.43,
    "name": "Meridian Road Northeast"
   },
   {
    "mi": 124.04,
    "name": "Mounts Road Southwest"
   },
   {
    "mi": 125.29,
    "name": "Center Drive"
   },
   {
    "mi": 129.98,
    "name": "Freedom Way"
   }
  ],
  "fuel": [
   {
    "mi": 5.8,
    "name": "Chevron"
   },
   {
    "mi": 6.8,
    "name": "Chevron"
   },
   {
    "mi": 11,
    "name": "7-Eleven"
   },
   {
    "mi": 14.5,
    "name": "Safeway Fuel Station"
   },
   {
    "mi": 17,
    "name": "Chevron"
   },
   {
    "mi": 21.5,
    "name": "76"
   },
   {
    "mi": 24,
    "name": "Chevron"
   },
   {
    "mi": 28.5,
    "name": "Chevron"
   },
   {
    "mi": 30,
    "name": "Chevron"
   },
   {
    "mi": 35.5,
    "name": "Shell"
   },
   {
    "mi": 37.3,
    "name": "Chevron"
   },
   {
    "mi": 47,
    "name": "Safeway Fuel Station"
   },
   {
    "mi": 57.3,
    "name": "Chevron"
   },
   {
    "mi": 60,
    "name": "Space Age"
   },
   {
    "mi": 64.8,
    "name": "Texaco"
   },
   {
    "mi": 66.8,
    "name": "Chevron"
   },
   {
    "mi": 70.8,
    "name": "Shell"
   },
   {
    "mi": 75.8,
    "name": "76"
   },
   {
    "mi": 78.5,
    "name": "76"
   },
   {
    "mi": 80,
    "name": "Arco"
   },
   {
    "mi": 83.8,
    "name": "Chevron"
   },
   {
    "mi": 86.5,
    "name": "Chevron"
   },
   {
    "mi": 89,
    "name": "Shell"
   },
   {
    "mi": 90,
    "name": "Arco"
   },
   {
    "mi": 95,
    "name": "24 Hour CFN - End of t"
   },
   {
    "mi": 104.5,
    "name": "Chevron"
   },
   {
    "mi": 106.5,
    "name": "Flying J"
   },
   {
    "mi": 109.8,
    "name": "Costco Gasoline"
   },
   {
    "mi": 114.8,
    "name": "Chevron"
   },
   {
    "mi": 119.3,
    "name": "Chevron"
   },
   {
    "mi": 121.3,
    "name": "Chevron"
   },
   {
    "mi": 126.3,
    "name": "76"
   },
   {
    "mi": 130,
    "name": "Chevron"
   },
   {
    "mi": 132,
    "name": "Arco"
   },
   {
    "mi": 134.8,
    "name": "76"
   },
   {
    "mi": 136.3,
    "name": "76"
   },
   {
    "mi": 138,
    "name": "Shell"
   },
   {
    "mi": 142,
    "name": "76"
   },
   {
    "mi": 143.3,
    "name": "Arco"
   },
   {
    "mi": 148.8,
    "name": "Chevron"
   },
   {
    "mi": 151,
    "name": "76"
   },
   {
    "mi": 154,
    "name": "Chevron"
   },
   {
    "mi": 156.8,
    "name": "Shell"
   },
   {
    "mi": 158.3,
    "name": "76"
   },
   {
    "mi": 159.5,
    "name": "76"
   },
   {
    "mi": 163.3,
    "name": "76"
   }
  ],
  "landmarks": [
   {
    "mi": 112.4,
    "kind": "capitol",
    "side": -1,
    "off": 3.6,
    "name": "Washington State Capitol"
   },
   {
    "mi": 141.2,
    "kind": "dome",
    "side": 1,
    "off": 2.6,
    "name": "Tacoma Dome"
   }
  ],
  "curves": [
   68,
   21,
   1,
   -3,
   -2,
   13,
   13,
   -3,
   -15,
   -5,
   9,
   5,
   -1,
   -8,
   -10,
   -3,
   -1,
   0,
   -1,
   -2,
   -2,
   -1,
   0,
   1,
   -6,
   -10,
   4,
   7,
   0,
   -6,
   -12,
   -7,
   2,
   8,
   5,
   5,
   7,
   3,
   2,
   3,
   6,
   3,
   -9,
   -9,
   -2,
   6,
   10,
   4,
   6,
   7,
   0,
   -2,
   0,
   -7,
   -15,
   -8,
   1,
   4,
   14,
   15,
   -2,
   -5,
   2,
   3,
   2,
   -1,
   -3,
   -2,
   0,
   2,
   2,
   -4,
   -5,
   -1,
   0,
   -4,
   -12,
   -13,
   -2,
   -1,
   -7,
   -2,
   -2,
   1,
   25,
   27,
   -3,
   -13,
   1,
   -1,
   -11,
   -6,
   1,
   4,
   15,
   19,
   7,
   0,
   -2,
   -5,
   -3,
   2,
   5,
   0,
   -6,
   -3,
   0,
   5,
   7,
   -4,
   1,
   26,
   27,
   4,
   -6,
   -4,
   -4,
   6,
   8,
   3,
   -2,
   -10,
   -1,
   6,
   0,
   -6,
   -5,
   1,
   -4,
   -8,
   -1,
   3,
   0,
   -6,
   -14,
   -18,
   -13,
   -4,
   25,
   43,
   14,
   3,
   7,
   0,
   -21,
   -32,
   -9,
   -2,
   -9,
   -2,
   -2,
   -7,
   -4,
   5,
   0,
   -6,
   1,
   17,
   11,
   -10,
   -15,
   -4,
   -4,
   -18,
   -6,
   7,
   -3,
   -6,
   9,
   15,
   -4,
   -24,
   -31
  ],
  "elevFt": [
   43,
   52,
   49,
   203,
   167,
   69,
   20,
   36,
   62,
   180,
   95,
   187,
   207,
   184,
   151,
   194,
   246,
   292,
   289,
   223,
   233,
   262,
   269,
   272,
   266,
   177,
   157,
   89,
   33,
   26,
   43,
   39,
   66,
   56,
   102,
   62,
   52,
   39,
   26,
   20,
   49,
   79,
   26,
   20,
   20,
   66,
   23,
   23,
   72,
   112,
   49,
   56,
   62,
   56,
   92,
   49,
   141,
   112,
   59,
   95,
   85,
   276,
   374,
   315,
   187,
   167,
   190,
   108,
   262,
   269,
   295,
   371,
   505,
   472,
   476,
   522,
   479,
   476,
   348,
   279,
   236,
   233,
   210,
   187,
   177,
   187,
   174,
   167,
   171,
   177,
   190,
   203,
   184,
   180,
   174,
   174,
   180,
   197,
   197,
   213,
   259,
   292,
   230,
   266,
   187,
   194,
   226,
   200,
   200,
   217,
   174,
   184,
   75,
   49,
   190,
   184,
   213,
   118,
   180,
   217,
   253,
   75,
   36,
   62,
   184,
   243,
   259,
   289,
   272,
   272,
   266,
   272,
   282,
   272,
   282,
   305,
   299,
   308,
   331,
   344,
   299,
   148,
   59,
   16,
   16,
   20,
   20,
   95,
   223,
   312,
   377,
   453,
   433,
   407,
   397,
   374,
   377,
   410,
   387,
   358,
   292,
   144,
   82,
   72,
   98,
   20,
   69,
   66,
   108,
   108,
   36,
   43,
   131,
   233
  ],
  "geo": [
   [
    -122.6765,
    45.5231
   ],
   [
    -122.6853,
    45.5229
   ],
   [
    -122.6867,
    45.5264
   ],
   [
    -122.6867,
    45.5346
   ],
   [
    -122.6762,
    45.5442
   ],
   [
    -122.6786,
    45.5823
   ],
   [
    -122.6844,
    45.5977
   ],
   [
    -122.6812,
    45.6077
   ],
   [
    -122.662,
    45.6367
   ],
   [
    -122.6617,
    45.6502
   ],
   [
    -122.6672,
    45.6653
   ],
   [
    -122.6639,
    45.6875
   ],
   [
    -122.6529,
    45.7096
   ],
   [
    -122.6549,
    45.7255
   ],
   [
    -122.6765,
    45.7957
   ],
   [
    -122.7074,
    45.8682
   ],
   [
    -122.7305,
    45.886
   ],
   [
    -122.7589,
    45.9318
   ],
   [
    -122.8081,
    45.9634
   ],
   [
    -122.8428,
    46.0006
   ],
   [
    -122.8666,
    46.061
   ],
   [
    -122.8664,
    46.0799
   ],
   [
    -122.8696,
    46.0893
   ],
   [
    -122.8894,
    46.1228
   ],
   [
    -122.8984,
    46.1294
   ],
   [
    -122.8974,
    46.1441
   ],
   [
    -122.9044,
    46.1721
   ],
   [
    -122.8926,
    46.1979
   ],
   [
    -122.8835,
    46.253
   ],
   [
    -122.91,
    46.2987
   ],
   [
    -122.9149,
    46.3181
   ],
   [
    -122.9085,
    46.331
   ],
   [
    -122.9058,
    46.3545
   ],
   [
    -122.9079,
    46.3664
   ],
   [
    -122.9002,
    46.3965
   ],
   [
    -122.8895,
    46.4088
   ],
   [
    -122.8911,
    46.4211
   ],
   [
    -122.8836,
    46.4737
   ],
   [
    -122.8766,
    46.4946
   ],
   [
    -122.8766,
    46.5643
   ],
   [
    -122.8831,
    46.5782
   ],
   [
    -122.9088,
    46.6082
   ],
   [
    -122.9519,
    46.6422
   ],
   [
    -122.9772,
    46.6569
   ],
   [
    -122.9805,
    46.6694
   ],
   [
    -122.9718,
    46.68
   ],
   [
    -122.9697,
    46.6932
   ],
   [
    -122.9754,
    46.712
   ],
   [
    -122.9753,
    46.737
   ],
   [
    -123.0102,
    46.7965
   ],
   [
    -122.9724,
    46.8604
   ],
   [
    -122.96,
    46.8987
   ],
   [
    -122.9466,
    46.9216
   ],
   [
    -122.9301,
    46.9764
   ],
   [
    -122.9067,
    47.0093
   ],
   [
    -122.9058,
    47.0218
   ],
   [
    -122.8902,
    47.034
   ],
   [
    -122.8219,
    47.0471
   ],
   [
    -122.8055,
    47.0568
   ],
   [
    -122.7136,
    47.0681
   ],
   [
    -122.6753,
    47.0814
   ],
   [
    -122.5848,
    47.1052
   ],
   [
    -122.485,
    47.1583
   ],
   [
    -122.468,
    47.1745
   ],
   [
    -122.4623,
    47.1906
   ],
   [
    -122.4633,
    47.2259
   ],
   [
    -122.4606,
    47.2294
   ],
   [
    -122.3951,
    47.2413
   ],
   [
    -122.3419,
    47.2411
   ],
   [
    -122.335,
    47.244
   ],
   [
    -122.33,
    47.2572
   ],
   [
    -122.3095,
    47.2808
   ],
   [
    -122.2952,
    47.3202
   ],
   [
    -122.2926,
    47.3442
   ],
   [
    -122.2963,
    47.3576
   ],
   [
    -122.29,
    47.3842
   ],
   [
    -122.2918,
    47.4081
   ],
   [
    -122.2874,
    47.4199
   ],
   [
    -122.2704,
    47.4326
   ],
   [
    -122.2634,
    47.4591
   ],
   [
    -122.2717,
    47.4799
   ],
   [
    -122.2645,
    47.491
   ],
   [
    -122.2873,
    47.5155
   ],
   [
    -122.2966,
    47.5356
   ],
   [
    -122.3207,
    47.558
   ],
   [
    -122.3203,
    47.597
   ],
   [
    -122.3309,
    47.6083
   ],
   [
    -122.3321,
    47.6063
   ]
  ]
 },
 {
  "id": "i15-la-lv",
  "name": "Neon Express",
  "highway": "I-15 NORTH",
  "shield": "15",
  "from": "la",
  "to": "vegas",
  "region": "desert",
  "startHour": 17,
  "blurb": "LA to Las Vegas on the real I-15 — up the Cajon Pass, across the Mojave, into the lights after dark.",
  "miles": 270,
  "par": 2.85,
  "towns": [
   {
    "mi": 37,
    "name": "Rancho Cucamonga"
   },
   {
    "mi": 67,
    "name": "Cajon Pass"
   },
   {
    "mi": 84,
    "name": "Victorville"
   },
   {
    "mi": 114,
    "name": "Barstow"
   },
   {
    "mi": 177,
    "name": "Baker"
   },
   {
    "mi": 210,
    "name": "Mountain Pass"
   },
   {
    "mi": 226,
    "name": "Primm"
   },
   {
    "mi": 239,
    "name": "Jean"
   }
  ],
  "exits": [
   {
    "mi": 2.75,
    "ref": "19B",
    "name": ""
   },
   {
    "mi": 4.75,
    "ref": "21",
    "name": ""
   },
   {
    "mi": 6.75,
    "ref": "23A",
    "name": ""
   },
   {
    "mi": 9,
    "ref": "25A",
    "name": ""
   },
   {
    "mi": 12.5,
    "ref": "29A",
    "name": ""
   },
   {
    "mi": 14.5,
    "ref": "31B",
    "name": ""
   },
   {
    "mi": 16.75,
    "ref": "33",
    "name": ""
   },
   {
    "mi": 19.75,
    "ref": "36",
    "name": ""
   },
   {
    "mi": 21.75,
    "ref": "37B",
    "name": ""
   },
   {
    "mi": 23.75,
    "ref": "40",
    "name": ""
   },
   {
    "mi": 25.75,
    "ref": "42B",
    "name": ""
   },
   {
    "mi": 27.75,
    "ref": "44",
    "name": ""
   },
   {
    "mi": 31,
    "ref": "47",
    "name": ""
   },
   {
    "mi": 33.75,
    "ref": "50",
    "name": ""
   },
   {
    "mi": 36.75,
    "ref": "53",
    "name": ""
   },
   {
    "mi": 39.5,
    "ref": "56",
    "name": ""
   },
   {
    "mi": 42,
    "ref": "109B",
    "name": ""
   },
   {
    "mi": 44.25,
    "ref": "112",
    "name": ""
   },
   {
    "mi": 46.25,
    "ref": "113",
    "name": ""
   },
   {
    "mi": 48.75,
    "ref": "116",
    "name": ""
   },
   {
    "mi": 51.75,
    "ref": "119",
    "name": ""
   },
   {
    "mi": 53.75,
    "ref": "122",
    "name": ""
   },
   {
    "mi": 56.5,
    "ref": "124",
    "name": ""
   },
   {
    "mi": 61.5,
    "ref": "129",
    "name": ""
   },
   {
    "mi": 68.25,
    "ref": "138",
    "name": ""
   },
   {
    "mi": 70.75,
    "ref": "140",
    "name": ""
   },
   {
    "mi": 73.75,
    "ref": "143",
    "name": ""
   },
   {
    "mi": 77.25,
    "ref": "147",
    "name": ""
   },
   {
    "mi": 80.75,
    "ref": "150",
    "name": ""
   },
   {
    "mi": 83,
    "ref": "153A",
    "name": ""
   },
   {
    "mi": 87.75,
    "ref": "157",
    "name": ""
   },
   {
    "mi": 91.5,
    "ref": "161",
    "name": ""
   },
   {
    "mi": 95.75,
    "ref": "165",
    "name": ""
   },
   {
    "mi": 100.5,
    "ref": "169",
    "name": ""
   },
   {
    "mi": 108.5,
    "ref": "178",
    "name": ""
   },
   {
    "mi": 110.5,
    "ref": "179",
    "name": ""
   },
   {
    "mi": 113.25,
    "ref": "183",
    "name": ""
   },
   {
    "mi": 117.25,
    "ref": "186",
    "name": ""
   },
   {
    "mi": 119.25,
    "ref": "189",
    "name": ""
   },
   {
    "mi": 121.5,
    "ref": "191",
    "name": ""
   },
   {
    "mi": 126,
    "ref": "196",
    "name": ""
   },
   {
    "mi": 128.75,
    "ref": "198",
    "name": ""
   },
   {
    "mi": 136,
    "ref": "206",
    "name": ""
   },
   {
    "mi": 143.25,
    "ref": "213",
    "name": ""
   },
   {
    "mi": 147,
    "ref": "217",
    "name": ""
   },
   {
    "mi": 151.25,
    "ref": "221",
    "name": ""
   },
   {
    "mi": 160,
    "ref": "230",
    "name": ""
   },
   {
    "mi": 164.5,
    "ref": "233",
    "name": ""
   }
  ],
  "rivers": [
   {
    "mi": 11.66,
    "name": "Rio Hondo",
    "len": 0.16
   },
   {
    "mi": 14.34,
    "name": "San Gabriel River",
    "len": 0.16
   },
   {
    "mi": 52.51,
    "name": "Lytle Creek",
    "len": 0.16
   },
   {
    "mi": 55.35,
    "name": "Cajon Wash",
    "len": 0.16
   },
   {
    "mi": 74.31,
    "name": "California Aqueduct",
    "len": 0.16
   },
   {
    "mi": 83.87,
    "name": "Mojave River",
    "len": 0.16
   }
  ],
  "overpasses": [
   {
    "mi": 2.02,
    "name": "North State Street"
   },
   {
    "mi": 4.83,
    "name": ""
   },
   {
    "mi": 7.78,
    "name": "Almansor Street Overpass"
   },
   {
    "mi": 14.99,
    "name": "Athol Street"
   },
   {
    "mi": 21.44,
    "name": "South Barranca Avenue"
   },
   {
    "mi": 25.87,
    "name": ""
   },
   {
    "mi": 27.08,
    "name": "Fairplex Drive"
   },
   {
    "mi": 34.6,
    "name": "South San Antonio Avenue"
   },
   {
    "mi": 37.77,
    "name": "North Vineyard Avenue"
   },
   {
    "mi": 39.83,
    "name": "Haven Avenue"
   },
   {
    "mi": 47.31,
    "name": ""
   },
   {
    "mi": 48.82,
    "name": "Beech Avenue"
   },
   {
    "mi": 50.25,
    "name": "Duncan Canyon Road"
   },
   {
    "mi": 63.16,
    "name": ""
   },
   {
    "mi": 68.57,
    "name": "Oak Hill Road"
   },
   {
    "mi": 70.34,
    "name": "Ranchero Road"
   },
   {
    "mi": 71.75,
    "name": ""
   },
   {
    "mi": 73.97,
    "name": "Main Street"
   },
   {
    "mi": 77.56,
    "name": "Bear Valley Road"
   },
   {
    "mi": 78.76,
    "name": "Nisqualli Road"
   },
   {
    "mi": 80.47,
    "name": "Palmdale Road"
   },
   {
    "mi": 81.99,
    "name": "Mojave Drive"
   },
   {
    "mi": 84.37,
    "name": "Stoddard Wells Road"
   },
   {
    "mi": 89.2,
    "name": "Quarry Road"
   },
   {
    "mi": 91.8,
    "name": "Dale Evans Parkway"
   },
   {
    "mi": 95.94,
    "name": "Wild Wash Road"
   },
   {
    "mi": 100.14,
    "name": "Hodge Road"
   },
   {
    "mi": 108.78,
    "name": "Lenwood Road"
   },
   {
    "mi": 113.52,
    "name": "Barstow Road"
   },
   {
    "mi": 114.93,
    "name": "East Main Street"
   },
   {
    "mi": 116.87,
    "name": ""
   },
   {
    "mi": 119.56,
    "name": "Fort Irwin Road"
   },
   {
    "mi": 124.61,
    "name": "Calico Road"
   },
   {
    "mi": 126.34,
    "name": "East Yermo Road"
   },
   {
    "mi": 128.44,
    "name": "Minneola Road"
   },
   {
    "mi": 131.76,
    "name": "Hacienda Road"
   },
   {
    "mi": 136.35,
    "name": "Harvard Road"
   },
   {
    "mi": 139.44,
    "name": "Alvord Mountain Road"
   },
   {
    "mi": 143.57,
    "name": "Field Road"
   },
   {
    "mi": 151.53,
    "name": "Afton Canyon Road"
   },
   {
    "mi": 164.15,
    "name": "Rasor Road"
   },
   {
    "mi": 170.1,
    "name": "Zzyzx Road"
   },
   {
    "mi": 176.51,
    "name": "Kelbaker Road"
   },
   {
    "mi": 178.41,
    "name": ""
   }
  ],
  "fuel": [
   {
    "mi": 7.5,
    "name": "76"
   },
   {
    "mi": 9.3,
    "name": ""
   },
   {
    "mi": 11.5,
    "name": "Arco"
   },
   {
    "mi": 15.8,
    "name": "Chevron"
   },
   {
    "mi": 17,
    "name": "Chevron"
   },
   {
    "mi": 18.8,
    "name": "76"
   },
   {
    "mi": 20,
    "name": "Mobil"
   },
   {
    "mi": 21,
    "name": "76"
   },
   {
    "mi": 22,
    "name": "ARCO Grand Carwash"
   },
   {
    "mi": 29,
    "name": "Chevron"
   },
   {
    "mi": 31.3,
    "name": "Chevron"
   },
   {
    "mi": 32.8,
    "name": "Costco Gasoline"
   },
   {
    "mi": 36.5,
    "name": "Valero"
   },
   {
    "mi": 38.8,
    "name": "Mobil"
   },
   {
    "mi": 40.8,
    "name": ""
   },
   {
    "mi": 42.3,
    "name": "Chevron"
   },
   {
    "mi": 44.5,
    "name": "Chevron"
   },
   {
    "mi": 46,
    "name": "Speedway"
   },
   {
    "mi": 52,
    "name": "Arco"
   },
   {
    "mi": 63,
    "name": "Chevron"
   },
   {
    "mi": 68.5,
    "name": "Chevron"
   },
   {
    "mi": 70.5,
    "name": "76"
   },
   {
    "mi": 72.3,
    "name": "Flying J"
   },
   {
    "mi": 74,
    "name": "Chevron"
   },
   {
    "mi": 77.5,
    "name": "G & M"
   },
   {
    "mi": 78.8,
    "name": "Maverik"
   },
   {
    "mi": 80.3,
    "name": "Arco"
   },
   {
    "mi": 83.5,
    "name": "Arco"
   },
   {
    "mi": 84.5,
    "name": "Mobil"
   },
   {
    "mi": 108.5,
    "name": "Arco"
   },
   {
    "mi": 113.5,
    "name": "Food 4 Less"
   },
   {
    "mi": 115,
    "name": "Barstow Fuel 76"
   },
   {
    "mi": 121.8,
    "name": "76"
   },
   {
    "mi": 124.8,
    "name": "EddieWorld"
   },
   {
    "mi": 128.5,
    "name": "Express Gas"
   },
   {
    "mi": 136.5,
    "name": ""
   },
   {
    "mi": 164.3,
    "name": "Shell"
   },
   {
    "mi": 176.3,
    "name": "Mobil"
   },
   {
    "mi": 221.3,
    "name": "Chevron"
   },
   {
    "mi": 226,
    "name": "Flying J"
   },
   {
    "mi": 238.5,
    "name": "Chevron"
   },
   {
    "mi": 263.3,
    "name": "Standard"
   }
  ],
  "landmarks": [
   {
    "mi": 177.3,
    "kind": "thermometer",
    "side": -1,
    "off": 2.2,
    "name": "World's Tallest Thermometer"
   },
   {
    "mi": 219.5,
    "kind": "solar",
    "side": -1,
    "off": 5.5,
    "name": "Ivanpah Solar Towers"
   },
   {
    "mi": 226.2,
    "kind": "casino",
    "side": -1,
    "off": 2.8,
    "name": "Primm casino & coaster"
   }
  ],
  "curves": [
   47,
   15,
   -14,
   -22,
   -8,
   11,
   14,
   5,
   0,
   0,
   3,
   3,
   -2,
   -5,
   -5,
   -2,
   3,
   4,
   2,
   0,
   2,
   1,
   2,
   4,
   -12,
   -13,
   9,
   4,
   -15,
   -3,
   12,
   2,
   -4,
   5,
   13,
   17,
   4,
   -13,
   -13,
   -3,
   -22,
   -44,
   -11,
   21,
   10,
   0,
   0,
   0,
   0,
   3,
   2,
   -2,
   -7,
   -15,
   -26,
   -32,
   -18,
   10,
   23,
   6,
   -11,
   -15,
   2,
   33,
   44,
   27,
   -11,
   -23,
   -3,
   3,
   0,
   -1,
   -1,
   0,
   0,
   0,
   0,
   -1,
   -4,
   -6,
   -4,
   11,
   14,
   0,
   -5,
   -1,
   -1,
   -1,
   0,
   0,
   -5,
   -9,
   -12,
   -5,
   11,
   9,
   3,
   7,
   4,
   3,
   4,
   1,
   0,
   0,
   -8,
   -16,
   -8,
   0,
   8,
   15,
   18,
   21,
   12,
   -10,
   -19,
   3,
   24,
   14,
   0,
   -6,
   -6,
   -4,
   -2,
   0,
   3,
   2,
   -5,
   -4,
   0,
   -1,
   -5,
   -7,
   -3,
   1,
   0,
   0,
   0,
   0,
   0,
   0,
   1,
   2,
   1,
   0,
   0,
   0,
   -4,
   -7,
   -4,
   0,
   0,
   6,
   14,
   9,
   4,
   1,
   -10,
   -5,
   6,
   -4,
   -13,
   -6,
   -5,
   -9,
   -4,
   0,
   0,
   3,
   14,
   13,
   -12,
   -21,
   -8,
   1,
   7,
   13,
   4,
   -2,
   2,
   2,
   0,
   0,
   0,
   0,
   0,
   0,
   2,
   6,
   6,
   2,
   0,
   1,
   2,
   1,
   -2,
   -3,
   -1,
   0,
   -1,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   5,
   15,
   14,
   0,
   -9,
   -3,
   14,
   -2,
   -36,
   -31,
   -12,
   -3,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   -3,
   -6,
   -3,
   0,
   0,
   2,
   4,
   2,
   0,
   4,
   7,
   4,
   0,
   0,
   0,
   2,
   5,
   5,
   2,
   0,
   0,
   -1,
   -5,
   -5,
   -2,
   0,
   -7,
   -14,
   -7,
   0,
   -1,
   -1,
   -1,
   0,
   0,
   0,
   0,
   0,
   0,
   9,
   19,
   3,
   1,
   56,
   114
  ],
  "elevFt": [
   299,
   279,
   325,
   358,
   410,
   377,
   440,
   427,
   390,
   312,
   292,
   259,
   276,
   295,
   312,
   315,
   348,
   358,
   381,
   413,
   459,
   495,
   571,
   699,
   935,
   906,
   814,
   827,
   850,
   932,
   994,
   1033,
   1070,
   1145,
   1168,
   1155,
   1135,
   1070,
   994,
   981,
   984,
   994,
   1050,
   1115,
   1181,
   1243,
   1302,
   1352,
   1453,
   1558,
   1693,
   1870,
   2011,
   2005,
   2037,
   2080,
   2260,
   2457,
   2703,
   2894,
   2858,
   2959,
   2992,
   3097,
   3304,
   3547,
   3806,
   4072,
   4190,
   4045,
   3927,
   3802,
   3707,
   3609,
   3504,
   3402,
   3304,
   3209,
   3130,
   3045,
   2982,
   2949,
   2917,
   2831,
   2703,
   2812,
   2871,
   2904,
   2979,
   3077,
   3166,
   3173,
   3169,
   3219,
   3176,
   3031,
   2953,
   2956,
   2913,
   2913,
   2822,
   2753,
   2694,
   2661,
   2615,
   2602,
   2598,
   2477,
   2395,
   2408,
   2431,
   2333,
   2290,
   2434,
   2290,
   2096,
   2077,
   2205,
   2293,
   2251,
   2057,
   1962,
   1965,
   1955,
   1942,
   1929,
   1929,
   1952,
   1923,
   1883,
   1880,
   1883,
   1854,
   1847,
   1831,
   1821,
   1808,
   1795,
   1785,
   1772,
   1759,
   1745,
   1808,
   1893,
   1909,
   1857,
   1814,
   1759,
   1726,
   1706,
   1696,
   1683,
   1798,
   1775,
   1650,
   1565,
   1549,
   1358,
   1184,
   1099,
   1102,
   1115,
   1188,
   1319,
   1483,
   1486,
   1463,
   1388,
   1329,
   1270,
   1201,
   1171,
   1138,
   1066,
   965,
   928,
   922,
   951,
   1024,
   1115,
   1240,
   1375,
   1522,
   1686,
   1857,
   2044,
   2264,
   2438,
   2635,
   2864,
   3091,
   3314,
   3540,
   3747,
   3947,
   4068,
   4042,
   3940,
   3848,
   3776,
   3727,
   3688,
   3698,
   3766,
   3871,
   4003,
   4147,
   4308,
   4459,
   4567,
   4698,
   4642,
   4465,
   4252,
   4045,
   3763,
   3494,
   3192,
   2943,
   2789,
   2690,
   2638,
   2608,
   2605,
   2605,
   2608,
   2608,
   2638,
   2631,
   2625,
   2621,
   2625,
   2635,
   2641,
   2694,
   2746,
   2795,
   2838,
   2861,
   2871,
   2940,
   3025,
   3054,
   3054,
   3071,
   3114,
   3117,
   3140,
   3035,
   2927,
   2838,
   2749,
   2654,
   2582,
   2467,
   2382,
   2306,
   2280,
   2274,
   2270,
   2267,
   2244,
   2201,
   2162,
   2129,
   2136,
   2096,
   2057,
   2047,
   2044,
   2018
  ],
  "geo": [
   [
    -118.2436,
    34.0523
   ],
   [
    -118.2405,
    34.0554
   ],
   [
    -118.2248,
    34.0524
   ],
   [
    -118.2186,
    34.0551
   ],
   [
    -118.1854,
    34.0553
   ],
   [
    -118.1438,
    34.0712
   ],
   [
    -118.0537,
    34.0722
   ],
   [
    -118.0084,
    34.0639
   ],
   [
    -117.9406,
    34.0723
   ],
   [
    -117.872,
    34.0717
   ],
   [
    -117.813,
    34.0637
   ],
   [
    -117.7892,
    34.0725
   ],
   [
    -117.7609,
    34.0708
   ],
   [
    -117.7334,
    34.0812
   ],
   [
    -117.6998,
    34.0818
   ],
   [
    -117.6829,
    34.0872
   ],
   [
    -117.6409,
    34.0868
   ],
   [
    -117.6029,
    34.0679
   ],
   [
    -117.546,
    34.0673
   ],
   [
    -117.5442,
    34.0903
   ],
   [
    -117.5398,
    34.0993
   ],
   [
    -117.4558,
    34.1694
   ],
   [
    -117.4209,
    34.1936
   ],
   [
    -117.41,
    34.2207
   ],
   [
    -117.4113,
    34.2263
   ],
   [
    -117.4488,
    34.2544
   ],
   [
    -117.4522,
    34.2919
   ],
   [
    -117.4603,
    34.3025
   ],
   [
    -117.4794,
    34.3167
   ],
   [
    -117.4811,
    34.3358
   ],
   [
    -117.4756,
    34.3399
   ],
   [
    -117.4584,
    34.3408
   ],
   [
    -117.4415,
    34.3477
   ],
   [
    -117.4356,
    34.3595
   ],
   [
    -117.3401,
    34.478
   ],
   [
    -117.3245,
    34.5026
   ],
   [
    -117.3106,
    34.5384
   ],
   [
    -117.291,
    34.5516
   ],
   [
    -117.2171,
    34.6453
   ],
   [
    -117.2099,
    34.668
   ],
   [
    -117.2124,
    34.6878
   ],
   [
    -117.1943,
    34.7218
   ],
   [
    -117.1649,
    34.7543
   ],
   [
    -117.099,
    34.8079
   ],
   [
    -117.0814,
    34.8649
   ],
   [
    -117.0628,
    34.8825
   ],
   [
    -117.0092,
    34.8863
   ],
   [
    -116.9834,
    34.9041
   ],
   [
    -116.9707,
    34.9083
   ],
   [
    -116.9249,
    34.9014
   ],
   [
    -116.8979,
    34.901
   ],
   [
    -116.8058,
    34.9108
   ],
   [
    -116.7234,
    34.9279
   ],
   [
    -116.5615,
    34.9998
   ],
   [
    -116.4712,
    35.0325
   ],
   [
    -116.4001,
    35.0784
   ],
   [
    -116.3753,
    35.0837
   ],
   [
    -116.3235,
    35.0873
   ],
   [
    -116.2932,
    35.098
   ],
   [
    -116.2617,
    35.1028
   ],
   [
    -116.2139,
    35.131
   ],
   [
    -116.1544,
    35.1926
   ],
   [
    -116.1218,
    35.2
   ],
   [
    -116.0876,
    35.2541
   ],
   [
    -116.0433,
    35.2854
   ],
   [
    -115.9128,
    35.3673
   ],
   [
    -115.7915,
    35.4025
   ],
   [
    -115.5899,
    35.4733
   ],
   [
    -115.5721,
    35.4746
   ],
   [
    -115.525,
    35.4678
   ],
   [
    -115.5028,
    35.4701
   ],
   [
    -115.4716,
    35.461
   ],
   [
    -115.4529,
    35.4692
   ],
   [
    -115.4478,
    35.4749
   ],
   [
    -115.388,
    35.6144
   ],
   [
    -115.3761,
    35.6833
   ],
   [
    -115.3542,
    35.7449
   ],
   [
    -115.2971,
    35.823
   ],
   [
    -115.2215,
    35.8899
   ],
   [
    -115.1839,
    35.9442
   ],
   [
    -115.1802,
    36.0098
   ],
   [
    -115.1802,
    36.131
   ],
   [
    -115.1614,
    36.1547
   ],
   [
    -115.1569,
    36.1716
   ],
   [
    -115.1446,
    36.1755
   ],
   [
    -115.1384,
    36.1734
   ],
   [
    -115.1399,
    36.1697
   ]
  ]
 },
 {
  "id": "i5-sf-la",
  "name": "The Valley Runner",
  "highway": "I-5 SOUTH",
  "shield": "5",
  "from": "sf",
  "to": "la",
  "region": "plains",
  "startHour": 7,
  "blurb": "San Francisco to LA the trucker's way — over the Altamont, down the long Central Valley, up and over the Grapevine.",
  "miles": 380,
  "par": 4,
  "towns": [
   {
    "mi": 12,
    "name": "Oakland"
   },
   {
    "mi": 43,
    "name": "Livermore"
   },
   {
    "mi": 61,
    "name": "Tracy"
   },
   {
    "mi": 110,
    "name": "Santa Nella"
   },
   {
    "mi": 183,
    "name": "Harris Ranch"
   },
   {
    "mi": 207,
    "name": "Kettleman City"
   },
   {
    "mi": 238,
    "name": "Lost Hills"
   },
   {
    "mi": 256,
    "name": "Buttonwillow"
   },
   {
    "mi": 303,
    "name": "Grapevine"
   },
   {
    "mi": 350,
    "name": "Santa Clarita"
   },
   {
    "mi": 360,
    "name": "San Fernando"
   }
  ],
  "exits": [
   {
    "mi": 4.25,
    "ref": "4A",
    "name": ""
   },
   {
    "mi": 7.25,
    "ref": "8A",
    "name": ""
   },
   {
    "mi": 9.5,
    "ref": "19B",
    "name": ""
   },
   {
    "mi": 12,
    "ref": "22A",
    "name": ""
   },
   {
    "mi": 14.25,
    "ref": "24",
    "name": ""
   },
   {
    "mi": 16.25,
    "ref": "26A",
    "name": ""
   },
   {
    "mi": 19.25,
    "ref": "29B",
    "name": ""
   },
   {
    "mi": 22.25,
    "ref": "32",
    "name": ""
   },
   {
    "mi": 24.75,
    "ref": "34",
    "name": ""
   },
   {
    "mi": 28.5,
    "ref": "39",
    "name": ""
   },
   {
    "mi": 33.5,
    "ref": "44A",
    "name": ""
   },
   {
    "mi": 35.5,
    "ref": "45",
    "name": ""
   },
   {
    "mi": 42.25,
    "ref": "52",
    "name": ""
   },
   {
    "mi": 44.75,
    "ref": "54",
    "name": ""
   },
   {
    "mi": 46.75,
    "ref": "57",
    "name": ""
   },
   {
    "mi": 49,
    "ref": "59",
    "name": ""
   },
   {
    "mi": 53.25,
    "ref": "63",
    "name": ""
   },
   {
    "mi": 56.75,
    "ref": "67",
    "name": ""
   },
   {
    "mi": 62.5,
    "ref": "72",
    "name": ""
   },
   {
    "mi": 65.25,
    "ref": "76",
    "name": ""
   },
   {
    "mi": 71,
    "ref": "446",
    "name": ""
   },
   {
    "mi": 76,
    "ref": "441",
    "name": ""
   },
   {
    "mi": 83.5,
    "ref": "434",
    "name": ""
   },
   {
    "mi": 88.25,
    "ref": "428",
    "name": ""
   },
   {
    "mi": 93.5,
    "ref": "423",
    "name": ""
   },
   {
    "mi": 99,
    "ref": "418",
    "name": ""
   },
   {
    "mi": 110,
    "ref": "407",
    "name": ""
   },
   {
    "mi": 125.25,
    "ref": "391",
    "name": ""
   },
   {
    "mi": 130.75,
    "ref": "386",
    "name": ""
   },
   {
    "mi": 137.5,
    "ref": "379",
    "name": ""
   },
   {
    "mi": 145,
    "ref": "372",
    "name": ""
   },
   {
    "mi": 151.75,
    "ref": "365",
    "name": ""
   },
   {
    "mi": 159.25,
    "ref": "357",
    "name": ""
   },
   {
    "mi": 167.75,
    "ref": "349",
    "name": ""
   },
   {
    "mi": 179.75,
    "ref": "337",
    "name": ""
   },
   {
    "mi": 182.75,
    "ref": "334",
    "name": ""
   },
   {
    "mi": 192.75,
    "ref": "325",
    "name": ""
   },
   {
    "mi": 197.5,
    "ref": "319",
    "name": ""
   },
   {
    "mi": 207.75,
    "ref": "309",
    "name": ""
   },
   {
    "mi": 212,
    "ref": "305",
    "name": ""
   },
   {
    "mi": 229,
    "ref": "288",
    "name": ""
   },
   {
    "mi": 238.25,
    "ref": "278",
    "name": ""
   },
   {
    "mi": 248.75,
    "ref": "268",
    "name": ""
   },
   {
    "mi": 253.5,
    "ref": "263",
    "name": ""
   },
   {
    "mi": 259.25,
    "ref": "257",
    "name": ""
   },
   {
    "mi": 263.75,
    "ref": "253",
    "name": ""
   },
   {
    "mi": 270.25,
    "ref": "246",
    "name": ""
   },
   {
    "mi": 272.5,
    "ref": "244",
    "name": ""
   }
  ],
  "rivers": [
   {
    "mi": 3.6,
    "len": 1.5,
    "name": "San Francisco Bay",
    "style": "suspension"
   },
   {
    "mi": 5.8,
    "len": 2.4,
    "name": "San Francisco Bay",
    "style": "truss"
   },
   {
    "mi": 34.54,
    "name": "Alamo Canal",
    "len": 0.16
   },
   {
    "mi": 62.6,
    "name": "Corral Hollow Creek",
    "len": 0.16
   },
   {
    "mi": 92.7,
    "name": "California Aqueduct",
    "len": 0.16
   },
   {
    "mi": 113.19,
    "name": "California Aqueduct",
    "len": 0.16
   },
   {
    "mi": 181.5,
    "name": "Coalinga Canal",
    "len": 0.16
   },
   {
    "mi": 209.68,
    "name": "California Aqueduct",
    "len": 0.16
   },
   {
    "mi": 240.05,
    "name": "West Side Canal",
    "len": 0.16
   },
   {
    "mi": 266.44,
    "name": "Cross Valley Canal",
    "len": 0.16
   },
   {
    "mi": 269.62,
    "name": "Kern River",
    "len": 0.16
   },
   {
    "mi": 299.12,
    "name": "California Aqueduct",
    "len": 0.16
   },
   {
    "mi": 346.64,
    "name": "Santa Clara River",
    "len": 0.16
   },
   {
    "mi": 361,
    "name": "Pacoima Wash",
    "len": 0.16
   },
   {
    "mi": 370.73,
    "name": "Los Angeles River",
    "len": 0.16
   }
  ],
  "overpasses": [
   {
    "mi": 2.1,
    "name": ""
   },
   {
    "mi": 10.02,
    "name": ""
   },
   {
    "mi": 11.16,
    "name": "Chetwood Street"
   },
   {
    "mi": 12.73,
    "name": "13th Avenue"
   },
   {
    "mi": 14.44,
    "name": "35th Avenue"
   },
   {
    "mi": 17.91,
    "name": "Fontaine Overpass"
   },
   {
    "mi": 21.3,
    "name": "Delane Drive"
   },
   {
    "mi": 22.41,
    "name": "150th Avenue"
   },
   {
    "mi": 28.46,
    "name": "Sunnyslope Avenue"
   },
   {
    "mi": 35.25,
    "name": "Dougherty Road"
   },
   {
    "mi": 37.15,
    "name": "Santa Rita Road"
   },
   {
    "mi": 38.39,
    "name": "Fallon Road"
   },
   {
    "mi": 40.11,
    "name": "Airway Boulevard"
   },
   {
    "mi": 41.91,
    "name": "Portola Avenue"
   },
   {
    "mi": 43.55,
    "name": "Las Colinas Road"
   },
   {
    "mi": 45.4,
    "name": "South Vasco Road"
   },
   {
    "mi": 49.13,
    "name": "Carroll Road"
   },
   {
    "mi": 56.95,
    "name": "Mountain House Parkway"
   },
   {
    "mi": 63.93,
    "name": "South Tracy Boulevard"
   },
   {
    "mi": 66.46,
    "name": "South Chrisman Road"
   },
   {
    "mi": 69.07,
    "name": "Bird Road"
   },
   {
    "mi": 89.74,
    "name": "Davis Road"
   },
   {
    "mi": 93.69,
    "name": "Stuhr Road"
   },
   {
    "mi": 98.32,
    "name": "Pete Miller Road"
   },
   {
    "mi": 101.34,
    "name": "Taglio Road"
   },
   {
    "mi": 103.45,
    "name": "Cottonwood Road"
   },
   {
    "mi": 105.72,
    "name": "Butts Road"
   },
   {
    "mi": 107.87,
    "name": "Whitworth Road"
   },
   {
    "mi": 109.13,
    "name": "McCabe Road"
   },
   {
    "mi": 110.32,
    "name": "West Henry Miller Avenue"
   },
   {
    "mi": 119.71,
    "name": "Canyon Road"
   },
   {
    "mi": 122.03,
    "name": "Arburua Road"
   },
   {
    "mi": 125.43,
    "name": "Mercey Springs Road"
   },
   {
    "mi": 132.08,
    "name": "West Nees Avenue"
   },
   {
    "mi": 133.25,
    "name": ""
   },
   {
    "mi": 137.79,
    "name": "West Shields Avenue"
   },
   {
    "mi": 139.18,
    "name": ""
   },
   {
    "mi": 142.31,
    "name": "West California Avenue"
   },
   {
    "mi": 145.15,
    "name": "South Russell Avenue"
   },
   {
    "mi": 148.89,
    "name": "Panoche Road"
   },
   {
    "mi": 152.08,
    "name": "West Manning Avenue"
   },
   {
    "mi": 154.72,
    "name": "South Hudson Avenue"
   },
   {
    "mi": 157.23,
    "name": "West Mountain View Avenue"
   },
   {
    "mi": 159.52,
    "name": "West Kamm Avenue"
   }
  ],
  "fuel": [
   {
    "mi": 8.5,
    "name": "Fueling Facility"
   },
   {
    "mi": 9.5,
    "name": "Chevron"
   },
   {
    "mi": 11,
    "name": "Quick Stop"
   },
   {
    "mi": 14.5,
    "name": "Central Gas"
   },
   {
    "mi": 18.8,
    "name": "Shell"
   },
   {
    "mi": 20.5,
    "name": "All Star"
   },
   {
    "mi": 22.5,
    "name": "Bayfair Shell"
   },
   {
    "mi": 24.8,
    "name": "Castro Valley Union 76"
   },
   {
    "mi": 26.3,
    "name": "76"
   },
   {
    "mi": 33.5,
    "name": "Shell"
   },
   {
    "mi": 37.3,
    "name": "Shell"
   },
   {
    "mi": 40,
    "name": "Chevron"
   },
   {
    "mi": 45.5,
    "name": "Arco"
   },
   {
    "mi": 46.5,
    "name": "Chevron"
   },
   {
    "mi": 57,
    "name": "Mobil"
   },
   {
    "mi": 76,
    "name": ""
   },
   {
    "mi": 109.5,
    "name": "Love's"
   },
   {
    "mi": 125.5,
    "name": "Shell"
   },
   {
    "mi": 131.8,
    "name": "Chevron"
   },
   {
    "mi": 183.3,
    "name": ""
   },
   {
    "mi": 197.8,
    "name": "76"
   },
   {
    "mi": 212.3,
    "name": "Chevron"
   },
   {
    "mi": 238.5,
    "name": "76"
   },
   {
    "mi": 259.3,
    "name": "Chevron"
   },
   {
    "mi": 264.3,
    "name": "Chevron"
   },
   {
    "mi": 272.8,
    "name": ""
   },
   {
    "mi": 288.8,
    "name": "Shell"
   },
   {
    "mi": 298,
    "name": "Mobil"
   },
   {
    "mi": 301.3,
    "name": "Valero"
   },
   {
    "mi": 311.5,
    "name": "Chevron"
   },
   {
    "mi": 314.3,
    "name": "76"
   },
   {
    "mi": 340.8,
    "name": "Shell"
   },
   {
    "mi": 346,
    "name": "Arco"
   },
   {
    "mi": 348,
    "name": "76"
   },
   {
    "mi": 350,
    "name": "76"
   },
   {
    "mi": 357.5,
    "name": "Mobil"
   },
   {
    "mi": 359.8,
    "name": "76"
   },
   {
    "mi": 361.8,
    "name": "Arco"
   },
   {
    "mi": 362.8,
    "name": "Chevron"
   },
   {
    "mi": 367.8,
    "name": "Shell"
   },
   {
    "mi": 370.3,
    "name": ""
   }
  ],
  "landmarks": [
   {
    "mi": 48.5,
    "kind": "windfarm",
    "side": -1,
    "off": 3.5,
    "name": "Altamont wind farm"
   },
   {
    "mi": 50.2,
    "kind": "windfarm",
    "side": 1,
    "off": 4.5,
    "name": "Altamont wind farm"
   },
   {
    "mi": 52,
    "kind": "windfarm",
    "side": -1,
    "off": 5,
    "name": "Altamont wind farm"
   }
  ],
  "curves": [
   -63,
   -13,
   1,
   1,
   13,
   16,
   5,
   -1,
   7,
   27,
   23,
   -10,
   -12,
   4,
   4,
   2,
   7,
   17,
   9,
   -4,
   -5,
   -11,
   -5,
   -6,
   -27,
   -21,
   -2,
   3,
   5,
   11,
   2,
   -7,
   -4,
   -1,
   4,
   4,
   0,
   0,
   0,
   0,
   -2,
   -5,
   -1,
   -2,
   -12,
   -4,
   13,
   8,
   -10,
   -10,
   1,
   7,
   5,
   15,
   26,
   13,
   -3,
   -3,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   2,
   3,
   1,
   0,
   0,
   0,
   0,
   0,
   1,
   1,
   1,
   -1,
   0,
   3,
   2,
   2,
   4,
   4,
   4,
   0,
   -3,
   2,
   7,
   4,
   0,
   0,
   1,
   2,
   1,
   0,
   0,
   0,
   0,
   0,
   -4,
   -8,
   -4,
   0,
   0,
   0,
   0,
   -1,
   -4,
   -3,
   -1,
   0,
   0,
   0,
   0,
   0,
   1,
   1,
   1,
   -2,
   -5,
   -2,
   0,
   1,
   2,
   2,
   3,
   4,
   2,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   -1,
   -1,
   -1,
   0,
   0,
   0,
   0,
   -1,
   -5,
   -6,
   -3,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   2,
   4,
   3,
   2,
   0,
   -1,
   0,
   1,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   1,
   0,
   2,
   4,
   2,
   0,
   0,
   0,
   0,
   0,
   0,
   -2,
   -5,
   -2,
   0,
   0,
   0,
   0,
   0,
   0,
   -4,
   -8,
   -4,
   0,
   -1,
   0,
   1,
   1,
   3,
   6,
   3,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   1,
   1,
   1,
   1,
   2,
   2,
   1,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   -2,
   -3,
   -2,
   -1,
   -2,
   -1,
   0,
   0,
   0,
   0,
   -2,
   -3,
   -2,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   1,
   2,
   3,
   2,
   1,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   -1,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   0,
   1,
   2,
   -1,
   2,
   11,
   9,
   2,
   0,
   0,
   -2,
   -2,
   3,
   -10,
   -17,
   2,
   5,
   1,
   19,
   35,
   6,
   -33,
   -39,
   -27,
   -2,
   14,
   13,
   20,
   22,
   8,
   -7,
   -12,
   -9,
   -16,
   -15,
   9,
   11,
   -9,
   1,
   19,
   17,
   -6,
   -26,
   -15,
   0,
   1,
   12,
   15,
   1,
   -3,
   5,
   10,
   -2,
   -18,
   -15,
   4,
   15,
   9,
   1,
   -6,
   -9,
   -9,
   -9,
   3,
   9,
   -2,
   -1,
   0,
   -5,
   6,
   6,
   -4,
   10,
   20,
   1,
   -8,
   -8,
   -7,
   1,
   -5,
   -9,
   1,
   1,
   -2,
   7,
   -1,
   -18,
   -13,
   6,
   23
  ],
  "elevFt": [
   59,
   16,
   82,
   0,
   0,
   0,
   0,
   10,
   10,
   26,
   75,
   98,
   56,
   194,
   200,
   174,
   233,
   328,
   302,
   220,
   89,
   102,
   62,
   102,
   144,
   187,
   174,
   276,
   354,
   436,
   620,
   699,
   666,
   482,
   354,
   331,
   338,
   348,
   348,
   364,
   410,
   420,
   440,
   469,
   509,
   528,
   545,
   620,
   722,
   1017,
   771,
   682,
   512,
   410,
   354,
   285,
   269,
   266,
   262,
   299,
   331,
   315,
   305,
   276,
   249,
   269,
   276,
   282,
   344,
   344,
   299,
   259,
   322,
   305,
   344,
   305,
   279,
   276,
   276,
   289,
   249,
   253,
   335,
   295,
   295,
   308,
   335,
   308,
   246,
   279,
   246,
   256,
   240,
   233,
   187,
   282,
   210,
   223,
   233,
   210,
   197,
   203,
   223,
   220,
   187,
   223,
   203,
   174,
   171,
   161,
   151,
   148,
   171,
   207,
   243,
   236,
   272,
   272,
   289,
   223,
   295,
   276,
   295,
   272,
   315,
   354,
   371,
   387,
   390,
   381,
   377,
   387,
   407,
   423,
   407,
   404,
   404,
   443,
   492,
   558,
   584,
   531,
   538,
   541,
   535,
   531,
   518,
   482,
   466,
   476,
   548,
   581,
   594,
   604,
   574,
   581,
   577,
   551,
   568,
   597,
   594,
   646,
   633,
   646,
   636,
   571,
   518,
   492,
   476,
   486,
   492,
   495,
   492,
   525,
   518,
   518,
   522,
   558,
   561,
   545,
   515,
   528,
   486,
   476,
   466,
   440,
   436,
   459,
   463,
   476,
   459,
   469,
   469,
   459,
   466,
   509,
   518,
   554,
   554,
   551,
   581,
   584,
   554,
   551,
   541,
   505,
   466,
   420,
   430,
   364,
   299,
   266,
   269,
   240,
   243,
   249,
   256,
   259,
   256,
   249,
   236,
   226,
   226,
   226,
   230,
   230,
   233,
   230,
   226,
   223,
   220,
   223,
   226,
   236,
   243,
   243,
   240,
   236,
   240,
   240,
   240,
   240,
   240,
   240,
   246,
   259,
   272,
   279,
   282,
   279,
   269,
   269,
   262,
   272,
   279,
   292,
   292,
   299,
   295,
   292,
   289,
   292,
   292,
   295,
   302,
   302,
   305,
   305,
   312,
   312,
   318,
   312,
   312,
   312,
   312,
   312,
   308,
   305,
   302,
   295,
   292,
   305,
   285,
   282,
   282,
   276,
   272,
   282,
   305,
   338,
   374,
   423,
   489,
   568,
   663,
   748,
   850,
   974,
   1099,
   1240,
   1368,
   1470,
   1709,
   2057,
   2418,
   2677,
   3015,
   3192,
   3340,
   3415,
   3560,
   3701,
   3924,
   4160,
   3917,
   3753,
   3619,
   3471,
   3320,
   3238,
   3077,
   2969,
   2871,
   2799,
   2799,
   2838,
   2746,
   2900,
   2927,
   2782,
   2707,
   2808,
   2822,
   2828,
   2612,
   2549,
   2323,
   2054,
   1791,
   1565,
   1342,
   1204,
   1129,
   1089,
   1043,
   1047,
   1047,
   1106,
   1217,
   1381,
   1345,
   1316,
   1437,
   1647,
   1755,
   1532,
   1316,
   1240,
   1191,
   1158,
   1033,
   978,
   955,
   912,
   837,
   801,
   738,
   712,
   682,
   643,
   604,
   571,
   699,
   715,
   538,
   397,
   325,
   292,
   322,
   433,
   361
  ],
  "geo": [
   [
    -122.4194,
    37.7749
   ],
   [
    -122.4109,
    37.7694
   ],
   [
    -122.3522,
    37.8183
   ],
   [
    -122.2941,
    37.8275
   ],
   [
    -122.2618,
    37.8227
   ],
   [
    -122.2531,
    37.8183
   ],
   [
    -122.2488,
    37.8104
   ],
   [
    -122.2102,
    37.7963
   ],
   [
    -122.1932,
    37.7854
   ],
   [
    -122.1777,
    37.7833
   ],
   [
    -122.1571,
    37.7724
   ],
   [
    -122.1481,
    37.7596
   ],
   [
    -122.1516,
    37.7502
   ],
   [
    -122.1407,
    37.7371
   ],
   [
    -122.1311,
    37.7142
   ],
   [
    -122.0962,
    37.6899
   ],
   [
    -122.0502,
    37.6934
   ],
   [
    -122.0356,
    37.7017
   ],
   [
    -122.0024,
    37.7034
   ],
   [
    -121.9682,
    37.697
   ],
   [
    -121.9165,
    37.7017
   ],
   [
    -121.7874,
    37.6994
   ],
   [
    -121.7417,
    37.7023
   ],
   [
    -121.7059,
    37.7164
   ],
   [
    -121.6829,
    37.7215
   ],
   [
    -121.664,
    37.7182
   ],
   [
    -121.6371,
    37.7267
   ],
   [
    -121.6281,
    37.7334
   ],
   [
    -121.5803,
    37.7412
   ],
   [
    -121.5617,
    37.7409
   ],
   [
    -121.5334,
    37.7182
   ],
   [
    -121.3718,
    37.6201
   ],
   [
    -121.2106,
    37.4935
   ],
   [
    -121.1787,
    37.4613
   ],
   [
    -121.1294,
    37.3839
   ],
   [
    -121.1064,
    37.3136
   ],
   [
    -121.0766,
    37.198
   ],
   [
    -121.0217,
    37.1136
   ],
   [
    -120.8897,
    36.9707
   ],
   [
    -120.8394,
    36.9291
   ],
   [
    -120.8023,
    36.8907
   ],
   [
    -120.6849,
    36.7204
   ],
   [
    -120.611,
    36.624
   ],
   [
    -120.4757,
    36.5213
   ],
   [
    -120.4483,
    36.4943
   ],
   [
    -120.2709,
    36.2965
   ],
   [
    -120.1964,
    36.1787
   ],
   [
    -120.1063,
    36.08
   ],
   [
    -119.9862,
    36.0066
   ],
   [
    -119.8451,
    35.8674
   ],
   [
    -119.8144,
    35.8323
   ],
   [
    -119.6466,
    35.6071
   ],
   [
    -119.6107,
    35.5695
   ],
   [
    -119.5288,
    35.4944
   ],
   [
    -119.2585,
    35.2984
   ],
   [
    -118.96,
    35.0217
   ],
   [
    -118.9516,
    35.0057
   ],
   [
    -118.9313,
    34.9416
   ],
   [
    -118.9221,
    34.8982
   ],
   [
    -118.9026,
    34.8853
   ],
   [
    -118.8795,
    34.8618
   ],
   [
    -118.8635,
    34.8398
   ],
   [
    -118.8643,
    34.8349
   ],
   [
    -118.8837,
    34.8158
   ],
   [
    -118.8837,
    34.809
   ],
   [
    -118.8697,
    34.7973
   ],
   [
    -118.8352,
    34.7921
   ],
   [
    -118.8011,
    34.7681
   ],
   [
    -118.796,
    34.7575
   ],
   [
    -118.7985,
    34.7137
   ],
   [
    -118.7875,
    34.689
   ],
   [
    -118.7769,
    34.6757
   ],
   [
    -118.7671,
    34.6715
   ],
   [
    -118.7566,
    34.6607
   ],
   [
    -118.7488,
    34.6404
   ],
   [
    -118.7298,
    34.6333
   ],
   [
    -118.7191,
    34.6238
   ],
   [
    -118.7128,
    34.6121
   ],
   [
    -118.7095,
    34.5846
   ],
   [
    -118.6455,
    34.5353
   ],
   [
    -118.6427,
    34.5258
   ],
   [
    -118.6153,
    34.4834
   ],
   [
    -118.6153,
    34.4522
   ],
   [
    -118.5867,
    34.4294
   ],
   [
    -118.5672,
    34.3813
   ],
   [
    -118.5537,
    34.3581
   ],
   [
    -118.5469,
    34.352
   ],
   [
    -118.5086,
    34.3338
   ],
   [
    -118.5037,
    34.3254
   ],
   [
    -118.4924,
    34.3182
   ],
   [
    -118.4118,
    34.2345
   ],
   [
    -118.4011,
    34.1857
   ],
   [
    -118.3849,
    34.1689
   ],
   [
    -118.3656,
    34.1397
   ],
   [
    -118.3504,
    34.1319
   ],
   [
    -118.3388,
    34.1201
   ],
   [
    -118.3345,
    34.1103
   ],
   [
    -118.3181,
    34.1031
   ],
   [
    -118.3028,
    34.0863
   ],
   [
    -118.2906,
    34.0788
   ],
   [
    -118.2545,
    34.067
   ],
   [
    -118.2415,
    34.0561
   ],
   [
    -118.2436,
    34.0523
   ]
  ]
 }
];
