import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hayot/app.dart';
import 'package:hayot/ble.dart';
import 'package:hayot/engine.dart';
import 'package:hayot/hc.dart';
import 'package:hayot/i18n.dart';
import 'package:hayot/nav.dart';
import 'package:hayot/screens/report.dart';
import 'package:hayot/state.dart';
import 'package:hayot/watch.dart';
import 'package:material_ui/material_ui.dart';

import 'ble_test.dart' show FakeBle;
import 'hc_test.dart' show Mem;

class FakeHc implements HealthSource {
  FakeHc({this.st = HcStatus.ready, this.ok = true, this.data, this.boom = false});
  HcStatus st;
  bool ok, boom, revoked = false;
  HcData? data;
  int? days;
  @override
  Future<HcStatus> status() async => st;
  @override
  Future<void> install() async {}
  @override
  Future<bool> request() async => ok;
  @override
  Future<void> revoke() async => revoked = true;
  @override
  Future<HcData?> read(DateTime now, int d) async {
    days = d;
    if (boom) throw StateError('x');
    return data;
  }
}

final now = DateTime(2026, 12, 28, 12);
HcData sample() => HcData(
  from: '2026-11-29', hr: foldHr({}, [for (var i = 0; i < 6; i++) for (var h = 8; h < 12; h++) (DateTime(2026, 12, 28 - i, h), 60 + i * 3 + h)]), //
  steps: {'2026-12-28': 4321}, sleep: foldSleep([(DateTime(2026, 12, 27, 22, 45), DateTime(2026, 12, 28, 6, 5))]), apps: {'Laxasfit'},
);

AppState seeded(Rules r, {bool full = true}) {
  final a = AppState(r, Mem(), clock: () => now)..onboard = true;
  if (!full) return a;
  a.profile
    ..name = 'Test Testov'
    ..year = 1981
    ..h = 165
    ..w = 70
    ..waist = 82;
  for (var i = 0; i < 7; i++) {
    final d = dshift('2026-12-28', i - 6);
    a.add('glucose', 5.4 + i / 10, ctx: i.isEven ? 'fasting' : 'after_meal', d: d, tm: '08:00');
    a.add('bp', 120.0 + i, v2: 78.0 + i, p: 70, d: d, tm: '08:10');
    a.add('weight', 70 + i / 10, d: d, tm: '08:20');
  }
  a.add('waist', 82, d: '2026-12-28', tm: '08:30');
  a.add('hr', 72, d: '2026-12-28', tm: '08:30');
  a.docs.add({'id': 1, 'n': 'Doc', 'd': '28.12.2026'});
  a.visits.add('05.01.2027');
  a.clinicPhone = '+998 74 123 45 67';
  return a;
}

void main() {
  final rules = Rules(jsonDecode(File('assets/medical_rules.json').readAsStringSync()));
  setUpAll(() async {
    ruMap = Map.from(jsonDecode(File('assets/ru_map.json').readAsStringSync()));
    final f = FontLoader('Roboto');
    for (final n in ['regular', 'medium', 'bold']) {
      f.addFont(File('assets/fonts/roboto-$n.ttf').readAsBytes().then((b) => ByteData.sublistView(b)));
    }
    await f.load();
  });
  setUp(() {
    lang = 'cy';
    miss.clear();
  });

  Future<Watch> open(WidgetTester t, AppState a, String at, {FakeHc? hc, Size size = const Size(360, 780), double scale = 1, BleSource? ble}) async {
    t.view.physicalSize = size;
    t.view.devicePixelRatio = 1;
    t.platformDispatcher.textScaleFactorTestValue = scale;
    addTearDown(t.view.reset);
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    final w = Watch(hc ?? FakeHc(data: sample()), a);
    await t.pumpWidget(const SizedBox()); // аввалги илова тўлиқ ёпилади
    await t.pumpWidget(HayotApp(a, w, at: '/$at', ble: ble ?? FakeBle()));
    await t.pumpAndSettle();
    return w;
  }

  Future<void> tap(WidgetTester t, String s) async {
    await t.ensureVisible(find.text(s).last);
    await t.pumpAndSettle();
    await t.tap(find.text(s).last);
    await t.pumpAndSettle();
  }

  // айланувчи белги тўхтамайди, pumpAndSettle ишлатиб бўлмайди
  Future<void> tap2(WidgetTester t, Finder f) async {
    await t.ensureVisible(f);
    await t.pump();
    await t.tap(f);
    await t.pump();
    await t.pump(const Duration(milliseconds: 50));
  }

  test('ҳар бир экран эълон қилинган', () => expect(builders.keys.toSet(), screens.keys.toSet()));

  // 320 px ва 1.6 карра ҳарф: тошиш (overflow) бўлса тест йиқилади; русчада таржимасиз матн қолмаслиги керак
  for (final l in ['cy', 'la', 'ru']) {
    testWidgets('ҳамма экран очилади: $l', (t) async {
      final bad = <String>[];
      for (final full in [true, false]) {
        for (final id in screens.keys) {
          for (final (sz, k) in [(const Size(360, 780), 1.0), (const Size(320, 640), 1.6)]) {
            lang = l;
            final a = seeded(rules, full: full);
            if (full) a.applyHc(sample());
            await open(t, a, id, size: sz, scale: k);
            for (Object? x; (x = t.takeException()) != null;) {
              bad.add('$id $full ${sz.width}: ${'$x'.split('\n').first}');
            }
          }
        }
      }
      expect(bad, isEmpty);
      expect(miss, isEmpty);
    });
  }

  testWidgets('глюкоза: хато, сақлаш, натижа, қизил сигнал', (t) async {
    final a = seeded(rules, full: false);
    await open(t, a, 'glucoseentry');
    await t.enterText(find.byType(TextField).first, '99');
    await tap(t, 'Натижани сақлаш');
    expect(find.text('Глюкоза 1.0–35.0 ммоль/л оралиғида бўлсин'), findsOneWidget);
    expect(a.metrics, isEmpty);
    await t.enterText(find.byType(TextField).first, '5,4');
    await tap(t, 'Натижани сақлаш');
    expect(find.text('Натижа сақланди'), findsOneWidget);
    expect((a.last('glucose')!.v, a.last('glucose')!.ctx), (5.4, 'fasting'));
    await open(t, a, 'glucoseentry');
    await t.enterText(find.byType(TextField).first, '2.9');
    await tap(t, 'Натижани сақлаш');
    expect(find.text('Қизил сигнал'), findsOneWidget);
    // шошилинчда 103 биринчи туради
    expect(t.getTopLeft(find.text('103 — шошилинч алоқа')).dy, lessThan(t.getTopLeft(find.text('Поликлиника билан алоқа')).dy));
  });

  testWidgets('соат: улаш → кўрсатиш → узиш', (t) async {
    final a = seeded(rules, full: false), hc = FakeHc(data: sample());
    await open(t, a, 'watch', hc: hc);
    await tap(t, 'Улаш');
    expect((a.hcOn, hc.days, a.of('hr').length), (true, 30, 6));
    expect(find.textContaining('4 321 қадам'), findsOneWidget);
    expect(find.textContaining('7 соат 20 дақиқа'), findsOneWidget);
    await t.pump(const Duration(seconds: 5));
    await t.pumpAndSettle();
    await tap(t, 'Узиш');
    await tap(t, 'Узиш ва ўчириш');
    expect((a.hcOn, hc.revoked, a.of('hr').length), (false, true, 0));
  });

  testWidgets('соат: рухсат йўқ, хато, HC йўқ', (t) async {
    final a = seeded(rules, full: false);
    await open(t, a, 'watch', hc: FakeHc(ok: false));
    await tap(t, 'Улаш');
    expect((a.hcOn, find.text('Рухсат берилмади. Health Connect’да рухсатни ёқинг.').evaluate().length), (false, 1));
    await open(t, a, 'watch', hc: FakeHc(boom: true));
    await tap(t, 'Улаш');
    expect(find.text('Ўқиб бўлмади. Кейинроқ уриниб кўринг.'), findsOneWidget);
    await open(t, a, 'watch', hc: FakeHc(st: HcStatus.none));
    expect(find.text('Юрак уришини киритиш'), findsOneWidget);
    await open(t, a, 'watch', hc: FakeHc(st: HcStatus.install));
    expect(find.text('Ўрнатиш'), findsOneWidget);
    miss.clear();
  });

  // ҳар бир ҳолат уч тилда, кичик экран ва катта ҳарфда
  testWidgets('Bluetooth текшируви: ҳамма ҳолат', (t) async {
    for (final l in ['ru', 'la', 'cy']) {
      lang = l;
      Future<void> go(FakeBle b, {bool pick = false}) async {
        await open(t, seeded(rules), 'ble', ble: b, size: const Size(320, 640), scale: 1.6);
        await tap2(t, find.text(L('Соатни қидириш')));
        if (pick) await tap2(t, find.text('Laxasfit'));
        expect(t.takeException(), null);
      }

      for (final (r, s) in [(BleReady.off, 'Bluetooth ўчиқ'), (BleReady.denied, 'Рухсат йўқ'), (BleReady.none, 'Бу телефонда Bluetooth йўқ')]) {
        await go(FakeBle(ready: r));
        expect(find.text(L(s)), findsOneWidget);
      }
      await go(FakeBle(devs: const []));
      await t.pump(BleCheck.scanFor);
      await t.pump();
      expect(find.text(L('Қурилма топилмади')), findsOneWidget);
      await go(FakeBle(hr: false), pick: true);
      expect(find.text(L('Стандарт пульс хизмати топилмади')), findsOneWidget);
      await go(FakeBle(boom: true), pick: true);
      expect(find.text(L('Уланиб бўлмади')), findsOneWidget);
      final b = FakeBle();
      await go(b, pick: true);
      expect(find.text(L('Сигнал кутилмоқда…')), findsOneWidget);
      b.hrs.add(74);
      await t.pump();
      await t.pump();
      expect(find.text('74'), findsOneWidget);
      b.drop.add(null);
      await t.pump();
      await t.pump();
      expect(find.text(L('Алоқа узилди')), findsOneWidget);
      final q = FakeBle();
      await go(q, pick: true);
      await t.pump(BleCheck.waitFor);
      await t.pump();
      expect(find.text(L('Хизмат бор, сигнал келмади')), findsOneWidget);
      await t.pumpWidget(const SizedBox());
      await t.pump(const Duration(seconds: 1));
    }
    expect(miss, isEmpty);
  });

  testWidgets('Bluetooth соат: улаш → жонли пульс → узиш', (t) async {
    for (final l in ['ru', 'la', 'cy']) {
      lang = l;
      final a = seeded(rules, full: false), b = FakeBle();
      Future<void> beat(int v) async {
        b.hrs.add(v);
        await t.pump();
        await t.pump(const Duration(milliseconds: 50));
      }

      await open(t, a, 'watch', ble: b, size: const Size(320, 640), scale: 1.6);
      await tap(t, L('Соатни Bluetooth орқали улаш'));
      await tap2(t, find.text(L('Соатни қидириш')));
      await tap2(t, find.text('Laxasfit'));
      await beat(74);
      expect((a.bleId, a.of('hr').length), (null, 0)); // текширувда ҳеч нарса сақланмайди
      await tap2(t, find.text(L('Шу соатни улаш')));
      await t.pumpAndSettle();
      expect((a.bleId, find.text(L('Сигнал кутилмоқда…')).evaluate().length), ('1', 1));
      await beat(76);
      expect(find.text(L('Соатдан келяпти')), findsOneWidget);
      expect(a.of('hr').single.v, 76);
      b.drop.add(null);
      await t.pump();
      await t.pumpAndSettle();
      expect(find.text(L('Соат топилмади, ўзи қайта уринади')), findsOneWidget);
      await tap(t, L('Қайта уланиш'));
      await beat(80);
      expect(find.text(L('Соатдан келяпти')), findsOneWidget);
      await t.pump(const Duration(seconds: 5));
      await t.pumpAndSettle();
      await tap(t, L('Bluetooth соатни узиш'));
      await tap(t, L('Узиш, ёзувлар қолсин'));
      expect((a.bleId, a.of('hr').single.day!.max), (null, 80));
      await t.pumpWidget(const SizedBox());
      await t.pump(const Duration(seconds: 6));
    }
    expect(miss, isEmpty);
  });

  testWidgets('жонли пульс юрак уриши экранида, илова ёпилганда ўқиш тўхтайди', (t) async {
    final a = seeded(rules)..setBle('1', 'Laxasfit'), b = FakeBle();
    await open(t, a, 'hr', ble: b);
    b.hrs.add(83);
    await t.pump();
    await t.pump();
    expect(find.text(L('Ҳозир соатдан')), findsOneWidget);
    for (final s in [AppLifecycleState.inactive, AppLifecycleState.hidden, AppLifecycleState.paused]) {
      t.binding.handleAppLifecycleStateChanged(s);
    }
    await t.pump();
    expect(b.closed, ['1']);
    for (final s in [AppLifecycleState.hidden, AppLifecycleState.inactive, AppLifecycleState.resumed]) {
      t.binding.handleAppLifecycleStateChanged(s);
    }
    await t.pump();
    await t.pump();
    expect((find.text(L('Ҳозир соатдан')).evaluate().length, b.tries), (0, 2));
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('танишув: огоҳлантириш → профиль → саломатлик', (t) async {
    final a = AppState(rules, Mem(), clock: () => now);
    await open(t, a, 'health');
    expect(find.text('Бошлаш'), findsOneWidget); // ичкарига сакраб бўлмайди
    await tap(t, 'Бошлаш');
    await tap(t, 'Тушундим ва розиман');
    await t.enterText(find.byType(TextField).at(0), 'Али Валиев');
    await t.enterText(find.byType(TextField).at(1), '2010');
    await tap(t, 'Кейинги қадам');
    expect(find.text('Илова 30 ёш ва ундан катталар учун'), findsOneWidget);
    await t.enterText(find.byType(TextField).at(1), '1980');
    await tap(t, 'Кейинги қадам');
    await tap(t, 'Ҳозирча ўтказиб юбориш');
    expect((a.onboard, a.profile.year, find.text('Саломатлик харитаси').evaluate().length), (true, 1980, 1));
  });

  testWidgets('ўлчовни тузатиш, ўчириш ва қайтариш', (t) async {
    final a = seeded(rules, full: false)..add('bp', 150, v2: 95, d: '2026-12-28', tm: '08:00');
    await open(t, a, 'history');
    await tap(t, '150/95 мм сим. уст.');
    await t.enterText(find.byType(TextField).first, '120');
    await tap(t, 'Ўзгаришни сақлаш');
    expect(a.last('bp')!.text, '120/95');
    await tap(t, '120/95 мм сим. уст.');
    await tap(t, 'Ўлчовни ўчириш');
    expect(a.metrics, isEmpty);
    await t.tap(find.text('Бекор қилиш'));
    await t.pumpAndSettle();
    expect(a.metrics.length, 1);
  });

  test('автомат ўқиш: 15 дақиқадан тез-тез эмас, фақат янги кунлар', () async {
    var c = now;
    final a = AppState(rules, Mem(), clock: () => c)..onboard = true, hc = FakeHc(data: sample()), w = Watch(hc, a);
    await w.auto();
    expect(hc.days, null); // уланмаган
    await w.connect();
    hc.days = null;
    c = now.add(const Duration(minutes: 5));
    await w.auto();
    expect(hc.days, null);
    c = now.add(const Duration(days: 3));
    await w.auto();
    expect(hc.days, 5);
  });

  test('ҳисобот: матн ва PDF', () async {
    final a = seeded(rules)..applyHc(sample());
    for (final l in ['cy', 'la', 'ru']) {
      lang = l;
      final s = reportText(a, 30);
      expect(s.contains('5.4') && s.contains('126/84'), true);
      final f = [for (final n in ['regular', 'bold']) ByteData.sublistView(File('assets/fonts/roboto-$n.ttf').readAsBytesSync())];
      final b = await reportPdf(a, 90, f[0], f[1]);
      expect(utf8.decode(b.sublist(0, 5)), '%PDF-');
      Directory('build/report').createSync(recursive: true);
      File('build/report/$l.pdf').writeAsBytesSync(b);
    }
    expect(miss, isEmpty);
  });
}
