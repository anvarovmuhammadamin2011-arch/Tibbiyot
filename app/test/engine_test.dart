import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:hayot/engine.dart';

dynamic _j(String p) => jsonDecode(File(p).readAsStringSync());

void main() {
  final r = Rules(_j('assets/medical_rules.json'));

  test('қоидалар файли shared билан бир хил', () {
    expect(_j('assets/medical_rules.json'), _j('../shared/medical_rules/1.0.0.json'));
  });

  test('status.json: ҳамма ҳолат', () {
    final cases = _j('../shared/test_vectors/status.json')['cases'] as List;
    expect(cases.length, greaterThan(50));
    for (final c in cases) {
      final e = r.metric(c['metric'], c['context'], double.parse(c['primary']), c['secondary'] == null ? double.nan : double.parse(c['secondary']));
      expect((e.status, e.urgent), (c['status'], c['urgent']), reason: '$c');
    }
  });

  final calc = _j('../shared/test_vectors/calc.json');
  test('calc.json: ТВИ', () {
    for (final c in calc['bmi']) {
      final h = double.parse(c['height_cm']), w = double.parse(c['weight_kg']);
      expect(bmiVal(h, w).toStringAsFixed(1), c['display']);
      expect(r.bmi(h, w).status, c['status']);
    }
  });
  test('calc.json: уйқу', () {
    for (final c in calc['sleep']) {
      expect(sleepMin(c['bed'], c['wake']), c['minutes']);
    }
  });
  test('calc.json: саволнома', () {
    const a = {'yes': 'Ҳа', 'no': 'Йўқ', 'unknown': 'Билмайман', 'sometimes': 'Баъзида'};
    String fam(Object? v) => v == true ? 'Ҳа' : v == false ? 'Йўқ' : v == null ? 'Билмайман' : a[v]!;
    for (final c in calc['survey']) {
      final s = r.survey(
        [for (final v in (c['answers'] as Map).values) a[v] ?? 'Билмайман'],
        diab: fam(c['family_diabetes']), fbp: fam(c['family_hypertension']), age: c['age'], //
        bmi: c['bmi'] == null ? null : double.parse(c['bmi']), preg: c['pregnant'] == true,
      );
      expect(s, c['status'], reason: '$c');
    }
  });
  test('ҳомиладорликда вазн ва бел баҳоланмайди', () {
    expect(r.bmi(165, 95, preg: true).status, 'gray');
    expect(r.waist(120, male: false, preg: true).status, 'gray');
    expect(r.bmi(null, 70).status, 'gray');
  });
  test('сана ва сон таҳлили', () {
    const t = '2026-12-28';
    expect(parseDt('28.12.2026 • 08:20', t), (d: t, tm: '08:20'));
    expect(parseDt('28.12.2026', t), (d: t, tm: '07:40'));
    for (final s in ['29.12.2026 • 08:20', '31.02.2026 • 08:20', '28.12.2026 • 25:00', 'abc', '']) {
      expect(parseDt(s, t), null, reason: s);
    }
    expect([nval('7,4'), nval('7.4'), nval(' 70 '), nval('7.4.1'), nval('-1'), nval('')], [7.4, 7.4, 70.0, null, null, null]);
    expect([dshift('2026-03-01', -1), numS(1234567), numS(999)], ['2026-02-28', '1 234 567', '999']);
  });
}
