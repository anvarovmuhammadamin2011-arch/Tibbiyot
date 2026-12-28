import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:universal_ble/universal_ble.dart';

/// Стандарт Heart Rate хизмати (Bluetooth SIG): 0x180D, ўлчов 0x2A37.
const hrService = '0000180d-0000-1000-8000-00805f9b34fb', hrChar = '00002a37-0000-1000-8000-00805f9b34fb';

/// Heart Rate Measurement пакети. null — қиймат йўқ: соат тақилмаган ёки ҳали ўлчамаган.
int? parseHr(List<int> b) {
  if (b.length < 2) return null;
  final f = b[0], wide = f & 1 == 1;
  if (f & 4 != 0 && f & 2 == 0) return null; // тери билан алоқа йўқ
  if (wide && b.length < 3) return null;
  final v = wide ? b[1] | b[2] << 8 : b[1];
  return v < 30 || v > 250 ? null : v; // қўлда киритишдаги чегара билан бир хил
}

class BleDev {
  const BleDev(this.id, this.name, {this.linked = false});
  final String id, name;

  /// Телефонга ҳозир уланган.
  final bool linked;
}

enum BleReady { ok, off, denied, none }

abstract interface class BleSource {
  /// ask: false — рухсат ойнаси чиқарилмайди (автомат уланишда).
  Future<BleReady> prepare({bool ask = true});
  Future<bool> enable();
  Future<List<BleDev>> linked();
  Stream<BleDev> scan();
  Future<void> stopScan();

  /// Уланади. hr — стандарт пульс хизмати бор-йўқлиги.
  Future<({bool hr, List<String> services})> inspect(String id);
  Stream<int?> pulse(String id);
  Stream<void> lost(String id);
  Future<void> close(String id);
}

enum BleStep { idle, scan, connect, wait, yes, silent, no, off, denied, none, fail, lost }

/// Текширув: қидириш → улаш → стандарт пульс хизмати борми → сигнал келдими. Ҳеч нарса сақланмайди.
class BleCheck extends ChangeNotifier {
  BleCheck(this.src);
  final BleSource src;
  static const scanFor = Duration(seconds: 15), waitFor = Duration(seconds: 60);

  BleStep step = BleStep.idle;
  final devices = <String, BleDev>{};
  BleDev? dev;
  List<String> services = [];
  int? bpm;
  bool scanned = false;
  Timer? _t;
  final _subs = <StreamSubscription<void>>[];

  /// Ҳар янги амал эскисини бекор қилади: кечиккан жавоб экранни бузмайди.
  int _run = 0;
  bool _dead = false;

  void _set(BleStep s) {
    if (_dead) return;
    step = s;
    notifyListeners();
  }

  Future<void> _quiet(Future<void> Function() f) async {
    try {
      await f();
    } catch (e) {
      debugPrint('Bluetooth: ${e.runtimeType}');
    }
  }

  Future<void> _stop() async {
    _t?.cancel();
    for (final s in _subs) {
      unawaited(s.cancel());
    }
    _subs.clear();
    final d = dev;
    dev = null;
    await _quiet(src.stopScan);
    if (d != null) await _quiet(() => src.close(d.id));
  }

  Future<void> start() async {
    final r = ++_run;
    await _stop();
    if (r != _run) return;
    devices.clear();
    services = [];
    bpm = null;
    scanned = false;
    _set(BleStep.scan);
    try {
      final p = await src.prepare();
      if (r != _run) return;
      if (p != BleReady.ok) return _set(switch (p) { BleReady.off => BleStep.off, BleReady.denied => BleStep.denied, _ => BleStep.none });
      // иловасига уланган соат эфирда кўринмаслиги мумкин, шунинг учун уланганлари алоҳида олинади
      await _quiet(() async {
        for (final d in await src.linked()) {
          devices[d.id] = d;
        }
      });
      if (r != _run) return;
      notifyListeners();
      _subs.add(
        src.scan().listen((d) {
          if (devices.containsKey(d.id)) return;
          devices[d.id] = d;
          notifyListeners();
        }, onError: (Object _) => _fail(r, BleStep.fail)),
      );
      _t = Timer(scanFor, () async {
        await _quiet(src.stopScan);
        if (r != _run) return;
        scanned = true;
        _set(BleStep.idle);
      });
    } catch (e) {
      debugPrint('Bluetooth: ${e.runtimeType}');
      await _fail(r, BleStep.fail);
    }
  }

  Future<void> enable() async {
    await _quiet(src.enable);
    await start();
  }

  Future<void> pick(BleDev d) async {
    final r = ++_run;
    await _stop();
    if (r != _run) return;
    dev = d;
    services = [];
    bpm = null;
    _set(BleStep.connect);
    try {
      final x = await src.inspect(d.id);
      if (r != _run) return await _quiet(() => src.close(d.id));
      services = x.services;
      if (!x.hr) return await _fail(r, BleStep.no);
      _set(BleStep.wait);
      _subs
        ..add(src.lost(d.id).listen((_) => _fail(r, BleStep.lost)))
        ..add(
          src.pulse(d.id).listen((v) {
            if (r != _run || v == null) return;
            _t?.cancel();
            bpm = v;
            _set(BleStep.yes);
          }, onError: (Object _) => _fail(r, BleStep.fail)),
        );
      _t = Timer(waitFor, () => _fail(r, BleStep.silent));
    } catch (e) {
      debugPrint('Bluetooth: ${e.runtimeType}');
      await _fail(r, BleStep.fail);
    }
  }

  Future<void> _fail(int r, BleStep s) async {
    if (r != _run) return;
    final n = ++_run;
    await _stop();
    if (n == _run) _set(s);
  }

  /// Уланиш тўлиқ ёпилади, шундан кейин соатга бошқа жойдан уланиш мумкин.
  Future<void> shut() {
    _run++;
    return _stop();
  }

  @override
  void notifyListeners() {
    if (!_dead) super.notifyListeners();
  }

  @override
  void dispose() {
    _dead = true;
    _run++;
    unawaited(_stop());
    super.dispose();
  }
}

class Bluetooth implements BleSource {
  static BleDev _dev(BleDevice d, {bool linked = false}) => BleDev(d.deviceId, d.name?.trim() ?? '', linked: linked);

  @override
  Future<BleReady> prepare({bool ask = true}) async {
    final s = await UniversalBle.getBluetoothAvailabilityState();
    if (s == AvailabilityState.unsupported) return BleReady.none;
    try {
      if (ask) {
        await UniversalBle.requestPermissions();
      } else if (!await UniversalBle.hasPermissions()) {
        return BleReady.denied;
      }
    } catch (_) {
      return BleReady.denied;
    }
    return await UniversalBle.getBluetoothAvailabilityState() == AvailabilityState.poweredOn ? BleReady.ok : BleReady.off;
  }

  @override
  Future<bool> enable() => UniversalBle.enableBluetooth();

  @override
  Future<List<BleDev>> linked() async => [for (final d in await UniversalBle.getSystemDevices()) if ((d.name ?? '').trim().isNotEmpty) _dev(d, linked: true)];

  @override
  Stream<BleDev> scan() {
    late final StreamController<BleDev> c;
    StreamSubscription<BleDevice>? s;
    c = StreamController(
      onListen: () {
        // номсиз қурилмалар (қулоқчин, маяк) кўрсатилмайди, пульс хизматини эълон қилгани бундан мустасно
        s = UniversalBle.scanStream.where((d) => (d.name ?? '').trim().isNotEmpty || d.services.contains(hrService)).listen((d) => c.add(_dev(d)));
        UniversalBle.startScan().catchError((Object e) {
          if (!c.isClosed) c.addError(e);
        });
      },
      onCancel: () => s?.cancel(),
    );
    return c.stream;
  }

  @override
  Future<void> stopScan() => UniversalBle.stopScan();

  @override
  Future<({bool hr, List<String> services})> inspect(String id) async {
    await UniversalBle.connect(id, timeout: const Duration(seconds: 25));
    final l = await UniversalBle.discoverServices(id, timeout: const Duration(seconds: 20));
    return (hr: l.any((s) => s.uuid == hrService && s.characteristics.any((c) => c.uuid == hrChar)), services: [for (final s in l) s.uuid]);
  }

  @override
  Stream<int?> pulse(String id) {
    late final StreamController<int?> c;
    StreamSubscription<Uint8List>? s;
    c = StreamController(
      onListen: () {
        s = UniversalBle.characteristicValueStream(id, hrChar, serviceId: hrService).listen((b) => c.add(parseHr(b)));
        UniversalBle.subscribeNotifications(id, hrService, hrChar, timeout: const Duration(seconds: 15)).catchError((Object e) {
          if (!c.isClosed) c.addError(e);
        });
      },
      onCancel: () => s?.cancel(),
    );
    return c.stream;
  }

  @override
  Stream<void> lost(String id) => UniversalBle.connectionStream(id).where((on) => !on);

  @override
  Future<void> close(String id) => UniversalBle.disconnect(id);
}
