import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:hayot/engine.dart';
import 'package:hayot/hc.dart';
import 'package:hayot/state.dart';

class Mem implements Store {
  String? v;
  @override
  Future<String?> read() async => v;
  @override
  Future<void> write(String x) async => v = x;
  String? bad;
  @override
  Future<void> keepBad(String x) async => bad = x;
}

void main() {
  final rules = Rules(jsonDecode(File('assets/medical_rules.json').readAsStringSync()));
  AppState st([Mem? m]) => AppState(rules, m ?? Mem(), clock: () => DateTime(2026, 12, 28, 12));

  test('пульс кунга йиғилади, датчик хатоси ташланади', () {
    final h = foldHr({}, [
      (DateTime(2026, 12, 27, 8), 70), (DateTime(2026, 12, 27, 9), 90), (DateTime(2026, 12, 27, 7), 50), //
      (DateTime(2026, 12, 27, 10), 0), (DateTime(2026, 12, 28, 0, 1), 65),
    ]);
    final d = h['2026-12-27']!;
    expect((d.last, d.tm, d.min, d.max, d.avg, d.n), (90, '09:00', 50, 90, 70, 3));
    expect(h['2026-12-28']!.last, 65);
  });
  test('уйқу уйғонган кунга, энг узуни қолади', () {
    final s = foldSleep([(DateTime(2026, 12, 27, 22, 45), DateTime(2026, 12, 28, 6, 5)), (DateTime(2026, 12, 28, 13), DateTime(2026, 12, 28, 14))]);
    expect((s['2026-12-28']!.min, s['2026-12-28']!.bed), (440, '22:45'));
  });
  test('қайта ўқиш такрорламайди, қўлдагиси сақланади, узиш фақат соатникини ўчиради', () async {
    final m = Mem(), a = st(m);
    a.update(() => a.add('hr', 72, d: '2026-12-28', tm: '11:00'));
    HcData x() => HcData(from: '2026-12-22', hr: foldHr({}, [(DateTime(2026, 12, 28, 10), 80), (DateTime(2026, 12, 27, 10), 60)]), steps: {'2026-12-28': 4000}, sleep: {}, apps: {'w'});
    a.applyHc(x());
    a.applyHc(x());
    expect((a.of('hr').length, a.last('hr')!.v, a.steps['2026-12-28']), (3, 72.0, 4000));
    expect(a.lastSaved!.v, 72);
    await a.flush();
    final b = st(m);
    await b.load();
    expect((b.of('hr').length, b.hcOn, b.of('hr').first.day!.avg), (3, true, 60));
    b.dropHc();
    expect((b.of('hr').length, b.hcOn, b.steps.isEmpty), (1, false, true));
  });
  test('рухсат берилмаган тур эски маълумотни ўчирмайди', () {
    final a = st();
    a.applyHc(HcData(from: '2026-12-22', hr: foldHr({}, [(DateTime(2026, 12, 28, 10), 80)])));
    a.applyHc(HcData(from: '2026-12-22', steps: {'2026-12-28': 10}));
    expect(a.of('hr').length, 1);
  });
  test('бузилган ёзув иловани йиқитмайди ва йўқолмайди', () async {
    final m = Mem()..v = '{"v":5,"lang":"ru"';
    final a = st(m);
    await a.load();
    expect((a.onboard, a.metrics.isEmpty, m.bad), (false, true, '{"v":5,"lang":"ru"'));
  });
  test('юрак уришига светофор берилмайди, умумий ҳолатга кирмайди', () {
    final a = st();
    a.update(() => a.add('hr', 190, d: '2026-12-28', tm: '11:00'));
    expect((a.stat(a.last('hr')).status, a.overall.s), ('gray', 'gray'));
  });
}
