import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:hayot/i18n.dart';

void main() {
  ruMap = Map.from(jsonDecode(File('assets/ru_map.json').readAsStringSync()));
  test('лотин ва русча веб билан ҳарфма-ҳарф бир хил', () {
    for (final g in jsonDecode(File('test/golden_i18n.json').readAsStringSync()) as List) {
      expect(lat(g[0]), g[1], reason: 'lat: ${g[0]}');
      expect(ru(g[0]), g[2], reason: 'ru: ${g[0]}');
    }
  });
}
