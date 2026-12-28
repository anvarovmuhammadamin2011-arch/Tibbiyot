import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:fake_async/fake_async.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hayot/ble.dart';
import 'package:hayot/engine.dart';
import 'package:hayot/hc.dart';
import 'package:hayot/link.dart';
import 'package:hayot/state.dart';

import 'hc_test.dart' show Mem;

class FakeBle implements BleSource {
  FakeBle({this.ready = BleReady.ok, this.devs = const [BleDev('1', 'Laxasfit')], this.hr = true, this.boom = false, this.gate});
  BleReady ready;
  final List<BleDev> devs;
  final bool hr, boom;
  Completer<void>? gate;
  final hrs = StreamController<int?>.broadcast(), drop = StreamController<void>.broadcast();
  final closed = <String>[], asked = <bool>[];
  int tries = 0;

  /// Биринчи нечта уланиш хато берсин.
  int failFirst = 0;
  @override
  Future<BleReady> prepare({bool ask = true}) async {
    asked.add(ask);
    return ready;
  }
  @override
  Future<bool> enable() async {
    ready = BleReady.ok;
    return true;
  }

  @override
  Future<List<BleDev>> linked() async => const [];
  @override
  Stream<BleDev> scan() => Stream.fromIterable(devs);
  @override
  Future<void> stopScan() async {}
  @override
  Future<({bool hr, List<String> services})> inspect(String id) async {
    await gate?.future;
    if (tries++ < failFirst) throw StateError('x');
    if (boom) throw StateError('x');
    return (hr: hr, services: ['a', if (hr) hrService]);
  }

  @override
  Stream<int?> pulse(String id) => hrs.stream;
  @override
  Stream<void> lost(String id) => drop.stream;
  @override
  Future<void> close(String id) async => closed.add(id);
}

Future<void> _tick() => Future.delayed(const Duration(milliseconds: 5));

void main() {
  test('пульс пакети: 8/16 бит, алоқа белгиси, бузуқ пакет', () {
    expect(parseHr([0x00, 72]), 72);
    expect(parseHr([0x01, 72, 0]), 72);
    expect(parseHr([0x01, 0x2C, 0x01]), null); // 300: чегарадан ташқари
    expect(parseHr([0x06, 80]), 80); // алоқа бор
    expect(parseHr([0x04, 80]), null); // алоқа йўқ
    expect(parseHr([0x10, 65, 0x20, 0x03]), 65); // RR оралиғи билан
    for (final b in <List<int>>[[], [0], [1, 72], [0, 0]]) {
      expect(parseHr(b), null, reason: '$b');
    }
  });

  test('бўш қиймат «ишлайди» деб кўрсатилмайди', () async {
    final s = FakeBle(), c = BleCheck(s);
    await c.start();
    await _tick();
    await c.pick(c.devices.values.first);
    s.hrs.add(null);
    await _tick();
    expect((c.step, c.bpm), (BleStep.wait, null));
    s.hrs.add(70);
    await _tick();
    expect((c.step, c.bpm), (BleStep.yes, 70));
    c.dispose();
    await _tick();
    expect(s.closed, ['1']);
  });

  test('экрандан чиқилса, кечиккан уланиш ҳам узилади', () async {
    final g = Completer<void>(), s = FakeBle(gate: g), c = BleCheck(s);
    final p = c.pick(const BleDev('1', 'x'));
    await _tick();
    c.dispose();
    await _tick();
    s.closed.clear();
    g.complete();
    await p;
    expect(s.closed, ['1']);
  });

  test('хизмат йўқ: уланиш ёпилади, рўйхат қолади', () async {
    final s = FakeBle(hr: false), c = BleCheck(s);
    await c.pick(const BleDev('1', 'x'));
    expect(c.step, BleStep.no);
    expect(c.services, ['a']);
    expect(s.closed, ['1']);
    c.dispose();
  });

  test('Bluetooth ўчиқ → ёқилгач қидирув бошланади', () async {
    final c = BleCheck(FakeBle(ready: BleReady.off));
    await c.start();
    expect(c.step, BleStep.off);
    await c.enable();
    await _tick();
    expect((c.step, c.devices.length), (BleStep.scan, 1));
    c.dispose();
  });

  /* ---- уланган соат ---- */
  final rules = Rules(jsonDecode(File('assets/medical_rules.json').readAsStringSync()));
  final t0 = DateTime(2026, 12, 28, 12);
  // сохта вақт: таймер ва соат бирга юради
  void run(FakeBle s, void Function(FakeAsync f, AppState a, BleLink l, Mem m) body, {bool on = true}) => fakeAsync((f) {
    final m = Mem(), a = AppState(rules, m, clock: () => t0.add(f.elapsed));
    if (on) a.setBle('1', 'Laxasfit');
    final l = BleLink(s, a);
    body(f, a, l, m);
    l.shut();
    f.elapse(const Duration(seconds: 10));
    expect(f.pendingTimers, isEmpty);
  });

  test('уланган соат: ўзи уланади, йиғиб ёзади, рухсат сўрамайди', () {
    final s = FakeBle();
    run(s, (f, a, l, m) {
      l.auto();
      f.flushMicrotasks();
      expect((l.step, s.asked.single), (LinkStep.wait, false));
      s.hrs.add(null);
      f.flushMicrotasks();
      expect((l.step, a.of('hr').length), (LinkStep.wait, 0));
      for (final v in [70, 80, 90, 300]) {
        s.hrs.add(v == 300 ? null : v);
        f.elapse(const Duration(seconds: 1));
      }
      expect((l.step, l.bpm, a.of('hr').single.v), (LinkStep.live, 90, 70.0)); // биринчиси дарров, қолгани 30 сонияда
      f.elapse(BleLink.saveEvery);
      final d = a.of('hr').single;
      expect((d.v, d.day!.min, d.day!.max, d.day!.avg, d.day!.n, d.ble), (90.0, 70, 90, 80, 3, true));
      expect((l.step, l.bpm), (LinkStep.wait, null)); // эски рақам «ҳозир» бўлиб қолмайди
      s.hrs.add(100);
      f.flushMicrotasks();
      l.stop();
      f.elapse(const Duration(seconds: 1));
      expect((l.step, a.of('hr').single.day!.max), (LinkStep.off, 100));
      expect(s.closed, ['1']);
    });
  });

  test('соат танланмаган: Bluetooth ишлатилмайди', () {
    final s = FakeBle();
    run(s, on: false, (f, a, l, m) {
      l.auto();
      f.elapse(const Duration(minutes: 10));
      expect((l.step, s.asked.length, s.tries), (LinkStep.off, 0, 0));
    });
  });

  test('алоқа узилса ўзи қайта уланади; кўринмаса аввал қидиради', () {
    final s = FakeBle();
    run(s, (f, a, l, m) {
      l.auto();
      f.flushMicrotasks();
      s.hrs.add(75);
      s.drop.add(null);
      f.flushMicrotasks();
      expect((l.step, l.bpm, a.of('hr').length), (LinkStep.away, null, 1));
      s
        ..tries = 0
        ..failFirst = 1; // тўғридан-тўғри уланмади → эфирда топилди → уланди
      f.elapse(BleLink.retry * 2);
      expect((l.step, s.tries), (LinkStep.wait, 2));
    });
  });

  test('соат ёнда эмас: уриниш сийраклашади', () {
    final s = FakeBle(devs: const [], boom: true);
    run(s, (f, a, l, m) {
      l.auto();
      f.elapse(const Duration(minutes: 30));
      expect(l.step, LinkStep.away);
      expect(s.tries, inInclusiveRange(6, 12));
    });
  });

  test('Bluetooth ўчиқ → ёқилгач ўзи уланади', () {
    final s = FakeBle(ready: BleReady.off);
    run(s, (f, a, l, m) {
      l.auto();
      f.flushMicrotasks();
      expect((l.step, s.tries), (LinkStep.blocked, 0));
      s.ready = BleReady.ok;
      f.elapse(BleLink.retry);
      expect(l.step, LinkStep.wait);
    });
  });

  test('текширув экрани очиқ: соатга тегилмайди', () {
    final s = FakeBle();
    run(s, (f, a, l, m) {
      l.hold();
      l.auto();
      f.elapse(const Duration(minutes: 5));
      expect((l.step, s.tries), (LinkStep.off, 0));
      l.release();
      f.flushMicrotasks();
      expect(l.step, LinkStep.wait);
    });
  });

  test('уланиш пайтида тўхтатилса, кечиккан уланиш ёпилади', () {
    final s = FakeBle();
    run(s, (f, a, l, m) {
      final g = s.gate = Completer<void>(); // сохта вақт ичида яратилиши керак
      l.auto();
      f.flushMicrotasks();
      l.stop();
      f.flushMicrotasks();
      s.closed.clear();
      g.complete();
      f.elapse(const Duration(seconds: 6));
      expect(l.step, LinkStep.off);
      expect(s.closed, ['1']);
    });
  });

  test('Bluetooth ёзуви: сақланади, HC ва қўлдаги билан аралашмайди, эски 0.2 ёзуви очилади', () async {
    final m = Mem(), a = AppState(rules, m, clock: () => t0);
    a.setBle('1', 'Laxasfit');
    a.update(() => a.add('hr', 72, d: '2026-12-28', tm: '09:00'));
    HcData hc() => HcData(from: '2026-12-22', hr: foldHr({}, [(DateTime(2026, 12, 28, 8), 60)]));
    a.applyBle(foldHr({}, [(DateTime(2026, 12, 28, 10), 80)]));
    a.applyHc(hc());
    a.applyHc(hc());
    expect(a.of('hr').map((x) => x.v), [60, 72, 80]);
    await a.flush();
    final b = AppState(rules, m, clock: () => t0);
    await b.load();
    expect((b.bleId, b.bleName, b.watchOn), ('1', 'Laxasfit', true));
    b.applyBle(foldHr({}, [(DateTime(2026, 12, 28, 11), 90)])); // қайта очилгандан кейин ҳам ўша кунга қўшилади
    final d = b.of('hr').last;
    expect((b.of('hr').length, d.v, d.tm, d.day!.avg, d.day!.n), (3, 90.0, '11:00', 85, 2));
    b.dropHc();
    expect(b.of('hr').map((x) => x.v), [72, 90]);
    b.dropBle(erase: false);
    expect((b.bleId, b.of('hr').length), (null, 2));
    b.dropBle(erase: true);
    expect(b.of('hr').single.v, 72);
    final old = Mem()..v = jsonEncode(b.toJson()); // 'ble' калитисиз
    expect(old.v!.contains('"ble"'), false);
    final c = AppState(rules, old, clock: () => t0);
    await c.load();
    expect((c.bleId, c.of('hr').length, old.bad), (null, 1, null));
  });
}
